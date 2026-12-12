# Miadhan — repository upload package

This is the source tree extracted from the supplied project archive.

## Security
- `.env` was intentionally excluded. Never commit private environment files.
- Copy `.env.example` to `.env` locally and fill in the Supabase project URL and publishable key.
- Never put a Supabase service-role key or other server secret in a client app.

## Install
```bash
npm ci
npx expo start
```

Review `SUPABASE_SETUP.md` for backend setup. The bundled SQLite databases, audio, fonts, and image assets are retained.
