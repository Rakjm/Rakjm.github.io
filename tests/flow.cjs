// Percorre l'app come cliente, ristorante e rider in un Chromium simulato (390px).
// Uso: node tests/flow.cjs [cartella del sito] [file dove salvare gli snapshot del DOM]
// Richiede Playwright. I servizi OpenStreetMap sono sostituiti da risposte finte.
const { chromium } = require("playwright");
const http = require("http"), fs = require("fs"), path = require("path"), assert = require("assert");
const root = path.resolve(process.argv[2] || path.join(__dirname, "..")), out = process.argv[3];
const TYPES = { ".html": "text/html", ".js": "text/javascript", ".css": "text/css", ".json": "application/json", ".png": "image/png" };
const server = http.createServer((q, s) => {
  const f = path.join(root, q.url.split("?")[0].replace(/\/$/, "/index.html"));
  if (!fs.existsSync(f)) return s.writeHead(404).end();
  s.writeHead(200, { "Content-Type": TYPES[path.extname(f)] || "text/plain" }).end(fs.readFileSync(f));
});
const place = { lat: "52.3702", lon: "4.8952", display_name: "Damrak 1, Amsterdam", address: { road: "Damrak", house_number: "1", postcode: "1012 LG", city: "Amsterdam" } };

(async () => {
  await new Promise(r => server.listen(0, r));
  const url = `http://localhost:${server.address().port}/`;
  const browser = await chromium.launch();
  const ctx = await browser.newContext({ viewport: { width: 390, height: 844 }, locale: "en-US", timezoneId: "Europe/Amsterdam", serviceWorkers: "block" });
  await ctx.route(/openstreetmap\.org/, r => r.request().url().includes("/search") ? r.fulfill({ json: [place] }) : r.request().url().includes("/reverse") ? r.fulfill({ json: place }) : r.fulfill({ body: "map", contentType: "text/html" }));
  const p = await ctx.newPage(), errors = [], snaps = [];
  p.on("pageerror", e => errors.push(e.message));
  p.on("console", m => m.type() == "error" && errors.push(m.text() + " " + m.location().url));
  await p.clock.install({ time: new Date("2026-12-26T12:00:00Z") });
  const snap = async n => snaps.push("### " + n + "\n" + await p.evaluate(() => {
    const b = document.body.cloneNode(true); b.querySelectorAll("script").forEach(s => s.remove());
    const v = [...document.querySelectorAll("input,select")].map(i => i.id + "=" + i.value + ":" + i.placeholder).join("|");
    return (b.innerHTML + v + document.documentElement.style.cssText).replace(/\s*\n\s*/g, "\n");
  }));
  const click = s => p.locator(s).locator("visible=true").first().click();
  const text = s => p.locator(s).innerText();
  const login = async (who, pw = "demo1234") => { await p.fill("#ae", who + "@demo.nl"); await p.fill("#ap", pw); await click("#asubmit"); };
  const logout = async () => { await click("[data-logout]"); await p.waitForSelector("#auth:visible"); };

  await p.goto(url); await p.waitForFunction(() => localStorage.yd_users); await snap("login");
  await login("cliente", "sbagliata"); await p.waitForFunction(() => document.querySelector("#aerr").textContent); await snap("password errata");
  await login("cliente"); await p.waitForSelector("#home:visible"); await snap("home");
  for (const l of ["it", "nl", "de", "en"]) { await p.locator("#home .langsel").selectOption(l); await snap("lingua " + l); }
  await click('[data-f="Fast food"]'); await snap("filtro"); await click('[data-f="All"]');
  await p.fill("#q", "pizza"); await snap("ricerca"); await p.fill("#q", "");
  await p.selectOption("#sort", "fast"); await snap("ordinamento"); await click('[data-fav="2"]'); await click('[data-f="Favourites"]'); await snap("preferiti"); await click('[data-f="All"]');
  await click("[data-orders]"); await snap("storico"); await click("[data-re]"); await snap("riordino"); await click("#cart [data-close]"); await click("[data-home]");
  await click('#home [data-mode="pickup"]'); await snap("ritiro"); await click('#home [data-mode="delivery"]');
  await click("#addrtxt"); await p.fill("#aq", "Damrak 1"); await click("#asearch"); await click("[data-ai]"); await snap("indirizzo"); await click("#aok"); await snap("indirizzo ok");
  // GPS negato
  await click("#addrtxt"); await click("#gps"); await p.waitForFunction(() => /denied/.test(document.querySelector("#amsg").textContent)); await snap("gps negato"); await click("[data-lclose]");
  // ordine
  await click('[data-s="0"]'); await snap("menu"); await click('[data-c="#2B4C9B"]'); await click('[data-p="Bitterballen (8)"]'); await click('[data-p="Bitterballen (8)"]'); await click('[data-p="Haring broodje"]');
  await click('[data-t="Mains"]'); await click('[data-p="Nasi goreng speciaal"]'); await snap("menu 2");
  await click("#open"); await snap("carrello"); await p.fill("#promo", "NO"); await click("#applyp"); await snap("codice errato");
  await p.fill("#promo", "welcome10"); await click("#applyp"); await click('[data-tip="2"]'); await click('[data-pm="Cash"]'); await click('#cart [data-m="Haring broodje"]');
  await p.fill("#onote", "Senza cipolla <b>grazie</b>"); await snap("carrello 2");
  assert.match(await text("#tt"), /€32,85/); // 31,50 - 3,15 di sconto + 2,50 di consegna + 2 di mancia
  await click("#pay"); await snap("ordine inviato");
  // ristorante
  await click("#again"); await click("[data-home]"); await logout(); await login("ristorante"); await p.waitForSelector("#rest:visible"); await snap("ristorante");
  const card = () => p.locator("#rbody .card", { hasText: "#1043" });
  if (!out) { assert.match(await card().innerText(), /Senza cipolla <b>grazie<\/b>/); assert.equal(await card().locator("b", { hasText: /^grazie$/ }).count(), 0); }
  await click('[data-rt="menu"]'); await p.locator('[data-a="Nasi goreng speciaal"]').uncheck(); await p.fill('[data-pr="Verse muntthee"]', "4"); await p.keyboard.press("Tab"); await snap("menu ristorante");
  await click('[data-rt="orders"]'); await card().getByText("Accept · 20").click(); await snap("piatto esaurito");
  await click('[data-rt="menu"]'); await p.locator('[data-a="Nasi goreng speciaal"]').check(); await click('[data-rt="orders"]');
  await card().getByText("Accept · 20").click(); await snap("accettato"); await click('[data-dec="1042:Too busy"]'); await snap("rifiutato");
  await card().getByText("Mark as ready").click(); await snap("pronto"); await logout();
  // rider
  await login("rider"); await p.waitForSelector("#rider:visible"); await snap("rider offline"); await click("#ronline"); await snap("rider online");
  await click('[data-acj="1043"]'); await snap("consegna accettata"); await click("[data-pick]"); await p.clock.runFor(5000); await snap("in viaggio"); await p.clock.runFor(25000); await snap("arrivato"); await click("[data-del]"); await snap("consegnato");
  await click("#rgps"); await p.waitForFunction(() => /denied/.test(document.querySelector("#gpserr").textContent)); await snap("rider gps negato");
  await ctx.grantPermissions(["geolocation"]); await ctx.setGeolocation({ latitude: 52.371, longitude: 4.89 });
  await click("#rgps"); await p.waitForFunction(() => !document.querySelector("#gpsnote").hidden); await snap("rider gps attivo"); await click("#rgps"); await logout();
  // ordine rapido + tracking + sessione dopo il ricaricamento
  await login("cliente"); await p.waitForSelector("#home:visible"); await click("#testo"); await p.waitForSelector("#done:visible"); await snap("ordine rapido"); await click("#again"); await snap("nuovo ordine");
  await p.reload(); await p.waitForSelector("#home:visible"); await snap("ricaricato"); await logout();
  // registrazione
  await click('[data-atab="reg"]'); await click('[data-role="restaurant"]'); await p.fill("#an", "Mario <i>R</i>"); await p.fill("#ac", "SBAGLIATO"); await login("mario"); await p.waitForFunction(() => /Invalid/.test(document.querySelector("#aerr").textContent)); await snap("codice invito errato");
  await p.fill("#ac", "pizza-2026"); await click("#asubmit"); await p.waitForSelector("#rest:visible"); await snap("ristorante nuovo");
  assert.match(await text("#rest .in>p"), /Pizzeria Napoli/);

  // La pausa riguarda solo il proprio locale (qui Pizzeria Napoli) e resta dopo un nuovo accesso
  await click('[data-open="0"]'); assert.match(await text("#rest .in>p"), /Paused/); await logout();
  await login("ristorante"); await p.waitForSelector("#rest:visible"); assert.match(await text("#rest .in>p"), /accepting orders/); await logout();
  await login("cliente"); await p.waitForSelector("#home:visible");
  const order = async store => { await click(`[data-s="${store}"]`); await click(".add"); await click("#open"); await click("#pay"); };
  await order(2); assert.match(await text("#hint"), /not accepting/); await click("#cart [data-close]"); await click("[data-home]");
  await order(0); await p.waitForSelector("#done:visible");
  // Un ordine rifiutato non conta come aperto né nell'incasso
  await click("#again"); await click("[data-home]"); await logout(); await login("ristorante"); await p.waitForSelector("#rest:visible");
  const stats = () => p.locator("#stats b").allInnerTexts(), money = s => +s.replace(/[^\d,]/g, "").replace(",", ".");
  const before = await stats(); await p.locator("[data-dec]").first().click(); const after = await stats();
  assert.equal(+after[1], before[1] - 1); assert.ok(money(after[2]) < money(before[2]));

  assert.deepEqual(errors, []);
  if (out) fs.writeFileSync(out, snaps.join("\n"));
  console.log("OK:", snaps.length, "passaggi, nessun errore in console");
  await browser.close(); server.close();
})().catch(e => { console.error(e); process.exit(1); });
