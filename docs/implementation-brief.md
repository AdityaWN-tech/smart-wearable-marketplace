# Smart Wearable Technology Marketplace
## Claude Code — Reference Audit, Product Build, GitHub & Vercel Deployment Brief

> **Purpose:** Give Claude Code one end-to-end implementation brief for adapting the existing project into a polished Smart Wearable Technology Market Intelligence Terminal, using the reference website for feature discovery and the supplied light-blue/white dashboard screenshot for visual direction.
>
> **Primary reference terminal:** https://matchfoundry.dkube.app/silicon/terminal  
> **Product vertical:** Smart Wearable Technology  
> **Visual direction:** Light blue + white, spacious, rounded, large readable typography, premium and minimal  
> **Core differentiator:** A real interactive 3D spherical Earth globe with rotate, zoom, pan, clickable company/location markers, layers and filters.

---

# 0. Instructions to Claude Code — Read This First

You are responsible for inspecting the current codebase, understanding the reference terminal, making sound implementation decisions, building and testing the product, preparing the Git repository, pushing the work safely, and deploying a working Vercel application.

Do not merely provide recommendations or a plan. Execute the work in the current project wherever access and authentication permit. Do not ask the user to choose routine implementation details: inspect the project, make sensible decisions, document them, and proceed. Ask only when a decision would cause an irreversible or externally visible change that cannot be safely inferred (for example, replacing an existing production site, changing repository ownership/visibility, or overwriting another team's branch).

## Non-negotiable rules

1. **Inspect before modifying.** First inspect the current folder, framework, dependencies, routes, styling system, backend, database, authentication, scripts, tests, environment variables, Git status, remotes and branches.
2. **Preserve the existing project.** Extend the existing application and conventions. Do not replace the project with a fresh scaffold or rewrite working architecture without a documented technical reason.
3. **Audit the reference website visually.** Open the live URL in an actual browser, not just a text fetch. Interact with its navigation, map, controls, filters, tiles, saved views, panels, hover states and workflows. Record what is observable. Do not claim to have inspected a feature that could not be accessed.
4. **Use the reference for product patterns, not copied implementation.** Recreate the useful interaction patterns and information architecture in an original wearable-industry product. Do not copy the reference site's source code, private data, branding, proprietary assets or exact text.
5. **The globe must be spherical.** Do not substitute a flat world map, a circular 2D map, a flat disk/platform with raised continents, or a static globe image. The centerpiece must be a genuinely rendered 3D Earth sphere.
6. **All visible controls must work.** Do not leave decorative buttons, fake tabs, inert filters, dead links or non-functional zoom controls. Where real integrations are unavailable, create clearly labelled demo data and functional local interactions.
7. **Never fabricate live market facts.** Seed/demo records and illustrative figures must be explicitly labelled as demo/sample data. Do not present invented company counts, market sizes, growth rates, funding, news or procurement notices as verified facts.
8. **Protect secrets and user data.** Never commit `.env`, API keys, credentials, private tokens, database dumps, personal data or generated secret files. Do not print secrets to logs.
9. **Protect Git history.** Never use `git push --force`, `git reset --hard`, destructive clean commands, or overwrite existing branches. Never push to an unrelated team branch. Inspect status and diff before every commit/push.
10. **Deploy safely.** Build and test first, create/verify a Preview deployment, then deploy to Production only after the target Vercel project/domain is confirmed and the production build is clean. Do not replace a currently live unrelated project.
11. **Verify the deployed app.** Open the deployment URL, test the main route and globe interactions, inspect browser console/network errors, and report the actual URL and deployment status.
12. **Keep this brief updated.** Maintain a short execution log/checklist at the end of this file or in `docs/IMPLEMENTATION_STATUS.md` with completed work, tests, Git commit, repository URL and Vercel URL. Do not mark incomplete work as done.

---

# 1. Phase One — Audit the Existing Project

Before editing files, inspect and summarise:

- Current working directory and project structure.
- Framework and version (React, Next.js, Vite, Vue, etc.).
- Existing routing and page layout conventions.
- Styling system (Tailwind, CSS modules, styled components, plain CSS, etc.).
- UI component library and icon package, if any.
- Existing globe/map/chart libraries and any WebGL implementation.
- Backend/API architecture and database (if present).
- Authentication, roles and permission model (if present).
- Existing modules that can be reused: dashboard, company records, product catalogue, news/signal feeds, CRM, saved views, Whiteboard, Pipeline, reports.
- `package.json`, lockfile, build scripts, lint/typecheck/test scripts.
- `.env.example`, `.gitignore`, deployment config and environment-variable usage. Read variable names only; never reveal secret values.
- `git status --short`, current branch, remotes, recent commits and uncommitted user work.
- Existing Vercel link/configuration, if present.

### Audit output

Create a short table in the implementation notes:

| Area | Existing state | Reuse / change decision |
|---|---|---|
| Framework / routes | | |
| Styling / components | | |
| Data / APIs / database | | |
| Authentication / roles | | |
| Globe / map | | |
| Git / branches / remotes | | |
| Vercel configuration | | |

Do not modify or discard pre-existing uncommitted work. If the worktree is dirty, identify the user's changes and work around them.

---

# 2. Phase Two — Inspect the Reference Website

Open and inspect:

**https://matchfoundry.dkube.app/silicon/terminal**

Use the browser available to Claude Code (for example, Claude in Chrome or another real browser session). The reference may be a client-rendered application, so a plain text extraction may not reveal its interface. If the site is blocked, requires credentials, or fails to load, record the exact limitation and continue using the user's supplied screenshot and this specification. Do not invent observations.

## 2.1 Inspect all visible navigation and pages

Check each visible section/tab that the reference exposes, including equivalents of:

- Overview / terminal home
- Market intelligence / signals
- Company or entity search
- Product or market categories
- Watchlist / saved views
- Whiteboard / research workspace
- Pipeline / CRM / opportunity tracking
- Reports, calendar, tour/help or settings, where available

For each page, record:

- Main purpose and layout.
- Important cards, tables, feeds, charts or panels.
- Available filters, sorting, date ranges and search behavior.
- What happens on click, hover, expand, minimise, maximise and navigation.
- Loading, empty, error and selected states.
- Any modal, drawer, detail panel or contextual action.

## 2.2 Inspect the map/globe area especially carefully

Determine and record:

- Whether the reference uses a flat map, 3D globe, or another representation.
- How map layers are toggled.
- How location markers, clusters, arcs, heatmaps or map labels behave.
- Whether clicking a marker opens a detail view.
- Whether filters update markers or other dashboard widgets.
- Whether the map supports zoom, rotate, pan, reset, auto-rotate or full-screen.
- Any map-specific legend, tooltip, date window or geography selector.

The wearable product in this brief must use the 3D spherical globe described in Section 4, even if the reference terminal uses a different map representation.

## 2.3 Produce a feature parity matrix

Create a comparison before implementation:

| Reference capability | Observed behavior | Wearable implementation | Priority |
|---|---|---|---|
| Main navigation | | | P0 |
| Saved views | | | P1 |
| Global map / globe | | | P0 |
| Map layers | | | P0 |
| Filters | | | P0 |
| Live signals/feed | | | P0 |
| Intelligence tiles | | | P0 |
| Company/product details | | | P1 |
| Whiteboard | | | P1 |
| Pipeline | | | P1 |
| Forecasts / trends | | | P2 |
| Calendar / events | | | P2 |

Implement only capabilities that can be understood and tested. Clearly distinguish features actually observed on the reference from additions specified by this brief.

---

# 3. Product Definition — Smart Wearable Technology Marketplace

The product is a **market intelligence and business opportunity terminal for the smart wearable technology industry**. It is not just an ecommerce storefront.

It serves:

- Wearable brands.
- Device manufacturers and contract manufacturers.
- OEM / ODM companies.
- Component suppliers (sensors, batteries, chipsets, displays, optics, audio and connectivity).
- Distributors, wholesalers and retailers.
- Healthcare and fitness buyers.
- Enterprise and industrial buyers.
- Startups, investors and strategic partners.

The platform should help users discover companies and products, monitor market signals, understand competitors, identify buyers and suppliers, evaluate opportunities, prepare cited briefs and track business relationships.

## 3.1 Core vertical taxonomy

### Wearable categories

- Smartwatches
- Fitness bands and activity trackers
- Smart rings
- Smart glasses / AR wearables
- Smart clothing and e-textiles
- Health-monitoring wearables
- Smart audio devices / earbuds
- Industrial and enterprise wearables
- GPS and location-tracking wearables
- Wearable safety and security devices

### Company roles

- Brand
- Manufacturer
- Contract manufacturer
- OEM
- ODM
- Component supplier
- Distributor
- Retailer
- Enterprise buyer
- Healthcare / fitness buyer
- Investor
- Research / innovation centre

### Technology tags

Health sensors, ECG, PPG, SpO2, GPS, NFC, Bluetooth, UWB, cellular, AR, AI, flexible electronics, battery technology, optical modules and connectivity.

### Product lifecycle

Concept → Prototype → Announced → Launched → Shipping → Updated → Recalled / Delayed → Discontinued.

### Company / opportunity lifecycle

Discovered → Qualified → Contacted → Interested → RFQ / Discussion → Negotiation → Partnership Confirmed → Delivery / Closed.

Stages must be configurable to support different business models.

---

# 4. Visual Design Direction — Match the Supplied Screenshot

Use the user's supplied dashboard screenshot as the main visual target. Keep the overall information architecture, but refine spacing, typography, hierarchy and interaction details.

## 4.1 Brand and palette

Use a light, clean, premium visual system:

- Main background: white / very pale ice blue.
- Primary accent: clear technology blue.
- Secondary accents: cyan and restrained teal for positive indicators.
- Text: deep navy / charcoal for high contrast.
- Cards: white with subtle cool-blue borders and soft shadows.
- Selected states: light-blue tinted background with clear blue active icon/text.
- Avoid a dark dashboard, purple-dominant gradients, heavy glass effects, excessive neon, or saturated multicolour surfaces.

Suggested palette (adjust for contrast and consistency):

| Role | Suggested value |
|---|---|
| App background | `#F4F9FE` |
| Surface / cards | `#FFFFFF` |
| Primary blue | `#168DE2` |
| Deep blue | `#145A9C` |
| Soft blue | `#E7F3FE` |
| Cyan accent | `#43C5E8` |
| Positive teal | `#16A879` |
| Main text | `#142235` |
| Secondary text | `#607286` |
| Border | `#DCEAF6` |

Use a coherent spacing, radius, elevation and typography scale. Prefer generous whitespace and readable labels over dense microtext.

## 4.2 Typography and density

- Strong page titles and section headings.
- Desktop body text should generally be comfortable at 14–16px; do not make key controls or labels tiny.
- Use consistent font weights and line heights.
- KPI figures should be visually prominent.
- Keep small metadata readable and visually secondary.
- Avoid awkward text wrapping, clipped labels and overflowing cards.

## 4.3 Main dashboard composition

At large desktop widths, use a three-column terminal layout:

### Header

- Brand mark and **Smart Wearable Technology Marketplace** title.
- Subtitle: `Market Intelligence • Companies • Products • Opportunities`.
- Global search for companies, products, buyers, suppliers and reports.
- Notifications, help and account/profile menu.

### Primary navigation

- Overview
- Market Intelligence
- Products
- Companies
- Opportunities
- Whiteboard
- Pipeline
- Reports (optional if supported by project architecture)

Active state must be clear. Each item must navigate to a real route or a working page state.

### Left sidebar

**Saved Views:**

- My View (Default)
- Manufacturer
- Supplier
- Retailer / Distributor
- Investor
- Healthcare Buyer
- Enterprise Buyer
- Create View

**Filters:**

- Time Window
- Country / Region
- Wearable Category
- Company Role
- Technology
- Product Stage
- Business Stage
- Price segment / application, where useful
- Apply / Reset controls

Filters must update the globe and relevant dashboard results, not just change their own appearance.

### Center column — globe hero and intelligence content

The hero must prominently feature the **true spherical 3D globe** described below. Put the map layer toggles and time/geography selectors inside or adjacent to the globe card. Include a compact market summary card and product imagery only if it does not obscure the globe or its controls.

Below the globe, show summary cards such as:

- Since Your Last Visit
- AI Wearable Market Brief (Cited)
- Wearable Technology News

Then show a responsive intelligence tile grid.

### Right rail

- Market Signals (Live)
- Opportunity Pipeline
- Whiteboard quick entry

The right rail should remain readable and avoid forcing the center globe into a narrow column.

## 4.4 Responsive behavior

- Desktop: three-column layout as above.
- Tablet: collapse the left filters into a drawer; place the right rail below or beside the center based on available width.
- Mobile: use a compact header, collapsible navigation/filters and one-column cards. Globe remains usable with touch gestures and explicit zoom controls.
- Prevent horizontal page overflow at all breakpoints.

---

# 5. Mandatory Feature — Real Interactive 3D Spherical Earth Globe

This is the most important visual and functional requirement.

## 5.1 Globe appearance

The globe must be an actual 3D sphere rendered with WebGL/Three.js or an equivalent maintained library. It should look like a clean, premium, light-blue-and-white Earth:

- A clearly spherical Earth with visible curvature and depth.
- Light-blue oceans, white / pale-blue land detail, subtle country borders where data is available.
- Soft atmospheric halo and gentle rim lighting.
- Restrained glow on selected markers and connection lines.
- A subtle orbit/ring treatment may be used around the globe, but the globe itself must remain a sphere—not a raised flat map or a disk.
- Geographic features must rotate with the globe surface.
- Do not use a single static PNG as the globe implementation.

## 5.2 Required mouse and touch interactions

- **Rotate:** drag with primary mouse button; one-finger drag on touch.
- **Zoom:** mouse wheel / trackpad and touch pinch.
- **Pan:** provide a sensible pan gesture/control where supported; avoid allowing the globe to disappear off the card.
- **Zoom buttons:** visible `+` and `−` controls.
- **Reset view:** return to the default Earth orientation and zoom.
- **Auto-rotate:** play/pause control; pause automatic rotation while a user is interacting and resume only when appropriate.
- **Fullscreen / expand:** enlarge the map card while preserving all map controls.
- **Keyboard/accessibility:** provide accessible labels and usable control buttons; do not rely only on gestures.

Set sensible minimum and maximum zoom distances. Damping/inertia should feel smooth, not slippery. Keep the globe responsive at normal laptop and mobile sizes.

## 5.3 Data layers and markers

Provide togglable layers for:

1. Wearable brands / headquarters.
2. Manufacturers (OEM / ODM / contract manufacturers).
3. Component suppliers.
4. R&D / innovation centres.
5. Major buyers / retailers.
6. Production facilities.
7. Demand hotspots.
8. Distribution / logistics locations (only where data exists).
9. Supply-chain risk indicators (only where supported by reliable data).

Each marker should have a category, location, company/entity name, summary, source/evidence status and a click action.

- Hover: compact tooltip with company/place name and category.
- Click: focus the globe on the location and open a side drawer/card with details.
- Selected marker: clear highlighted style.
- Dense areas: cluster or aggregate markers to prevent visual clutter.
- Optional: draw curved arcs between verified suppliers, manufacturers and buyers; make these togglable.
- Legend: explain marker colours/icons consistently.

## 5.4 Globe filters must be connected to the dashboard

The following filters must affect the visible globe markers and relevant widgets:

- Time window.
- Country / region.
- Wearable category.
- Company role.
- Technology.
- Product / company stage.
- Map layer toggles.

Changing filters must update the result counts, markers, signals, company lists and relevant summary tiles from a shared filter state. Add a clear reset action.

## 5.5 Globe technical selection

Inspect the existing framework and select the least disruptive solution.

- If the project is React-based, evaluate `react-globe.gl` first for a data-driven 3D globe. Its documented feature set includes spherical rendering, point/arc/polygon/label layers and access to the underlying Three.js controls. Official project reference: https://github.com/vasturiano/react-globe.gl
- For custom Three.js rendering, use Three.js `OrbitControls` for camera orbit, dolly/zoom and pan. Configure rotation, zoom, pan, damping and sensible distance limits. Official documentation: https://threejs.org/docs/pages/OrbitControls.html
- If the current project already uses another compatible globe solution, keep it when it meets all interaction and performance criteria.
- Do not add several overlapping 3D libraries unnecessarily. Record the decision and why it best fits the existing app.
- For server-rendered frameworks, load browser-only WebGL components safely on the client and provide a graceful loading/fallback state.

## 5.6 Globe performance and resilience

- Avoid re-creating the WebGL scene on every React state update.
- Keep marker data and derived filter results memoised where appropriate.
- Dispose of listeners, textures, geometries and render resources on unmount.
- Avoid excessive marker counts and expensive post-processing.
- Respect `prefers-reduced-motion`; allow auto-rotation to be disabled.
- Handle WebGL unavailable/context-lost states with a graceful fallback and clear message.
- Show loading/skeleton state while textures and geographic data load.

---

# 6. Dashboard Modules — Wearable Version

Build the following 15 configurable intelligence tiles. Tiles must support a useful click-through or detail view. If the application architecture allows it, support minimise/maximise and saved layouts.

| # | Tile | Required behavior |
|---|---|---|
| 1 | Since Your Last Visit | Show new changes for watched brands, products, suppliers, buyers and competitors. |
| 2 | AI Wearable Market Brief (Cited) | Summarise key developments with source links, publication dates and confidence labels. If no AI service is configured, use a clearly labelled deterministic demo brief. |
| 3 | Wearable Technology News | List wearable headlines matched to companies, products and technologies. |
| 4 | Product Launch Watch | Track announcements, launch dates, categories, specifications and launch stage. |
| 5 | Market Demand & Category Signals | Show category and regional demand indicators with source and date. |
| 6 | Manufacturer & Factory Watch | Show manufacturers, production expansions and manufacturing signals. |
| 7 | Buyers, Tenders & Procurement | Show verified RFQs, tenders, bulk purchase notices and enterprise buying signals. |
| 8 | Funding & Startup Watch | Track funding, grants, acquisitions, partnerships and startups. |
| 9 | Standards & Compliance Watch | Track applicable product, radio, battery, privacy and health-device regulatory updates. |
| 10 | Technology & Component Watch | Track sensors, chipsets, batteries, displays, optics, audio and connectivity technologies. |
| 11 | Supply Chain & Lead Times | Track component availability, supplier changes, lead-time signals and disruptions. |
| 12 | Pricing & Product Comparison | Compare product features and prices from permitted/verified sources. |
| 13 | Competitor & Company Intelligence | Track competitor launches, partnerships, hiring, product changes and market entry. |
| 14 | Trends & Forecasts | Show backtested estimates with ranges, time horizon and limitations. |
| 15 | Hiring & Capability Signals | Track job and capability signals for wearable brands, factories and component suppliers. |

Optional additions where appropriate:

- Live product demonstrations and launch sessions.
- Calendar for trade shows, launch events, tender deadlines and standards consultations.
- Watchlist for companies, products, technologies and regions.
- My Supply Chain view.

---

# 7. Market Signals, Sources and Data Integrity

## 7.1 Signal categories

Tag incoming records using a controlled taxonomy:

- Product lifecycle: concept, prototype, announced, launched, shipping, updated, recalled, delayed, discontinued.
- Procurement: RFQ published, tender opened, supplier invited, shortlisted, contract awarded, bulk order announced.
- Manufacturing: factory planned, facility opened, production expanded, production paused, manufacturer selected.
- Money: funding round, grant, acquisition, investment, revenue update, forecast revision.
- Technology: sensor, chipset, battery, display, optics, connectivity, AI capability or material innovation.
- Market/customer: demand increase, new use case, enterprise deployment, healthcare programme, retail expansion or regional entry.
- Corporate: partnership, M&A, new product line, leadership change, joint venture or strategic agreement.
- Supply: component shortage, lead-time change, supplier change, logistics disruption, factory risk or new capacity.
- Standards/certification: standard update, regulatory notice, certification, compliance deadline, safety notice or recall.
- Talent/capability: hiring surge, R&D team, engineering centre, manufacturing capability or job cuts.

## 7.2 Source register

Create a source register before connecting external feeds. Each source record should include:

- Source name and canonical URL.
- Source type (company newsroom, regulator, procurement portal, news feed, job board, product catalogue, etc.).
- Geographic coverage and wearable categories covered.
- Data fields collected.
- Access method (official API, RSS, permitted page, uploaded file, manual entry).
- Licence / terms / permitted storage and display.
- Update frequency and last successful retrieval.
- Reliability tier and verification notes.
- Owner/status (proposed, approved, active, paused, rejected).

Do not scrape or republish content in breach of a site's terms. Prefer official APIs, RSS, public filings, open data and licensed providers. Store links and short factual summaries where full-text reuse is not permitted.

## 7.3 Signal record requirements

Every signal should carry, where available:

- Headline/title and short summary.
- Signal category and affected wearable category.
- Related company/product and location.
- Source publisher and canonical source URL.
- Original publication date/time and retrieval timestamp.
- Verification status (unverified, corroborated, confirmed, disputed, stale).
- Confidence / match score with an explanation.
- Whether content is a reported fact, an inference or an AI-generated interpretation.

Do not make model-generated summaries look like original source statements. Always allow the user to open the source.

---

# 8. Companies, Products, Marketplace and Matching

Implement or adapt the existing data models to represent:

## 8.1 Company profile

- Name, logo (if licensed/available), website, headquarters and locations.
- Company role(s), wearable categories and technology tags.
- Short description and products.
- Manufacturer capability / component capability / distribution regions, where verified.
- Public contact channels only where lawfully available.
- Related news/signals, source citations and last-updated timestamp.
- Watchlist and opportunity actions.

## 8.2 Product profile

- Product name, brand and category.
- Product stage and release date.
- Key specifications / supported technologies.
- Price and currency only when source/date are available.
- Manufacturer / OEM / ODM / component relationships where verified.
- Region availability and intended use case.
- Source links and update history.

## 8.3 Supplier / buyer matching

Match companies based on documented criteria:

- Product category and technical compatibility.
- Stated sourcing or manufacturing requirements.
- Production capability and capacity, if verified.
- Geography, certifications and delivery region.
- Procurement activity, launch timing and public intent signals.

Explain why a match is recommended. Do not turn an incomplete profile into a definitive compatibility claim.

---

# 9. Whiteboard and Pipeline

## Whiteboard

Provide a workspace where users can:

- Save companies, products, signals and research.
- Compare competitors and products.
- Create a product-to-buyer fit board.
- Build supplier and manufacturer shortlists.
- Write notes and account plans.
- Generate opportunity briefs containing evidence, assumptions, risks and next actions.
- Export or print a report if supported by the existing stack.

AI-written text must be editable and its cited claims traceable to source records. If no AI provider is configured, provide working manual templates rather than a fake AI button.

## Pipeline

Create configurable opportunity stages. Suggested default:

`Lead Identified → Qualified → Contacted → Interested → RFQ / Discussion → Negotiation → Partnership Confirmed → Delivery / Closed`

Each opportunity should have:

- Opportunity name and linked company/product.
- Owner, stage, priority and next action.
- Source signals/evidence.
- Estimated value only when entered by the user or supported by data; otherwise leave blank.
- Created/updated dates and activity history.
- Notes and attachments if current project supports them.

Add filtering by stage, owner, category, geography and date. Support board/list views if practical.

---

# 10. Suggested Application Routes

Adapt naming to existing routes instead of breaking existing URLs.

- `/` or existing dashboard route — Overview terminal.
- `/market-intelligence` — signals, sources, news and watchlists.
- `/products` — wearable product catalogue and comparison.
- `/companies` — brands, manufacturers, suppliers, buyers and investors.
- `/opportunities` — matching and discovery.
- `/whiteboard` — research and opportunity planning.
- `/pipeline` — deal and partnership tracking.
- `/reports` — saved/exportable briefs (if implemented).
- `/settings` — saved preferences, workspace and data/source settings (if supported).

Every route should have a coherent page header, active navigation state, loading/empty/error states and responsive layout.

---

# 11. Data Architecture and Demo Mode

Use the existing backend and database when present. Do not introduce a new database simply for convenience if a suitable one already exists.

If there is no working API/data provider, create a clean service/data-access layer with seeded demo records. Use an explicit `DEMO DATA` badge or equivalent on illustrative figures and records.

Suggested core entities:

- `Company`
- `Product`
- `CompanyLocation`
- `ProductCompanyRelationship`
- `Signal`
- `Source`
- `Watchlist`
- `SavedView`
- `MapLayerPreference`
- `Opportunity`
- `PipelineActivity`
- `WhiteboardItem`
- `ForecastSeries`
- `UserPreference`

Use stable IDs, timestamps, typed relationships and validation. Do not hardcode the same data in several components. Keep mock data separate from production adapters so a real source can replace demo data cleanly.

### Important demo-data rule

The sample design may contain illustrative figures (for example, market-size cards, company counts or growth percentages). Do not reuse them as real-world claims. Either:

- label them `Demo data`, or
- replace them with values calculated from actual verified records, with methodology and sources.

Do not invent recent news, actual investments, partnerships, company locations, product prices or tender notices. Use clearly fictional sample names for demo rows unless verified public data is available.

---

# 12. Functional Acceptance Criteria

The work is not complete until these checks pass.

## Dashboard and navigation

- [ ] Dashboard matches the light-blue/white visual direction and supplied composition.
- [ ] Main navigation routes work and active states are correct.
- [ ] Search supports at least local demo search across companies/products/signals.
- [ ] Saved views can be selected and create/edit behavior is implemented or clearly scoped.
- [ ] Filters change visible data and can be reset.
- [ ] All tile cards open a detail page, drawer or functional view.
- [ ] Right rail signals, Pipeline and Whiteboard actions work.

## 3D globe

- [ ] Globe is a true 3D sphere rendered at runtime, not a flat image.
- [ ] Drag rotates the sphere smoothly.
- [ ] Wheel/trackpad and touch pinch zoom in and out.
- [ ] Pan works without losing the globe off-screen.
- [ ] Plus/minus controls work.
- [ ] Reset view works.
- [ ] Auto-rotate can be paused/resumed and does not fight user input.
- [ ] Fullscreen/expand works where supported.
- [ ] Layer toggles show/hide the correct markers.
- [ ] Filters update globe markers and related content consistently.
- [ ] Marker hover shows a tooltip; marker click opens a detail panel and focuses the globe.
- [ ] Globe has loading and WebGL-fallback states.
- [ ] No persistent console errors or event-listener leaks.

## Data integrity

- [ ] Every non-demo signal includes source URL and date.
- [ ] Unverified information is visually distinguished from confirmed information.
- [ ] No demo value is presented as a factual market statistic.
- [ ] No protected content is scraped or republished without permission.

## Responsive / accessibility

- [ ] Desktop, tablet and mobile layouts work.
- [ ] No horizontal overflow at common viewport sizes.
- [ ] Keyboard focus is visible and controls have accessible names.
- [ ] Contrast is sufficient; color is not the only way to communicate status.
- [ ] Reduced-motion preference is respected.

## Engineering quality

- [ ] Project build succeeds.
- [ ] Lint/typecheck/tests that exist in the project pass.
- [ ] No new TypeScript errors or runtime errors.
- [ ] No broken image/texture assets or failed route loads.
- [ ] No secrets or `.env` files are committed.
- [ ] Git diff is reviewed before commit and push.

---

# 13. Step-by-Step Execution Order

Work in this order and update progress after each major phase.

## Step 1 — Audit

Inspect the app and Git state. Write the architecture summary and identify reusable parts. Preserve the user's uncommitted changes.

## Step 2 — Reference audit

Open the supplied reference URL in a visual browser. Inspect each accessible screen and interaction. Fill in the feature parity matrix. Use the user's screenshot and the wearable vertical notes as the product-specific baseline.

## Step 3 — Technical decisions

Choose the framework-compatible globe library and data approach. Record a short decision note covering:

- Why the selected globe library fits the current framework.
- How zoom/rotate/pan and marker interactions are implemented.
- How filters and map layers share state with dashboard widgets.
- Where data comes from (existing API, approved source or clearly marked demo data).

## Step 4 — Design foundation

Implement tokens for colour, type, spacing, borders, shadows and radii. Build the main shell (header, navigation, sidebars, content and responsive behavior). Match the screenshot's light-blue/white identity.

## Step 5 — Globe MVP

Implement the interactive 3D spherical globe first. Verify drag rotation, wheel/pinch zoom, pan, reset, auto-rotate, marker hover/click and layer toggles before continuing to build more panels.

## Step 6 — Dashboard and modules

Implement the overview cards, signals rail, saved views, filters, intelligence tiles, Pipeline summary and Whiteboard entry. Keep the UI data-driven and responsive.

## Step 7 — Detail experiences

Implement or adapt the Company, Product, Market Intelligence, Opportunities, Whiteboard and Pipeline pages. Reuse existing components and backend features. Make every primary action functional.

## Step 8 — Data and validation

Connect existing sources where lawful and available. Otherwise add demo adapters with explicit demo labels. Validate company/product matching, date handling, source URLs and empty/error cases.

## Step 9 — Test and polish

Run install only if needed, lint, typecheck, tests and production build. Resolve errors. Test desktop/tablet/mobile and the globe controls. Review console and network failures. Do not hide genuine errors with broad suppressions.

## Step 10 — Git repository and push

Inspect `git status`, branches, remotes and current collaboration workflow.

### If the project already has a Git remote

- Keep the existing remote and repository.
- Do not create a duplicate repository.
- Follow the current branch/PR workflow.
- Create a focused feature branch only if appropriate for the existing workflow.
- Never force-push or overwrite others' work.

### If the folder is not yet a Git repository

- Initialise Git only after confirming the folder is the intended project root.
- Add an appropriate `.gitignore` for the actual framework/build tools.
- Review the file list and scan for secrets before staging.
- Create a clean initial commit.

### If there is no GitHub remote

- Check whether GitHub CLI is installed and authenticated (`gh auth status`).
- Unless an existing organisation/repository convention indicates otherwise, create a **private** repository named `smart-wearable-marketplace` under the authenticated account.
- Use GitHub CLI to create the repository from the existing source directory and push the initial branch, following the documented `gh repo create --source=... --remote=origin --push` workflow.
- If GitHub authentication is unavailable, do not claim that pushing succeeded. Finish local Git setup and report the exact authentication step needed.
- Do not make the repository public without explicit permission.

Before committing:

```bash
git status --short
git diff --check
git diff --stat
```

Review the full diff and ensure no secrets, user data, generated build output or unrelated modifications are included. Commit with a meaningful message. Push only to the intended remote/branch and verify the remote commit exists.

## Step 11 — Vercel project and deployment

- Inspect existing `vercel.json`, `.vercel/` linkage and project configuration.
- Check Vercel CLI availability and authentication (`vercel --version`, `vercel whoami`).
- Reuse the existing linked Vercel project if it is clearly the correct project.
- If there is no linked project, create/link a project named `smart-wearable-marketplace` under the authenticated Vercel account/team. Do not attach it to an unrelated production domain.
- Configure required environment variables in Vercel project settings. Keep secrets out of Git and client-side bundles. Provide only public variables to the browser.
- Create a Preview deployment first, inspect the URL and logs, and test the app.
- Once the target project and production destination are confirmed and all build checks pass, deploy to Production. If that action would replace an existing unrelated live app/domain, stop and ask before proceeding.
- Verify the production URL by opening it and testing the main dashboard, globe interactions and primary routes.

Vercel supports Git-connected deployments and CLI deployments; verify the actual deployment rather than assuming a successful command means the website works. Official docs: https://vercel.com/docs/deployments and https://vercel.com/docs/git

## Step 12 — Final handover

Provide a concise final report containing:

- What was implemented.
- Key technical decisions and globe library.
- Features completed and any deferred features.
- Build/lint/typecheck/test results.
- GitHub repository URL, branch and pushed commit hash (only if confirmed).
- Vercel Preview URL and Production URL (only if confirmed).
- Environment variables or external integrations still required (names only; never values).
- Any reference-site features that could not be inspected or reproduced, with reasons.

---

# 14. Definition of Done

The task is done only when:

1. The existing application has been adapted without destroying its working architecture.
2. The dashboard visually follows the supplied light-blue/white reference composition.
3. The main hero contains a genuine interactive 3D spherical Earth with rotate, zoom, pan, reset and working markers/layers.
4. Wearable-industry modules replace semiconductor-specific terminology and data structures.
5. Dashboard widgets, search, filters and primary actions are functional.
6. Demo data is visibly marked and all non-demo information is traceable to sources.
7. The app passes its available quality checks and builds successfully.
8. Git changes are committed and pushed safely, or the exact authentication blocker is reported.
9. A verified Vercel deployment URL is provided, or the exact deployment blocker is reported.
10. The final report is honest about what was and was not completed.

---

# 15. Reference and Implementation Resources

## User-provided product reference

- **SiliconMatch / MST reference terminal:** https://matchfoundry.dkube.app/silicon/terminal
- **Product-specific source notes:** the supplied Smart Wearable Technology Marketplace vertical-pack Markdown. Preserve its wearable terminology and nine-section planning structure when using it as the domain specification.
- **Visual target:** the user's supplied light-blue/white Smart Wearable Technology Marketplace dashboard screenshot.

## Technical references

- `react-globe.gl` — 3D spherical globe visualization for React, including data layers and access to the underlying controls: https://github.com/vasturiano/react-globe.gl
- Three.js `OrbitControls` — camera orbit, zoom/dolly and pan controls: https://threejs.org/docs/pages/OrbitControls.html
- GitHub CLI `gh repo create` — create a remote repository from an existing local repository and push: https://cli.github.com/manual/gh_repo_create
- Vercel deployment documentation: https://vercel.com/docs/deployments
- Vercel Git integration documentation: https://vercel.com/docs/git

---

# 16. Execution Status (Claude Code Must Maintain)

Update this section while working. Use real results only.

| Phase | Status | Evidence / notes |
|---|---|---|
| Existing project audit | Done | Fresh Next.js 16.4.6 App Router + Tailwind 4 scaffold; no backend/DB/auth/tests/env; not a Git repo. Extended in place. |
| Reference website audit | Not verified | No record of a browser audit of the reference terminal survives from the earlier session; product patterns follow this brief + supplied screenshot. |
| Technical decisions | Done | react-globe.gl (three.js OrbitControls) client-only globe; zustand (persisted) shared store for filters/layers/selection; typed demo data layer in src/lib/data. |
| Design foundation | Done | Tokens in src/app/globals.css; AppShell header/nav/drawer; light-blue/white. |
| Interactive 3D globe | Done | Verified in headless Chrome: rotate, zoom +/- , reset, auto-rotate pause/resume, layer toggles, clusters, marker click → drawer + fly-to. WebGL fallback + accessible marker list present. |
| Dashboard modules | Done | Saved views, filters, tiles, signals rail, search verified interactively. |
| Detail pages / workflows | Done | All 9 routes 200; drawers for company/product/signal/location; add-to-pipeline verified. Fixed infinite render loop in company drawer (unstable zustand selector). |
| Data integration / demo mode | Done (demo) | All records fictional and labelled DEMO DATA; global footer disclaimer; source register. |
| Responsive and accessibility QA | Partial | No horizontal overflow on all routes at 1440/820/390px (fixed pipeline board leak). Labels/aria present; no formal contrast/screen-reader audit. |
| Build / lint / tests | Done | tsc --noEmit clean, eslint clean, next build clean (12 static pages). No test suite exists. |
| GitHub repository and push | Done | Private repo created with gh; main pushed and verified via git ls-remote. |
| Vercel Preview deployment | Skipped | First CLI deploy of the new project was promoted straight to production by Vercel; deployment-specific URL is behind Vercel Authentication (302). |
| Vercel Production deployment | Done | New project `smart-wearable-marketplace` (no existing app/domain affected). Status Ready. |
| Final verification / handover | Done | Live site checked in headless Chrome: 9 routes load, 0 horizontal overflow, no console/network errors, globe renders, marker click opens drawer. |

**Final repository URL:** https://github.com/AdityaWN-tech/smart-wearable-marketplace (private)  
**Final branch / commit:** main / 1607311 (initial)  
**Vercel Preview URL:** n/a (see table)  
**Vercel Production URL:** https://smart-wearable-marketplace.vercel.app
