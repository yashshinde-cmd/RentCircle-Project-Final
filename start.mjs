import { spawn } from 'node:child_process'
import { existsSync } from 'node:fs'
import path from 'node:path'
import { fileURLToPath } from 'node:url'

const __dirname = path.dirname(fileURLToPath(import.meta.url))
const backendDir = path.join(__dirname, 'backend')
const frontendDir = path.join(__dirname, 'frontend')

const isWin = process.platform === 'win32'

// Pick venv python if available, otherwise fall back to system python
const venvPython = isWin
  ? path.join(backendDir, 'venv', 'Scripts', 'python.exe')
  : path.join(backendDir, 'venv', 'bin', 'python')
const pythonBin = existsSync(venvPython) ? venvPython : (isWin ? 'python' : 'python3')
const viteBin = path.join(frontendDir, 'node_modules', 'vite', 'bin', 'vite.js')

const prefixOutput = (label, colorCode, stream, target) => {
  let buffer = ''
  stream.on('data', (chunk) => {
    buffer += chunk.toString()
    const lines = buffer.split(/\r?\n/)
    buffer = lines.pop() ?? ''
    for (const line of lines) {
      if (line.trim() !== '') {
        target.write(`\x1b[${colorCode}m[${label}]\x1b[0m ${line}\n`)
      }
    }
  })
}

console.log('\x1b[36m====================================================\x1b[0m')
console.log('\x1b[36m  Starting RentCircle (Backend + Frontend together)\x1b[0m')
console.log('\x1b[36m  Backend:  http://127.0.0.1:5000/api/health\x1b[0m')
console.log('\x1b[36m  Frontend: http://localhost:5173\x1b[0m')
console.log('\x1b[36m  Press Ctrl+C once to stop both servers.\x1b[0m')
console.log('\x1b[36m====================================================\x1b[0m\n')

const backend = spawn(pythonBin, ['run.py'], {
  cwd: backendDir,
  env: { ...process.env, PYTHONUNBUFFERED: '1' },
  stdio: ['ignore', 'pipe', 'pipe'],
})
prefixOutput('backend', '35', backend.stdout, process.stdout)
prefixOutput('backend', '35', backend.stderr, process.stderr)

const frontend = existsSync(viteBin)
  ? spawn(process.execPath, [viteBin], {
      cwd: frontendDir,
      stdio: ['ignore', 'pipe', 'pipe'],
    })
  : spawn('npm', ['run', 'dev'], {
      cwd: frontendDir,
      stdio: ['ignore', 'pipe', 'pipe'],
    })
prefixOutput('frontend', '32', frontend.stdout, process.stdout)
prefixOutput('frontend', '32', frontend.stderr, process.stderr)

let shuttingDown = false
const shutdown = (code = 0) => {
  if (shuttingDown) return
  shuttingDown = true
  console.log('\n\x1b[33mStopping RentCircle backend and frontend...\x1b[0m')
  if (isWin) {
    if (backend.pid) spawn('taskkill', ['/pid', String(backend.pid), '/f', '/t'], { stdio: 'ignore' })
    if (frontend.pid) spawn('taskkill', ['/pid', String(frontend.pid), '/f', '/t'], { stdio: 'ignore' })
  } else {
    backend.kill('SIGTERM')
    frontend.kill('SIGTERM')
  }
  setTimeout(() => process.exit(code), 300)
}

process.on('SIGINT', () => shutdown(0))
process.on('SIGTERM', () => shutdown(0))

backend.on('exit', (code) => {
  if (!shuttingDown) {
    console.error(`\x1b[31m[backend] exited unexpectedly with code ${code}\x1b[0m`)
    shutdown(code ?? 1)
  }
})

frontend.on('exit', (code) => {
  if (!shuttingDown) {
    console.error(`\x1b[31m[frontend] exited unexpectedly with code ${code}\x1b[0m`)
    shutdown(code ?? 1)
  }
})
