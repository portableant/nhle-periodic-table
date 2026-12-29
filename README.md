# Periodic Table of Heritage — NHLE Structural DNA & Rarity Explorer

An open-source, zero-backend web application that organizes **Historic England's National Heritage List for England (NHLE)** assets into an interactive **Periodic Table of Heritage**, binned by **Typology (Groups / Columns)**, **Chronological Era (Periods / Rows)**, **Designation Tier**, **Survival & Rarity Index**, and **Heritage at Risk** status.

Built with **Vite + React + Tailwind CSS** and compiled directly to `docs/` (`base: './'`) for turnkey GitHub Pages deployment.

---

## Features

- **8 × 8 Periodic Matrix**: 8 structural/functional Typology Groups × 8 Chronological Periods with sticky column headers and sticky period row labels for responsive horizontal and vertical scrolling.
- **Dual Views (`V` shortcut)**:
  - **Specimen View**: Individual representative NHLE landmark tiles per Group × Period intersection (automatically organizing multi-specimen cells into scannable sub-tiles).
  - **Family Summary View**: Single aggregate periodic element per occupied intersection displaying total site count, dominant designation symbol, average Rarity Index, and `% Heritage at Risk`.
- **Interactive Filtering & Visual Highlighting**:
  - Instant search across site name, NHLE List Entry #, county, district, parish, grid reference, and summary (`/` or `Cmd/Ctrl+K`). Matching elements glow while non-matching fade to ~15% opacity.
  - Multi-select toggles for NHLE designation codes (`GI`, `GII*`, `GII`, `SM`, `RPG`, `RB`, `PW`, `WHS`), Rarity Tiers, County/Region, and **Heritage at Risk Only** (`R` shortcut).
  - Colour modes: **By Typology**, **By Designation**, or **By Risk Status**, with crisp amber/crimson corner flags and border glow highlighting Heritage at Risk assets across all modes.
  - Hover or click any Group Header or Period Label to highlight/pin an entire column or row, or hide/restore individual columns.
- **Slide-Over NHLE Inspector (`ElementDrawer`)**:
  - Glossy **Visual Stage** switching between live **Wikidata / Wikimedia Commons photography** (resolved via Wikidata `P1216` NHLE List Entry ID with Wikipedia REST fallback and direct Wikidata QID / Wikipedia links) and an interactive **ArcGIS GeoJSON Map** (Esri World Imagery / Topo / Dark Canvas basemaps with live Historic England NHLE FeatureServer boundary polygons).
  - Enlarged glossy periodic element preview, **Typology Chronological Footprint (`P1`–`P8`) sparkbar**, official `historicengland.org.uk/listing/the-list/list-entry/{id}` link, ArcGIS GeoJSON link, and generated **Linked Art JSON-LD** (`CIDOC-CRM`) record viewer with one-click copy.
  - Auto-collapsed long descriptions (> 300 characters) with "Show more / Show less" toggle.
  - **"Same Group"** and **"Same Period"** quick-jump chips for lateral and chronological exploration.
- **On-Card Live ArcGIS GeoJSON Maps & Wikidata Photo Sheen**:
  - Click the **Map icon** on any hovered element card to flip/activate an interactive **ArcGIS GeoJSON map directly on the tile** (rendering live NHLE FeatureServer polygons or uploaded GeoJSON geometries, with OSGB36 → WGS84 grid reference anchoring).
  - Toggle **Wikidata Photos** in the header to wash the periodic tiles with soft glazed Wikimedia Commons photography, and use **Curated Trails** or **Discover (`D`)** to spotlight thematic heritage pathways.
- **Offline-First + Live NHLE + Drag-and-Drop Custom Data**:
  - Boots immediately with a curated offline seed dataset (`src/utils/fallbackDataset.js` — 78 authentic NHLE records covering all 8 Groups, 8 Periods, and all 8 designation codes).
  - Live **NHLE ArcGIS FeatureServer** query with `AbortController` timeout handling, telemetry badge, and automatic **IndexedDB** caching.
  - Drag-and-drop or file picker upload for custom **JSON**, **GeoJSON (`FeatureCollection`)**, or **CSV** datasets, re-binned 100% client-side.
- **Vector SVG & High-DPI PNG Poster Export**: Export the currently filtered table (respecting view mode, colour mode, and light/dark slate theme) directly in-browser.

---

## Group × Period Taxonomy

### Groups (Columns — Typologies)

| Group | Typology | Representative Assets |
| :---: | :--- | :--- |
| **I** | Archaeological Earthworks | Barrows, hillforts, henges, lynchets, deserted villages |
| **II** | Fortifications & Castles | Castles, town walls, Roman frontier forts, Martello towers |
| **III** | Monastic & Ecclesiastical | Abbeys, priories, cathedrals, parish churches, chapels, temples |
| **IV** | Domestic & Country Houses | Manors, timber-framed halls, terraces, palaces, post-war estates |
| **V** | Industrial & Maritime | Mills, foundries, dockyards, lighthouses, kilns, observatories |
| **VI** | Transport & Bridges | Bridges, viaducts, railway stations, canal locks, ancient trackways |
| **VII** | Civic & Post-War Modernism | Town halls, schools, museums, Brutalist/civic landmarks |
| **VIII** | Designed Landscapes & Battlefields | Registered parks & gardens, battlefields, protected wrecks |

### Periods (Rows — Chronological Eras)

| Code | Chronological Period | Date Span | Survival Weight |
| :---: | :--- | :--- | :---: |
| **P1** | Prehistory | c. 4000 BC–43 AD | `1.00` |
| **P2** | Roman Britain | c. 43–410 AD | `0.92` |
| **P3** | Early Medieval (Anglo-Saxon & Viking) | 410–1066 | `0.85` |
| **P4** | High & Late Medieval | 1066–1500 | `0.74` |
| **P5** | Tudor & Stuart | 1500–1714 | `0.64` |
| **P6** | Georgian & Regency | 1714–1837 | `0.52` |
| **P7** | Victorian & Edwardian | 1837–1914 | `0.42` |
| **P8** | Modern & Post-War | 1914–Late 20th C | `0.48` |

When loading live NHLE features or custom uploaded files without explicit `groupId` / `periodId` properties, `src/utils/taxonomy.js` classifies each record deterministically using designation hints, explicit year extraction (`1000–1999`), and weighted domain keyword rules.

---

## NHLE Designation Symbols

| Symbol | Designation Tier | Eminence Weight |
| :---: | :--- | :---: |
| `WHS` | World Heritage Site | `1.00` |
| `PW` | Protected Wreck | `0.97` |
| `RB` | Registered Battlefield | `0.94` |
| `GI` | Grade I Listed Building | `0.92` |
| `SM` | Scheduled Monument | `0.86` |
| `GII*` | Grade II* Listed Building | `0.76` |
| `RPG` | Registered Park & Garden | `0.72` |
| `GII` | Grade II Listed Building | `0.45` |

---

## Survival & Rarity Index Formula

Each heritage element receives a transparent **Survival & Rarity Index (`R12`–`R99`)** computed in `src/utils/rarity.js`:

$$\text{CellScarcity} = 1 - \frac{\ln(n_{\text{cell}})}{\ln(n_{\max} + 1.5)}$$

$$\text{RarityScore} = \operatorname{clamp}\Bigl(\operatorname{round}\bigl((0.44 \cdot \text{CellScarcity} + 0.28 \cdot W_{\text{period}} + 0.28 \cdot W_{\text{designation}}) \cdot 94 + B_{\text{risk}}\bigr),\; 12,\; 99\Bigr)$$

Where:
- $n_{\text{cell}}$ is the count of surviving records sharing the same Group × Period cell, and $n_{\max}$ is the maximum cell occupancy in the active dataset.
- $W_{\text{period}}$ is the chronological survival weight (`0.42`–`1.00`).
- $W_{\text{designation}}$ is the designation tier eminence weight (`0.45`–`1.00`).
- $B_{\text{risk}} = +4$ if the asset is flagged on the **Heritage at Risk** register (`0` otherwise).

### Rarity Tiers
- **Unique / Very Rare**: `R82–99`
- **Rare**: `R65–81`
- **Uncommon**: `R45–64`
- **Common**: `R1–44`

---

## Custom JSON / GeoJSON / CSV Import Format

Drag and drop any `.json`, `.geojson`, or `.csv` file onto the browser window (or click **Import** in the header) to re-bin custom NHLE exports locally.

### Minimal JSON Array Example

```json
[
  {
    "listEntry": "1010140",
    "name": "Stonehenge",
    "designation": "WHS",
    "dateRange": "c. 3000–1600 BC",
    "county": "Wiltshire",
    "parish": "Amesbury",
    "gridRef": "SU 1224 4219",
    "atRisk": false,
    "description": "Neolithic henge monument and Bronze Age stone circle..."
  }
]
```

### Supported Field Aliases
- **Identifier**: `listEntry`, `ListEntry`, `LISTENTRY`, `id`, `OBJECTID`
- **Name**: `name`, `Name`, `NAME`, `title`
- **Designation / Grade**: `designation`, `HeritageCategory`, `Grade`, `gradeLabel` (e.g. `"I"`, `"II*"`, `"II"`, `"Scheduled Monument"`, `"RPG"`, `"WHS"`)
- **Location**: `county` / `County`, `district` / `District`, `parish` / `Parish`, `gridRef` / `NGR`
- **Risk**: `atRisk`, `AtRisk`, `heritageAtRisk`, `HAR` (`true`/`yes`/`1`)
- **Optional Explicit Binning**: `groupId` (`earthworks`, `fortifications`, `ecclesiastical`, `domestic`, `industrial`, `transport`, `civic`, `landscapes`) and `periodId` (`prehistory`, `roman`, `early-medieval`, `high-late-medieval`, `tudor-stuart`, `georgian-regency`, `victorian-edwardian`, `modern-postwar`). If omitted, taxonomy rules classify them automatically.

GeoJSON `FeatureCollection` files exported directly from Historic England Open Data (ArcGIS Hub / WFS) are supported out of the box via `feature.properties`.

---

## Keyboard Shortcuts & Accessibility

The table implements semantic ARIA grid roles (`role="grid"`, `role="row"`, `role="columnheader"`, `role="rowheader"`, `role="gridcell"`) with visible focus rings:

| Key | Action |
| :--- | :--- |
| `ArrowUp` / `Down` / `Left` / `Right` | Navigate focus across grid cells |
| `Enter` / `Space` | Open Element Inspector or Family Cell drawer |
| `/` or `Cmd/Ctrl + K` | Focus search bar |
| `V` | Toggle Specimen View vs. Family Summary View |
| `R` | Toggle Heritage at Risk Only filter |
| `Esc` | Close drawer, clear pinned row/column highlight, or clear search |

---

## Development & GitHub Pages Deployment

```bash
# Install dependencies
npm install

# Run local development server
npm run dev

# Build static GitHub Pages bundle into docs/ (with base: './')
npm run build:docs

# Preview built docs/ bundle locally
npm run preview
```

### Deploying to GitHub Pages
1. Run `npm run build:docs` to regenerate `docs/index.html` and `docs/assets/*`.
2. Commit and push the repository (including `docs/`).
3. In GitHub repository **Settings → Pages**, set **Source** to **Deploy from a branch**, select `main`, and set the folder to `/docs`.

---

## Data Attribution & License

- Heritage metadata and NHLE List Entry Numbers reference **Historic England's National Heritage List for England (NHLE)**, published under the **Open Government Licence v3.0 (OGL v3.0)**.
- Application source code is released under the **MIT License**.

---

## AI-Assisted Development Disclosure

This application's architecture, React/Tailwind CSS components, taxonomy classification heuristics, rarity scoring module, vector SVG/PNG poster exporter, and curated offline NHLE seed dataset scaffolding were developed with AI assistance. All NHLE List Entry links direct to official Historic England records for authoritative verification, and live or locally imported Historic England open datasets can be loaded at any time to replace or augment the offline seed.
