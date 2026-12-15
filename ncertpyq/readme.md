# NEELAXMI NCERT PYQ Reader

The NCERT PYQ application is served from `ncertpyq/public/` and is exposed through the root site's Vercel rewrites. The project includes a Firebase-authenticated chapter reader and supporting account, referral, checkout and server-side workflows.

## Main frontend

- `public/index.html` — reader entry page.
- `public/pyq.html` — PYQ and purchase/signup experience.
- `public/chapters.json` — chapter-to-PDF source mapping.
- `public/drive-config.js` — chapter display and Drive-related configuration.
- `public/firebase-config.js` — Firebase client configuration.
- `public/auth.js` — authentication behavior.
- `public/reader.js` — PDF reader behavior.
- `public/profile.html` and `public/profile.js` — profile and account tools.
- `public/referral.js` — referral-related frontend behavior.
- `public/subscription.js` — subscription-related frontend behavior.
- `public/site-config.js` and `public/branding.js` — shared site configuration and branding behavior.

The public directory also contains supporting pages for about, contact, checkout, dashboard, privacy and terms.

## Application capabilities

The codebase includes Firebase Authentication, chapter PDF reading, page navigation and progress retention, visual watermarking, profile tools, referral/reward flows, checkout/order submission, feedback/review features and Google Drive PDF delivery.

Backend-dependent features require the matching Firebase rules, Vercel environment variables and third-party integrations. Do not assume that a workflow is production-ready solely because its frontend is present.

## Backend and deployment

- Vercel API adapters: `/api/ncertpyq/`
- Legacy Netlify function sources: `netlify/functions/`
- Shared Vercel deployment and environment-variable guide: `../VERCEL_MIGRATION.md`

The Vercel adapters and legacy Netlify sources are retained together for migration compatibility and rollback. Configure secrets only in the hosting provider's environment settings; never commit private keys, service-account files, Telegram bot tokens or internal secrets.

Before production use, verify Firebase Authentication settings, Firestore security rules, chapter PDF access, order processing, payment/OCR handling, Telegram webhook authentication and administrative authorization.

## Local development

Serve the repository through an HTTP development server or a configured Vercel preview. Do not open the application directly through `file://`; its browser modules and API requests require an HTTP(S) origin.
