// Server locale, browser simulato (390px) e risposte finte di OpenStreetMap, comuni a tutti i test.
const { chromium } = require("playwright");
const http = require("http"), fs = require("fs"), path = require("path");
const root = path.resolve(process.argv[2] || path.join(__dirname, ".."));
const TYPES = { ".html": "text/html", ".js": "text/javascript", ".css": "text/css", ".json": "application/json", ".png": "image/png" };
const server = http.createServer((q, s) => {
  const f = path.join(root, q.url.split("?")[0].replace(/\/$/, "/index.html"));
  if (!fs.existsSync(f)) return s.writeHead(404).end();
  s.writeHead(200, { "Content-Type": TYPES[path.extname(f)] || "text/plain" }).end(fs.readFileSync(f));
});
const place = { lat: "52.3812", lon: "4.6363", display_name: "Grote Markt 1, Haarlem", address: { road: "Grote Markt", house_number: "1", postcode: "2011 RD", city: "Haarlem" } };


exports.run = test => (async () => {
  await new Promise(r => server.listen(0, r));
  const url = `http://localhost:${server.address().port}/`;
  const browser = await chromium.launch();
  const ctx = await browser.newContext({ viewport: { width: 390, height: 844 }, locale: "en-US", timezoneId: "Europe/Amsterdam", serviceWorkers: "block" });
  await ctx.route(/openstreetmap\.org/, r => r.request().url().includes("/search") ? r.fulfill({ json: [place] }) : r.request().url().includes("/reverse") ? r.fulfill({ json: place }) : r.fulfill({ body: "map", contentType: "text/html" }));
  ctx.setDefaultTimeout(6000);
  await test({ ctx, url });
  await browser.close(); server.close();
})().catch(e => { console.error(String(e.stack).slice(0, 1500)); process.exit(1); });
