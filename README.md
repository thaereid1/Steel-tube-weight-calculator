# Steel Tubes Weight Calculator

A static web app for pricing and procurement staff and crane operators in the steel and construction sector.

- **Weight calculator:** CHS / SHS / RHS. Shows kg/m, weight per piece and total weight.
- **Length ⇄ Weight converter:** works in both directions, with piece count and remainder. Supports mm/in, m/ft/mm and kg/t/lb.
- **Corner radius transparency:** shows the outer and inner radius used, the rule, the source and the reliability badge.
  You can edit the radius manually; the weight is recalculated instantly and a reset button restores the default.
- **Crane check:** uses only load charts that the user enters from the official manufacturer document.
  If no chart is entered, or the radius is outside the chart, the result is *not available* and no approval is given.

Plain HTML/CSS/JavaScript (ES modules). No build step, no backend, no dependencies.

## Run locally
```bash
python3 -m http.server 8080
```
Then open http://localhost:8080. ES modules need to be served over HTTP; opening the file directly does not work.

## Tests
```bash
npm test
```
This runs the unit tests (`node --test`, no install needed): formulas, radius rules, reference masses, units and crane logic.

Optional browser smoke test (requires Playwright, desktop + iPhone viewport):
```bash
node tests/ui.e2e.cjs
```
Run it while the local server is running.

## Formulas
- CHS: `A = π·T·(D − T)`
- SHS/RHS: `A = 2T(B + H − 2T) − (4 − π)(Ro² − Ri²)`
- `kg/m = A[mm²] × ρ[kg/m³] × 10⁻⁶`, with ρ = 7850 kg/m³ by default (editable)

Corner radius rules and their verification status are in [docs/corner-radius-research.md](docs/corner-radius-research.md).

## Project structure
```
index.html          app shell (4 tabs)
css/styles.css      responsive styles (mobile-first, RTL-ready logical properties)
js/calc.js          geometry & weight (pure functions)
js/radius-data.js   corner-radius rules, sources, manufacturer records (extensible)
js/units.js         unit conversion
js/crane.js         load-chart validation & conservative lookup
js/i18n.js          UI strings (English; Arabic can be added with the same keys)
js/app.js           UI wiring
tests/              node unit tests + Playwright smoke test
```

## Deploy to GitHub Pages (by the repository owner, after merging)
In the repository: Settings → Pages → Build and deployment → Source: **Deploy from a branch**.
Then choose Branch: **main**, folder **/ (root)**, and click **Save**.
The site will be at `https://<user>.github.io/steel-tube-weight-calculator/`.
All paths are relative, and `.nojekyll` is included.

## Disclaimer
Calculated weights are theoretical. Actual weight depends on the manufacturer's corner radius and mass tolerances.
The crane check is indicative only. The official load chart, the crane's on-board system and a qualified lifting specialist always govern.
