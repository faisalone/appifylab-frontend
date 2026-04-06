# Appifylab Frontend

Next.js 16 + React 19 frontend for authentication and social feed features.

## Features

- Template-preserving pages:
	- Login
	- Registration
	- Feed
- Auth flow:
	- Login/register via backend API
	- Access token usage in Authorization header
	- Automatic retry after refresh on 401
- Feed flow:
	- Create public/private post
	- Post likes
	- Comment creation
	- Reply creation
	- Comment/reply likes

## Setup

1. Install dependencies

```bash
npm install
```

2. Create local env file

```bash
cp .env.example .env.local
```

3. Configure backend API URL

```env
NEXT_PUBLIC_API_URL=http://localhost:8000/api
```

4. Start development server

```bash
npm run dev
```

Frontend URL: `http://localhost:3000`

## Build and Lint

```bash
npm run lint
npm run build
```

## Routes

- `/login`
- `/register`
- `/feed`

## Notes

- This frontend expects the backend to be running with CORS credentials enabled.
- Static template assets are served from `public/assets`.
