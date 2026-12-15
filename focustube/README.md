# NEELAXMI FocusTube

FocusTube is the NEELAXMI browser-extension project for reducing distracting YouTube content during NEET UG preparation.

## Included in this folder

- `index.html` — product landing page, feature overview, illustrative interactive filtering demo, installation walkthrough and embedded setup video.
- `privacy.html` — privacy information for the website and extension.
- `neelaxmi-focustube-extension.zip` — downloadable browser extension package.
- `css/styles.css` — responsive visual design and CSS animations.
- `js/data.js` — landing-page content, demo scenarios, team details, support address and extension download URL.
- `js/main.js` — page interactions, demo behavior, focus-time calculator, team rendering, FAQ and contact hand-off.
- `js/fx.js` — visual effects and motion behavior.
- `assets/` — logos, illustrations and subject/study imagery.

The page also uses shared team photographs from the repository's root `pictures/` directory.

## Install the extension

1. Download the ZIP using the landing-page download button.
2. Extract the ZIP into a folder.
3. Open the browser's extensions page.
4. Enable Developer Mode.
5. Choose **Load unpacked** and select the extracted extension folder.

The extension package is intended for manual installation in Chromium-based browsers such as Chrome and Brave. Browser UI wording may vary by version.

## Filtering concept

The product is designed around an approved-channel allowlist for educational YouTube content, with additional checks intended to reduce unrelated videos and Shorts. The landing-page demo is a simulation for explanation only; it does not call the installed extension, Firestore or an AI service.

Do not treat the demo as evidence that a backend integration or every filtering rule is active in the downloadable build. Verify the extension package and its configured backend separately.

## Local preview

From the repository root, run a static server:

```bash
python -m http.server 8000
```

Then open `http://localhost:8000/focustube/`.

## Editing

- Update landing-page copy, demo scenarios and download destination in `js/data.js`.
- Update page behavior in `js/main.js`.
- Update styling and responsive behavior in `css/styles.css`.
- Update section structure in `index.html`.
- Keep the privacy page aligned with the actual extension and backend behavior.

## Support

NEELAXMI support: neelaxmi.support@gmail.com
