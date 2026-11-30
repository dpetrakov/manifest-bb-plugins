# manifest — Manifest outreach workspace for bb

## Доступ в любом треде BB (0.18.0, ADR-053)

После авторизации инструменты Manifest по умолчанию доступны в любом треде и проекте BB.
Начиная с 0.19.2 их выдачу агентам можно сузить настройками ниже.
Плагин получает их список и схемы через MCP tools/list; права проверяет Manifest
при каждом запросе. Фокус справа задаёт контекст интерфейса и не ограничивает запись.
Агент создаёт и обновляет организации, сохраняет шаблоны mail_template_save,
работает с закупочным листом, каталогами и массовыми правками в пределах прав пользователя.
Отправка требует отдельного явного поручения и актуального fingerprint предпросмотра.
Серверные проверки данных, авторства, прав и конкурирующих изменений сохраняются.
Правила ниже о записи только в объектном чате и обязательных ручных кнопках
заменены ADR-053; интерфейс и история фокуса продолжают работать.

## Где агентам доступны инструменты (0.19.2)

В штатных настройках установленного плагина BB есть два строковых перечня:

| Настройка | Значение |
|---|---|
| `agentAllowedProjects` | Точные ID проектов BB. Например, `proj_example`. Имена проектов не подходят. |
| `agentAllowedHosts` | Точные ID или имена машин BB. Совпадение разрешает работу в любом проекте и в личных тредах без проекта. |

Элементы разделяются запятой, точкой с запятой или новой строкой; пробелы по краям
игнорируются. Сравнение точное и с учётом регистра, без масок и префиксов.
Достаточно совпадения проекта **или** машины. Если оба перечня пусты, сохраняется
доступ везде; пустой один перечень не отменяет ограничение другого.
Вне перечней `bb.agents.configure` возвращает пустые инструменты и навыки, без
инструкций Manifest. Проверяются только `context.project.id`, `context.host.id`
и `context.host.name`; название, текст и метаданные треда не участвуют.

Пример: `agentAllowedProjects = proj_example` и пустой `agentAllowedHosts`
разрешают инструменты только в указанном проекте. Пустой перечень проектов и
`agentAllowedHosts = bb-team` разрешают работу на этой машине в любом проекте.
ID и имя машины нужно брать из настроек соответствующего BB, а не из текста треда.

Настройка читается при загрузке плагина и обновляется при сохранении настроек.
Она действует при следующем создании сессии агента; уже запущенная сессия свой
каталог не меняет. Интерфейс, RPC панелей, фоновые службы и почтовый опрос работают
как прежде. Это выбор возможностей сессии, а не замена прав и токена Manifest.


A [bb](https://github.com/get-bb/bb) plugin that connects bb to **Manifest**, a private
operations service, and gives the team its supplier outreach workspace inside bb. The
plugin interface and the agent skill are in Russian.

- **Left: registry.** The plugin's own sidebar list «Потенциальные поставщики»
  (“Potential suppliers”): search and filters by region, country (with search inside
  the list), priority and status. A button in the sidebar footer, tinted in Manifest's
  soft green, switches the sidebar between the suppliers and the previous list;
  opening «Аутрич» (“Outreach”) switches it on by itself.
- **Right: card.** The «Карточка» (“Card”) tab: company details, countries, contact
  channels, contact persons, status, priority, comments and change history. Editing
  requires the `outreach.manage` permission in Manifest.
- **Middle: chat.** A bb thread bound to the company. The agent reads and edits it
  with Manifest tools within the user's permissions; each change is recorded in the
  history as «агент BB» (“bb agent”).

- **Dashboard (0.2.0).** The «Дашборд аутрича» page: today queue, funnel, regions,
  stagnation matrix, data quality and recent changes, with several topic chats. The
  topic agent filters the dashboard, shows live company lists and prepares bulk edits
  that a person applies or reverts.

Manifest is the MCP server and the only source of data and permissions. The plugin
keeps just an access token (a secret setting on the bb backend); the password is used
once to sign in.

## Install

Install the prebuilt package through the CLI connected to your bb server. An
agent can run this command on an enrolled machine: the CLI asks the bb server
to download and install the package on the server's computer.

```sh
bb plugin install npm:bb-plugin-manifest@latest
```

This route does not need Git or Xcode Command Line Tools. The first npm release
is 0.17.0. The existing Git source is also supported (and requires Git):

```sh
bb plugin install https://github.com/dpetrakov/manifest-bb-plugins --plugin manifest
```

Then open *Settings → Plugins → Manifest → «Подключение к Manifest»* (“Connection to
Manifest”) and enter the Manifest URL, your email and your plugin password. The
password is set in Manifest by an administrator («Пользователи и права» → «Плагин BB»)
or by yourself (click your name at the bottom of the Manifest menu).

## Layout

| Path | What it is |
|---|---|
| `server.ts` | Backend: settings, sign-in and sign-out, RPC for the panels, agent tools, agent configuration per company thread. |
| `app.tsx` | UI slots: sidebar list and its footer button, navigation pages, «Карточка» tab, directives, settings section. |
| `lib/mcp-client.ts` | Minimal MCP client over HTTPS (`tools/call`, Bearer token, actor kind header). |
| `lib/tools.ts` | Agent tool schemas and the list of tools available to panels. |
| `ui/` | React components: registry list, filters, card, connection settings; `SuppliersList.tsx` and `suppliers.css` — the sidebar list, its switch and the footer button tone. |
| `ui/dashboard/` | The outreach dashboard: page, widgets, topic filter, attention counter. |
| `ui/directives.tsx` | Message directives `::manifest-companies` and `::manifest-batch`. |
| `skills/manifest-outreach/` | Agent skill: registry rules and tool usage. |
| `PLUGIN_OVERVIEW.md` | Description shown inside bb (in Russian). |
| `tests/` | vitest (backend on a fake plugin host, UI with `renderSlot`) and `node:test` (MCP client). |

## Recovering from connection failures (0.18.1)

A temporary network failure no longer leaves an open panel stuck offline. The
plugin repeats read-only connection checks every 10 seconds while unavailable,
and when the window regains focus or network connectivity. Invalid credentials
require signing in again. The procurement sheet also provides explicit connection
and loading retry buttons. Data changes, emails and mailings are never replayed.

## Downloading mail attachments (0.18.3)

The company card shows incoming attachments with the sender's email, date,
subject, filename, size and download button. Individual incoming messages also
provide downloads. View permission is sufficient; expired files show an error.

Agent calls to `mail_inbound_file` and `mail_file` save the complete file in
the current thread's storage on its agent host. The result contains the local
path, size and SHA-256 instead of base64, so files bypass the 60,000-character
limit for ordinary tool output. The plugin validates the complete payload and
the host write, confines filenames to thread storage and never overwrites an
existing file. Requires the Manifest core tool `mail_inbound_file` (2026-11-09).

## Development

```sh
npm ci
npm run check          # tsc --noEmit + vitest + node:test
bb plugin build .      # dist/

# Optional: check the contract against a running Manifest
MANIFEST_URL=https://manifest.example.com MANIFEST_EMAIL=you@example.com MANIFEST_PASSWORD=… \
  node --experimental-strip-types --test tests/mcp-client.test.mjs
```

The plugin is developed together with Manifest and published to
[manifest-bb-plugins](https://github.com/dpetrakov/manifest-bb-plugins) by a release
script. The Manifest contract is version 1 (`manifest_whoami.contract`); on a mismatch
the plugin asks to be updated instead of failing.

### Publishing a prebuilt npm package

Keep the package name `bb-plugin-manifest` so the bb plugin id stays `manifest`.
The `files` allowlist includes the built bundles, their metadata, the plugin
sources, icons, skill, and proprietary license. Tests and local settings are
excluded. `npm pack` runs `prepack` to rebuild bundles for the package version.

```sh
npm run check
npm pack --dry-run
npm pack --pack-destination /absolute/path/to/release
```

Inspect the archive before publishing. It must contain `dist/server.js`,
`dist/server.meta.json`, `dist/app.js`, `dist/app.meta.json`, and `dist/app.css`;
both metadata files must match the package id and version. Log in with
`npm login --auth-type=web --registry=https://registry.npmjs.org/`, then publish
the reviewed archive:

```sh
npm publish /absolute/path/to/release/bb-plugin-manifest-X.Y.Z.tgz --access public --registry=https://registry.npmjs.org/
```

Complete any npm authentication prompt yourself. A successful `npm publish`
exit alone does not prove availability: the first release can temporarily show
only a `0.0.0-stage` placeholder. Check that the actual version is visible,
`latest` points to it, and `dist.integrity` matches the reviewed archive:

```sh
npm view bb-plugin-manifest@X.Y.Z version dist.integrity
npm view bb-plugin-manifest dist-tags
```

If a version is staged for maintainer approval, use the npm website or
`npm stage list` and `npm stage approve` (requires npm 11.15+ and 2FA). Do not
publish the same version again to work around a pending release. After checking
the registry, test a fresh npm install in a separate bb server.
Every subsequent release needs a new version. Users installed with `@latest` update with
`bb plugin update manifest`. An existing Git installation keeps tracking Git;
do not remove it just to switch sources, because removal deletes its settings.

## License

Proprietary, not open source. See [LICENSE](https://github.com/dpetrakov/manifest-bb-plugins/blob/main/LICENSE).


## Закупочно-экспортные партнёры

В списке организаций выберите «Экспортные партнёры» и нужную страну.
Роль `export_partner` отделена от товарных поставщиков; одна карточка может иметь
обе роли. Профиль партнёра хранит возможности и доказательства, включая обе
схемы финансирования. Товарное покрытие не является рейтингом партнёра.
Шаблоны для RFI используют аудиторию `export_partner`; история и запреты контакта
проверяются по организации, а не сбрасываются сменой роли.
