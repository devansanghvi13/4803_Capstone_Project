# Stocksavvy frontend

A responsive React + TypeScript landing page for Stocksavvy, built with Vite.

## Run locally

Use Node.js 20.19+ on the 20.x line, or Node.js 22.12+ with npm.
From the repository root:

```sh
cd Frontend
npm ci
npm run dev
```

Open the local URL printed in your terminal, usually http://localhost:5173.
If dependencies are already installed, only `npm run dev` is needed.

## Checks and production build

```sh
npm run typecheck
npm run format:check
npm run build
npm run preview
```

`npm run format` formats source files. The production build is written to `dist/`.

## Page structure

- `src/App.tsx`: landing page copy, sample business plans, mobile navigation, FAQs.
- `src/styles.css`: responsive styles and brand colors.
- `public/images/doughnuts.jpg`: locally served doughnut photograph.
- `public/fonts/`: locally served Manrope variable font and its OFL license.

The primary color is `#7892C3`, complemented by warm peach `#EFC7AD`.
The name is rendered as text until the PNG logo is supplied; replace the two
`wordmark` links' contents in `App.tsx` when that asset is ready.

## Scope

The content is based on the supplied Feature Justification and Identification PDF.
The interactive plan contains explicitly illustrative quantities. No sales upload,
forecasting model, signup, or backend connection is implemented. The conversational
assistant is described as a later-phase feature. Calls to action open the sample
plan; they do not submit information.

## Asset sources

- Doughnut photo: https://images.unsplash.com/photo-1551024601-bec78aea704b
- Manrope: https://github.com/google/fonts/tree/main/ofl/manrope
- Font license: `public/fonts/OFL.txt`
