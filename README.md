# CargoDeck

A freight dispatch and load-planning simulator for flight-sim pilots, built around the **Boeing 777F**.

Give it a flight (import a SimBrief OFP or type one in) and it builds a believable cargo load for it: shipments, ULDs, weights, dangerous goods, temperature-controlled cargo, a position-by-position loading plan and the paperwork that goes with it (cargo manifest, NOTOC, loadsheet, last minute changes), in the style of a legacy airline system.

**Live app:** https://cargodeck.dockhouse.dev/ · free for personal and flight-sim use ([PolyForm Noncommercial](LICENSE))

![Dashboard](docs/dashboard.png)

> **Simulation only.** Nothing here is for real operations. Cargo, shipments and documents are generated for flight-sim use. Company names can be real, only for realism, with no affiliation; a switch turns them off for fictional ones.

## What it does

- **Flight input.** Import a SimBrief OFP (route, aircraft, registration, times, payload and unit) or enter a flight by hand. KG/LBS follows the OFP and is used throughout. Every number the OFP gives (OEW, weight limits, block, taxi and trip fuel) is also a field you can type or change in **Edit flight**, and a new SimBrief release can be fetched there to fill them in, without losing the load. If you change weights or fuel after the loading plan is issued, the Loadsheet is reissued as a new edition (EDNO 2, 3...) saying what was revised.
- **Scenarios and presets.** A scenario (Emergency Medical, AOG, High-Value, Live Animal, DG Charter, Humanitarian Relief, Military, Perishable Express) sets the dispatcher remarks, a note on the documents and the cargo categories of the load: Live Animal, DG Charter, Emergency Medical and Perishable Express load a single category; the others draw a mixed load from the categories listed on their card (Humanitarian Relief: general freight, medicines, textiles and machinery, no e-commerce).
- **A load that follows the route.** The payload becomes shipments (one air waybill each), and big shipments span several ULDs. The commodity mix depends on where the flight goes, and each commodity has a density range: light goods (e-commerce, textiles) fill the volume before the weight, dense goods (machinery, metals) the other way around. The load reports whether it reached the planned payload or ran out of positions or section limits first.
- **The real 777F layout.** 27 main deck positions (A to P, with a single R at the tail), lower hold rows that take either one pallet or two half-width containers, and the bulk compartment. Each ULD type only goes where it fits.
- **Position map.** The positions are drawn as they sit in the aircraft, empty or occupied, coloured by content, with a tooltip per position. With **Edit** on, drag a ULD onto a position to move it or onto another ULD to swap. Allowed targets light up, refused ones are dimmed with the reason, and the same rules apply as in the edit dialog.
- **ULD identification.** Each unit has an ID like `PMC48213ZP`: type, five-digit serial and the two-letter IATA code of its owner. Most units belong to the operator of the flight; the rest to other carriers and ULD lessors.
- **Repack.** Move the contents of a unit into another type or position (a pallet into a container, a main deck unit into a hold), for example to get a Cargo Aircraft Only package where it is allowed or to fix an overweight unit.
- **Dangerous goods.** UN numbers, classes, packing groups, packing instructions, ERG codes, Cargo Aircraft Only (CAO) packages, lithium batteries (including Section II) and dry ice, which has its own limit per deck and is checked against chilled cargo and live animals. CAO packages that need to be reachable go on the main deck only. The NOTOC lists every line and checks segregation pair by pair.
- **Temperature control.** Per-commodity ranges; frozen goods go in active refrigerated units (or on dry ice), never in the bulk hold; the bulk hold is heated, not cooled, and the documents say so. The aircraft air conditioning cannot go below +4 °C, so cargo that needs less (fresh fish, sashimi, frozen goods) always carries its own cooling (insulated packaging with gel packs or ice, an active unit, or dry ice) and does not depend on where it sits. Cargo that depends on the compartment air (cool-chain medicines, live animals) is kept apart: each compartment has one temperature setting, so the generator does not put different temperatures in the same compartment, and a change that does is flagged. The NOTOC carries a cargo temperature request line and the Loadsheet suggests a setting per compartment.
- **Validation.** Weight and structural limits, the PMDG loading limit of each compartment, heavy cargo, CG envelope, CAO access, segregation, dry ice rules, compartment temperature and more, with an explanation for each rule. Changes in the edit dialog or on the map show what they fix or break.
- **Centre of gravity.** For the 777F the **ZFW, TOW and LW CG** are calculated with a model measured on the PMDG 777F for MSFS 2024 (the values the EFB shows). The fuel moment is interpolated from 13 EFB readings with no cargo, from 10 t to full tanks, and the same table is used for landing; two readings with cargo agree within 0.03 % MAC. The forward ZFW limit follows the ZFW (about 14.5 to 17.0 % MAC, aft about 45), read from the EFB envelope. Other aircraft use a rough approximation for the ZFW and show N/A for TOW and LW.
- **Seeds.** Every manifest has a seed (`CD<version>-XXXXXXXX`). The same seed and inputs always give the same load. Copy the seed to rebuild the same flight later.

## Loading flow

A load goes through stages: **planning** (edit, regenerate, repack), **loading plan issued** (editing is locked), **loading** and **loading complete**.

- **Begin loading** runs the ramp in simulated time (1x, 5x, 10x or 30x, pause at any time). Units are loaded section by section, the furthest from the door first, and the map colours them as they go. The time per unit depends on its type, within a cap of one hour.
- **Events.** While loading, things happen on the ramp: late cargo arrives, a unit is taken off (damage, a leak, paperwork), a unit is reweighed and differs from the declared weight. There can be none to three per loading, and the setting *Loading events* can switch them off. Events come from the seed, so the same seed gives the same loading.
- **LMC (Last Minute Change).** Every event goes into a Last Minute Change document in the same ASCII style, with the change, the new weight and CG, and what to do. If the net cargo weight moves by more than 1,000 kg, the ZFW CG shifts by 1.0 % MAC or more, or the CG leaves the limits, it says a **new release is required** (plan again in SimBrief with the new payload). If dangerous goods are involved, a revised NOTOC is required. The manifest and the NOTOC point to the LMC.

These limits are the simulation's own, not any operator's.

![Last Minute Change](docs/lmc.png)

## Documents

The **Cargo Manifest**, the **NOTOC**, the **Loadsheet** and, after changes, the **LMC** are plain ASCII, 80 columns, the way a legacy line printer would put them out. The on-screen preview, print, copy and `.txt` download are all the same text.

![Cargo manifest](docs/manifest.png)

The manifest has the flight line (UTC times), the loading list per section with SHC codes, empty positions, totals with the payload to put in SimBrief, the air waybill list with shipper and consignee, and special instructions (temperatures, live animals, remarks). Each document shows the stage of the load.

The **NOTOC** is a table of the dangerous goods (UN number, class, pieces, net quantity, IMP code, CAO, ERG) with the ULD and position of each line, an "other special load" table (perishables, live animals), the cargo temperature request, the dry ice summary, segregation and handling notes, the standard statement about damaged or leaking packages and blank signature lines.

![NOTOC](docs/notoc.png)

The **Loadsheet** has the weights against their limits (ZFW, TOW, LW) with the margins, the fuel, the load by compartment against the PMDG limit of each one (the figures to type in the EFB) and the ZFW, TOW and LW CG, plus remarks (RMKS) with the temperature to set in each compartment that has cargo depending on it, and a warning if two units in one compartment need different temperatures. It is **PRELIM** until the loading is complete, then **FINAL**. If the weights or the fuel change after the plan is issued, a new edition (EDNO 2, 3...) is printed with a line saying what was revised.

![Loadsheet](docs/loadsheet.png)

## How far to trust the data

This is a **simulation**, not a weight-and-balance tool, and the data says so file by file.

- The 777F position layout follows a layout reference, not a loading manual. The compartment limits are the ones the PMDG 777F enforces in the EFB (main deck 62,655, forward hold 20,707, aft hold 17,278, bulk 2,924 kg); ULD tares, volumes, the refrigerated units and the CG envelope are rounded or simplified figures. The dry ice limits per deck, the cargo temperature ranges and the +4 to +27 °C range of the cargo air conditioning should be checked against the FCOM.
- The dangerous goods table, packing instructions, ERG codes and the segregation matrix are approximations of the IATA DGR written from memory. The SHC codes are too. Check them against the current manuals before relying on them for anything.
- The CG model covers the 777F only, with the empty weight the PMDG shows. The forward ZFW limit is read from a chart, good to about ±0.5 % MAC.
- Not modelled yet: limits (envelope) for the TOW and LW CG, stab trim (a few readings are kept in `StabTrim.ts`, unused), the centreline position A, 16/20 ft pallets across two rows (ABL/ABR), per-position weight limits.
- The other aircraft in `src/components/cargo/AircraftData.ts` are kept but hidden (`listed: false`); their data is the original project's and unverified.
- Changing generation data means bumping `DATA_VERSION` (seeds carry it, so old manifests are flagged).

## Run it

```bash
npm install
npm run dev      # http://localhost:5173/
npm test         # unit tests (vitest)
npm run build
```

Every push to `main` is built and published to GitHub Pages by a GitHub Action, with the custom domain set in `public/CNAME`.

The site counts visits with Cloudflare Web Analytics: page views only, no cookies, nothing from your session.

## Your session

CargoDeck keeps your session (the flight, the load, your edits, the loadsheet edition, the validation rules you switch on or off and how far the loading got) in your own browser, so a reload or a closed tab does not lose it. A loading that was running comes back paused where it stopped. Your session is never sent anywhere, there is no account and no server-side storage; clearing the site data of your browser removes it. **New flight** in the header (with a confirmation) starts clean.

## Built with

React 19, TypeScript, Vite, Tailwind CSS with shadcn/ui, `@dnd-kit` for drag and drop, vitest. The generation, validation, move and document code is pure functions with tests (`src/components/cargo/*.test.ts`).

## Credits and license

CargoDeck started as a fork of [Freight Dispatch Companion](https://github.com/joemcf09/freight-dispatch-companion) by joemcf09, which provided the original app, cargo categories and company data. Since then the generation model, 777F layout, dangerous goods, refrigeration, validation, position map and documents have been reworked.

CargoDeck is source-available under the [PolyForm Noncommercial License 1.0.0](LICENSE). Personal, hobby and flight-sim use is welcome: run it, read it, change it for yourself. Commercial use is not allowed under this license.

The original code from Freight Dispatch Companion stays under the MIT license, as published by joemcf09 (see [LICENSE-MIT](LICENSE-MIT)).

If you want to use CargoDeck commercially, a commercial license can be requested directly from the author, through the GitHub profile of this repository's owner.

CargoDeck is a flight simulation tool. Its documents are not for real operations, and its limits, codes and tables are the simulation's own.
