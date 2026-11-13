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
 * `webServer` is optional on purpose: headless, SDK and ACP profiles have no
 * browser and must still load this bundle. The nested inject asks for
 * `connection` too, because the route handler admits the browser by calling
 * `connection.admit(req)` — a service missing from the inject face is not
 * available on the child context, and every browser request would look
 * anonymous.
 */
export const inject = []

/**
 * @param {object} ctx Cordis plugin context
 * @param {object} [config] row config from the composed patch layers
 */
export function apply(ctx, config) {
  const options = resolveOptions(config)
  ctx.inject(['webServer', 'connection'], (webCtx) => {
    webCtx.effect(() => registerRoutes(webCtx, options), 'dsh-mobile-console: http api')
  })
}
