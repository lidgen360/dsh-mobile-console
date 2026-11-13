/**
 * Thin client for the warden service (contract §4).
 *
 * Warden is a separate process, so it may be down while the Harness runs: every
 * failure answers a structured `{ok:false, error:"warden-unavailable"}` and the
 * menu shows it honestly instead of pretending a button worked.
 */
import { readTrimmedText } from './state.js'

/** Default budget for one warden call; status probes use a shorter one. */
const CALL_TIMEOUT_MS = 8000
/** A status probe must not stall the menu for long when warden is down. */
const STATUS_TIMEOUT_MS = 2000

/** Owner-visible explanation for a missing or unreachable warden. */
export const WARDEN_UNAVAILABLE_HINT =
  'Служба warden не отвечает (127.0.0.1:3091). Запустите её установщиком или проверьте LaunchAgent — '
  + 'перезапуск, перезагрузка, выключение и бэкап недоступны, пока warden не поднят.'

/** @param {{wardenTokenFile: string}} options resolved options @returns {string|null} */
function wardenToken(options) {
  const token = readTrimmedText(options.wardenTokenFile)
  return token === null || token === '' ? null : token
}

/**
 * Call one warden endpoint with the shared token.
 * @param {{wardenUrl: string, wardenTokenFile: string}} options resolved options
 * @param {'GET'|'POST'} method HTTP method
 * @param {string} subPath path such as `/restart`
 * @param {object|undefined} body JSON body for POST calls
 * @param {number} [timeoutMs] request budget
 * @returns {Promise<{status: number, ok: boolean, data: unknown} | {unavailable: true, hint: string}>}
 */
export async function callWarden(options, method, subPath, body, timeoutMs = CALL_TIMEOUT_MS) {
  const token = wardenToken(options)
  if (token === null) {
    return {
      unavailable: true,
      hint: 'Файл токена warden не найден — служба не установлена или ещё не запускалась. '
        + 'Перезапуск, перезагрузка, выключение и бэкап недоступны.',
    }
  }
  const payload = body === undefined ? undefined : JSON.stringify(body)
  try {
    const response = await fetch(`${options.wardenUrl}${subPath}`, {
      method,
      headers: {
        'x-warden-token': token,
        ...(payload === undefined ? {} : { 'content-type': 'application/json' }),
      },
      body: payload,
      signal: AbortSignal.timeout(timeoutMs),
    })
    const text = await response.text()
    let data = null
    if (text.trim() !== '') {
      try {
        data = JSON.parse(text)
      } catch {
        data = { raw: text.slice(0, 400) }
      }
    }
    return { status: response.status, ok: response.ok, data }
  } catch (error) {
    const reason = error?.name === 'TimeoutError' ? 'не ответил вовремя' : 'не отвечает'
    return { unavailable: true, hint: `Warden ${reason} (${options.wardenUrl}).` }
  }
}

/**
 * Read warden status for the console `/status` payload.
 * @param {{wardenUrl: string, wardenTokenFile: string}} options resolved options
 * @param {number} [timeoutMs] request budget
 * @returns {Promise<{ok: true, data: object} | {ok: false, error: string, hint: string}>}
 */
export async function wardenStatus(options, timeoutMs = STATUS_TIMEOUT_MS) {
  const result = await callWarden(options, 'GET', '/status', undefined, timeoutMs)
  if (result.unavailable === true) {
    return { ok: false, error: 'warden-unavailable', hint: result.hint }
  }
  if (!result.ok) {
    const hint = typeof result.data?.hint === 'string' && result.data.hint !== ''
      ? result.data.hint
      : result.status === 401 || result.status === 403
        ? 'Warden отклонил токен — проверьте warden.token.'
        : `Warden ответил HTTP ${result.status}.`
    return { ok: false, error: 'warden-unavailable', hint }
  }
  const data = result.data && typeof result.data === 'object' ? result.data : {}
  if (data.ok === false) {
    return {
      ok: false,
      error: typeof data.error === 'string' ? data.error : 'warden-unavailable',
      hint: typeof data.hint === 'string' ? data.hint : WARDEN_UNAVAILABLE_HINT,
    }
  }
  return { ok: true, data }
}
