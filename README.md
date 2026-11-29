# Dear Wafa 💌

A mobile-first, romantic surprise website for Wafa. This repository is being developed in stages.

## Current stage: visitor foundation

- Magical animated intro before the password screen.
- Password form wired to a server-side authentication API contract.
- Responsive visitor shell with page navigation, back/next controls and page selector.
- Journey progress indicator.
- Accessibility settings: text size, reduced motion and higher contrast.
- Twelve-page Wafa-focused visitor experience with a birthday welcome, letter, balloon game, compliment cannon, three interactive gifts, a heart-catching arcade, ten promises, wish jar, flower garden, 100 reasons, a star-message sky and final message. The reference project's photos and photo gallery are intentionally excluded.

## Authentication configuration

The visitor password gate uses the existing server-side Pages Functions. Keep the `VISITOR_PASSWORD` and `SESSION_SECRET` environment variables private in Cloudflare Pages; never put them in this repository.

## Important: secure access is not configured yet

The frontend calls these same-origin endpoints:

- `POST /api/auth/unlock` with JSON `{"password":"…"}`; expected success response: `{"authenticated":true}`.
- `GET /api/auth/session`; expected success response: `{"authenticated":true}`.

The backend must verify the password using a server-side secret and issue a secure HttpOnly session cookie. The password must never be placed in frontend JavaScript, HTML, Git history, or public repository settings. Until the backend is deployed, the password screen will report that secure access is not connected. Do not upload private photos yet.

## Local preview

Open `index.html` in a browser or use a local static server. The intro and password UI can be inspected, but entering the site requires the authentication API to be configured.

## Planned technical architecture

- Cloudflare Pages for hosting
- Cloudflare Workers for authentication and protected APIs
- Cloudflare D1 for content, progress and limited analytics
- Cloudflare R2 for private media

These services still need to be configured. No deployment or live authentication is implied by the current frontend commit.

## Personalisation still to add

- Personal letter and relationship message
- Optional scrapbook content can be added later only if requested; no photos are currently included
- User-provided music/audio
- Birthday date and birthday content
- 100 reasons, 10 promises, secret messages and final signature
- Expanded games, surprises, visitor responses and admin dashboard

## Visitor authentication backend

Cloudflare Pages Functions are included for the password gate:

- `POST /api/auth/unlock` checks the visitor password on the server and sets a signed, eight-hour `HttpOnly`, `Secure`, `SameSite=Strict` session cookie.
- `GET /api/auth/session` checks whether that session is still valid.
- Shared signing and cookie helpers live in `functions/_utils/session.js`.

Before deployment, create a Cloudflare Pages project connected to this repository and add these **secret** environment variables under the Pages project's settings:

1. `VISITOR_PASSWORD` — choose a fresh private password. Do not send it in chat or commit it to GitHub.
2. `SESSION_SECRET` — a randomly generated secret with at least 32 characters. Keep it private.

Set the variables for the production environment (and preview environment only if you intend to test there). Redeploy after adding or changing secrets. The API deliberately returns a configuration error until both secrets are present.

The current visitor session lasts eight hours. The current visitor experience is image-free: no personal photos or imported image assets from the reference project are included. Rate limiting and the remaining admin authentication / private-media controls are still future work; do not upload private photos until those controls are complete. This code has been committed but has not yet been deployed or tested against a live Cloudflare Pages project.

## Privacy notes

A client-side password prompt is not security. Private pages and media require server-side authentication and protected storage. Browser-based photo-download prevention cannot be guaranteed.