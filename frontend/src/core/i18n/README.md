# Static frontend i18n

Both locale JSON files are bundled with the app. `setLocale()` changes React state and `document.lang` immediately, persists to localStorage, then synchronizes the authenticated user's preference in the background.

Use `useI18n()` for `locale`, `setLocale` and `t`. Open `/i18n-demo` to verify switching without a backend or network.
