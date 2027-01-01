// Percorre l'app come cliente, ristorante e rider in una sola scheda.
// Uso: node tests/flow.cjs [cartella del sito] [file dove salvare gli snapshot del DOM]. Richiede Playwright.
const { run } = require("./setup.cjs"), assert = require("assert"), fs = require("fs"), out = process.argv[3];
run(async ({ ctx, url }) => {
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
  const logout = async () => { if (await p.locator("#nav").isVisible()) await click('#nav [data-nav="account"]'); await click("[data-logout]"); await p.waitForSelector("#auth:visible"); };

  await p.goto(url); await p.waitForFunction(() => localStorage.yd_users); await snap("login");
  await login("cliente", "sbagliata"); await p.waitForFunction(() => document.querySelector("#aerr").textContent); await snap("password errata");
  await login("cliente"); await p.waitForSelector("#home:visible"); await snap("home");
  await click('#nav [data-nav="account"]'); for (const l of ["it", "nl", "de", "en"]) { await p.locator("#account .langsel").selectOption(l); await snap("lingua " + l); } await click('#nav [data-nav="home"]');
  await click('[data-f="Fast food"]'); await snap("filtro"); await click('[data-f="All"]');
  await p.fill("#q", "pizza"); await snap("ricerca"); await p.fill("#q", "");
  await p.selectOption("#sort", "fast"); await snap("ordinamento"); await click('[data-fav="2"]'); await click('[data-f="Favourites"]'); await snap("preferiti"); await click('[data-f="All"]');
  await click('#nav [data-nav="orders"]'); await snap("storico"); await click("[data-re]"); await snap("riordino"); await click("#cart [data-close]"); await click("[data-home]");
  await click('#home [data-mode="pickup"]'); await snap("ritiro"); await click('#home [data-mode="delivery"]');
  await click(".where"); await p.fill("#aq", "Grote Markt 1"); await click("#asearch"); await click("[data-ai]"); await snap("indirizzo"); await click("#aok"); await snap("indirizzo ok");
  // GPS negato
  await click(".where"); await click("#gps"); await p.waitForFunction(() => /denied/.test(document.querySelector("#amsg").textContent)); await snap("gps negato"); await click("[data-lclose]");
  // ordine
  await click('[data-s="0"]'); await snap("menu"); await click('[data-add="Bitterballen (8)"]'); await click('[data-add="Bitterballen (8)"]'); await click('[data-add="Haring broodje"]'); await click("#oadd");
  await click('[data-t="Mains"]'); await click('[data-add="Nasi goreng speciaal"]'); await click('[data-opt="No onion"]'); await click('[data-opt="Extra satay"]'); await snap("opzioni"); await click("#oadd"); await snap("menu 2");
  await click("#open"); await snap("carrello"); await p.fill("#promo", "NO"); await click("#applyp"); await snap("codice errato");
  await p.fill("#promo", "welcome10"); await click("#applyp"); await click('[data-tip="2"]'); await click('[data-pm="Cash"]'); await click('#cart [data-m="Haring broodje"]');
  await p.fill("#onote", "Senza cipolla <b>grazie</b>"); await snap("carrello 2");
  assert.match(await text("#tt"), /€35,10/); // 34 (con extra satay) - 3,40 di sconto + 2,50 di consegna + 2 di mancia
  await click("#pay"); await snap("ordine inviato");
  // ristorante
  await click("#again"); await click("[data-home]"); await logout(); await login("ristorante"); await p.waitForSelector("#rest:visible"); await snap("ristorante");
  const card = () => p.locator("#rbody .card", { hasText: "#1043" });
  if (!out) { assert.match(await card().innerText(), /No onion, Extra satay/); assert.match(await card().innerText(), /Senza cipolla <b>grazie<\/b>/); assert.equal(await card().locator("b", { hasText: /^grazie$/ }).count(), 0); }
  await click('[data-rt="menu"]'); await p.locator('[data-a="Nasi goreng speciaal"]').uncheck(); await p.fill('[data-pr="Verse muntthee"]', "4"); await p.keyboard.press("Tab"); await snap("menu ristorante");
  await click('[data-rt="orders"]'); await card().locator('[data-acc$=":20"]').click(); await snap("piatto esaurito");
  await click('[data-rt="menu"]'); await p.locator('[data-a="Nasi goreng speciaal"]').check(); await click('[data-rt="orders"]');
  await card().locator('[data-acc$=":20"]').click(); await snap("accettato"); await p.locator(".card", { hasText: "#1042" }).locator("summary").click(); await click('[data-dec="1042:Too busy"]'); await snap("rifiutato");
  await card().getByText("Mark as ready").click(); await snap("pronto"); await logout();
  // rider
  await login("rider"); await p.waitForSelector("#rider:visible"); await snap("rider offline"); await click("#ronline"); await snap("rider online");
  await click('[data-acj="1043"]'); await snap("consegna accettata"); await click("[data-pick]"); await p.clock.runFor(5000); await snap("in viaggio"); await p.clock.runFor(25000); await snap("arrivato"); await click("[data-del]"); await snap("consegnato");
  await click("#rgps"); await p.waitForFunction(() => /denied/.test(document.querySelector("#gpserr").textContent)); await snap("rider gps negato");
  await ctx.grantPermissions(["geolocation"]); await ctx.setGeolocation({ latitude: 52.380, longitude: 4.635 });
  await click("#rgps"); await p.waitForFunction(() => !document.querySelector("#gpsnote").hidden); await snap("rider gps attivo"); await click("#rgps"); await logout();
  // ordine rapido + tracking + sessione dopo il ricaricamento
  await login("cliente"); await p.waitForSelector("#home:visible"); assert.match(await text("#active"), /#1043.*\s*Delivered/); await click('#nav [data-nav="account"]'); await click("#testo"); await p.waitForSelector("#done:visible"); await snap("ordine rapido"); await click("[data-dclose]"); assert.match(await text("#active"), /#1044/); await click('[data-track="1044"]'); await snap("nuovo ordine");
  await p.reload(); await p.waitForSelector("#done:visible"); assert.match(await text("#onum"), /1044/); await snap("ricaricato"); await click("[data-dclose]"); await logout();
  // registrazione
  await click('[data-atab="reg"]'); await click('[data-role="restaurant"]'); await p.fill("#an", "Mario <i>R</i>"); await p.fill("#ac", "SBAGLIATO"); await login("mario"); await p.waitForFunction(() => /Invalid/.test(document.querySelector("#aerr").textContent)); await snap("codice invito errato");
  await p.fill("#ac", "pizza-2026"); await click("#asubmit"); await p.waitForSelector("#rest:visible"); await snap("ristorante nuovo");
  assert.match(await text("#rest .in>p"), /Pizzeria Pomodorino/);

  // La pausa riguarda solo il proprio locale (qui Pizzeria Pomodorino) e resta dopo un nuovo accesso
  await click('[data-open="0"]'); assert.match(await text("#rest .in>p"), /Paused/); await logout();
  await login("ristorante"); await p.waitForSelector("#rest:visible"); assert.match(await text("#rest .in>p"), /accepting orders/); await logout();
  await login("cliente"); await p.waitForSelector("#done:visible"); await click("[data-dclose]");
  const order = async store => { await click(`[data-s="${store}"]`); await click(".add"); if (await p.locator("#opts").isVisible()) await click("#oadd"); await click("#open"); await click("#pay"); };
  await order(2); assert.match(await text("#hint"), /not accepting/); await click("#cart [data-close]"); await click("[data-home]");
  await order(0); await p.waitForSelector("#done:visible");
  // Un ordine rifiutato non conta come aperto né nell'incasso
  await click("#again"); await click("[data-home]"); await logout(); await login("ristorante"); await p.waitForSelector("#rest:visible");
  const stats = () => p.locator("#stats b").allInnerTexts(), money = s => +s.replace(/[^\d,]/g, "").replace(",", ".");
  const before = await stats(); await p.locator(".dec summary").first().click(); await p.locator("[data-dec]").first().click(); const after = await stats();
  assert.equal(+after[1], before[1] - 1); assert.ok(money(after[2]) < money(before[2]));

  assert.deepEqual(errors, []);
  if (out) fs.writeFileSync(out, snaps.join("\n"));
  console.log("OK:", snaps.length, "passaggi, nessun errore in console");
});
