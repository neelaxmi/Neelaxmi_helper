# NEELAXMI — THE HELPER

NEELAXMI is a student-built learning ecosystem that brings free study resources, exam practice, revision tools, educational content and student-focused digital utilities into one place. The platform is primarily designed for **NEET UG**, **JEE Main** and **CBSE** learners.

The project aims to make useful learning support easier to access, especially for students who cannot rely on expensive coaching or paid resources.

> **Project status:** This README describes the features and code areas present in the repository. A page, button, API route or integration being present in source code does not by itself confirm that its production configuration or end-to-end workflow is currently operational. See the deployment and verification sections before relying on backend-dependent features.

---

## Study library

The root `index.html` is the main website and central entry point. Its **Your study library** section links to the following resources:

| Feature | Repository path / route | Purpose |
| --- | --- | --- |
| Test Analysis | `/resources/Testanalysisneelaxmi/index.html` | Mock-test performance analysis, subject-wise review and mistake tracking |
| Quiz Bank | `/quiz/index.html` | Entry point for quiz collections and practice tools |
| Handwritten Notes | `/notes/index.html` | Study notes and revision material |
| Flashcards | `/flashcards/index.html` | Quick recall and spaced revision |
| NEET Previous Year Papers | `/pyqncert/neet.html` | NEET PYQ practice |
| JEE Previous Year Papers | `/pyqncert/jee.html` | JEE Main PYQ practice |
| Highlighted NCERT | `/pyqncert/` | NCERT-focused highlighted content |
| Mind Map Studio | `/mindmap/mindmap.html` | Create, edit and export chapter mind maps |
| CBT to PDF | `/quiz/cbttopdf.html` | Convert PDF question material into a quiz workflow |
| CBSE Material | `/cbse/index.html` | Board-aligned learning material |
| NEET UG Guide | `/Guides/neet-ug-roadmap.html` | NEET exam and preparation guidance |
| Important Resources | `/resources/index.html` | Curated learning links |
| Class Updates | `/teachers/classupdates.html` | Class, quiz and teacher-related updates |

The homepage also contains project information, the ecosystem/projects area, guides, team information, community links, app downloads and contact/feedback sections.

## NEELAXMI FocusTube

**FocusTube** is the NEET-focused YouTube distraction-control project.

- Landing page: `/focustube/`
- Privacy information: `/focustube/privacy.html`
- Browser extension package: `/focustube/neelaxmi-focustube-extension.zip`
- Extension download is linked from the FocusTube landing page.
- The landing page includes a filtering-flow explanation, an interactive illustrative decision demo, a CSS-animated installation walkthrough and an embedded installation video.
- The product concept is to prioritize explicitly approved educational channels and reduce distractions such as unrelated videos and Shorts.

The landing-page demo is illustrative; it is not a live connection to the extension or its AI verification service. Confirm the extension's installed version and backend configuration separately before assuming every advertised filtering workflow is active.

## Quizzes and exam practice

The `quiz/` directory contains the quiz entry points and supporting scripts/pages, including:

- Quiz collections and launch pages
- Quiz and CBT-style test flows
- Question and answer processing engines
- Scoring and result handling
- Student dashboard and mistake-review related features
- Quiz authentication pages and scripts
- Battle-mode pages and scripts
- PDF-to-quiz conversion
- Video-related quiz support

The repository also contains a Vercel API route for quiz submission at `/api/quiz-submit` and a legacy Netlify function source under `netlify/functions/`. The offline Test Mode workflow is intended to preserve an attempt locally while offline and sync it when connectivity returns. Verify the deployed API and Firebase permissions before relying on synchronization.

## NCERT PYQ Reader

The `ncertpyq/` directory contains the NCERT PYQ reader application, its public frontend, Firebase client configuration files, chapter data and supporting backend sources.

The application code includes:

- Firebase Authentication-based signup/login
- Chapter and PDF reading experience
- Chapter progress/resume behavior and page navigation
- Watermarking and reader presentation controls
- Profile and subscription-related screens
- Referral codes, rewards and withdrawal request flows
- Checkout and order submission screens
- Feedback and review-related features
- Google Drive PDF delivery support
- Telegram notification and administrative workflow integrations

Vercel adapters for the NCERT PYQ API are under `api/ncertpyq/`. The original Netlify function sources remain under `ncertpyq/netlify/functions/` for migration compatibility and rollback. Payment, OCR, Telegram, referral and subscription workflows depend on correctly configured server environment variables, Firebase rules and third-party services; source presence is not proof of a successful live transaction.

## Test Analysis

The standalone Test Analysis project is located at `resources/Testanalysisneelaxmi/`. It includes a public landing page and dashboard-oriented test analysis tools. Its codebase includes Firebase authentication/Firestore integration and charting and mistake-analysis functionality. Review its own README and implementation notes for project-specific details, and verify Firebase configuration and security rules before production use.

## Learning content and supporting sections

- `notes/` — notes landing page and related learning material.
- `flashcards/` — flashcard revision experience.
- `pyqncert/` — NEET/JEE PYQ and NCERT entry pages.
- `cbse/` — CBSE learning material.
- `Guides/` — exam and preparation guides.
- `blogs/` — educational articles and project updates.
- `teachers/` — teacher/profile pages, class updates and test-series related pages.
- `resources/` — curated resources and the Test Analysis project.
- `pictures/` — shared images, portraits, logos and other visual assets.
- `apks/` — Android application packages referenced by the website.

## Website features and platform support

- Responsive HTML, CSS and JavaScript pages.
- Central homepage navigation across the NEELAXMI ecosystem.
- Firebase-backed contact/feedback and selected application workflows.
- Progressive Web App support through `manifest.json` and `sw.js`.
- Local resource routes and Vercel rewrite configuration.
- APK download handling configured in `vercel.json`.
- Privacy, terms, disclaimer, cookie policy and DMCA information pages.

PWA installation, offline caching and authentication behavior vary by browser and deployment configuration. Re-test them after changing routes, assets or cache versions.

## Technology

| Area | Technology / location |
| --- | --- |
| Frontend | HTML, CSS and JavaScript |
| Backend hosting | Vercel serverless API routes under `api/` |
| Database and authentication | Firebase / Cloud Firestore and Firebase Authentication in the relevant applications |
| Server-side Firebase access | Firebase Admin SDK in the Vercel backend |
| PDF delivery | Google Drive integration and the NCERT PYQ API |
| Notifications and admin actions | Telegram bot integration in the NCERT PYQ backend |
| Payment-related workflows | UPI QR/order flow and OCR integration in the NCERT PYQ backend |
| Browser installability | `manifest.json` and `sw.js` |
| Source control | GitHub |

The repository includes more than one application and Firebase project configuration. Use the matching credentials and environment variables for each backend; do not mix service accounts between applications.

## Repository map

```text
.
├── api/                         # Vercel API routes
│   └── ncertpyq/
├── apks/                        # Android application packages
├── blogs/                       # Educational articles
├── cbse/                        # CBSE resources
├── Css/                         # Shared stylesheets
├── focustube/                   # FocusTube landing page and extension ZIP
├── Guides/                      # Exam and preparation guides
├── mindmap/                     # Mind Map Studio
├── ncertpyq/                    # NCERT PYQ reader and legacy backend
├── notes/                       # Notes section
├── pictures/                    # Shared visual assets
├── quiz/                        # Quiz and CBT application
├── pyqncert/                    # NEET/JEE PYQ entry pages
├── resources/                   # Curated resources and Test Analysis
├── teachers/                    # Teacher pages and class updates
├── index.html                   # Main NEELAXMI homepage
├── auth.js                      # Shared site authentication behavior
├── manifest.json                # PWA manifest
├── sw.js                        # Service worker
├── package.json                 # Shared serverless dependencies
├── vercel.json                  # Vercel rewrites and response headers
└── VERCEL_MIGRATION.md          # Backend deployment configuration guide
```

## Deployment

The repository is structured for deployment from its root directory.

1. Import `neelaxmi/Neelaxmi_helper` into the hosting project.
2. Set the project root directory to `.`.
3. Use the appropriate static-site / Other framework configuration described in `VERCEL_MIGRATION.md`.
4. Configure the required server-side environment variables in the hosting dashboard. Never commit service-account JSON, private keys, bot tokens, payment secrets or internal secrets.
5. Verify Firebase authorized domains, authentication settings and Firestore security rules for each application.
6. Test a preview deployment before changing the production domain.

The Vercel project configuration currently disables automatic deployments from the `main` branch. A deployment must therefore be initiated manually unless that setting is intentionally changed.

See **[VERCEL_MIGRATION.md](VERCEL_MIGRATION.md)** for the current API route map, required environment variables, Telegram webhook setup, verification steps and rollback notes.

## Security and privacy

- Keep server credentials and API secrets in hosting environment variables, never in frontend JavaScript, HTML, JSON or committed documentation.
- Treat Firebase client configuration as public; protect data with correctly scoped Firestore security rules and authentication checks.
- Validate and authorize requests in server-side API routes.
- Keep privacy, terms and disclaimer pages aligned with the actual data collected and integrations currently enabled.
- Do not assume a client-side restriction, watermark or copy deterrent is equivalent to access control or DRM.

## Development notes

- Preserve existing routes and relative asset paths when moving files.
- Check links and downloads after changing folder structure.
- Keep the root homepage and each application's own documentation aligned with the code that is actually present.
- Avoid removing comments or labels that explain security-sensitive logic, data handling, licensing, accessibility or required configuration.
- Validate the changed pages and scripts before deploying. Prioritize the homepage, study-library links, quiz entry points, FocusTube, NCERT PYQ and the Vercel API routes.

## License

See the repository's [LICENSE](LICENSE) file. Third-party libraries, assets and bundled application components may have their own licenses and terms.
