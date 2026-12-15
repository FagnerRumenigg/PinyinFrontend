//! The back-end the application starts, on a free port and with a token that only lasts while it
//! runs.

use std::fs::{self, File};
use std::io;
use std::net::{Ipv4Addr, SocketAddr, TcpListener, TcpStream};
use std::os::windows::io::AsRawHandle;
use std::os::windows::process::CommandExt;
use std::path::PathBuf;
use std::process::{Child, Command, Stdio};
use std::sync::{Mutex, MutexGuard, PoisonError};
use std::thread;
use std::time::{Duration, Instant};

use win32job::Job;

const STARTUP_TIMEOUT: Duration = Duration::from_secs(60);
const RETRY_INTERVAL: Duration = Duration::from_millis(300);
const CREATE_NO_WINDOW: u32 = 0x0800_0000;

pub struct BackendFiles {
    pub java: PathBuf,
    pub jar: PathBuf,
    /// Where the database and the log are kept
    pub data_directory: PathBuf,
}

/// Where the running back-end answers.
#[derive(Clone)]
pub struct Address {
    pub port: u16,
    pub token: String,
}

struct Running {
    process: Child,
    address: Address,
    /// Ends the back-end together with the application, however the application ends
    _job: Job,
}

pub struct LocalService {
    files: BackendFiles,
    running: Mutex<Option<Running>>,
}

impl LocalService {
    pub fn new(files: BackendFiles) -> Self {
        Self {
            files,
            running: Mutex::new(None),
        }
    }

    /// Started on the first request and started again if it stops. Requests wait until it answers.
    pub fn address(&self) -> io::Result<Address> {
        let mut running = self.lock();
        if let Some(current) = running.as_mut() {
            if current.process.try_wait()?.is_none() {
                return Ok(current.address.clone());
            }
        }
        let started = launch(&self.files)?;
        let address = started.address.clone();
        *running = Some(started);
        Ok(address)
    }

    /// Returns once the process is gone and its files are free.
    pub fn stop(&self) {
        if let Some(mut current) = self.lock().take() {
            end(&mut current.process);
        }
    }

    fn lock(&self) -> MutexGuard<'_, Option<Running>> {
        self.running.lock().unwrap_or_else(PoisonError::into_inner)
    }
}

fn launch(files: &BackendFiles) -> io::Result<Running> {
    let address = Address {
        port: free_port()?,
        token: new_token()?,
    };
    let logs = files.data_directory.join("logs");
    fs::create_dir_all(&logs)?;
    let log = File::create(logs.join("backend.log"))?;

    let mut process = Command::new(&files.java)
        // The SQLite driver loads a native library
        .arg("--enable-native-access=ALL-UNNAMED")
        .arg("-jar")
        .arg(&files.jar)
        .current_dir(&files.data_directory)
        .env("PINYIN_DATABASE", files.data_directory.join("pinyin.db"))
        .env("SERVER_PORT", address.port.to_string())
        .env("PINYIN_API_TOKEN", &address.token)
        .stdin(Stdio::null())
        .stdout(log.try_clone()?)
        .stderr(log)
        .creation_flags(CREATE_NO_WINDOW)
        .spawn()?;

    let ready = tie_to_application(&process)
        .and_then(|job| wait_until_it_answers(&mut process, address.port).map(|()| job));
    match ready {
        Ok(job) => Ok(Running {
            process,
            address,
            _job: job,
        }),
        Err(error) => {
            end(&mut process);
            Err(error)
        }
    }
}

fn end(process: &mut Child) {
    // Fails only when the process is already gone
    let _ = process.kill();
    let _ = process.wait();
}

fn tie_to_application(process: &Child) -> io::Result<Job> {
    let job = Job::create().map_err(io::Error::other)?;
    let mut limits = job.query_extended_limit_info().map_err(io::Error::other)?;
    limits.limit_kill_on_job_close();
    job.set_extended_limit_info(&limits)
        .map_err(io::Error::other)?;
    job.assign_process(process.as_raw_handle() as isize)
        .map_err(io::Error::other)?;
    Ok(job)
}

fn free_port() -> io::Result<u16> {
    Ok(TcpListener::bind((Ipv4Addr::LOCALHOST, 0))?
        .local_addr()?
        .port())
}

fn new_token() -> io::Result<String> {
    let mut bytes = [0u8; 32];
    getrandom::fill(&mut bytes).map_err(io::Error::other)?;
    Ok(bytes.iter().map(|byte| format!("{byte:02x}")).collect())
}

/// The back-end only listens after the database is migrated, so a connection means ready.
fn wait_until_it_answers(process: &mut Child, port: u16) -> io::Result<()> {
    let address = SocketAddr::from((Ipv4Addr::LOCALHOST, port));
    let deadline = Instant::now() + STARTUP_TIMEOUT;
    while TcpStream::connect_timeout(&address, RETRY_INTERVAL).is_err() {
        if process.try_wait()?.is_some() {
            return Err(io::Error::other("The back-end ended while starting"));
        }
        if Instant::now() > deadline {
            return Err(io::Error::other("The back-end took too long to start"));
        }
        thread::sleep(RETRY_INTERVAL);
    }
    Ok(())
}

#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn reports_a_back_end_that_cannot_start_and_tries_again() {
        let data_directory = std::env::temp_dir().join("biblioteca-service-test");
        let service = LocalService::new(BackendFiles {
            java: data_directory.join("no-java.exe"),
            jar: data_directory.join("no.jar"),
            data_directory,
        });

        assert!(service.address().is_err());
        assert!(service.address().is_err());
    }

    #[test]
    fn makes_a_different_token_every_time() {
        let token = new_token().unwrap();

        assert_eq!(token.len(), 64);
        assert_ne!(token, new_token().unwrap());
    }
}
