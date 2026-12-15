# NEELAXMI FocusTube — Website

The FocusTube landing page lives in this directory. It introduces the browser extension, explains the filtering flow, provides an interactive demo, and links to the privacy policy and support contact.

## Project structure

```text
focustube/
├── index.html
├── privacy.html
├── README.md
├── css/
│   └── styles.css
├── js/
│   ├── data.js
│   ├── main.js
│   └── fx.js
└── assets/
    ├── doodle.svg
    ├── logo.svg
    ├── logo-original.svg
    └── images/
        ├── biology.jpg
        ├── chemistry.jpg
        ├── focus-shield.jpg
        ├── lecture-notes.jpg
        ├── physics.jpg
        └── study-desk.jpg
```

The team section uses the wider NEELAXMI site's existing public team details and portrait assets from the repository's root `pictures/` directory. The image paths are relative to this folder (for example, `../pictures/owner.jpeg`).

## Run locally

From the repository root, start any static file server, then open `/focustube/`.

For example:

```bash
python -m http.server 8000
```

Open `http://localhost:8000/focustube/`. The page uses relative paths for its own CSS, JavaScript and assets, and references shared team photos in `../pictures/`.

## Editing content

- `js/data.js`: demo videos, feature cards, team profiles, FAQ content, support email and install URL.
- `js/main.js`: page interactions, demo sequence, focus-time calculator, team rendering, FAQ and contact form behaviour.
- `css/styles.css`: visual design and responsive layout.
- `index.html`: page structure and section copy.
- `privacy.html`: privacy disclosures for the website and extension.

## Current limitations

- `INSTALL_URL` in `js/data.js` is intentionally empty until the real public extension download or store URL is supplied. Install buttons therefore show the “coming soon” message; they do not install the extension yet.
- The contact form uses a `mailto:` hand-off. It opens the visitor's email application with a draft; the visitor must press Send. It is not a server-side contact form.
- The landing-page demo is illustrative. It does not call the live extension, Firestore or Groq backend.
- The privacy page describes the intended server-side Groq + Vercel and Firebase/Firestore architecture. Before public release, verify that the deployed extension and backend actually match these disclosures, including Firebase rules, authentication, logging and third-party retention.

## Deployment

This is a static website with no build step or package installation. Deploy the repository through the existing Vercel project or any static host, keeping the `focustube/` directory and the root `pictures/` assets available at their relative paths.

## Ownership and support

Project: **NEELAXMI FocusTube**  
Support: [neelaxmi.support@gmail.com](mailto:neelaxmi.support@gmail.com)  
Repository: [neelaxmi/Neelaxmi_helper](https://github.com/neelaxmi/Neelaxmi_helper)
