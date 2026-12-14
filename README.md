# CerTimi

**Certificates made simple.** CerTimi is an open-source, browser-only certificate template editor and bulk certificate generator built with Next.js and React.

## Key Features

- **Visual Canvas Editor**: Drag, resize, rotate, group, align, and layer text, dynamic placeholders, shapes, signatures, backgrounds, and uploaded images (PNG, JPG, WebP, SVG) with grid snapping and smart guides.
- **CSV & Excel Import**: Parse `.csv`, `.xlsx`, and `.xls` files (up to 15 MB) locally in the browser using PapaParse and SheetJS, with worksheet switching and inline cell editing.
- **Placeholder Mapping & Formatting**: Map `{{placeholders}}` using single columns, combined columns, fixed text, or safe operations (`concat`, `coalesce`, `initials`, `first_word`) with date, number, and text-case formatting.
- **Certificate ID Generator**: Generate sequential, random, UUID v4, or custom-formatted IDs with duplicate/empty/format validation before export.
- **Single & Bulk Export**: Export print-ready single PDFs, 2× high-DPI PNGs, or bulk PDF/PNG ZIP archives for the current, selected, or all participants with live progress and cancellation.
- **Multi-Project Persistence**: Save and manage multiple certificate projects locally using `localStorage` and IndexedDB (`certimi_storage_v1`) with isolated workspace drafts.

## Privacy & Architecture

CerTimi runs **100% locally in your browser**. Participant spreadsheets, uploaded images, templates, and generated PDF/PNG certificates are never uploaded to external servers and use zero AI/LLM dependencies or telemetry.

## Getting Started

```bash
# Install dependencies
npm install

# Start the development server
npm run dev

# Run unit tests
npm test

# Run ESLint
npm run lint

# Build for production
npm run build
```

Open [http://localhost:3000](http://localhost:3000) in your browser.

## License

Released under the [MIT License](LICENSE).
