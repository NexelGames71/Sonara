# Sonara Frontend

Next.js frontend for Sonara.

## Vercel setup

Import this repository into Vercel as a Next.js project. The repository root is already the frontend app root.

Build command:

```bash
npm run build
```

Install command:

```bash
npm install
```

Required environment variables:

```bash
NEXT_PUBLIC_APPWRITE_ENDPOINT=
NEXT_PUBLIC_APPWRITE_PROJECT_ID=
NEXT_PUBLIC_APPWRITE_PROJECT_NAME=Sonara
NEXT_PUBLIC_API_URL=
SONARA_API_URL=
SONARA_API_KEY=
```

Use `NEXT_PUBLIC_API_URL` for the deployed Sonara backend URL. Keep `SONARA_API_KEY` server-side only; do not expose it with a `NEXT_PUBLIC_` prefix.
