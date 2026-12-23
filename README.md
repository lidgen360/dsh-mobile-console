# dsh-mobile-console

Бандл DeepSeek Harness для «меню-блока» DSH Mobile: китёнок в подвале сайдбара,
меню со спаренными устройствами, полным доступом, бэкапами, ссылкой на панель
владельца и кнопками перезапуска харнеса/сервера.

Контракт API и зоны ответственности: [SENIOR-VERSION.md](https://github.com/kvaziman85-dotcom/dsh-pair-access/blob/main/docs/archive/SENIOR-VERSION.md)
(§5 — Console API, §9 — зоны записи, §10 — критерии приёмки; архив — история решений,
код и этот README — источник истины).

## Что даёт

- **Сайдбар.** Регистрация в слоте `sidebar.footer.action` (list, props `{wide}`):
  - развёрнутый сайдбар — строка «китёнок · N клиентов»;
  - свёрнутый рейл — китёнок с бейджем количества.
- **Поповер-меню** по клику: устройства (имя, scope, роль, дата, «Отозвать»,
  тумблер «Полный доступ»), ссылка «Панель владельца», бэкап (последний +
  «Создать бэкап»), «Перезапустить харнес», «Перезагрузить сервер»,
  «Выключить сервер» (подтверждение + таймер отмены), «Обновить».
- **Честные ошибки:** недоступный warden показывается в меню и выключает
  зависящие от него кнопки; серверные ответы `forbidden` объясняются как
  «нужна роль main».
- **Ссылка «Панель владельца» — на том origin, где открыт харнес.** Хост отдаёт
  адрес из `panel-url` (LAN-адрес, он нужен телефону), но клиент сохраняет путь
  и ключ и подставляет `location.origin`. Иначе из публичного туннеля
  (`https://tim.lidogenerator.top`) строка ведёт на недостижимый `192.168.x.x` —
  «панель никуда не ведёт» (дефект 04.12.2026). Для LAN-адреса поведение
  прежнее; путь и ключ берутся и из `/status` (`pairing.panelUrl`), поэтому
  строка жива даже когда `/devices` отказал.

## Host API

База: `/dsh-mobile-console`, все ответы JSON с `cache-control: no-store`
(кроме `/brand/whale.svg`).

| Метод | Путь | Права |
|---|---|---|
| GET | `/status` | владелец, спаренное устройство — всегда |
| GET | `/devices` | владелец, спаренное устройство — всегда |
| POST | `/devices/:id/revoke` | владелец или роль `main` |
| POST | `/devices/:id/full-access` | владелец или роль `main` |
| GET | `/backups` | владелец, спаренное устройство — всегда |
| POST | `/backups` | владелец, роли `main` и `member` |
| POST | `/harness/restart` | владелец, роли `main` и `member` |
| POST | `/server/reboot` | владелец или роль `main` |
| POST | `/server/shutdown` | владелец или роль `main` |
| POST | `/server/cancel` | владелец или роль `main` |
| GET | `/brand/whale.svg` | без авторизации (знак продукта) |

Авторизация: владелец по `ctx.connection.admit(req)` **или** ключ панели
`?key=` (сравнение постоянным временем по SHA-256 дайджестам). Спаренное
устройство получает список прав в `you.actions`; отказ — `403 {error:"forbidden",
needed:"main"}`.

Действия с устройствами уходят в `dsh-pair-access` по loopback с ключом панели
(`POST /dsh-pair/revoke`, `POST /dsh-pair/device`). Если `dsh-pair-access` старее
0.3.0 и второго эндпоинта нет, тумблер полного доступа отвечает
`502 {error:"pair-access-endpoint-missing"}` с понятной подсказкой — локальный
реестр консоль не правит.

Серверные действия, бэкапы и перезапуск проксируются в warden
(`http://127.0.0.1:3091`, заголовок `x-warden-token` из `warden.token`).
Warden недоступен → `503 {ok:false, error:"warden-unavailable", hint}`.

## Конфиг строки

```yaml
- insert:
    - id: dsh-mobile-console
      name: dsh-mobile-console
      config:
        pairAccessDir: '~/.dsh/dsh-pair-access'
        wardenUrl: 'http://127.0.0.1:3091'
        wardenTokenFile: '~/.dsh/dsh-pair-access/warden.token'
```

Дефолты те же и заданы в `src/host/state.js`; `~` раскрывается.

## Установка и проверка

```bash
# из сессии Harness с full access: plugin_manager action=install_bundle,
# target=/path/to/dsh-mobile-console (перезапуск не нужен)

node --check index.js && node --check lib/client.js
node --test tests/                                    # юнит-тесты проекций и отказа warden

curl -s "http://127.0.0.1:3080/dsh-mobile-console/status?key=$(cat ~/.dsh/dsh-pair-access/panel.key)"
# → {"ok":true,...} — ключ панели не печатать
```

Отображение в живом клиенте проверяется через `cordis_inspect_query`
(client `Slots`, root `sidebar.footer.action`): в `occupants` должен появиться
`id: 'dsh-mobile-console'`.

## Ограничения

- Без warden кнопки сервера/перезапуска/бэкапа выключены — это ожидаемое
  состояние, а не ошибка консоли.
- Тумблер полного доступа проксируется в `POST /dsh-pair/device` плагина
  `dsh-pair-access` (0.3.0+). На более старом плагине он честно отвечает
  `502 pair-access-endpoint-missing` с подсказкой, локальный реестр не правится.
- Визуальная проверка без управления браузером ограничена: тема и вид китёнка
  проверяются по CSS-токенам и регистрации слота.

## Нашли баг?

Если что-то не работает или ведёт себя странно, [создайте issue](https://github.com/kvaziman85-dotcom/dsh-mobile-console/issues/new?template=bug_report.md).
Приложите скриншот, версию консоли и DeepSeek Harness, ОС и Node.js, шаги до ошибки и лог:
так починим быстрее. Идеи и вопросы тоже приветствуются в
[Issues](https://github.com/kvaziman85-dotcom/dsh-mobile-console/issues).

> Уязвимости и утечки ключей не в Issues, а приватно: [SECURITY.md](SECURITY.md).

## Сделано в Lidgen 360

[![Lidgen 360](assets/whale.svg)](https://lidogenerator.top/?utm_source=dsh-mobile-console&utm_medium=readme&utm_campaign=brand)

Консоль развивает команда [Lidgen 360](https://lidogenerator.top/?utm_source=dsh-mobile-console&utm_medium=readme&utm_campaign=brand) —
сайты и лендинги, которые приносят клиентов.

## Лицензия

MIT © 2026 Lidgen 360 — см. [LICENSE](LICENSE).
