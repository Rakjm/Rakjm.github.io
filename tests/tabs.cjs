// Tre schede dello stesso browser si aggiornano a vicenda. Uso: node tests/tabs.cjs
const { run } = require("./setup.cjs"), assert = require("assert");
run(async ({ ctx, url }) => {
  const errors = [];
  // Tre schede insieme: cliente, ristorante e rider si aggiornano a vicenda. Un cliente nuovo non paga la consegna.
  const tab = async who => { const t = await ctx.newPage(); t.on("pageerror", e => errors.push(e.message)); await t.goto(url); await t.waitForFunction(() => localStorage.yd_users); await t.waitForTimeout(100); if (!(await t.locator("#auth").isVisible())) { if (await t.locator("#nav").isVisible()) await t.click('#nav [data-nav="account"]'); await t.locator("[data-logout]:visible").click(); } if (who) { await t.fill("#ae", who + "@demo.nl"); await t.fill("#ap", "demo1234"); await t.click("#asubmit"); } return t; };
  const C = await tab(), R = await tab("ristorante"); await R.waitForSelector("#rest:visible"); const D = await tab("rider"); await D.waitForSelector("#rider:visible"); await D.click("#ronline");
  await C.click('[data-atab="reg"]'); await C.fill("#an", "Nora"); await C.fill("#ae", "nora@demo.nl"); await C.fill("#ap", "demo1234"); await C.click("#asubmit"); await C.waitForSelector("#home:visible");
  assert.match(await C.innerText("#promobox"), /Free delivery/);
  await C.click('[data-s="0"]'); await C.click('[data-add="Bitterballen (8)"]'); await C.click("#open"); assert.match(await C.innerText("#fee"), /Free/); await C.click("#pay");
  const id = (await C.innerText("#onum")).slice(1);
  await R.waitForSelector("#toast:visible"); assert.match(await R.innerText("#toast"), new RegExp("New order #" + id));
  await R.click(`[data-acc="${id}:10"]`); await C.waitForFunction(() => /about 10 min/.test(document.querySelector("#eta").textContent));
  await D.waitForSelector(`[data-acj="${id}"]`); await D.click(`[data-acj="${id}"]`); await R.click(`[data-o="${id}"]`); await D.click(`[data-pick="${id}"]`);
  await C.waitForFunction(() => /on the way/.test(document.querySelector("#eta").textContent));
  await C.click("[data-dclose]"); assert.match(await C.innerText("#promobox"), /WELCOME10/);

  assert.deepEqual(errors, []);
  console.log("OK: tre schede sincronizzate");
});
