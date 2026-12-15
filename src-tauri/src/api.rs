//! What the screens ask arrives at `http://api.localhost` and is passed on to the back-end with
//! the token, which the page never sees.

use std::error::Error;
use std::time::Duration;

use tauri::http::header::{
    ACCESS_CONTROL_ALLOW_HEADERS, ACCESS_CONTROL_ALLOW_METHODS, ACCESS_CONTROL_ALLOW_ORIGIN,
    AUTHORIZATION, CONTENT_TYPE, ORIGIN,
};
use tauri::http::{Method, Request, Response, StatusCode};

use crate::service::{Address, LocalService};

/// Only the application page itself may ask for something
const PAGE_ORIGIN: &str = "http://tauri.localhost";
/// The catalog searches wait for services on the internet
const ANSWER_TIMEOUT: Duration = Duration::from_secs(60);
/// Far above the largest answer, a cover photo
const MAXIMUM_ANSWER: u64 = 50 * 1024 * 1024;

pub fn answer(service: &LocalService, request: Request<Vec<u8>>) -> Response<Vec<u8>> {
    if request
        .headers()
        .get(ORIGIN)
        .is_none_or(|origin| origin != PAGE_ORIGIN)
    {
        return empty(StatusCode::FORBIDDEN);
    }
    if request.method() == Method::OPTIONS {
        return preflight();
    }
    match service.address() {
        Ok(address) => {
            forward(&address, request).unwrap_or_else(|_| empty(StatusCode::BAD_GATEWAY))
        }
        Err(_) => empty(StatusCode::SERVICE_UNAVAILABLE),
    }
}

fn forward(
    address: &Address,
    request: Request<Vec<u8>>,
) -> Result<Response<Vec<u8>>, Box<dyn Error>> {
    let agent = ureq::Agent::config_builder()
        .http_status_as_error(false)
        .proxy(None)
        .timeout_global(Some(ANSWER_TIMEOUT))
        .build()
        .new_agent();
    let path = request
        .uri()
        .path_and_query()
        .map_or("/", |found| found.as_str());

    let mut builder = Request::builder()
        .method(request.method())
        .uri(format!("http://127.0.0.1:{}{path}", address.port))
        .header(AUTHORIZATION, format!("Bearer {}", address.token));
    if let Some(content_type) = request.headers().get(CONTENT_TYPE) {
        builder = builder.header(CONTENT_TYPE, content_type);
    }
    let body = request.into_body();
    let mut received = if body.is_empty() {
        agent.run(builder.body(())?)?
    } else {
        agent.run(builder.body(body)?)?
    };

    let mut answer = allowed(received.status());
    if let Some(content_type) = received.headers().get(CONTENT_TYPE) {
        answer = answer.header(CONTENT_TYPE, content_type);
    }
    let body = received
        .body_mut()
        .with_config()
        .limit(MAXIMUM_ANSWER)
        .read_to_vec()?;
    Ok(answer.body(body)?)
}

fn allowed(status: StatusCode) -> tauri::http::response::Builder {
    Response::builder()
        .status(status)
        .header(ACCESS_CONTROL_ALLOW_ORIGIN, PAGE_ORIGIN)
}

/// The browser asks before sending what is not a simple request.
fn preflight() -> Response<Vec<u8>> {
    allowed(StatusCode::NO_CONTENT)
        .header(ACCESS_CONTROL_ALLOW_METHODS, "GET, POST, PUT, DELETE")
        .header(ACCESS_CONTROL_ALLOW_HEADERS, "content-type")
        .body(Vec::new())
        .expect("fixed headers are valid")
}

/// Without a body the page understands that the service is unavailable.
fn empty(status: StatusCode) -> Response<Vec<u8>> {
    allowed(status)
        .body(Vec::new())
        .expect("fixed headers are valid")
}

#[cfg(test)]
mod tests {
    use std::io::{Read, Write};
    use std::net::TcpListener;
    use std::thread;

    use super::*;
    use crate::service::BackendFiles;

    fn service_that_cannot_start() -> LocalService {
        let data_directory = std::env::temp_dir().join("biblioteca-api-test");
        LocalService::new(BackendFiles {
            java: data_directory.join("no-java.exe"),
            jar: data_directory.join("no.jar"),
            data_directory,
        })
    }

    fn request(method: Method, origin: &str) -> Request<Vec<u8>> {
        Request::builder()
            .method(method)
            .uri("http://api.localhost/copies?page=0")
            .header(ORIGIN, origin)
            .body(Vec::new())
            .unwrap()
    }

    #[test]
    fn refuses_other_pages() {
        let answer = answer(
            &service_that_cannot_start(),
            request(Method::GET, "https://example.com"),
        );

        assert_eq!(answer.status(), StatusCode::FORBIDDEN);
    }

    #[test]
    fn allows_the_application_page_to_ask() {
        let answer = answer(
            &service_that_cannot_start(),
            request(Method::OPTIONS, PAGE_ORIGIN),
        );

        assert_eq!(answer.status(), StatusCode::NO_CONTENT);
        assert_eq!(answer.headers()[ACCESS_CONTROL_ALLOW_ORIGIN], PAGE_ORIGIN);
    }

    #[test]
    fn says_when_the_service_is_unavailable() {
        let answer = answer(
            &service_that_cannot_start(),
            request(Method::GET, PAGE_ORIGIN),
        );

        assert_eq!(answer.status(), StatusCode::SERVICE_UNAVAILABLE);
    }

    #[test]
    fn passes_the_request_on_with_the_token() {
        let listener = TcpListener::bind("127.0.0.1:0").unwrap();
        let address = Address {
            port: listener.local_addr().unwrap().port(),
            token: "secret".into(),
        };
        let back_end = thread::spawn(move || {
            let (mut connection, _) = listener.accept().unwrap();
            let mut received = [0u8; 2048];
            let length = connection.read(&mut received).unwrap();
            connection
                .write_all(b"HTTP/1.1 404 Not Found\r\nContent-Type: application/json\r\nContent-Length: 2\r\n\r\n{}")
                .unwrap();
            String::from_utf8_lossy(&received[..length]).to_lowercase()
        });

        let answer = forward(&address, request(Method::GET, PAGE_ORIGIN)).unwrap();

        let received = back_end.join().unwrap();
        assert!(received.starts_with("get /copies?page=0 "));
        assert!(received.contains("authorization: bearer secret"));
        assert_eq!(answer.status(), StatusCode::NOT_FOUND);
        assert_eq!(answer.headers()[CONTENT_TYPE], "application/json");
        assert_eq!(answer.body(), b"{}");
    }
}
