# Smart Wearable Technology Marketplace

Market-intelligence terminal for the smart wearable industry, with an interactive 3D globe of brands, manufacturers, suppliers, buyers and demand signals.

> All companies, products, signals and figures are **fictional demo data**. They are not real market facts.

## Stack

- Next.js 16 (App Router, Turbopack) + React 19, Tailwind CSS 4
- `react-globe.gl` / three.js for the 3D globe
- `zustand` (persisted to localStorage) for shared filters, layers, selection, pipeline and whiteboard state
- Typed demo data layer in `src/lib/data`, so a real source can replace it later

## Routes

`/` overview · `/market-intelligence` · `/products` · `/companies` · `/opportunities` · `/whiteboard` · `/pipeline` · `/reports` · `/settings`

## Develop

```bash
npm install
npm run dev     # http://localhost:3000
npm run lint
npm run build
```

Optional: `FINNHUB_API_KEY` (server-side) enables live wearable-company stock quotes. Without it the Wearable Stocks widget shows a setup notice.
