// Builds the Windows installer: back-end, a reduced Java runtime, the readers of text in photos,
// interface and Electron.
import { execFileSync, execSync } from 'node:child_process'
import { copyFileSync, existsSync, mkdirSync, readdirSync, readFileSync, rmSync } from 'node:fs'
import { homedir } from 'node:os'
import { join, resolve } from 'node:path'

const JAVA_VERSION = '25'
const BACKEND = resolve('../PinyinBackend')
const BUILD = resolve('build')

const jdk = findJdk()
step('Compilando e testando o back-end')
// Only the previous jar is removed: "clean" would pull the classes from under a running IDE
for (const jar of listJars()) {
  rmSync(join(BACKEND, 'target', jar))
}
execSync(`"${join(BACKEND, 'mvnw.cmd')}" -q package`, {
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
    '--compress=zip-6',
    `--output=${join(BUILD, 'runtime')}`,
  ],
  { stdio: 'inherit' },
)

step('Separando a leitura de texto das fotos')
execSync('node scripts/prepare-ocr.mjs', { stdio: 'inherit' })

step('Compilando a interface')
execSync('npm run build:desktop', { stdio: 'inherit' })

step('Gerando o instalador')
execSync('npx electron-builder --win --publish never', { stdio: 'inherit' })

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
