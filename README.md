# ✈️ Freight Dispatch Companion

A web-based **cargo manifest and freight dispatch companion** built for flight simulation enthusiasts who want something more realistic than spreadsheets — without the bloat of full airline management sims.

This project focuses on **cargo operations, manifests, and dispatch flow**, designed to feel like a real-world freight desk rather than a game menu.

🌐 **Live App**  
https://joemcf09.github.io/freight-dispatch-companion/#/

---

## What This Is

Freight Dispatch Companion is a lightweight dispatch tool intended to support:

- Cargo flight planning
- Manifest visualization
- Operational history tracking
- A clean, modern interface that stays out of the way

It’s built to complement flight simulators (MSFS, X-Plane, etc.), not replace them.

---

## Key Features

- 📊 **Dashboard**  
  High-level operational overview with a clean, distraction-free layout.

- 📦 **Cargo Manifest View**  
  Structured manifests designed around real-world cargo operations.

- 🕘 **History Tracking**  
  Review previous operations and dispatch activity.

- 🎨 **Dark, Professional UI**  
  No gimmicks. No neon. Just something that feels like a real ops tool.

---

## Tech Stack

- **React + TypeScript**
- **Vite** (fast builds, simple config)
- **Tailwind CSS**
- **React Router**
- **GitHub Pages** for deployment

This project is intentionally front-end focused and lightweight.

---

## Deployment

The app is automatically deployed using **GitHub Actions**.

Every push to `main`:
- Builds the app
- Publishes it to GitHub Pages
- Updates the live site

Live URL format:
https://joemcf09.github.io/freight-dispatch-companion/#/

---

## Local Development

If you want to run it locally:

```bash
npm install
npm run dev
Then open:

http://localhost:5173
