# NetaAtlas — India's Public Election & Representative Atlas

Independent Indian civic and election data platform covering **Panchayat to Parliament**:

- **4,826+ Indexed Constituencies** across all **36 States & Union Territories** (`public/data/`)
- **540 Sitting 18th Lok Sabha MPs** (`sansad.in/api_ls/member` + ECI Form-20 + Form 26 / ADR disclosures)
- **4,122 Sitting MLAs across 31 State & UT Assemblies** (`2022–2026` + Assembly by-elections)
- **941,542 Official LGD Places**: `677,777` villages, `258,715` Gram Panchayats, and `5,050` Urban Local Bodies mapped to pincodes, Vidhan Sabha, and Lok Sabha seats via SQLite FTS5 (`migrations/0001_schema.sql`)
- **23,450+ SEC Sarpanch Winners** (11,432 Rajasthan + 12,018 Telangana)
- Bilingual **English & हिन्दी**, Survey of India state map overlay, and WhatsApp verification share cards

## Quick Start

```bash
npm install
npm run dev        # Frontend on http://localhost:5179
```

To run the local SQLite FTS5 API (`villages`, `panchayat`, `alerts`, `corrections`):

```bash
# Build data/netaatlas.db from LGD Parquet + SEC CSVs + JSON snapshots
python3 scripts/collect_eci_sansad.py
python3 scripts/build_sqlite_db.py

# Start API server (Node 22+ built-in sqlite)
npm run dev:api
```

## Architecture

- **Option A Static Snapshots (`public/data/`)**: Automated GitHub Actions workflow (`.github/workflows/refresh-data.yml`) collects and sum-checks ECI/Sansad/SEC releases into static CDN JSON snapshots.
- **Chief Minister check**: `.github/workflows/check-chief-ministers.yml` compares the Chief Ministers on the live site with Wikipedia several times a day and opens a GitHub issue when one differs. It never changes data (`scripts/check_chief_ministers.py`).
- **SQLite FTS5 / Cloudflare D1 Layer (`migrations/0001_schema.sql`, `server/index.mjs`)**: Powers prefix search across 677k+ LGD villages, pincodes, 23k+ Sarpanch results, persistent Follow Seat alerts, and editorial correction reports.

## Who sits today: every Monday, about 20 minutes

Seats that are empty, MPs and MLAs who changed party, and by-elections are in one file, `public/data/who_sits_today.json`, for the Lok Sabha and every assembly. Its first lines explain the check and every field. Then `npm run build` and upload `dist/`: the MP and MLA lists, seat pages, profiles, state pages, home page and 2027 pages change together.

- An entry is shown only with `"ok": true`: the official list, News on AIR, or two news reports must say so. Each entry keeps its links. The build stops when an entry has no source or points to a seat that does not exist.
- A party change does not change the seat totals until the House lists the MLA under the new party (field `house`).
- The sentences are in `src/lib/whosits.js`, used by the app and by `scripts/make-pages.mjs`.

## The strip NOW on the home page

Coming dates (counting, polling, final voter lists) are in `data/now.json`; its first lines explain how to add one. The page shows the nearest date with a countdown and drops it when its day is over. The three newest changes beside it come from `who_sits_today.json` by themselves. Both are put into `home.json` by the build.

## Search

One search for the whole site: the search window, the home page and the village page all use `src/services/search.ts`. The order of the results comes from `src/lib/search-rank/search-rank.js`, which is used exactly as our partner wrote it (state, Lok Sabha seat, assembly seat, leader, village; spelling slips are forgiven). Its test: `node src/lib/search-rank/search-rank.test.js public/data/seats_index.json <his file rajasthan-sarpanch-2026.json>`, 17 cases must pass. Other names people type (Banaras, UP) are in `ALIASES` in `search.ts`.

## Elections of 2027: what to edit

All facts of the five 2027 elections are in one file, `public/data/elections-2027.json`. Its first lines explain how to add the dates and a candidate list. Then `npm run build` and upload `dist/`. Seat pages, election pages and voter list pages change together.

- The sentences are in `src/lib/words27.js` and `src/lib/pages27.js`. The app and `scripts/make-pages.mjs` both use them, so visitors and search engines read the same words.
- Every assembly seat has one address for good: `/seat/uttar-pradesh/khatauli`. Old addresses (`/seat/ae-2022-…`) forward to it through rules that the build writes into `.htaccess`.
- Visitor counter: put the Google Analytics ID in `src/data/analytics.json`. While it is empty, nothing is counted.
- After an upload, `node scripts/indexnow.mjs --send` tells Bing which pages are new.
