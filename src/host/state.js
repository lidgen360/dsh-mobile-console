/**
 * State reading for the DSH Mobile console host half.
 *
 * The console never writes the pairing state: `dsh-pair-access` owns
 * `devices.json`, `panel.key` and `panel-url`, warden owns its token and
 * backups. Everything here is read-only projection plus a constant-time
 * comparison for the owner panel key.
 */
import fs from 'node:fs'
import os from 'node:os'
import path from 'node:path'
import { createHash, timingSafeEqual } from 'node:crypto'

/**
 * Каталог состояния харнеса. На сервере DSH_HOME часто не `~/.dsh` (отдельный
 * диск, другой пользователь), поэтому дефолты обязаны идти за ним, а не
 * хардкодить домашний каталог: иначе консоль не находит ни ключ панели,
 * ни токен warden.
 */
export const DSH_HOME_DIR = (process.env.DSH_HOME ?? '').trim() !== ''
  ? (process.env.DSH_HOME).trim()
  : '~/.dsh'

/** Contract §5 defaults; a row config may override any of them. */
export const DEFAULTS = {
  pairAccessDir: `${DSH_HOME_DIR}/dsh-pair-access`,
  wardenUrl: 'http://127.0.0.1:3091',
  wardenTokenFile: `${DSH_HOME_DIR}/dsh-pair-access/warden.token`,
}

/** Expand a leading `~` and make the path absolute, like the shell would. */
export function expandHome(value) {
  const text = String(value ?? '').trim()
  if (text === '') return ''
  if (text === '~') return os.homedir()
  if (text.startsWith('~/')) return path.join(os.homedir(), text.slice(2))
  return path.resolve(text)
}

/**
 * Merge the row config over the contract defaults.
 * @param {object|undefined} config row config from the composed patch layers
 * @returns {{pairAccessDir: string, wardenUrl: string, wardenTokenFile: string}}
 */
export function resolveOptions(config) {
  const row = config && typeof config === 'object' ? config : {}
  const pairAccessDir = expandHome(row.pairAccessDir ?? DEFAULTS.pairAccessDir)
  // Порт warden мог быть занят и переназначен установщиком — уважаем warden.json.
  let wardenUrl = String(row.wardenUrl ?? DEFAULTS.wardenUrl)
  if (row.wardenUrl === undefined) {
    try {
      const parsed = JSON.parse(fs.readFileSync(path.join(pairAccessDir, 'warden.json'), 'utf8'))
      const port = Number(parsed?.port)
      if (Number.isInteger(port) && port > 0) wardenUrl = `http://127.0.0.1:${port}`
    } catch {
      /* файла нет — остаётся дефолтный порт */
    }
  }
  return {
    pairAccessDir,
    wardenUrl: wardenUrl.replace(/\/+$/, ''),
    wardenTokenFile: expandHome(row.wardenTokenFile ?? DEFAULTS.wardenTokenFile),
  }
}

/**
 * Read a UTF-8 text file; missing or unreadable files answer null instead of throwing.
 * @param {string} file absolute path
 * @returns {string|null}
 */
export function readTextFile(file) {
  try {
    return fs.readFileSync(file, 'utf8')
  } catch {
    return null
  }
}

/**
 * @param {string} file absolute path
 * @returns {string|null} trimmed file text, null when the file is missing or empty
 */
export function readTrimmedText(file) {
  const text = readTextFile(file)
  return text === null ? null : text.trim()
}

/** @param {string} file absolute path @returns {unknown} parsed JSON or null */
export function readJsonFile(file) {
  const text = readTextFile(file)
  if (text === null || text.trim() === '') return null
  try {
    return JSON.parse(text)
  } catch {
    return null
  }
}

/** @param {object} options resolved options */
export function panelKeyFile(options) {
  return path.join(options.pairAccessDir, 'panel.key')
}

/** @param {object} options resolved options */
export function panelUrlFile(options) {
  return path.join(options.pairAccessDir, 'panel-url')
}

/**
 * Constant-time comparison of a presented key with the owner panel key.
 * Both sides are hashed first, so the comparison never depends on the
 * presented length either.
 * @param {object} options resolved options
 * @param {string|null|undefined} presented candidate from the `key` query parameter
 * @returns {boolean}
 */
export function matchesPanelKey(options, presented) {
  if (typeof presented !== 'string' || presented === '') return false
  const expected = readTrimmedText(panelKeyFile(options))
  if (expected === null || expected === '') return false
  const presentedDigest = createHash('sha256').update(presented).digest()
  const expectedDigest = createHash('sha256').update(expected).digest()
  return timingSafeEqual(presentedDigest, expectedDigest)
}

/**
 * Project the pair-access registry into the console's device shape.
 * @param {object} options resolved options
 * @returns {Array<{id: string, name: string, scope: string, role: string, createdAt: string, allowFullAccess: boolean}>}
 */
export function listDevices(options) {
  const parsed = readJsonFile(path.join(options.pairAccessDir, 'devices.json'))
  if (!Array.isArray(parsed)) return []
  const devices = []
  for (const raw of parsed) {
    if (typeof raw?.id !== 'string' || raw.id === '') continue
    devices.push({
      id: raw.id,
      name: typeof raw.name === 'string' && raw.name !== '' ? raw.name : 'device',
      scope: typeof raw.scope === 'string' ? raw.scope : 'read',
      role: typeof raw.role === 'string' ? raw.role : 'member',
      createdAt: typeof raw.createdAt === 'string' ? raw.createdAt : '',
      allowFullAccess: raw.allowFullAccess === true,
    })
  }
  return devices
}

/**
 * @param {object} options resolved options
 * @param {string} id device id
 * @returns {object|undefined} projected device
 */
export function findDevice(options, id) {
  return listDevices(options).find(device => device.id === id)
}

/**
 * Role of a paired device, read from the registry by the principal's device id.
 * A revoked or unknown device keeps read access but no actions, so the fallback
 * is the least privileged role.
 * @param {object} options resolved options
 * @param {string|undefined} deviceId principal device id
 * @returns {string} one of main, member, viewer
 */
export function roleOfDevice(options, deviceId) {
  if (typeof deviceId !== 'string' || deviceId === '') return 'viewer'
  const device = findDevice(options, deviceId)
  return device?.role ?? 'viewer'
}

/**
 * Panel URL printed by pair-access (the LAN link with the owner key). Falls
 * back to the same-origin panel, where the owner browser cookie already
 * authorizes the panel, so no secret leaves the host.
 * @param {object} options resolved options
 * @param {() => string} origin resolves this listener's origin
 * @returns {string|null}
 */
export function panelUrl(options, origin) {
  const printed = readTrimmedText(panelUrlFile(options))
  if (printed !== null && printed !== '') return printed
  try {
    return `${origin()}/dsh-pair/panel`
  } catch {
    return null
  }
}

/**
 * Loopback origin for pair-access actions.
 *
 * The contract asks for `http://127.0.0.1:<port>`; a listener bound to one
 * concrete interface may not answer on loopback, so callers retry the
 * advertised origin when the loopback fetch fails.
 * @param {{port?: number, getOrigin?: () => string}} webServer live web server
 * @returns {{loopback: string|null, advertised: string|null}}
 */
export function actionOrigins(webServer) {
  const advertised = typeof webServer?.getOrigin === 'function'
    ? (() => { try { return webServer.getOrigin() } catch { return null } })()
    : null
  const port = typeof webServer?.port === 'number' && webServer.port > 0 ? webServer.port : null
  return {
    loopback: port === null ? null : `http://127.0.0.1:${port}`,
    advertised,
  }
}

/** @returns {{version: string|null, uptimeSeconds: number, pid: number}} */
export function harnessInfo() {
  return {
    version: harnessVersion(),
    uptimeSeconds: Math.round(process.uptime()),
    pid: process.pid,
  }
}

/** Best-effort Harness version without importing a package that may be bundled. */
function harnessVersion() {
  for (const name of ['DSH_VERSION', 'npm_package_version']) {
    const value = process.env[name]
    if (typeof value === 'string' && value.trim() !== '') return value.trim()
  }
  // A source checkout sets DSH_VERSION only sometimes; walk up from the process
  // working directory to the nearest package.json that is the Harness itself.
  let directory = process.cwd()
  for (let depth = 0; depth < 6; depth += 1) {
    const manifest = readJsonFile(path.join(directory, 'package.json'))
    if (manifest && typeof manifest.version === 'string') {
      const looksLikeHarness = Array.isArray(manifest.workspaces)
        || String(manifest.name ?? '').startsWith('@deepseek-ai/dsh')
      if (looksLikeHarness) return manifest.version
    }
    const parent = path.dirname(directory)
    if (parent === directory) break
    directory = parent
  }
  return null
}
