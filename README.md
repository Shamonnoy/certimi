# CerTimi

**Local certificate studio.** CerTimi (`v0.1.0`) is an open-source, browser-only certificate template editor and bulk PDF/PNG generator built with Next.js and React.

---

## Architecture & Privacy

- **100% Browser-Only**: Spreadsheet parsing, template editing, ID generation, and PDF/PNG/ZIP rendering all execute locally in the browser. No backend API or server-side upload is used.
- **Zero AI / Zero Telemetry**: No AI/LLM SDKs or analytics/telemetry packages are included.
- **Tech Stack**:
  - **Framework**: Next.js `16.5.1` (App Router, Turbopack), React `19.3.1`
  - **Styling & Typography**: Tailwind CSS `4.3.3` (`@tailwindcss/turbopack`), `Poppins` (`400`–`700`) and `Geist_Mono` via `next/font/google`, `lucide-react`
  - **Data Parsing**: `papaparse` (CSV), `xlsx` / SheetJS (`.xlsx`, `.xls`)
  - **Export**: `html-to-image` (2× PNG), `jspdf` (PDF), `jszip` (bulk `.zip` archives)

---

## Routes & Core Workflows

| Route | Purpose |
| :--- | :--- |
| `/` | **Dashboard** — Workspace overview, `Total Projects` and `Total Certificates Generated` metrics, and a `Recent Projects` grid (up to 3 recent items, with sample-project restore when empty). |
| `/templates` | **Templates** — Gallery of 10 built-in templates across 5 categories (`Academic`, `Workshop`, `Course Completion`, `Achievement`, `Appreciation`) in both `Landscape` (`842×595` px) and `Portrait` (`595×842` px), filterable by category, orientation, and search query. |
| `/editor` | **Editor** — Supports `/editor`, `/editor?template=<id>`, and `/editor?project=<id>`. Full canvas editor, data importer, placeholder mapper, ID generator, live preview, and export dialog. |
| `/projects` | **Projects** — Search/filter saved projects, open in `/editor`, delete projects, or restore the 4 default sample projects when empty. |
| `/settings` | **Settings** — Configure default organization name, default date format, `autoSaveDrafts`, default alignment grid visibility, placeholder highlight badges, compact inspector mode, default canvas orientation/paper size, and reset defaults. |

### Editor Capabilities (`/editor`)

- **Canvas & Toolbar**:
  - Drag, 8-handle resize (with optional aspect-ratio lock), rotation (`15°` Shift snap), marquee selection, grouping (`Ctrl/Cmd+G`), alignment/distribution, `12px` grid snap, `24px` alignment grid overlay, smart guides, spacebar/middle-click pan, zoom (`25%`–`200%`), undo/redo history, inline text editing, and keyboard shortcuts (`Ctrl/Cmd+Z/Y/S/A/C/V/D/G`, `Delete`/`Backspace`, `Escape`, arrow nudging).
  - **Properties Inspector**: Canvas presets (`A4 Landscape`, `A4 Portrait`, `Letter Landscape`, `Letter Portrait`, or custom `200–2400 px`), canvas background color, typography (`Poppins`, `Georgia`, `Palatino`, `Geist Mono`, size, weight, style, decoration, alignment, line height, letter spacing, text transform, text outline width & color), fill/border/shadow, opacity, and image crop (`contain`/`cover`, zoom, X/Y).
  - **Components & Layers**: Add dynamic placeholders (`{{full_name}}`, `{{course_name}}`, `{{event_name}}`, `{{organization}}`, `{{date}}`, `{{certificate_id}}`, `{{signature}}`), custom placeholders, text, shapes, or upload `PNG`/`JPG`/`WebP`/`SVG` images (up to `8 MB`, with SVG script/event-handler sanitization). Reorder, rename, lock, hide, duplicate, or delete layers.
- **CSV / Excel Import & Placeholder Mapping**:
  - Parses `.csv`, `.xlsx`, and `.xls` files up to `15 MB`, deduplicates duplicate column headers, strips blank rows, paginates (`15` rows/page), supports search, row selection checkboxes, inline cell editing, and CSV re-export.
  - Maps `{{tokens}}` via `single`, `composite`, `fixed`, or `expression` (`concat`, `coalesce`, `initials`, `first_word`) modes with auto-suggestions, fallback values, and formatting (`trim`, `title`/`upper`/`lower` case, date formats including Excel serials/`YYYY-MM-DD`/`DD/MM/YYYY`/`MM/DD/YYYY`, number formats, prefix/suffix).
- **Certificate ID Generator & Validation**:
  - Modes: `sequential`, `random`, `uuid` (v4), or `manual` (uses detected ID column). Supports `prefix`, `separator`, `startNumber` (including `0`), `digits`, `includeYear`, and `customFormat` (`{PREFIX}`, `{YEAR}`, `{NUM}`, `{RAND}`).
  - Validates duplicate, empty, and whitespace-containing IDs in the Data panel and surfaces warnings in the Export dialog.
- **Preview & Export**:
  - `PreviewModal` supports `Participant Data` / `Sample Data` and `Placeholders` views.
  - `ExportModal` renders an isolated 1:1 offscreen artboard (suppressing editor validation badges and awaiting `document.fonts.ready` + `<img>` decode) to export single PDFs, single 2× PNGs, or bulk PDF/PNG `.zip` archives (`Current`, `Selected Participants`, `All Participants`) with progress, remaining count, and cancellation.

---

## Data Persistence & Storage Behavior

- **`localStorage` Keys**:
  - `certimi.projects.v1` — Saved project list and snapshots.
  - `certimi.settings.v1` — User preferences from `/settings`.
  - `certimi.ui_session.v1.<draftKey>` — Lightweight UI/viewport session state (`selectedIds`, `selectedRecordIndex`, `zoom`, `canvasScroll`, `activeTool`, `showGrid`, `snapToGrid`, `rightTab`, panel drawer states).
  - `certimi.draft.v1.<draftKey>` — Fallback storage key when IndexedDB is unavailable.
- **IndexedDB (`certimi_storage_v1`, store `project_payloads`)**:
  - Stores debounced full editor drafts (`certimi.draft.v1.<draftKey>`).
  - Automatically offloads heavy project payloads (`projectId`) when `localStorage` quota is exceeded, stripping `dataset.rows` and base64 `data:` image `src` values from the `localStorage` snapshot while retaining `idConfig`, `activeIdColumn`, and `detectedOriginalIdColumn`.
- **Session Isolation & Cleanup**:
  - Auto-save is gated by `settings.autoSaveDrafts !== false` and `draftHydratedRef`.
  - Saving a new `/editor` or `/editor?template=...` project writes the draft under `project:<projectId>`, clears the temporary `active-workspace` / `template:<id>` draft, and updates the URL to `/editor?project=<id>`.
  - Deleting a project in `/projects` removes it from `certimi.projects.v1`, clears `project:<id>` drafts and UI session state, and deletes its `project_payloads` entry in IndexedDB.
- **Known Limitations**:
  - Excel worksheet switching relies on an in-memory `workbookBufferRef`; multi-sheet workbooks must be re-uploaded to switch sheets after a page reload.
  - External image URLs without permissive CORS headers may fail canvas serialization in `html-to-image`.

---

## Getting Started, Testing & Linting

```bash
# Install dependencies
npm install

# Start the development server
npm run dev

# Run unit tests (Node built-in test runner)
npm test

# Run ESLint
npm run lint

# Build for production
npm run build

# Start production server (after build)
npm run start
```

- **Unit Tests (`npm test`)**: Runs `node --import ./tests/register-loader.mjs --test tests/*.test.mjs` covering `mappingEngine.js`, `valueFormatter.js`, `certificateIdGenerator.js`, `exportCertificates.js`, and `participantData.js`.
- **Build Note**: `next build` fetches `Poppins` and `Geist_Mono` from `fonts.googleapis.com` via `next/font/google`, which requires network access at build time.

---

## License & Version

- **Version**: `0.1.0`
- **License**: [MIT License](LICENSE)
