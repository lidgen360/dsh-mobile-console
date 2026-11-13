/**
 * dsh-mobile-console — host half.
 *
 * The console owns no business service: it projects the pairing registry
 * (`dsh-pair-access`) and warden, and forwards actions to those owners. The HTTP
 * API under `/dsh-mobile-console` is mounted only beside a Web server; headless,
 * SDK and ACP profiles load the bundle and silently skip it. The browser half
 * (`exports["./client"]` → lib/client.js) is the whale menu block in the
 * sidebar foot.
 */
import { registerRoutes } from './src/host/routes.js'
import { resolveOptions } from './src/host/state.js'

export const name = 'dsh-mobile-console'

/**
 * `webServer` is optional on purpose. Connection is read lazily through the
 * context inside the route handler, so a profile without it still activates.
 */
export const inject = []

/**
 * @param {object} ctx Cordis plugin context
 * @param {object} [config] row config from the composed patch layers
 */
export function apply(ctx, config) {
  const options = resolveOptions(config)
  ctx.inject(['webServer'], (webCtx) => {
    webCtx.effect(() => registerRoutes(webCtx, options), 'dsh-mobile-console: http api')
  })
}
