import { spawn } from 'node:child_process'
import { randomBytes, timingSafeEqual } from 'node:crypto'
import {
  accessSync,
  constants,
  copyFileSync,
  mkdirSync,
  mkdtempSync,
  readFileSync,
  readdirSync,
  renameSync,
  rmSync,
  writeFileSync,
} from 'node:fs'
import { homedir, tmpdir } from 'node:os'
import { delimiter, join } from 'node:path'
import { fileURLToPath } from 'node:url'
import { mondayOf, todayInParis } from '../src/week.js'
import { InputError, checkUpdate, newPlayer, withTier } from './validate.js'

const at = (path) => fileURLToPath(new URL(path, import.meta.url))
const DATA = at('../src/data/')
const WORK = at('../.radar/')
const BACKUP = join(WORK, 'backup')
const LOCK = join(WORK, 'update.lock')
const PROMPT = at('../../prompts/update.md')

const FILES = ['players.json', 'signals.json', 'actors.json', 'recommendation.json']
const TOOLS = 'Read,Edit,Write,WebSearch,WebFetch'
const TIMEOUT_MS = 20 * 60 * 1000
const MAX_BODY = 10_000
const MAX_OUTPUT = 1_000_000

const readData = (name) => readFileSync(join(DATA, name), 'utf8')
const readPlayers = () => JSON.parse(readData('players.json'))

// Write next to the data, then rename: Vite never reads a half-written file.
function writeData(name, text) {
  mkdirSync(WORK, { recursive: true })
  const temporary = join(WORK, name)
  writeFileSync(temporary, text)
  renameSync(temporary, join(DATA, name))
}

const toJson = (value) => `${JSON.stringify(value, null, 2)}\n`

const isExecutable = (path) => {
  try {
    accessSync(path, constants.X_OK)
    return true
  } catch {
    return false
  }
}

// PATH first, then the copy shipped with the VS Code extension.
function findClaude() {
  if (process.env.RADAR_CLAUDE_BIN) return process.env.RADAR_CLAUDE_BIN
  const candidates = (process.env.PATH ?? '')
    .split(delimiter)
    .filter(Boolean)
    .map((dir) => join(dir, 'claude'))
  for (const root of ['.vscode-remote', '.vscode-server', '.vscode']) {
    const extensions = join(homedir(), root, 'extensions')
    let names = []
    try {
      names = readdirSync(extensions)
    } catch {
      continue
    }
    const newestFirst = names
      .filter((name) => name.startsWith('anthropic.claude-code-'))
      .sort((a, b) => b.localeCompare(a, 'en', { numeric: true }))
    candidates.push(
      ...newestFirst.map((name) => join(extensions, name, 'resources/native-binary/claude')),
    )
  }
  const found = candidates.find(isExecutable)
  if (!found) throw new Error('Claude Code was not found on this computer')
  return found
}

const isRunning = (pid) => {
  try {
    process.kill(pid, 0)
    return true
  } catch (error) {
    return error.code === 'EPERM'
  }
}

// The lock also covers a second dev server on the same folder.
function lockOwner() {
  try {
    const pid = Number(readFileSync(LOCK, 'utf8'))
    return pid > 0 && isRunning(pid) ? pid : null
  } catch {
    return null
  }
}

function takeLock() {
  mkdirSync(WORK, { recursive: true })
  if (lockOwner()) return false
  rmSync(LOCK, { force: true })
  try {
    writeFileSync(LOCK, String(process.pid), { flag: 'wx' })
    return true
  } catch {
    return false
  }
}

function runClaude(cwd, prompt, onStart) {
  return new Promise((resolve, reject) => {
    const child = spawn(
      findClaude(),
      [
        '-p',
        '--restricted',
        '--strict-mcp-config',
        '--no-session-persistence',
        '--permission-mode',
        'dontAsk',
        '--output-format',
        'json',
        '--tools',
        TOOLS,
        '--allowedTools',
        TOOLS,
      ],
      { cwd, shell: false, stdio: ['pipe', 'pipe', 'pipe'] },
    )
    onStart(child)
    let output = ''
    let errors = ''
    let timedOut = false
    let forceKill
    const timer = setTimeout(() => {
      timedOut = true
      child.kill('SIGTERM')
      forceKill = setTimeout(() => child.kill('SIGKILL'), 5000)
    }, TIMEOUT_MS)
    child.stdout.on('data', (chunk) => {
      output = (output + chunk).slice(-MAX_OUTPUT)
    })
    child.stderr.on('data', (chunk) => {
      errors = (errors + chunk).slice(-MAX_OUTPUT)
    })
    child.stdin.on('error', () => {})
    child.on('error', (error) => {
      clearTimeout(timer)
      reject(error)
    })
    child.on('close', (code) => {
      clearTimeout(timer)
      clearTimeout(forceKill)
      if (timedOut) return reject(new Error('Stopped after 20 minutes'))
      let result = null
      try {
        result = JSON.parse(output)
      } catch {
        // Not JSON: the exit code and stderr decide.
      }
      if (code === 0 && result && !result.is_error) return resolve()
      const detail = result?.result || errors.trim() || output.trim() || `exit code ${code}`
      reject(new Error(`Claude stopped: ${detail}`))
    })
    child.stdin.end(prompt)
  })
}

// Claude works on a copy outside the project. Only valid files come back.
async function update(onStart) {
  const before = Object.fromEntries(FILES.map((name) => [name, readData(name)]))
  mkdirSync(BACKUP, { recursive: true })
  for (const name of FILES) copyFileSync(join(DATA, name), join(BACKUP, name))

  const startedAt = new Date()
  const today = todayInParis(startedAt)
  const weekOf = mondayOf(today)
  const { lastUpdated } = JSON.parse(readData('updates.json'))
  const context = `\n## This run\n\n- Last update: ${lastUpdated}\n- Today: ${today}\n- Current week starts: ${weekOf}\n`

  const copy = mkdtempSync(join(tmpdir(), 'radar-'))
  try {
    for (const name of FILES) writeFileSync(join(copy, name), before[name])
    await runClaude(copy, readFileSync(PROMPT, 'utf8') + context, (child) => onStart(child, copy))

    const after = {}
    for (const name of FILES) {
      try {
        after[name] = JSON.parse(readFileSync(join(copy, name), 'utf8'))
      } catch {
        throw new Error(`${name} is not valid JSON`)
      }
    }
    const parsed = Object.fromEntries(FILES.map((name) => [name, JSON.parse(before[name])]))
    checkUpdate(parsed, after, { today, weekOf })
    if (FILES.some((name) => readData(name) !== before[name])) {
      throw new Error('The data files changed during the update')
    }

    try {
      for (const name of FILES) writeData(name, toJson(after[name]))
      writeData('updates.json', toJson({ lastUpdated: startedAt.toISOString() }))
    } catch (error) {
      for (const name of FILES) writeData(name, readFileSync(join(BACKUP, name), 'utf8'))
      throw error
    }
  } finally {
    rmSync(copy, { recursive: true, force: true })
  }
}

async function readBody(request) {
  if (!request.headers['content-type']?.startsWith('application/json')) {
    throw new InputError('Expected JSON')
  }
  let body = ''
  for await (const chunk of request) {
    body += chunk
    if (body.length > MAX_BODY) throw new InputError('Too much data')
  }
  try {
    return JSON.parse(body)
  } catch {
    throw new InputError('Invalid JSON')
  }
}

export default function radar() {
  // Other websites cannot read this token, so they cannot call the routes.
  const token = randomBytes(24).toString('hex')
  const hasToken = (request) => {
    const sent = Buffer.from(String(request.headers['x-radar-token'] ?? ''))
    return sent.length === token.length && timingSafeEqual(sent, Buffer.from(token))
  }

  let status = { state: 'idle', error: null }
  let child = null
  let copy = null

  const stop = () => {
    if (!child) return
    child.kill('SIGTERM')
    rmSync(copy, { recursive: true, force: true })
    rmSync(LOCK, { force: true })
  }

  const start = async () => {
    status = { state: 'updating', error: null }
    try {
      await update((started, folder) => {
        child = started
        copy = folder
      })
      status = { state: 'done', error: null }
    } catch (error) {
      status = { state: 'failed', error: String(error.message).slice(0, 300) }
    } finally {
      child = null
      rmSync(LOCK, { force: true })
    }
  }

  const currentStatus = () =>
    status.state !== 'updating' && lockOwner() ? { state: 'updating', error: null } : status

  const savePlayers = (change) => {
    if (currentStatus().state === 'updating') return [409, { error: 'Wait for the update to end' }]
    writeData('players.json', toJson(change(readPlayers())))
    return [200, { ok: true }]
  }

  const routes = {
    'GET /status': () => [200, currentStatus()],
    'POST /update': () => {
      if (!takeLock()) return [409, { error: 'An update is already running' }]
      start()
      return [202, status]
    },
    'POST /players': async (request) => {
      const input = await readBody(request)
      return savePlayers((players) => [...players, newPlayer(input, players)])
    },
    'PATCH /players': async (request) => {
      const input = await readBody(request)
      return savePlayers((players) => withTier(input, players))
    },
  }

  return {
    name: 'radar',
    apply: (_, { command, isPreview }) => command === 'serve' && !isPreview,
    transformIndexHtml: () => [
      { tag: 'meta', attrs: { name: 'radar-token', content: token }, injectTo: 'head' },
    ],
    configureServer(server) {
      server.httpServer?.on('close', stop)
      process.on('exit', stop)
      server.middlewares.use('/__radar', async (request, response) => {
        const send = (code, body) => {
          response.statusCode = code
          response.setHeader('Content-Type', 'application/json')
          response.setHeader('Cache-Control', 'no-store')
          response.end(JSON.stringify(body))
        }
        const route = routes[`${request.method} ${request.url.split('?')[0]}`]
        if (!hasToken(request)) return send(403, { error: 'Reload the page and try again' })
        if (!route) return send(404, { error: 'Not found' })
        try {
          send(...(await route(request)))
        } catch (error) {
          if (error instanceof InputError) return send(400, { error: error.message })
          server.config.logger.error(`[radar] ${error.stack}`)
          send(500, { error: 'Could not save the change' })
        }
      })
    },
  }
}
