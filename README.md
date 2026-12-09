# CargoDeck

A freight dispatch and load-planning simulator for flight-sim pilots, built around the **Boeing 777F**.

Give it a flight (import a SimBrief OFP or type one in) and it builds a believable cargo load for it: shipments, ULDs, weights, dangerous goods, temperature-controlled cargo, a position-by-position loading plan and the paperwork that goes with it, in the style of a legacy airline system.

**Live app:** https://cargodeck.dockhouse.dev/

![Dashboard](docs/dashboard.png)

> **Simulation only.** Nothing here is for real operations. Cargo, shipments and documents are generated for flight-sim use. Company names can be real, only for realism, with no affiliation; a switch turns them off for fictional ones.

## What it does

- **Flight input.** Import a SimBrief OFP (route, aircraft, registration, times, payload and unit) or enter a flight by hand. KG/LBS follows the OFP and is used throughout.
- **A load that follows the route.** The payload becomes shipments (one air waybill each), and big shipments span several ULDs. The commodity mix depends on where the flight goes, and each commodity has a density range: light goods (e-commerce, textiles) fill the volume before the weight, dense goods (machinery, metals) the other way around. The load reports whether it reached the planned payload or ran out of positions or section limits first.
- **The real 777F layout.** 27 main deck positions (A to P, with a single R at the tail), lower hold rows that take either one pallet or two half-width containers, and the bulk compartment. Each ULD type only goes where it fits.
- **Position map.** The positions are drawn as they sit in the aircraft, empty or occupied, coloured by content, with a tooltip per position. With **Edit** on, drag a ULD onto a position to move it or onto another ULD to swap. Allowed targets light up, refused ones are dimmed with the reason, and the same rules apply as in the edit dialog.
- **Dangerous goods.** UN numbers, classes, packing groups, packing instructions, ERG codes, Cargo Aircraft Only (CAO) packages, lithium batteries (including Section II) and dry ice. CAO packages that need to be reachable go on the main deck only. The NOTOC lists every line and checks segregation pair by pair.
- **Temperature control.** Per-commodity ranges; frozen goods go in active refrigerated units (or on dry ice), never in the bulk hold; the bulk hold is heated, not cooled, and the documents say so.
- **Validation.** Weight and structural limits, heavy cargo, CG envelope, CAO access, segregation and more, with an explanation for each rule. Changes in the edit dialog or on the map show what they fix or break.
- **Seeds.** Every manifest has a seed (`CD<version>-XXXXXXXX`). The same seed and inputs always give the same load. Copy the seed to rebuild the same flight later.

## Documents

The **Cargo Manifest** and the **NOTOC** are plain ASCII, 80 columns, the way a legacy line printer would put them out. The on-screen preview, print, copy and `.txt` download are all the same text.

![Cargo manifest](docs/manifest.png)

The manifest has the flight line (UTC times), the loading list per section with SHC codes, empty positions, totals with the payload to put in SimBrief, the air waybill list with shipper and consignee, and special instructions (temperatures, live animals, remarks). The NOTOC has the dangerous goods lines with position and ULD, the segregation check, handling notes, the standard statement about damaged or leaking packages and blank signature lines.

## How far to trust the data

This is a **simulation**, not a weight-and-balance tool, and the data says so file by file.

- The 777F position layout follows a layout reference, not a loading manual. Section limits, ULD tares, volumes, the refrigerated units and the CG envelope are rounded or simplified figures.
- The dangerous goods table, packing instructions, ERG codes and the segregation matrix are approximations of the IATA DGR written from memory. The SHC codes are too. Check them against the current manuals before relying on them for anything.
- Not modelled yet: the centreline position A, 16/20 ft pallets across two rows (ABL/ABR), per-position weight limits.
- The other aircraft in `src/components/cargo/AircraftData.ts` are kept but hidden (`listed: false`); their data is the original project's and unverified.
- Changing generation data means bumping `DATA_VERSION` (seeds carry it, so old manifests are flagged).

## Run it

```bash
npm install
npm run dev      # http://localhost:5173/cargodeck/
npm test         # unit tests (vitest)
npm run build
```

Every push to `main` is built and published to GitHub Pages by a GitHub Action.

## Built with

React 19, TypeScript, Vite, Tailwind CSS with shadcn/ui, `@dnd-kit` for drag and drop, vitest. The generation, validation, move and document code is pure functions with tests (`src/components/cargo/*.test.ts`).

## Credits and license

CargoDeck started as a fork of [Freight Dispatch Companion](https://github.com/joemcf09/freight-dispatch-companion) by joemcf09, which provided the original app, cargo categories and company data. Since then the generation model, 777F layout, dangerous goods, refrigeration, validation, position map and documents have been reworked.

MIT, as in the original project (see [LICENSE](LICENSE)). Use it, fork it, build on it.

CargoDeck is a flight simulation tool. Its documents are not for real operations, and its limits, codes and tables are the simulation's own.
