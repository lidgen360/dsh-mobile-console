/**
 * Warden client tests against a local stub: the token header, JSON pass-through,
 * warden's own error codes (409 harness-command-unknown), and the honest
 * unavailable result when nothing listens on the port.
 */
import assert from 'node:assert/strict'
import fs from 'node:fs'
import http from 'node:http'
import os from 'node:os'
import path from 'node:path'
import test from 'node:test'
import { callWarden, wardenStatus } from '../src/host/warden.js'
import { resolveOptions } from '../src/host/state.js'

function startStub() {
  const server = http.createServer((req, res) => {
    const url = new URL(req.url ?? '/', 'http://warden.invalid')
    const reply = (status, data) => {
      const body = JSON.stringify(data)
      res.writeHead(status, { 'content-type': 'application/json; charset=utf-8', 'content-length': Buffer.byteLength(body) })
      res.end(body)
    }
    if (req.headers['x-warden-token'] !== 'stub-token') {
      reply(401, { ok: false, error: 'unauthorized' })
      return
    }
    if (req.method === 'GET' && url.pathname === '/status') {
      reply(200, {
        ok: true,
        warden: { pid: 42, uptimeSeconds: 7, version: '0.1.0' },
        harness: { running: true, pid: 43, responsive: true, httpStatus: 200, url: 'http://127.0.0.1:3080', startedAt: '2026-11-13T03:00:00.000Z' },
        backups: { count: 1, lastFile: 'dsh-backup-1.tar.gz', lastAt: '2026-11-13T03:05:00.000Z' },
        scheduled: null,
        platform: 'darwin',
      })
      return
    }
    if (req.method === 'POST' && url.pathname === '/restart') {
      reply(409, { ok: false, error: 'harness-command-unknown' })
      return
    }
    if (req.method === 'POST' && url.pathname === '/backup') {
      reply(200, { ok: true, file: 'dsh-backup-2.tar.gz', bytes: 10, createdAt: '2026-11-13T03:10:00.000Z', pruned: [] })
      return
    }
    reply(404, { ok: false, error: 'not-found' })
  })
  return new Promise((resolve) => {
    server.listen(0, '127.0.0.1', () => {
      const address = server.address()
      resolve({ server, url: `http://127.0.0.1:${address.port}` })
    })
  })
}

function tempOptions(overrides) {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'dsh-mobile-console-warden-'))
  if (overrides.token !== null) fs.writeFileSync(path.join(dir, 'warden.token'), `${overrides.token ?? 'stub-token'}\n`, 'utf8')
  return {
    dir,
    options: resolveOptions({
      pairAccessDir: dir,
      wardenUrl: overrides.wardenUrl,
      wardenTokenFile: path.join(dir, 'warden.token'),
    }),
  }
}

test('warden status, actions and warden error codes go through the token header', async () => {
  const stub = await startStub()
  const { dir, options } = tempOptions({ wardenUrl: stub.url })
  try {
    const status = await wardenStatus(options)
    assert.equal(status.ok, true)
    assert.equal(status.data.harness.responsive, true)
    assert.equal(status.data.backups.lastFile, 'dsh-backup-1.tar.gz')

    const backup = await callWarden(options, 'POST', '/backup', {})
    assert.equal(backup.status, 200)
    assert.equal(backup.data.file, 'dsh-backup-2.tar.gz')

    const restart = await callWarden(options, 'POST', '/restart', {})
    assert.equal(restart.status, 409)
    assert.equal(restart.data.error, 'harness-command-unknown', "warden's own code is preserved")
  } finally {
    stub.server.close()
    fs.rmSync(dir, { recursive: true, force: true })
  }
})

test('a rejected token surfaces as warden-unavailable with a token hint', async () => {
  const stub = await startStub()
  const { dir, options } = tempOptions({ wardenUrl: stub.url, token: 'wrong-token' })
  try {
    const status = await wardenStatus(options)
    assert.equal(status.ok, false)
    assert.equal(status.error, 'warden-unavailable')
    assert.match(status.hint, /токен/i)
  } finally {
    stub.server.close()
    fs.rmSync(dir, { recursive: true, force: true })
  }
})

test('nothing listening answers warden-unavailable instead of throwing', async () => {
  const { dir, options } = tempOptions({ wardenUrl: 'http://127.0.0.1:1' })
  try {
    const status = await wardenStatus(options)
    assert.equal(status.ok, false)
    assert.equal(status.error, 'warden-unavailable')
    const call = await callWarden(options, 'POST', '/cancel', {})
    assert.equal(call.unavailable, true)
  } finally {
    fs.rmSync(dir, { recursive: true, force: true })
  }
})
