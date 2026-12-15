// Builds the Windows installer: back-end, a reduced Java runtime, interface and desktop window.
import { execFileSync, execSync } from 'node:child_process'
import { copyFileSync, existsSync, mkdirSync, readdirSync, readFileSync, rmSync } from 'node:fs'
import { homedir } from 'node:os'
import { join, resolve } from 'node:path'

const JAVA_VERSION = '25'
const BACKEND = resolve('../PinyinBackend')
const BUILD = resolve('build')
const BUNDLE = resolve('src-tauri/target/release/bundle/nsis')
const RELEASE = resolve('release')

const jdk = findJdk()
step('Compilando e testando o back-end')
// Only the previous jar is removed: "clean" would pull the classes from under a running IDE
for (const jar of listJars()) {
  rmSync(join(BACKEND, 'target', jar))
}
execSync(`"${join(BACKEND, 'mvnw.cmd')}" -q package -Pdesktop`, {
  cwd: BACKEND,
  env: { ...process.env, JAVA_HOME: jdk },
  stdio: 'inherit',
})

step('Separando o back-end')
rmSync(BUILD, { recursive: true, force: true })
mkdirSync(join(BUILD, 'backend'), { recursive: true })
copyFileSync(join(BACKEND, 'target', findJar()), join(BUILD, 'backend', 'pinyin.jar'))

step('Montando o Java que vai junto com o aplicativo')
execFileSync(
  join(jdk, 'bin', 'jlink.exe'),
  [
    '--add-modules=java.se,jdk.unsupported',
    '--strip-debug',
    '--no-header-files',
    '--no-man-pages',
    // Left as it is: the installer compresses it much better, so the download gets smaller
    '--compress=zip-0',
    `--output=${join(BUILD, 'runtime')}`,
  ],
  { stdio: 'inherit' },
)

// Tauri compiles the interface first, then the window around it
step('Gerando o instalador')
rmSync(BUNDLE, { recursive: true, force: true })
execSync('npx tauri build --config src-tauri/tauri.bundle.conf.json', { stdio: 'inherit' })

// A fixed name, so that the download page can always point to the newest one
mkdirSync(RELEASE, { recursive: true })
copyFileSync(join(BUNDLE, findInstaller()), join(RELEASE, 'Biblioteca-Setup.exe'))

function findInstaller() {
  const installer = readdirSync(BUNDLE).find((name) => name.endsWith('-setup.exe'))
  if (!installer) {
    throw new Error('O Tauri não gerou o instalador.')
  }
  return installer
}

function step(message) {
  console.log(`\n== ${message}`)
}

/** Uses JAVA_HOME when it is the right version, otherwise the JDKs installed by the IDE. */
function findJdk() {
  const installed = join(homedir(), '.jdks')
  const candidates = [
    process.env.JAVA_HOME,
    ...(existsSync(installed) ? readdirSync(installed).map((name) => join(installed, name)) : []),
  ]
  const found = candidates.find((path) => path && isExpectedVersion(path))
  if (!found) {
    throw new Error(
      `JDK ${JAVA_VERSION} não encontrado. Defina o JAVA_HOME para um JDK ${JAVA_VERSION}.`,
    )
  }
  return found
}

function isExpectedVersion(path) {
  const release = join(path, 'release')
  return (
    existsSync(release) && readFileSync(release, 'utf8').includes(`JAVA_VERSION="${JAVA_VERSION}`)
  )
}

function listJars() {
  const target = join(BACKEND, 'target')
  return existsSync(target) ? readdirSync(target).filter((name) => name.endsWith('.jar')) : []
}

function findJar() {
  const [jar] = listJars()
  if (!jar) {
    throw new Error('O back-end não gerou o arquivo .jar.')
  }
  return jar
}
