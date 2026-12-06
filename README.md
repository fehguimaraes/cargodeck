# CargoDeck

A fork of Freight Dispatch Companion, taken towards a more realistic freight dispatch and load planning simulation, built around the **Boeing 777F**.

- Live app: https://fehguimaraes.github.io/cargodeck/
- **Scope:** only the 777F is offered in the app. The other aircraft are still in `src/components/cargo/AircraftData.ts`, marked `listed: false` and hidden, so they can come back later.
- **Where the data comes from:** none of it is from a weight-and-balance manual. The 777F position layout follows a layout reference; limits, ULD volumes and CG are rounded or simplified figures. The dangerous goods table and the segregation matrix are approximations. Every data file says how far it can be trusted, and changing any of it means bumping `DATA_VERSION` (seeds then flag manifests made with other data).
- **Seeds:** every manifest shows a seed (`CD<version>-XXXXXXXX`); the same seed with the same inputs gives the same manifest.
- Simulation only: not for real operations.

The rest of this file is the original project's README.

---

✈️ **Freight Dispatch Companion**

A web-based cargo manifest and freight dispatch companion built for flight simulation enthusiasts who want something more realistic than spreadsheets — without the overhead of a full airline management sim.

This project focuses on cargo operations and dispatch flow, designed to feel like a real-world freight desk rather than a game menu.
<img width="1897" height="963" alt="Screenshot 2026-01-23 154247" src="https://github.com/user-attachments/assets/a1e5550e-1707-45b9-b7ec-2a82762325c8" />
<img width="1895" height="953" alt="Screenshot 2026-01-23 154330" src="https://github.com/user-attachments/assets/b16490bd-7adf-45f3-afcd-6cb199dee149" />
<img width="1882" height="817" alt="Screenshot 2026-01-23 154344" src="https://github.com/user-attachments/assets/c003ce8d-b143-4aa8-a869-31f47abd57ad" />
<img width="1309" height="836" alt="Screenshot 2026-01-23 154357" src="https://github.com/user-attachments/assets/66a99ab9-164b-4715-ba76-2c142d6a121f" />
<img width="1437" height="695" alt="Screenshot 2026-01-23 154404" src="https://github.com/user-attachments/assets/4889a507-0b8e-439b-8425-4036f7735709" />
<img width="1316" height="881" alt="Screenshot 2026-01-23 154421" src="https://github.com/user-attachments/assets/fbc4628f-ce81-4595-a366-dff75364ebaa" />
<img width="1152" height="877" alt="Screenshot 2026-01-23 154432" src="https://github.com/user-attachments/assets/d965fa36-2d5f-4d42-92f1-061a969fa3ad" />

🌐 **Live App**
https://joemcf09.github.io/freight-dispatch-companion/#/

**What This Is**

Freight Dispatch Companion is a lightweight dispatch tool intended to support:

Cargo flight planning

Cargo manifest visualization

A clean, modern interface that stays out of the way

It’s built to complement flight simulators (MSFS, X-Plane, etc.), not replace them.

**What This App Isn’t**

Freight Dispatch Companion is intentionally focused. It is not:

❌ A full airline or cargo company management simulator

❌ A replacement for SimBrief, ACARS clients, or flight planning tools

❌ A live flight tracker or multiplayer dispatch system

❌ A real-world operational tool (this is strictly for simulation use)

The goal isn’t to model everything.
It’s to support the dispatch and cargo side of flight simulation in a way that feels grounded, practical, and enjoyable to use.

If you’re looking for deep financial modeling, pilot rosters, or real-time fleet tracking — this app isn’t trying to compete there.

**Features**
✈️ **SimBrief Flight Integration**

Import live SimBrief OFP data, including route, aircraft type, payload, and unit system

Automatic detection of LBS / KG, applied consistently across the UI and generated documents

Designed to sit upstream of the cockpit, before aircraft EFBs or loading tools

📦 **Cargo Distribution Engine**

Converts a single payload number into a realistic cargo load

Breaks payload into individual ULDs distributed across:

Main deck

Lower holds

Bulk (where applicable)

Enforces aircraft-specific structural limits and deck capacities

Assigns believable, non-uniform weights to each ULD (no copy-paste blocks)

🧾 **Cargo Categories & Load Types**

Supports multiple cargo categories, including (but not limited to):

General Freight

Pharmaceuticals

Seafood & Perishables

High-Value Electronics

Industrial Machinery

Automotive Parts

Textiles & Garments

Loads can be treated as:

Mixed freight (multiple categories in one shipment)

Single-commodity shipments for realism or event flying

Each ULD receives a context-appropriate description, not just a label.

🏭 **Shipper & Consignee Generation**

Automatically generates simulated shipper and consignee information

Defaults to fictional companies

Optional support for real-world company names in a text-only, clearly simulated context

Category-aware logic (e.g., pharma manufacturers → medical distributors)

Optional region awareness for plausible logistics flows

Global disclaimer clarifying all companies are fictional/simulated with no affiliation

No logos. No branding. No trademark misuse.

📄 **Dispatcher-Style Documentation**

Generates clean, copy-ready paperwork designed to feel like real dispatch output:

Cargo Manifest / Load Sheet

Structural load summaries by aircraft section

ULD listings, including:

IDs

ULD types

Individual weights

Cargo descriptions

Dispatcher-style remarks and notes

Optional PDF export for printing or VA use

Everything is formatted for readability and realism, not screenshots.

🌡️ **Cargo Advisories (Informational)**

For applicable cargo types, the app provides informational guidance, such as:

Cold-chain recommendations for pharmaceuticals

Perishable handling notes for seafood and similar cargo

These advisories:

Appear in manifests and remarks

Do not control simulator systems

Are strictly informational for immersion and realism

📑 **Advanced (Optional) Documentation**

For deeper immersion or VA/event operations:

Simulated NOTOC (Notice to Captain)

Clearly labeled as simulation-only

Used for special or sensitive cargo

Air Waybill (AWB) / Shipment Reference Numbers

Generated for realism and record-keeping

Useful for VA flights, group events, or long-form ops

📊 **Visual Dispatch Dashboard**

Provides at-a-glance operational context, including:

Payload utilization

Informational CG location

Structural usage by deck

ULD distribution by aircraft section

All visualizations are informational only and do not override aircraft logic.

🧩 **Simulator-Agnostic by Design**

Does not inject payloads or data into the simulator

Does not alter aircraft behavior

Does not compete with aircraft EFBs

Designed to coexist cleanly with:
PMDG, Fenix, iniBuilds, Toliss, Rotate, and other aircraft ecosystems.

🧱 **Data-Driven Architecture**

Cargo categories, companies, templates, and document formats are data-driven

JSON-based initially, with a path toward SQLite

Designed for:

Easy expansion

Community contributions

Reduced repetition via anti-duplication logic

🔮 **Future-Ready (Planned)**

Architecture includes hooks for future expansion, such as:

Virtual Airline (VA) integration

Career or reputation tracking (manual or post-flight)

Event flying and WorldFlight-style operations

Additional airframes as the project grows

**Tech Stack:**

React + TypeScript

Vite

Tailwind CSS

React Router

GitHub Pages (deployment)

This project is intentionally front-end focused and lightweight.

**Deployment**

The app is automatically deployed using GitHub Actions.

Every push to main, Builds the app, Publishes it to GitHub Pages and Updates the live site

Live URL:
**https://joemcf09.github.io/freight-dispatch-companion/#/**

**Local Development**

To run the project locally:

npm install
npm run dev


Then open:
http://localhost:5173

**Project Status**

This project is under active development.

Current focus:

Expanding supported airframes

Improving realism

Keeping the interface clean and usable

Features are added deliberately to avoid turning the app into a bloated management sim.

**Why This Exists**

Most cargo tools in the flight-sim space are either:

Too simplistic, or

Overly complex and time-consuming

Freight Dispatch Companion sits in the middle — realistic enough to feel right, simple enough to actually use.

Built by a simmer, for simmers.

License

MIT — use it, fork it, and build on it.
