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
        'backup.agent': 'Бэкап: я',
        'backup.workspaces': 'Бэкап: папки',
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
        'backup.agent': 'Backup: me',
        'backup.workspaces': 'Backup: folders',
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

    /**
     * Owner panel link on the origin the owner is actually browsing.
     *
     * pair-access advertises a LAN address (`~/.dsh/dsh-pair-access/panel-url`),
     * which is right for a phone on the same Wi-Fi and dead for a browser opened
     * through the public tunnel: there the LAN address does not route, so the
     * menu row behaved like a link that leads nowhere. The console always runs
     * inside the harness that serves the panel, so keep the path and the key
     * and swap in the current origin.
     *
     * @param {unknown} advertised panel URL returned by the host API
     * @returns {string|null} link for the popover, null when there is none
     */
    function ownerPanelHref(advertised) {
      if (typeof advertised !== 'string' || advertised.trim() === '') return null
      const raw = advertised.trim()
      if (typeof window === 'undefined' || typeof window.location === 'undefined') return raw
      try {
        const url = new URL(raw, window.location.origin)
        if (!url.pathname.endsWith('/dsh-pair/panel')) return raw
        return `${window.location.origin}${url.pathname}${url.search}`
      } catch {
        return raw
      }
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

    /**
     * The approved DSH Mobile mark (same paths as the app icon and the site):
     * the whale with bulging eyes. Geometry is canonical; the colour comes from
     * `currentColor` and the eye sockets are mask holes, so the mark follows the
     * sidebar theme instead of being redrawn in its own palette.
     */
    const WHALE_VIEW_BOX = '338 650 1373 748'
    const WHALE_BODY = "M 777.461 650.419 C 800.165 649.66 830.989 652.199 853.306 655.492 C 992.053 676.322 1113.96 758.72 1185.02 879.696 C 1197.15 900.264 1208 921.555 1217.53 943.449 C 1225.22 961.57 1231.79 980.019 1239.6 998.218 C 1266.19 1061.47 1340.29 1118.07 1410.79 1097.29 C 1478.61 1077.3 1493.5 1001.72 1426.33 968.902 C 1409.11 960.491 1393.34 953.296 1378.68 941.295 C 1334.9 905.456 1312.97 836.43 1340.4 784.63 L 1341.07 783.393 C 1352.41 821.546 1382.46 837.064 1420.27 842.901 C 1441.95 846.248 1457.27 842.288 1477.97 855.87 C 1501.33 871.189 1509.54 889.428 1515.77 915.127 C 1525.76 880.463 1547.52 856.833 1585.46 854.236 C 1606.66 853.743 1625.65 855.76 1646.28 848.892 C 1674.47 839.51 1691.83 823.327 1705.46 796.98 C 1713.36 827.071 1712.93 858.612 1702.14 887.982 C 1688.39 925.275 1660.46 955.621 1624.43 972.405 C 1611.2 978.437 1596.71 982.108 1583.23 988.232 C 1548.05 1004.22 1533.49 1031.59 1524.58 1067.41 C 1501.99 1158.31 1435.26 1229.06 1351.34 1267.77 C 1319.28 1283.6 1275.63 1294.06 1240.21 1296.97 C 1231.52 1277.45 1232.83 1260.7 1223.31 1241.79 C 1208.51 1212.42 1184.51 1199.53 1154.88 1189.53 C 1195.66 1222.36 1203.2 1249.6 1215.98 1296.95 C 1225.34 1331.66 1261.18 1361.08 1293.2 1376.32 C 1231.68 1415.21 1148.5 1398.78 1096.93 1350.88 C 1051.8 1308.96 1032.63 1256.3 1029.49 1195.91 C 1021.99 1195.92 1014.5 1195.83 1007.01 1195.64 C 1007.44 1233.31 1016.48 1262.92 1029.28 1297.51 C 907.933 1295.79 782.972 1297.36 661.31 1297.4 L 570.168 1297.4 C 544.538 1297.41 519.346 1298.44 494.114 1293.93 C 403.793 1277.8 339.474 1198.01 337.848 1106.5 C 335.873 995.388 388.124 876.012 462.432 794.605 C 546.334 702.688 653.91 655.632 777.461 650.419 z"
    const WHALE_SOCKETS = ["M 527.066 902.487 C 604.952 900.541 669.766 961.904 672.081 1039.78 C 674.395 1117.65 613.339 1182.76 535.476 1185.44 C 457.089 1188.14 391.453 1126.59 389.123 1048.19 C 386.793 969.791 448.658 904.446 527.066 902.487 z", "M 839.575 903.695 C 917.053 894.294 987.471 949.513 996.815 1027 C 1006.16 1104.48 950.89 1174.86 873.398 1184.15 C 795.986 1193.43 725.696 1138.23 716.361 1060.82 C 707.026 983.416 762.176 913.086 839.575 903.695 z"]
    const WHALE_PUPILS = ["M 549.177 967.759 C 571.222 963.548 592.507 978.005 596.719 1000.05 C 600.931 1022.09 586.475 1043.38 564.43 1047.59 C 542.384 1051.81 521.097 1037.35 516.885 1015.3 C 512.673 993.256 527.131 971.97 549.177 967.759 z", "M 867.861 967.754 C 890.053 963.782 911.227 978.665 915.005 1000.89 C 918.782 1023.12 903.714 1044.16 881.456 1047.74 C 859.471 1051.28 838.743 1036.44 835.012 1014.49 C 831.281 992.534 845.942 971.677 867.861 967.754 z"]

    /** Approved whale mark; `uid` keeps the mask id unique per rendered instance. */
    function Whale(props) {
      const size = props && props.size ? props.size : 20
      const uid = props && props.uid ? String(props.uid) : 'inline'
      const maskId = 'dsmc-whale-mask-' + uid
      return h('svg', {
        viewBox: WHALE_VIEW_BOX,
        width: size,
        height: size,
        'aria-hidden': 'true',
        focusable: 'false',
        style: { display: 'block', flex: '0 0 auto' },
      },
        h('defs', null,
          h('mask', {
            id: maskId,
            maskUnits: 'userSpaceOnUse',
            x: '338',
            y: '650',
            width: '1373',
            height: '748',
          },
            h('path', { d: WHALE_BODY, fill: '#fff' }),
            WHALE_SOCKETS.map((d, index) => h('path', { key: 's' + index, d, fill: '#000' })),
            WHALE_PUPILS.map((d, index) => h('path', { key: 'p' + index, d, fill: '#fff' })))),
        h('rect', {
          x: '338',
          y: '650',
          width: '1373',
          height: '748',
          fill: 'currentColor',
          mask: `url(#${maskId})`,
        }))
    }

    const CSS = `
      .dsmc-brand { position: relative; display: inline-flex; align-items: center; justify-content: center; color: #fff; }
      /* Тёмная тема — белый знак, светлая — синий логотипный. */
      @media (prefers-color-scheme: light) { .dsmc-brand { color: #0f1b71; } }
      .dsmc-brand-count { position: absolute; right: -7px; bottom: -5px; min-width: 14px; height: 14px; padding: 0 3px;
        border-radius: 7px; background: #3b82f6; color: #fff; font-size: 9.5px; font-weight: 700; line-height: 14px;
        text-align: center; box-shadow: 0 0 0 2px rgba(11, 14, 20, .9); }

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
/* Primary action keeps the product blue instead of the theme brand token: in a
   light theme that token resolves to white, which painted a white button with
   white text — the "empty" bar owners reported. */
.dsmc-btn.primary { background: #3b82f6; border-color: #3b82f6; color: #ffffff; font-weight: 600; }
.dsmc-btn.primary:hover:not([disabled]) { background: #2f6fe0; border-color: #2f6fe0; color: #ffffff; }
.dsmc-btn[disabled], .dsmc-btn.primary[disabled] { color: rgba(255, 255, 255, .55); }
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

    /**
     * Compact whale mark beside the sidebar brand: the approved DSH Mobile mark
     * with the paired-client count. Reads only `/status`, keeps the last answer
     * and never throws — a failed request leaves a plain mark behind.
     */
    function BrandMark(props) {
      const size = props && typeof props.size === 'number' ? props.size : 24
      const [count, setCount] = useState(null)

      useEffect(() => {
        let alive = true
        const load = async () => {
          try {
            const response = await fetch(`${API}/status`, {
              credentials: 'same-origin',
              headers: { accept: 'application/json' },
            })
            if (!response.ok) return
            const data = await response.json()
            const devices = data && data.devices
            const next = devices && typeof devices.count === 'number' ? devices.count : null
            if (alive && next !== null) setCount(next)
          } catch {
            /* mark stays plain */
          }
        }
        load()
        const timer = setInterval(load, 20_000)
        return () => {
          alive = false
          clearInterval(timer)
        }
      }, [])

      const word = count === null ? '' : pluralForm(count)
      const label = count === null
        ? 'DSH Mobile'
        : `DSH Mobile: ${count} ${word} подключён${count === 1 ? '' : 'о'}`
      return h('span', {
        className: 'dsmc-brand',
        title: label,
        'aria-label': label,
        role: 'img',
      },
        h(Whale, { size: Math.max(16, size), uid: 'brand' }),
        count !== null && count > 0
          ? h('span', { className: 'dsmc-brand-count', 'aria-hidden': 'true' }, String(count))
          : null)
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
          // /status answers for every allowed role, so the owner panel row keeps
          // working even when /devices is refused or fails.
          const statusPanel = ownerPanelHref(statusData && statusData.pairing ? statusData.pairing.panelUrl : null)
          if (statusPanel !== null) setPanelHref(statusPanel)
          try {
            const devicesData = await apiGet('/devices')
            setDevices(Array.isArray(devicesData.devices) ? devicesData.devices : [])
            setDevicesFailed(false)
            const devicesPanel = ownerPanelHref(devicesData.panelUrl)
            if (devicesPanel !== null) setPanelHref(devicesPanel)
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

      const doBackup = (profile) => {
        activate('backup:' + profile, () => apiPost('/backups', { profile }), (result) => tr('backup.created', {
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
          h('div', { className: 'dsmc-actions' },
            h(ActionButton, {
              label: anyBusy ? tr('loading') : tr('backup.agent'),
              primary: true,
              disabled: !canBackup || anyBusy,
              reason: wardenUp ? tr('error.forbidden') : tr('error.warden'),
              onClick: () => { if (canBackup && !anyBusy) doBackup('agent') },
            }),
            h(ActionButton, {
              label: tr('backup.workspaces'),
              disabled: !canBackup || anyBusy,
              reason: wardenUp ? tr('error.forbidden') : tr('error.warden'),
              onClick: () => { if (canBackup && !anyBusy) doBackup('workspaces') },
            })))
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
        // Спаренное устройство не должно даже видеть строку «Панель владельца»:
        // ссылка открывает owner-панель, а устройству это не положено.
        if (you !== null && you.kind !== 'owner') return null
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
        h('span', { className: 'dsmc-mark' }, h(Whale, { size: wide ? 18 : 20, uid: 'trigger' })),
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
              h(Whale, { size: 26, uid: 'menu' }),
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

      // Тот же китёнок со счётчиком — рядом с названием сборки, чтобы статус
      // доступа был виден не только в подвале сайдбара.
      ctx.effect(() => ctx.slots.inject('sidebar.brand.mark', () => ctx.slots.register({
        name: 'sidebar.brand.mark',
        // Явно ниже официального знака (priority 0): иначе в слот приходит
        // вторая регистрация с тем же priority 0 и падает
        // "single slot sidebar.brand.mark already has a registration".
        priority: -1,
        locale: NS,
      }, withBoundary(BrandMark))), 'dsh-mobile-console: brand mark')
    }

    exports.inject = ['slots']
    exports.apply = apply
    return module.exports
  },
})
