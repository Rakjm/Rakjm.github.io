// Una sola scheda e memoria del browser bloccata, come un file aperto dal telefono. Uso: node tests/role.cjs
const { run } = require("./setup.cjs"), assert = require("assert");
run(async ({ ctx, url }) => {
  const p = await ctx.newPage(), errors = [];
  p.on("pageerror", e => errors.push(e.message));
  await p.addInitScript(() => { for (const k of ["localStorage", "sessionStorage"]) Object.defineProperty(window, k, { get() { throw new Error("bloccata"); } }); });
  await p.clock.install();
  await p.goto(process.argv[2] ? "file://" + require("path").resolve(process.argv[2]) : url);
  const as = r => p.click(`[data-as="${r}"]`);
  await as("customer"); await p.waitForSelector("#home:visible");
  await p.click('[data-s="2"]'); await p.click(".add"); await p.click("#oadd"); await p.click("#open"); await p.click("#pay");
  const id = (await p.innerText("#onum")).slice(1);
  await as("restaurant"); assert.match(await p.innerText("#rest .in>p"), /Pizzeria Pomodorino/);
  await p.click(`[data-acc="${id}:20"]`); await p.click(`[data-o="${id}"]`);
  await as("rider"); await p.click(`[data-acj="${id}"]`); await p.click(`[data-pick="${id}"]`);
  await as("customer"); await p.waitForFunction(() => /on the way/.test(document.querySelector("#eta").textContent));
  await as("rider"); await p.clock.runFor(26000); await p.waitForSelector(`[data-del="${id}"]`); await p.click(`[data-del="${id}"]`);
  await as("customer"); assert.match(await p.innerText("#active"), new RegExp("#" + id + "[^]*Delivered"));
  assert.deepEqual(errors, []);
  console.log("OK: giro completo in una sola scheda");
});
