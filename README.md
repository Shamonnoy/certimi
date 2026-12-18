# CerTimi

**Local certificate studio.** CerTimi (`v0.1.0`) is an open-source, browser-only certificate template editor and bulk PDF/PNG generator built with Next.js and React.

Everything runs locally in your browser—participant spreadsheets, uploaded logos/signatures, templates, and exported certificates never leave your machine, with zero AI dependencies and zero telemetry.

---

## Why CerTimi?

- **Local-First & Private**: Parse `.csv`, `.xlsx`, and `.xls` rosters directly in the browser using `papaparse` and `xlsx` (SheetJS), and persist projects locally in `localStorage` and IndexedDB (`certimi_storage_v1`).
- **Zero-AI, Deterministic Pipeline**: No LLM APIs, no external tracking, and predictable placeholder evaluation, formatting, and ID generation.
- **Built for Batch Runs**: Design once on an exact pixel artboard (`A4`, `Letter`, or custom `200–2400 px`), preview any participant live, and export single PDFs/PNGs or bulk `.zip` archives.

---

## How It Works

All steps below run **100% locally in your browser** with no backend uploads:

```mermaid
flowchart TD
  A["1. Upload CSV or Excel (.csv, .xlsx, .xls)"] --> B["2. Map Placeholders & Generate Certificate IDs (participantData.js, mapping/, certificateIdGenerator.js)"]
  B --> C["3. Edit Canvas & Preview (canvasGeometry.js, projectsStore.js via localStorage / IndexedDB)"]
  C --> D["4. Offscreen 1:1 Render (exportCertificates.js via html-to-image / jspdf)"]
  D --> E["5. Download PNG, PDF, or Bulk ZIP (jszip)"]
```

---

## Tech Stack

- **Framework**: Next.js `16.5.1` (App Router, Turbopack), React `19.3.1`
- **Styling & Typography**: Tailwind CSS `4.3.3` (`@tailwindcss/turbopack`), `Poppins` (`400`–`700`) and `Geist_Mono` via `next/font/google`, `lucide-react`
- **Data & Export**: `papaparse`, `xlsx`, `html-to-image` (2× PNG), `jspdf` (PDF), `jszip` (`.zip`)

---

## Installation & Local Setup

```bash
# 1. Install dependencies
npm install

# 2. Start the development server
npm run dev
```

Open [http://localhost:3000](http://localhost:3000) in your browser.

### Available Scripts

| Command | Description |
| :--- | :--- |
| `npm run dev` | Start the Next.js development server. |
| `npm run build` | Create an optimized production build (requires network access for Google Fonts). |
| `npm run start` | Serve the production build locally. |
| `npm test` | Run the native Node unit test suite (`tests/*.test.mjs`). |
| `npm run lint` | Run ESLint (`eslint-config-next/core-web-vitals`). |

---

## Usage Examples

### 1. Design or Customize a Template (`/templates` & `/editor`)
1. Open `/templates` to pick from 10 built-in templates across **Academic**, **Workshop**, **Course Completion**, **Achievement**, and **Appreciation** (in both **Landscape** `842×595` and **Portrait** `595×842`), or open `/editor` for a blank workspace.
2. Add or customize text, dynamic placeholders (`{{full_name}}`, `{{course_name}}`, `{{event_name}}`, `{{organization}}`, `{{date}}`, `{{certificate_id}}`, `{{signature}}`), shapes, or uploaded `PNG`/`JPG`/`WebP`/`SVG` images (up to `8 MB`).
3. Use the left **Properties** inspector for typography, fill/border/shadow, alignment, and canvas dimensions, and the right **Layers** tab to reorder, lock, hide, or rename elements.

### 2. Import Participant Data & Map Placeholders (`Data` tab in `/editor`)
1. Drop or browse a `.csv`, `.xlsx`, or `.xls` file (up to `15 MB`) in the **Data** tab.
2. CerTimi auto-suggests mappings for template `{{placeholders}}` (including combining `First Name` + `Last Name` into `{{full_name}}`).
3. Click **Edit** on any placeholder to configure:
   - **Mapping type**: Single Column, Combine Columns, Fixed Text, or Safe Operation (`concat`, `coalesce`, `initials`, `first_word`).
   - **Formatting**: Trim whitespace, `Title`/`UPPER`/`lower` case, date formats (supporting Excel serial dates, `YYYY-MM-DD`, `DD/MM/YYYY`, `MM/DD/YYYY`), number formats (`integer`, `decimal2`, `percent`), prefix/suffix, and fallback values.
4. Use the **Live Certificate Preview** navigator or click any row in **Records Preview** to inspect how individual recipients render.

### 3. Generate Certificate IDs & Export (`/editor`)
1. Expand **Certificate ID Generator** in the **Data** tab to choose `Sequential IDs`, `Random Unique IDs`, `UUID (v4)`, or `Manual (From Uploaded Column)`.
2. Customize `Prefix`, `Separator`, `Start Number` (including `0`), `Digits`, `Include Year`, or a `Custom Format` (such as `{PREFIX}-{YEAR}-{NUM}`), and review duplicate/empty/invalid-format alerts.
3. Click **Export** in the top toolbar:
   - Choose **PDF Document** or **PNG Image** (2× raster).
   - Select **Current Participant**, **Selected Participants (N)** (checked rows in the Data table), or **All Participants (N)**.
   - Download a single file directly or a bulk `.zip` archive with live progress and cancellation support.

---

## Routes & Persistence

- **`/` (Dashboard)**: Workspace overview, project/certificate counts, and recent projects.
- **`/templates`**: Category, orientation, and search filtering across built-in templates.
- **`/editor`**: Canvas editor, data mapper, ID generator, preview, and export.
- **`/projects`**: Manage, reopen, or delete saved projects.
- **`/settings`**: Configure default organization name, date format, `autoSaveDrafts`, alignment grid, placeholder badges, compact inspector, and default orientation/paper size.

Project metadata and preferences are stored in `localStorage` (`certimi.projects.v1`, `certimi.settings.v1`, `certimi.ui_session.v1.<draftKey>`), while full editor drafts and large datasets/images offload to IndexedDB (`certimi_storage_v1` / `project_payloads`).

---

## Community & License

- [Contributing Guide](CONTRIBUTING.md)
- [Code of Conduct](CODE_OF_CONDUCT.md)
- [MIT License](LICENSE)
