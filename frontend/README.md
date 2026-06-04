# Document Creator

A small [Next.js](https://nextjs.org) web app that lets a user draft any of the
platform's legal agreements through a guided AI chat. The same creator serves
every catalog document: a shared Cover Page is filled in by chatting with the
assistant, and the chosen document's Standard Terms are rendered alongside it.

The agreements are **Common Paper** templates, free to use and modify under
[CC BY 4.0](https://creativecommons.org/licenses/by/4.0/). The source templates
live in this repository under `templates/`.

## How it works

- **AI chat** (`components/NdaChat.tsx`) — the assistant guides the user through
  the Cover Page key terms: both parties (company, signatory, title, notice
  address), purpose, effective date, term, term of confidentiality, governing
  law, and jurisdiction. If the user asks for a document we do not offer, the
  assistant explains and suggests the closest supported one.
- **Live preview** (`components/NdaPreview.tsx`) — renders the filled-in Cover
  Page followed by the selected document's Standard Terms (loaded from its
  template), updating as you chat.
- **Download PDF** — exports the live preview via the browser's print dialog
  ("Save as PDF"), giving one faithful rendering for every document type.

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
