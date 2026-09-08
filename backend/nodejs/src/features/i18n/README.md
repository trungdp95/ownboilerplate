# Static i18n backend

Catalogs live in `locales/*.json` and are loaded into RAM once at process startup. Requests never query the database for translation text.

The database stores only `user_profiles.language` to synchronize preference between devices. Clients switch their bundled dictionary immediately, persist locally, then call `PATCH /i18n/user-language` in the background.

- `GET /i18n/languages`
- `GET /i18n/catalog/:locale?` — optional, cacheable endpoint for non-web clients
- `GET /i18n/user-language` — authenticated
- `PATCH /i18n/user-language` — authenticated; `{ "language": "en" }`

Locale resolution: `?lang`, `X-App-Language`, `Accept-Language`, default. Configure `I18N_DEFAULT_LOCALE` and `I18N_SUPPORTED_LOCALES`.
