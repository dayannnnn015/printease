# PrintEase prototype

Front-end prototype for the PrintEase startup proposal (WMADE 4). HTML, CSS and JavaScript only, no backend.
Open `index.html` in a browser (or serve the folder with any static server).

## Files
- `index.html`  page shell and all views (Home, Services, Order, Track, Account, About, Staff dashboard)
- `css/styles.css`  "Process Ink" theme: ink teal, press orange (from the logo), CMYK accents
- `js/data.js`  service catalog, order statuses, sample orders, inventory, demo accounts
- `js/app.js`  hash router, order wizard, tracking, accounts, admin and production dashboards
- `js/illustrations.js`  all SVG illustrations (products, steps, audiences, map, storefront, size preview, donut chart)
- `js/templates.js`  design templates (6 styles x 6 color schemes) with live preview of the customer's own text
- `js/hero3d.js`  interactive 3D printer scene on the home page (Three.js)
- `js/vendor/three.min.js`  Three.js r128 (MIT license, see three-LICENSE.txt), included so the 3D works offline
- `assets/logo.svg`  vector version of the logo; `assets/logo-original.png` the supplied logo

## Demo accounts
- Customer: juan@example.com / demo123
- Staff: staff@printease.ph / admin123

Data is saved in the browser's localStorage. Use "Reset demo data" in the footer to start over.
All prices are sample rates for demonstration, not final prices.

If the 3D scene cannot run (very old browser or WebGL turned off), the home page shows a flat illustration instead.
