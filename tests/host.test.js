/**
 * Host-half unit tests: the read-only projections and the honest
 * warden-unavailable path. Everything runs against temporary directories, so
 * the real `~/.dsh/dsh-pair-access` is never touched.
 */
import assert from 'node:assert/strict'
import fs from 'node:fs'
import os from 'node:os'
import path from 'node:path'
import test from 'node:test'
import {
  actionOrigins, expandHome, findDevice, listDevices, matchesPanelKey, panelUrl,
  resolveOptions, roleOfDevice,
} from '../src/host/state.js'
import { callWarden, wardenStatus } from '../src/host/warden.js'

/** One temporary pair-access state directory per test. */
function stateDir() {
  return fs.mkdtempSync(path.join(os.tmpdir(), 'dsh-mobile-console-test-'))
}

function writeJson(file, value) {
  fs.writeFileSync(file, JSON.stringify(value), 'utf8')
}

test('expandHome expands a leading tilde only', () => {
  assert.equal(expandHome('~'), os.homedir())
  assert.equal(expandHome('~/.dsh/x'), path.join(os.homedir(), '.dsh', 'x'))
  assert.equal(expandHome('/tmp/x'), '/tmp/x')
  assert.equal(expandHome(''), '')
})

test('resolveOptions applies the contract defaults and row overrides', () => {
  const defaults = resolveOptions(undefined)
  assert.equal(defaults.pairAccessDir, path.join(os.homedir(), '.dsh', 'dsh-pair-access'))
  assert.equal(defaults.wardenUrl, 'http://127.0.0.1:3091')
  assert.equal(defaults.wardenTokenFile, path.join(os.homedir(), '.dsh', 'dsh-pair-access', 'warden.token'))

  const custom = resolveOptions({
    pairAccessDir: '/tmp/pair/',
    wardenUrl: 'http://127.0.0.1:3999/',
    wardenTokenFile: '/tmp/pair/token',
  })
  assert.equal(custom.pairAccessDir, '/tmp/pair')
  assert.equal(custom.wardenUrl, 'http://127.0.0.1:3999')
  assert.equal(custom.wardenTokenFile, '/tmp/pair/token')
})

test('matchesPanelKey accepts only the stored key', () => {
  const dir = stateDir()
  try {
    const options = resolveOptions({ pairAccessDir: dir })
    assert.equal(matchesPanelKey(options, 'anything'), false, 'no key file yet')
    fs.writeFileSync(path.join(dir, 'panel.key'), 'secret-key-value\n')
    assert.equal(matchesPanelKey(options, 'secret-key-value'), true)
    assert.equal(matchesPanelKey(options, 'secret-key-valu'), false)
    assert.equal(matchesPanelKey(options, 'secret-key-value '), false, 'no trimming of presented key')
    assert.equal(matchesPanelKey(options, ''), false)
    assert.equal(matchesPanelKey(options, undefined), false)
  } finally {
    fs.rmSync(dir, { recursive: true, force: true })
  }
})

test('listDevices projects the registry and survives garbage', () => {
  const dir = stateDir()
  try {
    const options = resolveOptions({ pairAccessDir: dir })
    assert.deepEqual(listDevices(options), [], 'missing registry is empty')

    writeJson(path.join(dir, 'devices.json'), [
      { id: 'a', name: 'Pixel', scope: 'folders', role: 'main', createdAt: '2026-11-12T20:06:24.210Z', allowFullAccess: true },
      { id: 'b', scope: 'full' },
      { name: 'no id' },
      'garbage',
    ])
    const devices = listDevices(options)
    assert.equal(devices.length, 2)
    assert.deepEqual(devices[0], {
      id: 'a',
      name: 'Pixel',
      scope: 'folders',
      role: 'main',
      createdAt: '2026-11-12T20:06:24.210Z',
      allowFullAccess: true,
    })
    assert.equal(devices[1].name, 'device')
    assert.equal(devices[1].role, 'member')
    assert.equal(devices[1].allowFullAccess, false)
    assert.equal(findDevice(options, 'a')?.name, 'Pixel')
    assert.equal(findDevice(options, 'zzz'), undefined)

    writeJson(path.join(dir, 'devices.json'), { not: 'an array' })
    assert.deepEqual(listDevices(options), [])
  } finally {
    fs.rmSync(dir, { recursive: true, force: true })
  }
})

test('roleOfDevice falls back to the least privileged role', () => {
  const dir = stateDir()
  try {
    const options = resolveOptions({ pairAccessDir: dir })
    writeJson(path.join(dir, 'devices.json'), [{ id: 'main-1', role: 'main' }, { id: 'viewer-1', role: 'viewer' }])
    assert.equal(roleOfDevice(options, 'main-1'), 'main')
    assert.equal(roleOfDevice(options, 'viewer-1'), 'viewer')
    assert.equal(roleOfDevice(options, 'revoked'), 'viewer')
    assert.equal(roleOfDevice(options, undefined), 'viewer')
  } finally {
    fs.rmSync(dir, { recursive: true, force: true })
  }
})

test('panelUrl prefers the printed LAN link and falls back to the origin', () => {
  const dir = stateDir()
  try {
    const options = resolveOptions({ pairAccessDir: dir })
    assert.equal(panelUrl(options, () => 'http://127.0.0.1:3080'), 'http://127.0.0.1:3080/dsh-pair/panel')
    fs.writeFileSync(path.join(dir, 'panel-url'), 'http://192.168.1.5:3090/dsh-pair/panel?key=k\n')
    assert.equal(panelUrl(options, () => 'http://127.0.0.1:3080'), 'http://192.168.1.5:3090/dsh-pair/panel?key=k')
  } finally {
    fs.rmSync(dir, { recursive: true, force: true })
  }
})

test('actionOrigins builds a loopback origin when the port is known', () => {
  assert.deepEqual(
    actionOrigins({ port: 3080, getOrigin: () => 'http://127.0.0.1:3080' }),
    { loopback: 'http://127.0.0.1:3080', advertised: 'http://127.0.0.1:3080' },
  )
  assert.deepEqual(actionOrigins({}), { loopback: null, advertised: null })
})

test('warden reports warden-unavailable without a token file, never a fake success', async () => {
  const dir = stateDir()
  try {
    const options = resolveOptions({ pairAccessDir: dir, wardenTokenFile: path.join(dir, 'missing.token') })
    const status = await wardenStatus(options)
    assert.equal(status.ok, false)
    assert.equal(status.error, 'warden-unavailable')
    assert.match(status.hint, /токен/i)

    const call = await callWarden(options, 'POST', '/restart', {})
    assert.equal(call.unavailable, true)
  } finally {
    fs.rmSync(dir, { recursive: true, force: true })
  }
})
