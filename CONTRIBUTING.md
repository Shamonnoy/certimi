# Contributing to CerTimi

Thank you for your interest in contributing to **CerTimi**! Contributions of all kinds—bug reports, template layouts, documentation improvements, unit tests, and pull requests—are welcome.

---

## Ways to Contribute

- **Bug Reports**: Open a GitHub Issue with clear reproduction details.
- **Templates & UI Improvements**: Improve existing layouts in `src/lib/mockData.js` or refine editor/panel ergonomics while keeping the true-neutral dark studio UI and white certificate artboard intact.
- **Core Logic & Tests**: Strengthen CSV/Excel parsing, placeholder mapping, date/number formatting, Certificate ID generation, or PDF/PNG/ZIP export.
- **Documentation**: Clarify setup steps, examples, or edge cases in `README.md`.

---

## Reporting Bugs

When filing an issue, please include:
1. **Steps to reproduce** the behavior.
2. **Browser and OS** (e.g., Chrome on Windows 11, Firefox on macOS).
3. **Sample input details** (e.g., `.csv` vs `.xlsx`, approximate row count, or which template/canvas dimensions were used—avoid attaching private/real participant data).
4. **Expected vs. actual behavior** (including any browser console errors).

---

## Local Development Setup

```bash
# Install dependencies
npm install

# Run the local development server
npm run dev
```

Visit [http://localhost:3000](http://localhost:3000) to test changes locally.

### Running Tests & Linting

```bash
# Run unit tests (Node built-in test runner)
npm test

# Run ESLint
npm run lint
```

---

## Project Structure

- `src/app/` — Next.js App Router pages (`/`, `/templates`, `/editor`, `/projects`, `/settings`) and global layout/styles (`layout.js`, `globals.css`).
- `src/components/` — UI primitives (`ui/`), layout shell (`layout/`), dashboard (`dashboard/`), template gallery & preview (`templates/`), and editor workspace/panels/modals (`editor/`).
- `src/lib/` — Pure business logic and browser persistence (`mockData.js`, `participantData.js`, `certificateIdGenerator.js`, `exportCertificates.js`, `canvasGeometry.js`, `projectsStore.js`, and `mapping/`).
- `tests/` — Native Node unit tests (`*.test.mjs`) with lightweight ESM resolution hooks (`register-loader.mjs`, `resolve-hooks.mjs`).

---

## Architecture Overview

CerTimi is **100% browser-only and local-first**—all parsing, editing, persistence, and rendering happen client-side with no backend uploads:

1. **Data & CSV/Excel Pipeline**: `src/lib/participantData.js` parses `.csv`, `.xlsx`, and `.xls` files locally; `src/lib/mapping/` handles placeholder extraction, column suggestions, expression evaluation, and date/number/case formatting; `src/lib/certificateIdGenerator.js` generates and validates unique Certificate IDs.
2. **Certificate Canvas & State Flow**: `src/lib/mockData.js` defines the template schemas and canvas presets; `src/lib/canvasGeometry.js` computes positioning, resizing, alignment, and smart guides; `src/components/editor/` manages workspace state, undo/redo history, and live previews; `src/lib/projectsStore.js` persists projects, settings, and drafts across `localStorage` and IndexedDB (`certimi_storage_v1`).
3. **Export Pipeline**: `src/lib/exportCertificates.js` (alongside `ExportModal` in `src/components/editor/EditorModals.jsx`) binds participant rows to an isolated 1:1 offscreen artboard, renders 2× PNGs via `html-to-image` or PDFs via `jspdf`, and bundles bulk exports into `.zip` archives via `jszip`.

---

## Pull Request Guidelines

- **Keep changes focused**: Scope each PR to a single fix, template addition, or feature.
- **Preserve core principles**: Keep CerTimi **100% browser-only**, **local-first**, and **zero-AI** (no external AI SDKs, telemetry, or backend upload requirements).
- **Add unit tests**: When modifying pure logic in `src/lib/`, add or update tests in `tests/*.test.mjs`.
- **Verify before submitting**: Ensure both `npm test` and `npm run lint` pass without errors.
