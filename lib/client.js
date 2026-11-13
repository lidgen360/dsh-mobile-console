/* dsh-mobile-console — browser half.
 *
 * Registers the whale menu block in the sidebar foot (`sidebar.footer.action`):
 * a compact row with the DSH Mobile whale and "N clients", expanding into a
 * popover with paired devices, the full-access switch, the owner panel link,
 * backups, and harness/server controls that go through warden.
 *
 * Plain browser module in the Harness client format: React comes from the
 * browser module table, no JSX, every string goes through the locale service.
 */
window.__ModuleLoader__.load({
  id: 'dsh-mobile-console',
  factory: (require) => {
    const module = { exports: {} }
    const exports = module.exports

    const React = require('react')
    const h = React.createElement
    const { useCallback, useEffect, useMemo, useRef, useState } = React

    const NS = 'dshMobileConsole'
    const API = '/dsh-mobile-console'
    const WHALE_GRADIENT = 'dsmc-whale-gradient'

    /** ru and en are shipped; any other locale falls back to ru. */
    const MESSAGES = {
      ru: {
        title: 'DSH Mobile',
        'menu.title': 'DSH Mobile',
        'menu.sub': 'доступ с телефона',
        'clients.one': '{n} клиент',
        'clients.few': '{n} клиента',
        'clients.many': '{n} клиентов',
        'a11y.whale': 'DSH Mobile: {clients}',
        'a11y.menu': 'Меню DSH Mobile',
        'a11y.close': 'Закрыть',
        refresh: 'Обновить',
        loading: 'Загружаю…',
        devices: 'Устройства',
        'devices.empty': 'Устройств пока нет',
        'devices.unavailable': 'Не удалось загрузить список устройств',
        'device.role': 'роль {role}',
        'device.scope.full': 'полный доступ',
        'device.scope.folders': 'папки',
        'device.scope.read': 'чтение',
        'device.fullAccess': 'Полный доступ',
        'device.fullAccessHint': 'Снимает потолок песочницы для этого устройства',
        'device.revoke': 'Отозвать',
        'device.revokeConfirm': 'Отозвать устройство «{name}»? Доступ пропадёт сразу.',
        'device.revoked': 'Устройство отозвано',
        'device.fullAccessOn': 'Полный доступ включён',
        'device.fullAccessOff': 'Полный доступ выключен',
        'device.dateUnknown': 'дата неизвестна',
        panel: 'Панель владельца',
        'panel.missing': 'Ссылка на панель недоступна',
        backup: 'Бэкап',
        'backup.last': 'последний: {file}',
        'backup.lastAt': 'от {date}',
        'backup.none': 'бэкапов ещё нет',
        'backup.create': 'Создать бэкап',
        'backup.created': 'Бэкап создан: {file}',
        'server.title': 'Харнес и сервер',
        'harness.restart': 'Перезапустить харнес',
        'server.reboot': 'Перезагрузить сервер',
        'server.shutdown': 'Выключить сервер',
        'server.cancel': 'Отменить',
        'server.scheduled.reboot': 'Перезагрузка запланирована: через {seconds} с',
        'server.scheduled.shutdown': 'Выключение запланировано: через {seconds} с',
        'server.scheduled.unknown': 'Серверное действие запланировано',
        'confirm.restart': 'Перезапустить харнес? Текущая сессия в браузере оборвётся.',
        'confirm.reboot': 'Перезагрузить сервер? Все сессии оборвутся.',
        'confirm.shutdown': 'Выключить сервер? Все сессии оборвутся.',
        'confirm.yes': 'Подтвердить',
        'confirm.cancel': 'Отмена',
        'toast.restarting': 'Харнес перезапускается…',
        'toast.rebooted': 'Перезагрузка запланирована',
        'toast.shutdown': 'Выключение запланировано',
        'toast.cancelled': 'Запланированное действие отменено',
        'toast.refreshed': 'Данные обновлены',
        'error.warden': 'Warden недоступен — серверные действия и бэкап выключены',
        'error.forbidden': 'Нужна роль main',
        'error.fullAccessMissing': 'pair-access пока не умеет менять полный доступ — сделайте это в панели владельца',
        'error.harnessUnknown': 'Warden не знает команду запуска харнеса — перезапуск невозможен',
        'error.sudo': 'Нет прав sudo на серверное действие — warden вернул отказ',
        'error.pairAccess': 'pair-access недоступен — действие не выполнено',
        'error.panelKey': 'Ключ панели владельца не найден',
        'error.network': 'Нет связи с харнесом',
        'error.load': 'Не удалось загрузить данные консоли',
        'error.access': 'Нет доступа к консоли — откройте её из харнеса как владелец',
        'error.generic': 'Ошибка: {message}',
        'warden.ok': 'warden на связи',
        'warden.down': 'warden недоступен',
        'warden.harnessDown': 'харнес не отвечает',
        'warden.note': 'Действия, которым нужен warden, выключены',
        updated: 'обновлено {time}',
      },
      en: {
        title: 'DSH Mobile',
        'menu.title': 'DSH Mobile',
        'menu.sub': 'phone access',
        'clients.one': '{n} client',
        'clients.few': '{n} clients',
        'clients.many': '{n} clients',
        'a11y.whale': 'DSH Mobile: {clients}',
        'a11y.menu': 'DSH Mobile menu',
        'a11y.close': 'Close',
        refresh: 'Refresh',
        loading: 'Loading…',
        devices: 'Devices',
        'devices.empty': 'No devices yet',
        'devices.unavailable': 'Could not load the device list',
        'device.role': 'role {role}',
        'device.scope.full': 'full access',
        'device.scope.folders': 'folders',
        'device.scope.read': 'read',
        'device.fullAccess': 'Full access',
        'device.fullAccessHint': 'Removes the sandbox ceiling for this device',
        'device.revoke': 'Revoke',
        'device.revokeConfirm': 'Revoke the device “{name}”? Its access ends immediately.',
        'device.revoked': 'Device revoked',
        'device.fullAccessOn': 'Full access enabled',
        'device.fullAccessOff': 'Full access disabled',
        'device.dateUnknown': 'date unknown',
        panel: 'Owner panel',
        'panel.missing': 'The panel link is unavailable',
        backup: 'Backup',
        'backup.last': 'last: {file}',
        'backup.lastAt': 'from {date}',
        'backup.none': 'no backups yet',
        'backup.create': 'Create backup',
        'backup.created': 'Backup created: {file}',
        'server.title': 'Harness and server',
        'harness.restart': 'Restart harness',
        'server.reboot': 'Reboot server',
        'server.shutdown': 'Shut down server',
        'server.cancel': 'Cancel',
        'server.scheduled.reboot': 'Reboot scheduled in {seconds} s',
        'server.scheduled.shutdown': 'Shutdown scheduled in {seconds} s',
        'server.scheduled.unknown': 'Server action scheduled',
        'confirm.restart': 'Restart the harness? This browser session will drop.',
        'confirm.reboot': 'Reboot the server? All sessions will drop.',
        'confirm.shutdown': 'Shut down the server? All sessions will drop.',
        'confirm.yes': 'Confirm',
        'confirm.cancel': 'Cancel',
        'toast.restarting': 'The harness is restarting…',
        'toast.rebooted': 'Reboot scheduled',
        'toast.shutdown': 'Shutdown scheduled',
        'toast.cancelled': 'The scheduled action was cancelled',
        'toast.refreshed': 'Refreshed',
        'error.warden': 'Warden is unreachable — server actions and backups are off',
        'error.forbidden': 'The main role is required',
        'error.fullAccessMissing': 'pair-access cannot change full access yet — use the owner panel',
        'error.harnessUnknown': 'Warden does not know the harness start command — restart is unavailable',
        'error.sudo': 'No sudo rights for the server action — warden refused',
        'error.pairAccess': 'pair-access is unreachable — the action did not run',
        'error.panelKey': 'The owner panel key was not found',
        'error.network': 'No connection to the harness',
        'error.load': 'Could not load console data',
        'error.access': 'No access to the console — open it from the harness as the owner',
        'error.generic': 'Error: {message}',
        'warden.ok': 'warden is up',
        'warden.down': 'warden is down',
        'warden.harnessDown': 'the harness is not responding',
        'warden.note': 'Actions that need warden are off',
        updated: 'updated {time}',
      },
    }

    /** Translator over the slot-provided `t`; falls back to the Russian copy. */
    function makeTranslator(translate) {
      return (key, vars) => {
        let text = null
        if (typeof translate === 'function') {
          try {
            text = translate(key)
          } catch {
            text = null
          }
        }
        if (text === null || text === undefined || text === key) text = MESSAGES.ru[key] ?? key
        return vars
          ? String(text).replace(/\{(\w+)\}/g, (match, name) => (vars[name] === undefined ? match : String(vars[name])))
          : String(text)
      }
    }

    /**
     * Plural category for a count. The locale client points `<html lang>` at the
     * active UI language, so Intl.PluralRules gives the right form for ru and
     * en; the Russian rules remain the fallback when Intl is unavailable.
     * @param {number} count non-negative integer
     * @returns {'one'|'few'|'many'}
     */
    function pluralForm(count) {
      const value = Math.abs(Number(count) || 0)
      const language = typeof document !== 'undefined' && document.documentElement
        ? document.documentElement.lang
        : ''
      if (language !== '' && typeof Intl !== 'undefined' && typeof Intl.PluralRules === 'function') {
        try {
          const category = new Intl.PluralRules(language).select(value)
          if (category === 'one' || category === 'few' || category === 'many') return category
          // English and other two-form languages use `other`; the dictionary's
          // `many` entry is the plain plural there.
          if (category === 'other') return value === 1 ? 'one' : 'many'
        } catch {
          // Unknown language tag: fall through to the Russian rules.
        }
      }
      if (value % 10 === 1 && value % 100 !== 11) return 'one'
      if (value % 10 >= 2 && value % 10 <= 4 && !(value % 100 >= 12 && value % 100 <= 14)) return 'few'
      return 'many'
    }

    function clientsLabel(tr, count) {
      return tr(`clients.${pluralForm(count)}`, { n: count })
    }

    function pad2(value) {
      return String(value).padStart(2, '0')
    }

    /** dd.mm.yyyy — the date format the owner reads, no locale guessing. */
    function formatDate(value) {
      if (typeof value !== 'string' || value === '') return ''
      const parsed = Date.parse(value)
      if (!Number.isFinite(parsed)) return value.slice(0, 10)
      const date = new Date(parsed)
      return `${pad2(date.getDate())}.${pad2(date.getMonth() + 1)}.${date.getFullYear()}`
    }

    function formatClock(value) {
      if (!Number.isFinite(value)) return ''
      const date = new Date(value)
      return `${pad2(date.getHours())}:${pad2(date.getMinutes())}`
    }

    /** Seconds left before a warden-scheduled server action; null when unknown. */
    function secondsLeft(at, now) {
      const target = typeof at === 'number' ? at : Date.parse(String(at ?? ''))
      if (!Number.isFinite(target)) return null
      return Math.max(0, Math.ceil((target - now) / 1000))
    }

    const API_HEADERS = { 'content-type': 'application/json' }

    /** Fetch JSON from the console API; HTTP errors keep the server's code and hint. */
    async function apiRequest(path, options) {
      let response
      try {
        response = await fetch(API + path, {
          cache: 'no-store',
          credentials: 'same-origin',
          ...options,
        })
      } catch {
        const error = new Error('network')
        error.network = true
        throw error
      }
      let data = null
      try {
        data = await response.json()
      } catch {
        data = null
      }
      if (!response.ok) {
        const error = new Error(data?.hint ?? data?.error ?? `HTTP ${response.status}`)
        error.status = response.status
        error.data = data ?? {}
        throw error
      }
      return data ?? {}
    }

    function apiGet(path) {
      return apiRequest(path)
    }

    function apiPost(path, body) {
      return apiRequest(path, { method: 'POST', headers: API_HEADERS, body: JSON.stringify(body ?? {}) })
    }

    /** Human explanation for a failed action: known codes first, then the server hint. */
    function explainError(error, tr) {
      const code = error?.data?.error
      if (code === 'warden-unavailable') return tr('error.warden')
      if (code === 'forbidden') return tr('error.forbidden')
      if (code === 'pair-access-endpoint-missing') return tr('error.fullAccessMissing')
      if (code === 'harness-command-unknown') return tr('error.harnessUnknown')
      if (code === 'sudo-required') return tr('error.sudo')
      if (code === 'pair-access-unavailable' || code === 'pair-access-error') return tr('error.pairAccess')
      if (code === 'pair-access-key-missing' || code === 'panel-key-unavailable') return tr('error.panelKey')
      if (typeof error?.data?.hint === 'string' && error.data.hint !== '') return error.data.hint
      if (error?.network === true) return tr('error.network')
      if (error?.status === 403) return tr('error.forbidden')
      if (error?.message === 'body is not JSON') return tr('error.generic', { message: error.message })
      return tr('error.generic', { message: error?.message ?? 'unknown' })
    }

    /** Original DSH Mobile whale mark, drawn inline so it needs no host route. */
    function Whale(props) {
      const size = props && props.size ? props.size : 20
      return h('svg', {
        viewBox: '0 0 64 64',
        width: size,
        height: size,
        'aria-hidden': 'true',
        focusable: 'false',
        style: { display: 'block', flex: '0 0 auto' },
      },
        h('defs', null,
          h('linearGradient', {
            id: WHALE_GRADIENT,
            x1: '16',
            y1: '20',
            x2: '48',
            y2: '48',
            gradientUnits: 'userSpaceOnUse',
          },
            h('stop', { offset: '0', stopColor: '#63CBFF' }),
            h('stop', { offset: '1', stopColor: '#2C7BE5' }))),
        h('path', {
          d: 'M30 17c0-3.4 1.8-5.4 4.6-6.3',
          fill: 'none',
          stroke: '#7FD4FF',
          strokeWidth: '2.4',
          strokeLinecap: 'round',
        }),
        h('path', {
          d: 'M30 17c-1.6-2.9-4.2-4-7-3.6',
          fill: 'none',
          stroke: '#7FD4FF',
          strokeWidth: '2.4',
          strokeLinecap: 'round',
        }),
        h('circle', { cx: '27', cy: '8.4', r: '1.7', fill: '#7FD4FF' }),
        h('circle', { cx: '35.6', cy: '6.6', r: '1.3', fill: '#7FD4FF' }),
        h('path', {
          d: 'M15 33c-3.4-2.6-6.6-2.8-9.4-1 .9 3.6 3.1 6.3 6.2 7.9 2-1.9 3.2-4.3 3.2-6.9z',
          fill: '#2C7BE5',
        }),
        h('path', {
          d: 'M13 35.5C13 26.9 21 21 31.5 21S50 26.9 50 35.5 42 48 31.5 48 13 44.1 13 35.5z',
          fill: `url(#${WHALE_GRADIENT})`,
        }),
        h('path', {
          d: 'M18.5 41.5c3.3 4.3 7.9 6.5 13 6.5s9.7-2.2 13-6.5c-1.6 4.6-6.6 8-13 8s-11.4-3.4-13-8z',
          fill: '#C6ECFF',
        }),
        h('path', {
          d: 'M25.4 40.2c2.3-1.5 4.9-1.8 7.6-1-1.2 2.9-3.3 4.6-6.3 5.1-1-.9-1.5-2.3-1.3-4.1z',
          fill: '#2568C9',
        }),
        h('circle', { cx: '41.6', cy: '32.4', r: '2.3', fill: '#0B2239' }),
        h('circle', { cx: '42.4', cy: '31.7', r: '0.8', fill: '#FFFFFF' }),
        h('path', {
          d: 'M38.4 38.2c1.5 1 3.2 1.1 4.8.4',
          fill: 'none',
          stroke: '#0B2239',
          strokeWidth: '1.4',
          strokeLinecap: 'round',
          opacity: '0.65',
        }))
    }

    const CSS = `
.dsmc-root { flex: 1 1 auto; min-width: 0; display: flex; }
.dsmc-root.rail { flex: 0 0 auto; display: flex; justify-content: center; }
.dsmc-trigger { position: relative; display: flex; align-items: center; gap: 8px; margin: 0;
  height: 42px; padding: 0 10px 0 8px; box-sizing: border-box; border: 0; border-radius: var(--dsw-radius-md, 10px);
  background: transparent; color: var(--dsw-alias-label-primary, inherit); cursor: pointer;
  font-family: inherit; font-size: 14px; line-height: 22px; text-align: left; width: 100%; }
.dsmc-trigger.rail { width: 36px; height: 36px; padding: 0; justify-content: center; gap: 0; }
.dsmc-trigger:hover { background: var(--dsw-alias-interactive-bg-hover, rgba(128,128,128,.18)); }
.dsmc-trigger:focus-visible { outline: 1.5px solid var(--dsw-alias-brand-primary, #4d8dff); outline-offset: 1px; }
.dsmc-trigger[data-open="1"] { background: var(--dsw-alias-interactive-bg-hover, rgba(128,128,128,.18)); }
.dsmc-mark { display: inline-flex; align-items: center; justify-content: center; flex: 0 0 auto; }
.dsmc-label { overflow: hidden; text-overflow: ellipsis; white-space: nowrap; min-width: 0; }
.dsmc-badge { position: absolute; top: 1px; right: 1px; min-width: 15px; height: 15px; padding: 0 4px;
  box-sizing: border-box; border-radius: 999px; font-size: 9.5px; line-height: 15px; font-weight: 650;
  text-align: center; color: #fff; background: var(--dsw-alias-brand-primary, #4d8dff);
  box-shadow: 0 0 0 2px var(--dsw-alias-bg-layer-1, #1f2022); font-variant-numeric: tabular-nums; }

.dsmc-panel { position: fixed; z-index: 1300; display: flex; flex-direction: column;
  max-height: min(72vh, 560px); overflow: hidden; box-sizing: border-box;
  border: .5px solid var(--dsw-alias-border-l2, #3a3b3d); border-radius: var(--dsw-radius-panel, 14px);
  background: var(--dsw-alias-bg-layer-2, #2b2c2e); color: var(--dsw-alias-label-primary, #e8e8e8);
  box-shadow: var(--dsw-elevation-panel, 0 14px 38px rgba(0,0,0,.42));
  font-family: var(--dsw-font-family, inherit); font-size: 12px; line-height: 1.45; }
.dsmc-head { display: flex; align-items: center; gap: 9px; padding: 10px 10px 9px 12px;
  border-bottom: .5px solid var(--dsw-alias-border-l2, #3a3b3d); flex: none; }
.dsmc-head-main { flex: 1; min-width: 0; }
.dsmc-head b { display: block; font-size: 13px; font-weight: 650; letter-spacing: .01em; }
.dsmc-head small { display: block; margin-top: 1px; font-size: 10.5px;
  color: var(--dsw-alias-label-tertiary, #9a9a9a); }
.dsmc-iconbtn { display: inline-flex; align-items: center; justify-content: center; width: 24px; height: 24px;
  padding: 0; border: 0; border-radius: var(--dsw-radius-sm, 6px); background: transparent;
  color: var(--dsw-alias-label-secondary, #b6b6b6); cursor: pointer; font-size: 14px; line-height: 1; font-family: inherit; }
.dsmc-iconbtn:hover { background: var(--dsw-alias-interactive-bg-hover, #3c3d3f); color: var(--dsw-alias-label-primary, #fff); }
.dsmc-body { flex: 1; min-height: 0; overflow: auto; padding: 8px 10px 10px; display: flex;
  flex-direction: column; gap: 10px; }
.dsmc-section { display: flex; flex-direction: column; gap: 6px; padding-top: 8px;
  border-top: .5px solid var(--dsw-alias-border-l1, #333436); }
.dsmc-section:first-child { border-top: 0; padding-top: 0; }
.dsmc-section-head { display: flex; align-items: center; gap: 6px; }
.dsmc-section-head b { font-size: 11px; font-weight: 650; margin-right: auto; }
.dsmc-pill { font-size: 9.5px; padding: 1px 5px; border-radius: 5px; white-space: nowrap;
  border: .5px solid var(--dsw-alias-border-l2, #3a3b3d); color: var(--dsw-alias-label-secondary, #b6b6b6); }
.dsmc-warn-pill { font-size: 9.5px; padding: 1px 6px; border-radius: 5px; white-space: nowrap;
  border: .5px solid var(--dsw-alias-state-warn-secondary, #a37a2c);
  color: var(--dsw-alias-state-warn-primary, #ffb454); }
.dsmc-ok-pill { font-size: 9.5px; padding: 1px 6px; border-radius: 5px; white-space: nowrap;
  border: .5px solid var(--dsw-alias-state-success-secondary, #2f7d52);
  color: var(--dsw-alias-state-success-primary, #5fd08b); }
.dsmc-device { display: flex; flex-direction: column; gap: 5px; padding: 7px 9px;
  border: .5px solid var(--dsw-alias-border-l2, #3a3b3d); border-radius: var(--dsw-radius-md, 8px);
  background: var(--dsw-alias-settings-card-fill, var(--dsw-alias-bg-layer-3, #353638)); }
.dsmc-device-top { display: flex; align-items: center; gap: 5px; min-width: 0; }
.dsmc-device-top b { flex: 1; min-width: 0; font-size: 11.5px; font-weight: 600;
  overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
.dsmc-device-meta { font-size: 10px; color: var(--dsw-alias-label-tertiary, #9a9a9a);
  font-variant-numeric: tabular-nums; }
.dsmc-device-actions { display: flex; align-items: center; gap: 6px; justify-content: space-between; }
.dsmc-switch { display: inline-flex; align-items: center; gap: 5px; font-size: 10.5px; cursor: pointer;
  color: var(--dsw-alias-label-secondary, #b6b6b6); }
.dsmc-switch input { width: 13px; height: 13px; margin: 0; accent-color: var(--dsw-alias-brand-primary, #4d8dff); cursor: inherit; }
.dsmc-switch[data-disabled="1"] { opacity: .5; cursor: default; }
.dsmc-btn { display: inline-flex; align-items: center; justify-content: center; gap: 6px;
  padding: 5px 9px; box-sizing: border-box; border: .5px solid var(--dsw-alias-border-l2, #3a3b3d);
  border-radius: var(--dsw-radius-sm, 6px); background: var(--dsw-alias-bg-layer-3, transparent);
  color: var(--dsw-alias-label-primary, inherit); font-family: inherit; font-size: 11px; line-height: 16px;
  cursor: pointer; text-align: center; }
.dsmc-btn:hover:not([disabled]) { background: var(--dsw-alias-interactive-bg-hover, #3c3d3f); }
.dsmc-btn[disabled] { opacity: .45; cursor: default; }
.dsmc-btn.danger { color: var(--dsw-alias-state-error-primary, #e96969); }
.dsmc-btn.primary { background: var(--dsw-alias-brand-primary, #4d8dff); border-color: transparent; color: #fff; }
.dsmc-btn.primary:hover:not([disabled]) { background: var(--dsw-alias-brand-primary, #4d8dff); filter: brightness(1.08); }
.dsmc-actions { display: flex; flex-direction: column; gap: 5px; }
.dsmc-linkrow { display: flex; align-items: center; gap: 7px; padding: 7px 9px; box-sizing: border-box;
  border: .5px solid var(--dsw-alias-border-l2, #3a3b3d); border-radius: var(--dsw-radius-md, 8px);
  color: var(--dsw-alias-label-primary, #e8e8e8); text-decoration: none; font-size: 11.5px; }
.dsmc-linkrow:hover { background: var(--dsw-alias-interactive-bg-hover, #3c3d3f); }
.dsmc-linkrow[data-disabled="1"] { opacity: .5; pointer-events: none; }
.dsmc-linkrow span { flex: 1; min-width: 0; overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
.dsmc-linkrow small { color: var(--dsw-alias-label-tertiary, #9a9a9a); font-size: 10px; }
.dsmc-backup { font-size: 10.5px; color: var(--dsw-alias-label-secondary, #b6b6b6); word-break: break-all; }
.dsmc-note { font-size: 10.5px; color: var(--dsw-alias-label-tertiary, #9a9a9a); }
.dsmc-error { padding: 7px 9px; border: .5px solid var(--dsw-alias-state-error-primary, #e96969);
  border-radius: var(--dsw-radius-md, 8px); color: var(--dsw-alias-state-error-primary, #ff9c9c);
  font-size: 11px; line-height: 1.4; }
.dsmc-toast { padding: 7px 9px; border: .5px solid var(--dsw-alias-border-l2, #3a3b3d);
  border-radius: var(--dsw-radius-md, 8px); font-size: 10.5px; line-height: 1.4;
  background: var(--dsw-alias-bg-layer-3, #353638); }
.dsmc-toast.ok { border-color: var(--dsw-alias-state-success-secondary, #2f7d52);
  color: var(--dsw-alias-state-success-primary, #5fd08b); }
.dsmc-toast.bad { border-color: var(--dsw-alias-state-error-primary, #e96969);
  color: var(--dsw-alias-state-error-primary, #ff9c9c); }
.dsmc-confirm { display: flex; flex-direction: column; gap: 7px; padding: 8px 9px;
  border: .5px solid var(--dsw-alias-state-warn-secondary, #a37a2c); border-radius: var(--dsw-radius-md, 8px);
  background: var(--dsw-alias-bg-layer-3, #353638); font-size: 11px; line-height: 1.4; }
.dsmc-confirm-row { display: flex; gap: 6px; justify-content: flex-end; }
.dsmc-scheduled { display: flex; align-items: center; gap: 8px; padding: 6px 8px;
  border: .5px solid var(--dsw-alias-state-warn-secondary, #a37a2c); border-radius: var(--dsw-radius-md, 8px);
  color: var(--dsw-alias-state-warn-primary, #ffb454); font-size: 10.5px; }
.dsmc-scheduled span { flex: 1; min-width: 0; }
.dsmc-empty { font-size: 11px; color: var(--dsw-alias-label-tertiary, #9a9a9a); padding: 1px 0; }
.dsmc-foot { display: flex; align-items: center; gap: 8px; padding: 7px 10px; flex: none;
  border-top: .5px solid var(--dsw-alias-border-l2, #3a3b3d); }
.dsmc-foot-note { flex: 1; min-width: 0; text-align: right; font-size: 10px;
  color: var(--dsw-alias-label-tertiary, #9a9a9a); overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
`

    class Boundary extends React.Component {
      constructor(props) {
        super(props)
        this.state = { failed: false }
      }

      static getDerivedStateFromError() {
        return { failed: true }
      }

      render() {
        if (this.state.failed) return null
        return this.props.children
      }
    }

    /** A failing block disappears instead of blanking the sidebar foot. */
    function withBoundary(Component) {
      return function ConsoleBoundary(props) {
        return h(Boundary, null, h(Component, props))
      }
    }

    /** One labelled action row; `reason` disables it and shows the honest cause. */
    function ActionButton(props) {
      const button = h('button', {
        type: 'button',
        className: `dsmc-btn${props.danger ? ' danger' : ''}${props.primary ? ' primary' : ''}`,
        disabled: props.disabled === true,
        onClick: props.onClick,
      }, props.label)
      if (props.disabled !== true || typeof props.reason !== 'string' || props.reason === '') return button
      return h('span', { title: props.reason, style: { display: 'flex' } }, button)
    }

    function ConsoleAction(props) {
      const tr = useMemo(() => makeTranslator(props && props.t), [props ? props.t : null])
      const wide = props && props.wide === true

      const [open, setOpen] = useState(false)
      const [status, setStatus] = useState(null)
      const [devices, setDevices] = useState([])
      const [devicesFailed, setDevicesFailed] = useState(false)
      const [panelHref, setPanelHref] = useState(null)
      const [loading, setLoading] = useState(false)
      const [loadedAt, setLoadedAt] = useState(null)
      const [loadError, setLoadError] = useState(null)
      const [notice, setNotice] = useState(null)
      const [busy, setBusy] = useState('')
      const [confirm, setConfirm] = useState(null)
      const [anchorRect, setAnchorRect] = useState(null)
      const [now, setNow] = useState(() => Date.now())

      const rootRef = useRef(null)
      const panelRef = useRef(null)

      const refresh = useCallback(async (options) => {
        setLoading(true)
        try {
          const statusData = await apiGet('/status')
          setStatus(statusData)
          setLoadError(null)
          setLoadedAt(Date.now())
          try {
            const devicesData = await apiGet('/devices')
            setDevices(Array.isArray(devicesData.devices) ? devicesData.devices : [])
            setDevicesFailed(false)
            setPanelHref(typeof devicesData.panelUrl === 'string' && devicesData.panelUrl !== '' ? devicesData.panelUrl : null)
          } catch {
            // The count from /status still renders; the list says so honestly.
            setDevicesFailed(true)
          }
          if (options && options.notice) setNotice(options.notice)
        } catch (error) {
          setLoadError(error?.status === 403 ? tr('error.access') : explainError(error, tr))
        } finally {
          setLoading(false)
        }
      }, [tr])

      // First paint and a slow poll keep the client count current in the rail.
      useEffect(() => {
        refresh()
        const timer = setInterval(() => {
          if (typeof document !== 'undefined' && document.visibilityState === 'hidden') return
          refresh()
        }, 60_000)
        return () => clearInterval(timer)
      }, [refresh])

      // Popover geometry: anchored to the trigger, clamped to the viewport.
      useEffect(() => {
        if (!open) return undefined
        const update = () => {
          const element = rootRef.current
          if (element === null) return
          const rect = element.getBoundingClientRect()
          setAnchorRect({ left: rect.left, right: rect.right, top: rect.top, bottom: rect.bottom })
        }
        update()
        window.addEventListener('resize', update)
        window.addEventListener('scroll', update, true)
        return () => {
          window.removeEventListener('resize', update)
          window.removeEventListener('scroll', update, true)
        }
      }, [open])

      // Dismiss on outside click and Escape.
      useEffect(() => {
        if (!open) return undefined
        const onPointerDown = (event) => {
          const root = rootRef.current
          const panel = panelRef.current
          const target = event.target
          if (root !== null && root.contains(target)) return
          if (panel !== null && panel.contains(target)) return
          setOpen(false)
        }
        const onKeyDown = (event) => {
          if (event.key === 'Escape') setOpen(false)
        }
        document.addEventListener('mousedown', onPointerDown, true)
        document.addEventListener('keydown', onKeyDown)
        return () => {
          document.removeEventListener('mousedown', onPointerDown, true)
          document.removeEventListener('keydown', onKeyDown)
        }
      }, [open])

      // Tick while a server action is pending cancellation.
      const wardenData = status && status.warden && status.warden.ok === true ? status.warden : null
      const scheduled = wardenData && wardenData.scheduled ? wardenData.scheduled : null
      useEffect(() => {
        if (!open || scheduled === null) return undefined
        const timer = setInterval(() => setNow(Date.now()), 1000)
        return () => clearInterval(timer)
      }, [open, scheduled === null ? '' : `${scheduled.action}:${scheduled.at}`])

      const count = status && status.devices && Number.isFinite(status.devices.count)
        ? status.devices.count
        : devices.length
      const you = status && status.you ? status.you : null
      const perms = you && you.actions ? you.actions : null
      const wardenUp = status === null ? true : status.warden?.ok === true
      const wardenHint = status && status.warden && status.warden.ok === false
        ? (typeof status.warden.hint === 'string' ? status.warden.hint : '')
        : ''
      const harnessResponsive = wardenData && wardenData.harness && wardenData.harness.responsive === false ? false : true
      const canRestart = wardenUp && (perms === null ? true : perms.restart === true)
      const canBackup = wardenUp && (perms === null ? true : perms.backup === true)
      const canServer = wardenUp && (perms === null ? true : perms.server === true)
      const canDevices = perms === null ? true : perms.devices === true
      const anyBusy = busy !== ''

      const activate = (key, run, successText) => {
        if (anyBusy) return
        setBusy(key)
        setNotice(null)
        run()
          .then((result) => {
            if (successText !== null) {
              setNotice({
                tone: 'ok',
                text: typeof successText === 'function' ? successText(result) : successText,
              })
            }
            return refresh()
          })
          .catch((error) => setNotice({ tone: 'bad', text: explainError(error, tr) }))
          .finally(() => setBusy(''))
      }

      const doRestart = () => {
        if (anyBusy) return
        setConfirm(null)
        setBusy('restart')
        setNotice(null)
        apiPost('/harness/restart', {})
          .then(() => {
            setNotice({ tone: 'ok', text: tr('toast.restarting') })
            return refresh()
          })
          .catch((error) => {
            if (error && error.status) setNotice({ tone: 'bad', text: explainError(error, tr) })
            else setNotice({ tone: 'ok', text: tr('toast.restarting') })
          })
          .finally(() => setBusy(''))
      }

      const doServerAction = (kind) => {
        if (anyBusy) return
        setConfirm(null)
        setBusy(kind)
        setNotice(null)
        apiPost(kind === 'reboot' ? '/server/reboot' : '/server/shutdown', { confirm: true })
          .then(() => {
            setNotice({ tone: 'ok', text: kind === 'reboot' ? tr('toast.rebooted') : tr('toast.shutdown') })
            return refresh()
          })
          .catch((error) => setNotice({ tone: 'bad', text: explainError(error, tr) }))
          .finally(() => setBusy(''))
      }

      const doCancel = () => {
        if (anyBusy) return
        setBusy('cancel')
        setNotice(null)
        apiPost('/server/cancel', {})
          .then(() => {
            setNotice({ tone: 'ok', text: tr('toast.cancelled') })
            return refresh()
          })
          .catch((error) => setNotice({ tone: 'bad', text: explainError(error, tr) }))
          .finally(() => setBusy(''))
      }

      const doBackup = () => {
        activate('backup', () => apiPost('/backups', {}), (result) => tr('backup.created', {
          file: result && typeof result.file === 'string' ? result.file : '—',
        }))
      }

      const doFullAccess = (device) => {
        const allow = device.allowFullAccess !== true
        activate('full:' + device.id, () => apiPost(
          `/devices/${encodeURIComponent(device.id)}/full-access`, { allow },
        ), allow ? tr('device.fullAccessOn') : tr('device.fullAccessOff'))
      }

      const doRevoke = (id) => {
        setConfirm(null)
        activate('revoke:' + id, () => apiPost(`/devices/${encodeURIComponent(id)}/revoke`, {}), tr('device.revoked'))
      }

      const scheduledText = () => {
        if (scheduled === null) return null
        const left = secondsLeft(scheduled.at, now)
        if (left === null) return tr('server.scheduled.unknown')
        const key = scheduled.action === 'shutdown' ? 'server.scheduled.shutdown' : 'server.scheduled.reboot'
        return tr(key, { seconds: left })
      }

      const confirmText = () => {
        if (confirm === null) return ''
        if (confirm.kind === 'restart') return tr('confirm.restart')
        if (confirm.kind === 'reboot') return tr('confirm.reboot')
        if (confirm.kind === 'shutdown') return tr('confirm.shutdown')
        if (confirm.kind === 'revoke') return tr('device.revokeConfirm', { name: confirm.name })
        return ''
      }

      const confirmNow = () => {
        if (confirm === null) return
        if (confirm.kind === 'restart') doRestart()
        else if (confirm.kind === 'revoke') doRevoke(confirm.id)
        else doServerAction(confirm.kind)
      }

      const panelStyle = () => {
        const width = Math.min(340, Math.max(260, (typeof window === 'undefined' ? 340 : window.innerWidth) - 16))
        const viewportWidth = typeof window === 'undefined' ? 1280 : window.innerWidth
        const viewportHeight = typeof window === 'undefined' ? 800 : window.innerHeight
        let left = anchorRect === null ? 64 : anchorRect.right + 10
        if (left + width > viewportWidth - 8) left = Math.max(8, viewportWidth - width - 8)
        const bottom = anchorRect === null ? 64 : Math.max(8, viewportHeight - anchorRect.bottom)
        return { left: `${left}px`, bottom: `${bottom}px`, width: `${width}px` }
      }

      const toggleOpen = () => {
        const next = !open
        setOpen(next)
        if (next) {
          setNow(Date.now())
          refresh()
        }
      }

      const renderDevice = (device) => {
        const switchDisabled = !canDevices || anyBusy
        const revokeDisabled = !canDevices || anyBusy
        const reason = !canDevices ? tr('error.forbidden') : ''
        const roleText = tr('device.role', { role: device.role })
        const scopeText = (() => {
          const key = `device.scope.${device.scope}`
          const value = tr(key)
          return value === key ? device.scope : value
        })()
        return h('div', { className: 'dsmc-device', key: device.id },
          h('div', { className: 'dsmc-device-top' },
            h('b', { title: device.name }, device.name),
            h('span', { className: 'dsmc-pill' }, scopeText),
            h('span', { className: 'dsmc-pill' }, roleText)),
          h('div', { className: 'dsmc-device-meta' },
            formatDate(device.createdAt) !== '' ? formatDate(device.createdAt) : tr('device.dateUnknown')),
          h('div', { className: 'dsmc-device-actions' },
            h('label', {
              className: 'dsmc-switch',
              'data-disabled': switchDisabled ? '1' : '0',
              title: !canDevices ? reason : tr('device.fullAccessHint'),
            },
              h('input', {
                type: 'checkbox',
                role: 'switch',
                'aria-checked': device.allowFullAccess === true ? 'true' : 'false',
                'aria-label': tr('device.fullAccess'),
                checked: device.allowFullAccess === true,
                disabled: switchDisabled,
                onChange: () => { if (!switchDisabled) doFullAccess(device) },
              }),
              h('span', null, tr('device.fullAccess'))),
            h(ActionButton, {
              label: tr('device.revoke'),
              danger: true,
              disabled: revokeDisabled,
              reason,
              onClick: () => {
                if (revokeDisabled) return
                setConfirm({ kind: 'revoke', id: device.id, name: device.name })
              },
            })))
      }

      const renderBackup = () => {
        const backup = status && status.backup ? status.backup : null
        const lastFile = backup && typeof backup.lastFile === 'string' ? backup.lastFile : ''
        const lastAt = backup && typeof backup.lastAt === 'string' ? backup.lastAt : ''
        let text = tr('backup.none')
        if (lastFile !== '') {
          text = tr('backup.last', { file: lastFile })
          if (lastAt !== '') text += ' · ' + tr('backup.lastAt', { date: formatDate(lastAt) })
        }
        return h('div', { className: 'dsmc-section' },
          h('div', { className: 'dsmc-section-head' },
            h('b', null, tr('backup')),
            wardenUp ? null : h('span', { className: 'dsmc-warn-pill' }, tr('warden.down'))),
          h('div', { className: 'dsmc-backup', title: lastFile }, text),
          h(ActionButton, {
            label: anyBusy ? tr('loading') : tr('backup.create'),
            primary: true,
            disabled: !canBackup || anyBusy,
            reason: wardenUp ? tr('error.forbidden') : tr('error.warden'),
            onClick: () => { if (canBackup && !anyBusy) doBackup() },
          }))
      }

      const renderServer = () => {
        const scheduleText = scheduledText()
        return h('div', { className: 'dsmc-section' },
          h('div', { className: 'dsmc-section-head' }, h('b', null, tr('server.title'))),
          wardenUp ? null : h('div', { className: 'dsmc-note' }, tr('warden.note')),
          h('div', { className: 'dsmc-actions' },
            h(ActionButton, {
              label: tr('harness.restart'),
              disabled: !canRestart || anyBusy,
              reason: wardenUp ? tr('error.forbidden') : tr('error.warden'),
              onClick: () => { if (canRestart && !anyBusy) setConfirm({ kind: 'restart' }) },
            }),
            h(ActionButton, {
              label: tr('server.reboot'),
              disabled: !canServer || anyBusy,
              reason: wardenUp ? tr('error.forbidden') : tr('error.warden'),
              onClick: () => { if (canServer && !anyBusy) setConfirm({ kind: 'reboot' }) },
            }),
            h(ActionButton, {
              label: tr('server.shutdown'),
              danger: true,
              disabled: !canServer || anyBusy,
              reason: wardenUp ? tr('error.forbidden') : tr('error.warden'),
              onClick: () => { if (canServer && !anyBusy) setConfirm({ kind: 'shutdown' }) },
            })),
          scheduleText === null
            ? null
            : h('div', { className: 'dsmc-scheduled' },
                h('span', null, scheduleText),
                h(ActionButton, {
                  label: tr('server.cancel'),
                  disabled: !canServer || anyBusy,
                  reason: wardenUp ? tr('error.forbidden') : tr('error.warden'),
                  onClick: () => { if (canServer && !anyBusy) doCancel() },
                })))
      }

      const renderPanel = () => {
        if (typeof panelHref !== 'string' || panelHref === '') {
          return h('div', { className: 'dsmc-linkrow', 'data-disabled': '1' },
            h('span', null, tr('panel')),
            h('small', null, tr('panel.missing')))
        }
        return h('a', {
          className: 'dsmc-linkrow',
          href: panelHref,
          target: '_blank',
          rel: 'noopener noreferrer',
        },
          h('span', null, tr('panel')),
          h('small', null, '↗'))
      }

      const renderBody = () => {
        const rows = devices.length === 0
          ? [h('div', { className: 'dsmc-empty', key: 'empty' },
              devicesFailed ? tr('devices.unavailable') : tr('devices.empty'))]
          : devices.map(renderDevice)
        return h('div', { className: 'dsmc-body' },
          loadError === null ? null : h('div', { className: 'dsmc-error' }, loadError),
          notice === null
            ? null
            : h('div', { className: `dsmc-toast ${notice.tone === 'ok' ? 'ok' : 'bad'}` }, notice.text),
          status === null
            ? null
            : h('div', { className: 'dsmc-section' },
                h('div', { className: 'dsmc-section-head' },
                  h('b', null, tr('devices')),
                  h('span', { className: wardenUp ? 'dsmc-ok-pill' : 'dsmc-warn-pill' },
                    wardenUp ? tr('warden.ok') : tr('warden.down'))),
                wardenUp ? null : h('div', { className: 'dsmc-note', title: wardenHint }, tr('warden.note')),
                !wardenUp || harnessResponsive
                  ? null
                  : h('div', { className: 'dsmc-note' }, tr('warden.harnessDown')),
                rows),
          renderPanel(),
          renderBackup(),
          renderServer(),
          confirm === null
            ? null
            : h('div', { className: 'dsmc-confirm' },
                h('div', null, confirmText()),
                h('div', { className: 'dsmc-confirm-row' },
                  h('button', {
                    type: 'button',
                    className: 'dsmc-btn',
                    onClick: () => setConfirm(null),
                  }, tr('confirm.cancel')),
                  h('button', {
                    type: 'button',
                    className: 'dsmc-btn primary',
                    onClick: confirmNow,
                  }, tr('confirm.yes')))))
      }

      const trigger = h('button', {
        type: 'button',
        className: `dsmc-trigger${wide ? '' : ' rail'}`,
        'aria-label': tr('a11y.whale', { clients: clientsLabel(tr, count) }),
        'aria-haspopup': 'dialog',
        'aria-expanded': open ? 'true' : 'false',
        'data-open': open ? '1' : '0',
        onClick: toggleOpen,
      },
        h('span', { className: 'dsmc-mark' }, h(Whale, { size: wide ? 18 : 20 })),
        wide ? h('span', { className: 'dsmc-label' }, clientsLabel(tr, count)) : null,
        !wide && count > 0 ? h('span', { className: 'dsmc-badge' }, String(count)) : null)

      const panel = open
        ? h('div', {
            ref: panelRef,
            className: 'dsmc-panel',
            style: panelStyle(),
            role: 'dialog',
            'aria-label': tr('a11y.menu'),
          },
            h('div', { className: 'dsmc-head' },
              h(Whale, { size: 26 }),
              h('div', { className: 'dsmc-head-main' },
                h('b', null, tr('menu.title')),
                h('small', null, clientsLabel(tr, count) + ' · ' + tr('menu.sub'))),
              h('button', {
                type: 'button',
                className: 'dsmc-iconbtn',
                'aria-label': tr('a11y.close'),
                onClick: () => setOpen(false),
              }, '×')),
            renderBody(),
            h('div', { className: 'dsmc-foot' },
              h(ActionButton, {
                label: loading ? tr('loading') : tr('refresh'),
                disabled: anyBusy || loading,
                onClick: () => {
                  if (anyBusy || loading) return
                  refresh({ notice: { tone: 'ok', text: tr('toast.refreshed') } })
                },
              }),
              h('span', { className: 'dsmc-foot-note' },
                status === null
                  ? ''
                  : (status.harness && status.harness.version ? `v${status.harness.version} · ` : '')
                    + tr('updated', { time: formatClock(loadedAt === null ? now : loadedAt) }))))
        : null

      return h('div', { className: `dsmc-root${wide ? ' wide' : ' rail'}`, ref: rootRef },
        h('style', null, CSS),
        trigger,
        panel)
    }

    /** Register the whale block in the sidebar foot and its locale dictionary. */
    function apply(ctx) {
      const locale = ctx.get('locale')
      if (locale && typeof locale.register === 'function') {
        ctx.effect(() => locale.register(NS, MESSAGES), 'dsh-mobile-console: locale')
      }
      ctx.effect(() => ctx.slots.inject('sidebar.footer.action', () => ctx.slots.register({
        name: 'sidebar.footer.action',
        id: 'dsh-mobile-console',
        order: 50,
        locale: NS,
      }, withBoundary(ConsoleAction))), 'dsh-mobile-console: sidebar footer action')
    }

    exports.inject = ['slots']
    exports.apply = apply
    return module.exports
  },
})
