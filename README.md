# Appifylab Frontend

Next.js 16 + React 19 frontend for the Appifylab social feed application.

## What This Frontend Does

- Provides the login and registration pages.
- Renders the protected social feed.
- Talks to the Laravel API using bearer access tokens.
- Keeps the original HTML template look and feel while replacing the static behavior with React state.

## Implemented UI and Behavior

- Auth pages:
	- Login
	- Registration
- Feed composer:
	- Create a post with text and optional image
	- Set privacy to public or private
	- Reuse the same composer for edit mode
	- Reset the composer after successful submit to avoid duplicate posting
- Post interactions:
	- Like / unlike posts
	- Open comments only when requested
	- Create replies and likes on comments/replies
	- Post image previews use a consistent wide aspect ratio
- Comment loading strategy:
	- The feed does not preload full comment trees
	- Comment data is fetched from the backend only when the comment button is used
	- New comments render immediately from the API response
	- Previous comments are loaded from the backend on demand
- Reusable client components:
	- `Composer` for both create and edit
	- `Confirm` for generic confirmations
	- `FollowButton` for follow/unfollow across the feed

## Architecture Decisions

- The feed now keeps the initial payload smaller by not shipping nested comment trees in the first posts response.
- The same composer component is used for create and edit so there is a single source of truth for privacy, image handling, and validation.
- The delete confirmation is a shared component so future confirmation prompts can reuse the same UI and behavior.
- Post images use a fixed media ratio so long images do not break the card layout.
- Notification and follow state are handled in React state rather than by template scripts.

## Routes

- `/login`
- `/register`
- `/feed`

## Environment

Create a local env file and point it at the backend API:

```bash
cp .env.example .env.local
```

```env
NEXT_PUBLIC_API_URL=http://localhost:8000/api
```

For production deployment the app uses:

```env
NEXT_PUBLIC_API_URL=https://api-appifylab.faisal.one/api
```

## Local Setup

1. Install dependencies

```bash
npm install
```

2. Start the development server

```bash
npm run dev
```

Frontend URL locally:

```text
http://localhost:3000
```

## Build and Quality Checks

```bash
npm run lint
npm run build
```

## Production Deployment

- Live frontend domain: `https://appifylab.faisal.one`
- Served by Nginx as a reverse proxy to a separate PM2 process.
- The production frontend runs from `/var/www/appifylab-frontend` on the server.
- The frontend repo is separate from the backend repo so each side can be deployed and updated independently.

## Notes

- This frontend expects the backend to allow credentials and the frontend origin in CORS.
- Static template assets are served from `public/assets`.
- The app uses the backend API for follow lists, feed posts, comments, and notifications.
