# Mutual NDA Creator (PL-3)

A small [Next.js](https://nextjs.org) web app that lets a user generate a Mutual
Non-Disclosure Agreement. The user fills in the key terms, sees a live preview of
the agreement, and downloads the completed document as a PDF.

The agreement is based on the **Common Paper Mutual NDA (Version 1.0)**, which is
free to use and modify under [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/).
The source template lives in this repository at `templates/Mutual-NDA.md`.

## How it works

- **Form** — collects the Cover Page key terms: both parties (company, signatory,
  title, notice address), purpose, effective date, MNDA term, term of
  confidentiality, governing law, and jurisdiction.
- **Live preview** — renders the filled-in Cover Page followed by the full
  Standard Terms, updating as you type.
- **Download PDF** — generates a real, paginated PDF entirely in the browser via
  [`@react-pdf/renderer`](https://react-pdf.org). No data is sent to a server.

The document content and formatting helpers live in `lib/nda.ts` and are shared
by both the on-screen preview (`components/NdaPreview.tsx`) and the PDF renderer
(`components/NdaPdfDocument.tsx`) so the two never drift apart.

## Getting started

```bash
npm install
npm run dev
```

Open [http://localhost:3000](http://localhost:3000).

## Scripts

- `npm run dev` — start the development server
- `npm run build` — production build
- `npm run start` — serve the production build
- `npm run lint` — run ESLint
