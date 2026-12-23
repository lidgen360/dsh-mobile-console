/**
 * HTTP API of the DSH Mobile console (contract §5).
 *
 * Authorization is decided once per request: the owner (browser peer or the
 * owner panel key) is unrestricted; a paired device may always read, and may
 * act only within its role. A refusal names the required role so the menu can
 * disable the control instead of failing silently.
 *
 * Device actions are forwarded to `dsh-pair-access` over loopback with the owner
 * panel key, exactly as the panel itself does; server actions, backups and the
 * restart go to warden. Neither service being down is turned into a fake
 * success: the menu receives `warden-unavailable` or a pair-access error.
 */
import fs from 'node:fs'
import { fileURLToPath } from 'node:url'
import { callWarden, wardenStatus, WARDEN_UNAVAILABLE_HINT } from './warden.js'
import {
  actionOrigins, findDevice, harnessInfo, listDevices, matchesPanelKey, panelKeyFile,
  panelUrl, readTrimmedText, roleOfDevice,
} from './state.js'

/** Route prefix owned by this bundle. */
export const BASE = '/dsh-mobile-console'

/** Product mark served for the block and the menu header. */
const WHALE_FILE = fileURLToPath(new URL('../../assets/whale.svg', import.meta.url))

/** Request bodies here are tiny (an id and a boolean); anything bigger is noise. */
const MAX_BODY_BYTES = 64_000

/** @param {object} webCtx context carrying webServer @param {object} options resolved options */
export function registerRoutes(webCtx, options) {
  return webCtx.webServer.register({
    kind: 'prefix',
    path: BASE,
    // The console authenticates callers itself: by the owner's browser peer,
    // a paired-device credential, or the owner panel key in the query.
    auth: 'anonymous',
    handler: (req, res, peer) => {
      handle(req, res, webCtx, options, peer).catch((error) => {
        process.stderr.write(`\n[dsh-mobile-console] ${error?.message ?? String(error)}\n`)
        if (!res.headersSent) sendJson(res, 500, { ok: false, error: 'internal' })
        else res.end()
      })
    },
  })
}

/**
 * @param {object} req IncomingMessage
 * @param {object} res ServerResponse
 * @param {object} webCtx context carrying webServer and connection
 * @param {object} options resolved options
 * @param {object} [peer] the Peer the WebServer admitted for this request (0.3.0+)
 */
async function handle(req, res, webCtx, options, peer) {
  const url = new URL(req.url ?? '/', 'http://console.invalid')
  const pathname = url.pathname

  if (pathname === `${BASE}/brand/whale.svg`) {
    sendWhale(req, res)
    return
  }
  if (pathname !== BASE && !pathname.startsWith(`${BASE}/`)) {
    sendJson(res, 404, { ok: false, error: 'not-found' })
    return
  }

  const principal = principalOf(webCtx, options, req, url, peer)
  const caps = capabilities(principal)
  const sub = pathname.slice(BASE.length) || '/'

  if (sub === '/' || sub === '') {
    sendJson(res, 404, { ok: false, error: 'not-found', hint: `API: ${BASE}/status` })
    return
  }
  if (!caps.read) {
    sendJson(res, 403, { ok: false, error: 'forbidden', hint: 'Нет доступа: откройте консоль из харнеса или по ключу панели владельца.' })
    return
  }

  if (sub === '/status') {
    if (req.method !== 'GET') return methodNotAllowed(res, 'GET')
    await statusRoute(res, webCtx, options, principal, caps)
    return
  }

  if (sub === '/devices') {
    if (req.method !== 'GET') return methodNotAllowed(res, 'GET')
    sendJson(res, 200, {
      ok: true,
      devices: listDevices(options),
      // The printed panel link carries the owner key. A paired device must never
      // receive it: with the key the device could mint a scope=full code, grant
      // itself full access, disable 2FA and revoke other devices, i.e. escalate
      // from "phone with scoped chats" to owner. Owner browsers still get it.
      panelUrl: ownerOnlyPanelUrl(principal, webCtx, options),
      you: youOf(principal, caps),
    })
    return
  }

  const deviceMatch = /^\/devices\/([^/]+)\/(revoke|full-access)$/.exec(sub)
  if (deviceMatch !== null) {
    const action = deviceMatch[2]
    if (req.method !== 'POST') return methodNotAllowed(res, 'POST')
    if (!caps.devices) {
      sendJson(res, 403, {
        ok: false,
        error: 'forbidden',
        needed: 'main',
        hint: 'Отзыв устройства и полный доступ доступны владельцу или роли main.',
      })
      return
    }
    let id
    try {
      id = decodeURIComponent(deviceMatch[1])
    } catch {
      sendJson(res, 400, { ok: false, error: 'bad-device-id' })
      return
    }
    if (action === 'revoke') await revokeRoute(res, webCtx, options, id)
    else await fullAccessRoute(res, webCtx, options, id, req)
    return
  }

  if (sub === '/backups') {
    if (req.method === 'GET') {
      sendWardenResult(res, await callWarden(options, 'GET', '/backups'))
      return
    }
    if (req.method === 'POST') {
      if (!caps.backup) return forbiddenAction(res, 'main')
      // Профиль бэкапа приходит из меню: «я» (память помощника) или рабочие папки.
      const body = await readJson(req).catch(() => ({}))
      const profile = body && typeof body.profile === 'string' ? body.profile : 'agent'
      sendWardenResult(res, await callWarden(options, 'POST', '/backup', {
        profile,
        git: body && body.git === true,
      }))
      return
    }
    return methodNotAllowed(res, 'GET, POST')
  }

  if (sub === '/harness/restart') {
    if (req.method !== 'POST') return methodNotAllowed(res, 'POST')
    if (!caps.restart) return forbiddenAction(res, 'main')
    sendWardenResult(res, await callWarden(options, 'POST', '/restart', {}))
    return
  }

  if (sub === '/server/reboot' || sub === '/server/shutdown') {
    if (req.method !== 'POST') return methodNotAllowed(res, 'POST')
    if (!caps.server) return forbiddenAction(res, 'main')
    const body = await readJson(req).catch(() => ({}))
    if (body?.confirm !== true) {
      sendJson(res, 400, { ok: false, error: 'confirm-required', hint: 'Серверное действие требует подтверждения.' })
      return
    }
    const payload = { confirm: true }
    const delay = Number(body.delaySeconds)
    if (Number.isFinite(delay) && delay > 0) payload.delaySeconds = Math.round(delay)
    const wardenPath = sub === '/server/reboot' ? '/reboot' : '/shutdown'
    sendWardenResult(res, await callWarden(options, 'POST', wardenPath, payload))
    return
  }

  if (sub === '/server/cancel') {
    if (req.method !== 'POST') return methodNotAllowed(res, 'POST')
    if (!caps.server) return forbiddenAction(res, 'main')
    sendWardenResult(res, await callWarden(options, 'POST', '/cancel', {}))
    return
  }

  sendJson(res, 404, { ok: false, error: 'not-found' })
}

/**
 * `/status`: harness facts, warden projection, device count, last backup and the
 * caller's own capabilities. Warden being down is a value here, not an error:
 * the other facts still answer.
 */
async function statusRoute(res, webCtx, options, principal, caps) {
  const devices = listDevices(options)
  const warden = await wardenStatus(options)
  const backup = warden.ok
    ? {
        lastFile: typeof warden.data?.backups?.lastFile === 'string' ? warden.data.backups.lastFile : null,
        lastAt: typeof warden.data?.backups?.lastAt === 'string' ? warden.data.backups.lastAt : null,
      }
    : { lastFile: null, lastAt: null }
  sendJson(res, 200, {
    ok: true,
    harness: harnessInfo(),
    warden: warden.ok
      ? { ok: true, ...warden.data }
      : { ok: false, error: warden.error, hint: warden.hint },
    devices: { count: devices.length },
    backup,
    pairing: { panelUrl: ownerOnlyPanelUrl(principal, webCtx, options) },
    you: youOf(principal, caps),
  })
}

/** POST `/devices/:id/revoke` — forwarded to pair-access over loopback. */
async function revokeRoute(res, webCtx, options, id) {
  const result = await pairAccessCall(webCtx, options, 'POST', '/dsh-pair/revoke', { id })
  if (result.keyMissing === true) {
    sendJson(res, 502, {
      ok: false,
      error: 'panel-key-unavailable',
      hint: 'Ключ панели владельца не найден — отзовите устройство в панели /dsh-pair/panel.',
    })
    return
  }
  if (result.unavailable === true) {
    sendJson(res, 502, { ok: false, error: 'pair-access-unavailable', hint: result.hint })
    return
  }
  if (!result.ok) {
    sendJson(res, 502, {
      ok: false,
      error: 'pair-access-error',
      hint: `pair-access ответил HTTP ${result.status}.`,
    })
    return
  }
  sendJson(res, 200, { ok: true, revoked: result.data?.ok === true })
}

/**
 * POST `/devices/:id/full-access` — forwarded to the pair-access endpoint that
 * owns per-device full access (contract §6.3). Until that endpoint exists the
 * answer is an honest 502, never a local registry edit.
 */
async function fullAccessRoute(res, webCtx, options, id, req) {
  const body = await readJson(req).catch(() => ({}))
  if (typeof body?.allow !== 'boolean') {
    sendJson(res, 400, { ok: false, error: 'allow-required', hint: 'Ожидается тело {allow: boolean}.' })
    return
  }
  const result = await pairAccessCall(webCtx, options, 'POST', '/dsh-pair/device', {
    id,
    allowFullAccess: body.allow,
  })
  if (result.keyMissing === true) {
    sendJson(res, 502, {
      ok: false,
      error: 'panel-key-unavailable',
      hint: 'Ключ панели владельца не найден — переключите доступ в панели /dsh-pair/panel.',
    })
    return
  }
  if (result.unavailable === true) {
    sendJson(res, 502, { ok: false, error: 'pair-access-unavailable', hint: result.hint })
    return
  }
  if (result.status === 404 || result.status === 405 || result.status === 501) {
    sendJson(res, 502, {
      ok: false,
      error: 'pair-access-endpoint-missing',
      hint: 'pair-access пока не поддерживает /dsh-pair/device — тумблер полного доступа появится '
        + 'после обновления плагина; до тех пор меняйте доступ в панели владельца.',
    })
    return
  }
  if (!result.ok) {
    sendJson(res, 502, {
      ok: false,
      error: 'pair-access-error',
      hint: `pair-access ответил HTTP ${result.status}.`,
    })
    return
  }
  sendJson(res, 200, { ok: true, device: findDevice(options, id) ?? result.data?.device ?? null })
}

/**
 * Forward one action to pair-access on the loopback listener with the owner
 * panel key. The listener may be bound to a concrete interface instead of
 * loopback, so the advertised origin is the fallback.
 * @returns {Promise<{ok: boolean, status: number, data: unknown} | {unavailable: true, hint: string} | {keyMissing: true}>}
 */
async function pairAccessCall(webCtx, options, method, subPath, body) {
  const key = readTrimmedText(panelKeyFile(options))
  if (key === null || key === '') return { keyMissing: true }
  const origins = actionOrigins(webCtx.webServer)
  const candidates = []
  if (origins.loopback !== null) candidates.push(origins.loopback)
  if (origins.advertised !== null && origins.advertised !== origins.loopback) candidates.push(origins.advertised)
  if (candidates.length === 0) {
    return { unavailable: true, hint: 'Не удалось определить адрес харнеса для loopback-запроса к pair-access.' }
  }
  const query = `?key=${encodeURIComponent(key)}`
  let lastError = null
  for (const origin of candidates) {
    try {
      const response = await fetch(`${origin}${subPath}${query}`, {
        method,
        headers: { 'content-type': 'application/json' },
        body: body === undefined ? undefined : JSON.stringify(body),
        signal: AbortSignal.timeout(5000),
      })
      const text = await response.text()
      let data = null
      if (text.trim() !== '') {
        try {
          data = JSON.parse(text)
        } catch {
          data = { raw: text.slice(0, 300) }
        }
      }
      return { ok: response.ok, status: response.status, data }
    } catch (error) {
      lastError = error
    }
  }
  return {
    unavailable: true,
    hint: `pair-access недоступен по loopback: ${lastError?.message ?? 'нет ответа'}.`,
  }
}

/** Map a warden call onto a console response, keeping warden's own error codes. */
function sendWardenResult(res, result) {
  if (result.unavailable === true) {
    sendJson(res, 503, {
      ok: false,
      error: 'warden-unavailable',
      hint: result.hint ?? WARDEN_UNAVAILABLE_HINT,
    })
    return
  }
  if (!result.ok) {
    const data = result.data && typeof result.data === 'object' ? result.data : {}
    const status = result.status === 401 || result.status === 403 ? 503 : result.status
    const hint = typeof data.hint === 'string'
      ? data.hint
      : status === 503
        ? 'Warden отклонил токен — проверьте warden.token и перезапустите warden.'
        : `Warden ответил HTTP ${result.status}.`
    sendJson(res, status, { ok: false, ...data, error: typeof data.error === 'string' ? data.error : 'warden-error', hint })
    return
  }
  sendJson(res, 200, result.data && typeof result.data === 'object' ? result.data : { ok: true })
}

/**
 * Who is calling: the owner by browser peer or panel key, a paired device by its
 * admitted principal, or nobody.
 */
function principalOf(webCtx, options, req, url, admittedPeer) {
  if (matchesPanelKey(options, url.searchParams.get('key'))) return { kind: 'owner', via: 'panel-key' }
  try {
    // 0.3.0+: the WebServer admits the route and passes the Peer as the last
    // handler argument. Prefer it; re-admitting the raw request is the fallback
    // for 0.2.x, where handlers receive no Peer.
    const passed = admittedPeer ?? undefined
    // The nested `ctx.inject(['webServer', 'connection'], …)` puts `connection`
    // on the route context; `get` is the fallback for a context composed before
    // that inject face existed.
    const connection = webCtx.connection
      ?? (typeof webCtx.get === 'function' ? webCtx.get('connection') : undefined)
    // 0.3.0 splits credential verification into `connection.authentication`;
    // reading it through the `connection` proxy without injecting it throws,
    // so look it up with ctx.get(). 0.2.x falls back to connection.admit().
    const authentication = typeof webCtx.get === 'function' ? webCtx.get('connection.authentication', false) : undefined
    const admission = passed !== undefined
      ? undefined
      : authentication !== undefined && typeof authentication.authenticate === 'function'
        ? authentication.authenticate(req)
        : typeof connection?.admit === 'function' ? connection.admit(req) : undefined
    const peer = passed ?? (admission && 'peer' in admission ? admission.peer : undefined)
    const principal = peer?.principal
    if (principal?.kind === 'owner') return { kind: 'owner', via: 'browser' }
    if (principal?.kind === 'paired-device') {
      return {
        kind: 'paired-device',
        deviceId: principal.deviceId,
        role: roleOfDevice(options, principal.deviceId),
        via: 'device',
      }
    }
  } catch {
    // An absent Connection service means an unauthenticated caller, not a crash.
  }
  return { kind: 'anonymous' }
}

/**
 * Owner panel link for the popover — owner only.
 *
 * The link is the pair-access panel URL with the panel key in the query, so it
 * authorizes everything: pairing new devices (any scope), the full-access
 * switch, 2FA, revoking devices. A paired device is a *delegated* principal and
 * must not be able to escalate to owner, so it gets no link at all.
 *
 * @param {{kind?: string}} principal caller resolved by {@link principalOf}
 * @param {object} webCtx live route context with the web server
 * @param {object} options resolved console options
 * @returns {string|null} link for the owner, null for every device
 */
function ownerOnlyPanelUrl(principal, webCtx, options) {
  if (principal?.kind !== 'owner') return null
  return panelUrl(options, () => webCtx.webServer.getOrigin())
}

/** @returns {{read: boolean, restart: boolean, backup: boolean, server: boolean, devices: boolean, role: string}} */
function capabilities(principal) {
  const isOwner = principal.kind === 'owner'
  const role = isOwner ? 'owner' : principal.role
  return {
    read: principal.kind !== 'anonymous',
    // Restarting the harness and creating a backup are allowed for owner phones
    // (role main) and for member devices: the owner's own phone pairs as member.
    restart: isOwner || role === 'main' || role === 'member',
    backup: isOwner || role === 'main' || role === 'member',
    // Server power, device revocation and the full-access switch stay narrower.
    server: isOwner || role === 'main',
    devices: isOwner || role === 'main',
    role: role ?? 'viewer',
  }
}

/** @param {object} principal @param {object} caps */
function youOf(principal, caps) {
  return {
    kind: principal.kind,
    role: caps.role,
    actions: {
      restart: caps.restart,
      backup: caps.backup,
      server: caps.server,
      devices: caps.devices,
    },
  }
}

/** @param {object} res @param {'main'} needed */
function forbiddenAction(res, needed) {
  sendJson(res, 403, {
    ok: false,
    error: 'forbidden',
    needed,
    hint: 'Это действие доступно владельцу или роли main.',
  })
}

/** @param {object} res @param {string} allow */
function methodNotAllowed(res, allow) {
  res.setHeader('allow', allow)
  sendJson(res, 405, { ok: false, error: 'method-not-allowed', hint: `Разрешено: ${allow}.` })
}

/** @param {object} res @param {number} status @param {unknown} data */
function sendJson(res, status, data) {
  const body = JSON.stringify(data)
  res.writeHead(status, {
    'content-type': 'application/json; charset=utf-8',
    'cache-control': 'no-store',
    'content-length': Buffer.byteLength(body),
  })
  res.end(body)
}

/** Serve the whale mark; a missing asset is a plain 404, never a crash. */
function sendWhale(req, res) {
  if (req.method !== 'GET' && req.method !== 'HEAD') {
    methodNotAllowed(res, 'GET, HEAD')
    return
  }
  try {
    const bytes = fs.readFileSync(WHALE_FILE)
    res.writeHead(200, {
      'content-type': 'image/svg+xml; charset=utf-8',
      'cache-control': 'no-store',
      'content-length': bytes.length,
    })
    if (req.method === 'HEAD') res.end()
    else res.end(bytes)
  } catch {
    sendJson(res, 404, { ok: false, error: 'asset-missing' })
  }
}

/**
 * Read a JSON request body, accepting an empty body and a form-encoded body too
 * (a browser fetch always sends JSON here, but curl users may not).
 * @param {object} req IncomingMessage
 * @returns {Promise<object>}
 */
function readJson(req) {
  return new Promise((resolve, reject) => {
    const chunks = []
    let size = 0
    req.on('data', (chunk) => {
      size += chunk.length
      if (size > MAX_BODY_BYTES) {
        reject(new Error('body too large'))
        req.destroy()
        return
      }
      chunks.push(chunk)
    })
    req.on('end', () => {
      const raw = Buffer.concat(chunks).toString('utf8').trim()
      if (raw === '') {
        resolve({})
        return
      }
      try {
        const parsed = JSON.parse(raw)
        resolve(parsed && typeof parsed === 'object' ? parsed : {})
      } catch {
        reject(new Error('body is not JSON'))
      }
    })
    req.on('error', reject)
  })
}
