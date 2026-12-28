# FileSure Company Search

Search 600 fictional companies by registered name, previous name or Corporate Identification Number (CIN). Filter results by state and status, then compare the CIN, incorporation date and paid-up capital to tell similar companies apart.

## Run locally

Use Node.js 24 with npm. Open the folder containing `package.json` in VS Code and run these commands in a terminal.

```sh
npm ci
npm run dev
```

Open the local URL printed by Vite. No login, API key or database setup is required.

## Try a search

Enter `ManthnLogistics` with both filters cleared. The search finds seven companies despite the missing letter and space. Select **Telangana** and **Active** to narrow the list to two.

Both companies are named **Manthan Logistics Private Limited**. Their CINs and incorporation dates identify them separately.

| CIN | Incorporated | Paid-up capital |
| --- | --- | ---: |
| U16488TG1997PTC100685 | 23 Oct 1997 | ₹4,29,00,000 |
| U98736TG2000PTC157129 | 05 Dec 2000 | ₹3,28,00,000 |

The desktop table switches to cards on smaller screens. Clear the filters to keep the query and see all seven matches again.

## How the search works

The dataset is small and static, so the browser loads it once and searches it locally. This keeps each keystroke independent of network requests. The CSV is public, so this approach is suitable for the supplied fictional records only.

1. **Load the data.** [data.js](src/data.js) uses Papa Parse to read [companies.csv](public/companies.csv). It checks required fields and duplicate CINs. The 600 companies have only 424 distinct current names, so the CIN identifies each record.
2. **Prepare the index.** [search.js](src/search.js) builds a map for exact CIN lookup and a Fuse.js index of name words. It standardizes case, spaces, punctuation and abbreviations such as `Pvt Ltd` while preserving the original display names.
3. **Find and rank matches.** The search checks current and previous names separately and keeps the stronger match for each CIN. With Relevance selected, exact names come first. Identical current names with equal scores stay together. Labels explain whether a name match is exact, partial or close and whether it used a previous name.
4. **Handle typos.** The search checks suggested words for a single insertion, deletion, substitution or adjacent swap. If ordinary name matching finds nothing, it retries likely suffix errors such as `Ptv Ltd` or checks joined words such as `ManthnLogistics`. An exact CIN takes priority. A near-complete CIN with one typo can return a close match. Verify the displayed CIN before choosing a company.
5. **Filter and display.** [main.jsx](src/main.jsx) applies both filters and the selected sort order. [Results.jsx](src/Results.jsx) displays ten records per page. React and Tailwind CSS provide the responsive layout.

## Verify the project

| Command | Purpose |
| --- | --- |
| `npm test` | Run the Vitest suite against the supplied CSV |
| `npm run build` | Create the production site in `dist/` |
| `npm run preview` | Serve the production build locally after building |

The [automated tests](tests/search.test.js) cover current and previous names, exact CINs, representative typos, similar companies, all 40 state and status combinations, invalid input and malformed data.

### Manual checks

Start each check with both filters cleared and sorting set to **Relevance**.

| Search or action | Expected result |
| --- | --- |
| Leave the input empty | 600 companies |
| Select Karnataka and Active | 35 companies |
| `Manthan Logistics` | 7 results, including 5 identical names grouped together |
| `Manthan Logistics Private Limited` | 5 exact matches followed by 1 partial match |
| `Manthan Logistics Pvt Ldt` | 6 close matches |
| `Everline Foods Ptv Ltd` | Quillon Agro India Private Limited, marked as a close match by previous name |
| `U16488TG1997PTC100685` | One exact CIN result |
| `U16488TG1997PTC100686` | One close match ending in 100685 |
| `xyzqwerty987` | No results, suggestions and a reset button |
| Paste more than 120 characters | A prompt to shorten the query |

Multiple mistakes within a single word can still prevent a match. Try fewer words or a CIN. If filters hide all matching companies, the page offers to remove the filters while preserving the query.

## Deploy

Use Vercel's Vite preset with `npm run build` as the build command and `dist` as the output directory. The same directory can be served by another static host. Open the published URL in a signed-out browser and repeat the sample search to confirm that the CSV loads.
git init