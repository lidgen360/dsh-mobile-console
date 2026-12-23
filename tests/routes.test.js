/**
 * Route-level tests against a fake web server and a fake response: owner by
 * panel key, paired-device roles, the permission matrix, and the honest
 * warden-unavailable path. No real HTTP listener and no real pair-access state
 * is touched (all paths point at a temporary directory).
 */
import assert from 'node:assert/strict'
import fs from 'node:fs'
import os from 'node:os'
import path from 'node:path'
import test from 'node:test'
import { BASE, registerRoutes } from '../src/host/routes.js'
import { resolveOptions } from '../src/host/state.js'

/** @returns {object} minimal IncomingMessage stand-in */
function fakeRequest(method, url, headers = {}) {
  return {
    method,
    url,
    headers,
    on() {},
  }
}

/** @returns {object} minimal ServerResponse stand-in */
function fakeResponse() {
  const state = { status: 0, headers: {}, body: '' }
  return {
    state,
    headersSent: false,
    writeHead(status, headers) {
      state.status = status
      Object.assign(state.headers, headers ?? {})
      this.headersSent = true
    },
    setHeader(name, value) {
      state.headers[String(name).toLowerCase()] = value
    },
    end(body) {
      state.body = body === undefined ? '' : String(body)
    },
  }
}

function json(response) {
  return JSON.parse(response.state.body)
}

/** Register the console against a fake web server carrying one temp state dir. */
function harness({ devices = [], panelKey = 'test-panel-key', principals = {}, connectionViaGet = false } = {}) {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'dsh-mobile-console-routes-'))
  if (devices.length > 0) fs.writeFileSync(path.join(dir, 'devices.json'), JSON.stringify(devices), 'utf8')
  if (panelKey !== null) fs.writeFileSync(path.join(dir, 'panel.key'), panelKey, 'utf8')
  const options = resolveOptions({ pairAccessDir: dir, wardenTokenFile: path.join(dir, 'missing.token') })
  let route = null
  const connection = {
    admit(req) {
      const principal = principals[req.headers['x-test-principal']]
      return principal === undefined ? { rejection: 401 } : { peer: { principal } }
    },
  }
  const webCtx = {
    webServer: {
      register(candidate) {
        route = candidate
        return () => {}
      },
      getOrigin: () => 'http://127.0.0.1:3080',
      port: 1,
    },
  }
  // A context composed without the nested `connection` inject still resolves the
  // service through `get`, which the route handler treats as the fallback.
  if (connectionViaGet) {
    webCtx.get = (name) => (name === 'connection' ? connection : undefined)
  } else {
    webCtx.connection = connection
  }
  registerRoutes(webCtx, options)
  assert.ok(route !== null, 'prefix route registered')
  assert.equal(route.kind, 'prefix')
  assert.equal(route.path, BASE)

  async function call(method, subPath, { key, headers = {}, body } = {}) {
    const suffix = key === undefined ? '' : `?key=${encodeURIComponent(key)}`
    const response = fakeResponse()
    const request = fakeRequest(method, `${BASE}${subPath}${suffix}`, headers)
    if (body !== undefined) {
      const chunk = Buffer.from(JSON.stringify(body), 'utf8')
      request.on = (event, listener) => {
        if (event === 'data') listener(chunk)
        if (event === 'end') listener()
        if (event === 'error') { /* never called */ }
        return request
      }
    }
    await route.handler(request, response)
    return response
  }

  return {
    dir,
    options,
    call,
    cleanup() {
      fs.rmSync(dir, { recursive: true, force: true })
    },
  }
}

test('owner by panel key reads /status with warden honestly unavailable', async () => {
  const context = harness()
  try {
    const response = await context.call('GET', '/status', { key: 'test-panel-key' })
    assert.equal(response.state.status, 200)
    assert.equal(response.state.headers['cache-control'], 'no-store')
    const data = json(response)
    assert.equal(data.ok, true)
    assert.equal(data.you.kind, 'owner')
    assert.equal(data.you.role, 'owner')
    assert.deepEqual(data.you.actions, { restart: true, backup: true, server: true, devices: true })
    assert.equal(data.warden.ok, false)
    assert.equal(data.warden.error, 'warden-unavailable')
    assert.equal(data.devices.count, 0)
    assert.equal(typeof data.harness.pid, 'number')
  } finally {
    context.cleanup()
  }
})

/** A paired device as it appears in the registry and as an admitted principal. */
const DEVICE = { id: 'd1', name: 'Pixel', scope: 'folders', role: 'member', createdAt: '2026-12-04T00:00:00.000Z' }

test('the owner panel link goes to the owner only', async () => {
  const context = harness({
    devices: [DEVICE],
    principals: { phone: { kind: 'paired-device', deviceId: 'd1' } },
  })
  try {
    const asOwner = await context.call('GET', '/devices', { key: 'test-panel-key' })
    assert.equal(asOwner.state.status, 200)
    assert.equal(typeof json(asOwner).panelUrl, 'string')
    assert.ok(json(asOwner).panelUrl.includes('/dsh-pair/panel'))

    // A paired phone must not receive the keyed panel link: with it the device
    // could mint a full-scope code, grant itself full access and disable 2FA.
    const asPhone = await context.call('GET', '/devices', { headers: { 'x-test-principal': 'phone' } })
    assert.equal(asPhone.state.status, 200)
    assert.equal(json(asPhone).panelUrl, null)
    assert.equal(json(asPhone).you.kind, 'paired-device')

    const phoneStatus = await context.call('GET', '/status', { headers: { 'x-test-principal': 'phone' } })
    assert.equal(json(phoneStatus).pairing.panelUrl, null)

    const ownerStatus = await context.call('GET', '/status', { key: 'test-panel-key' })
    assert.equal(typeof json(ownerStatus).pairing.panelUrl, 'string')
  } finally {
    context.cleanup()
  }
})

test('the browser peer is admitted through connection even when only ctx.get has it', async () => {
  const context = harness({
    connectionViaGet: true,
    principals: { owner: { kind: 'owner' } },
  })
  try {
    const response = await context.call('GET', '/status', { headers: { 'x-test-principal': 'owner' } })
    assert.equal(response.state.status, 200)
    assert.equal(json(response).you.kind, 'owner')
  } finally {
    context.cleanup()
  }
})

test('anonymous and wrong-key calls are forbidden', async () => {
  const context = harness()
  try {
    const anonymous = await context.call('GET', '/status')
    assert.equal(anonymous.state.status, 403)
    assert.equal(json(anonymous).error, 'forbidden')

    const wrongKey = await context.call('GET', '/status', { key: 'not-the-key' })
    assert.equal(wrongKey.state.status, 403)
  } finally {
    context.cleanup()
  }
})

test('member device reads, restarts and backs up, but cannot manage the server or devices', async () => {
  const devices = [{ id: 'dev-1', name: 'Pixel', scope: 'folders', role: 'member', createdAt: '2026-11-12T20:06:24.210Z' }]
  const context = harness({ devices, principals: { member: { kind: 'paired-device', deviceId: 'dev-1' } } })
  try {
    const headers = { 'x-test-principal': 'member' }
    const status = await context.call('GET', '/status', { headers })
    assert.equal(status.state.status, 200)
    const data = json(status)
    assert.equal(data.you.kind, 'paired-device')
    assert.equal(data.you.role, 'member')
    assert.deepEqual(data.you.actions, { restart: true, backup: true, server: false, devices: false })
    assert.equal(data.devices.count, 1)

    // Allowed by role, then honestly blocked by the missing warden.
    const restart = await context.call('POST', '/harness/restart', { headers })
    assert.equal(restart.state.status, 503)
    assert.equal(json(restart).error, 'warden-unavailable')

    // Narrower actions explain the missing role instead of a silent 403.
    const reboot = await context.call('POST', '/server/reboot', { headers: { ...headers, 'content-type': 'application/json' }, body: { confirm: true } })
    assert.equal(reboot.state.status, 403)
    assert.equal(json(reboot).needed, 'main')

    const revoke = await context.call('POST', '/devices/dev-1/revoke', { headers })
    assert.equal(revoke.state.status, 403)
    assert.equal(json(revoke).needed, 'main')
  } finally {
    context.cleanup()
  }
})

test('viewer device cannot even create a backup', async () => {
  const devices = [{ id: 'dev-2', role: 'viewer' }]
  const context = harness({ devices, principals: { viewer: { kind: 'paired-device', deviceId: 'dev-2' } } })
  try {
    const headers = { 'x-test-principal': 'viewer' }
    const status = await context.call('GET', '/status', { headers })
    assert.equal(json(status).you.role, 'viewer')
    const backup = await context.call('POST', '/backups', { headers })
    assert.equal(backup.state.status, 403)
    assert.equal(json(backup).needed, 'main')
  } finally {
    context.cleanup()
  }
})

test('method, confirmation and body validation stay explicit', async () => {
  const context = harness()
  try {
    const wrongMethod = await context.call('POST', '/status', { key: 'test-panel-key' })
    assert.equal(wrongMethod.state.status, 405)
    assert.equal(wrongMethod.state.headers.allow, 'GET')

    const noConfirm = await context.call('POST', '/server/reboot', {
      key: 'test-panel-key',
      headers: { 'content-type': 'application/json' },
      body: {},
    })
    assert.equal(noConfirm.state.status, 400)
    assert.equal(json(noConfirm).error, 'confirm-required')

    const badAllow = await context.call('POST', '/devices/dev-1/full-access', {
      key: 'test-panel-key',
      headers: { 'content-type': 'application/json' },
      body: { allow: 'yes' },
    })
    assert.equal(badAllow.state.status, 400)
    assert.equal(json(badAllow).error, 'allow-required')

    const unknown = await context.call('GET', '/unknown', { key: 'test-panel-key' })
    assert.equal(unknown.state.status, 404)
    assert.equal(json(unknown).error, 'not-found')
  } finally {
    context.cleanup()
  }
})

test('the whale mark is public and served as SVG', async () => {
  const context = harness()
  try {
    const response = await context.call('GET', '/brand/whale.svg')
    assert.equal(response.state.status, 200)
    assert.match(String(response.state.headers['content-type']), /image\/svg\+xml/)
    assert.ok(response.state.body.length > 100)
  } finally {
    context.cleanup()
  }
})
