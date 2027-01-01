// Regole della centrale operativa e serata simulata. Uso: node tests/dispatch.cjs
const { run } = require("./setup.cjs"), assert = require("assert");
run(async ({ ctx, url }) => {
  const p = await ctx.newPage(), errors = [];
  p.on("pageerror", e => errors.push(e.message));
  await p.clock.install({ time: new Date("2026-12-26T18:00:00Z") });
  await p.goto(url); await p.waitForFunction(() => localStorage.yd_users);

  // Regole, con dati costruiti apposta
  const r = await p.evaluate(async () => {
    const { rank } = await import("./js/services/dispatch.js"), { fleet, settings } = await import("./js/services/fleet.js");
    const { orders } = await import("./js/services/orders.js"), { STORES } = await import("./js/data/demo.js");
    const saved = [structuredClone(fleet), structuredClone(orders)], S = STORES[0].ll, now = Date.now();
    const O = (id, o) => ({ id, s: 0, status: "preparing", readyAt: now + 10 * 6e4, mode: "delivery", ll: [S[0] + 0.006, S[1]], ...o });
    const setup = (riders, list) => { fleet.splice(0, 9, ...riders); orders.splice(0, 99, ...list); };
    const out = {};
    // B è più vicino ma ha già un ordine lontano da qui: vince A
    setup([{ id: "A", name: "A", ll: [S[0] + 0.012, S[1]], online: true }, { id: "B", name: "B", ll: S, online: true }, { id: "C", name: "C", ll: S, online: false }], [O(1), O(2, { s: 1, rider: "B", seq: 1 })]);
    let l = rank(orders[0], orders); out.busy = l.map(x => x.r.id + (x.busy ? "!" : ""));
    // partenza programmata: niente attesa al ristorante
    out.leave = l[0].leave; out.arrive = l[0].leave + l[0].to;
    // due ordini vicini: stesso viaggio; con massimo uno, no
    setup([{ id: "A", name: "A", ll: S, online: true }], [O(1), O(2, { rider: "A", seq: 1 })]);
    out.batch = rank(orders[0], orders)[0].batch; settings.max = 1; out.single = !!rank(orders[0], orders)[0].busy; settings.max = 2;
    // il secondo è pronto molto dopo: ritarderebbe il primo, quindi no
    setup([{ id: "A", name: "A", ll: S, online: true }], [O(1, { readyAt: now + 30 * 6e4 }), O(2, { rider: "A", seq: 1 })]);
    out.late = !!rank(orders[0], orders)[0].busy;
    // rider già in viaggio: non si aggiunge nulla
    setup([{ id: "A", name: "A", ll: S, online: true }], [O(1), O(2, { rider: "A", seq: 1, status: "ontheway", startedAt: now, rideMs: 1e5, prog: 0 })]);
    out.riding = !!rank(orders[0], orders)[0].busy;
    fleet.splice(0, 9, ...saved[0]); orders.splice(0, 99, ...saved[1]);
    return out;
  });
  assert.deepEqual(r.busy, ["A", "B!"]); assert.ok(r.leave > 2); assert.ok(Math.abs(r.arrive - 10) < 0.01);
  assert.equal(r.batch, 2); assert.ok(r.single && r.late && r.riding);

  const as = x => p.click(`[data-as="${x}"]`), text = s => p.locator(s).innerText();
  // Ordine reale: nessuno in turno, poi due rider, scelta a mano e rifiuto del rider
  await as("customer"); await p.waitForSelector("#home:visible"); await p.click('[data-s="0"]'); await p.click('[data-add="Bitterballen (8)"]'); await p.click("#open"); await p.click("#pay");
  const id = (await text("#onum")).slice(1);
  await as("restaurant"); await p.click(`[data-acc="${id}:20"]`);
  await as("manager"); assert.match(await text("#mbody .note"), new RegExp(`#${id}: no free rider`));
  await p.click('[data-mt="riders"]'); await p.click('[data-auto="0"]'); await p.click('[data-shift="sara"]'); await p.click('[data-shift="daan"]'); await p.click('[data-mt="live"]');
  assert.match(await text(".rank .line >> nth=0"), /Daan[^]*Fastest/);
  await p.click(`[data-give="${id}:sara"]`); assert.match(await text("#mbody .ord >> nth=0"), /Sara · has to confirm/);
  await p.click('[data-mt="riders"]'); await p.click('[data-auto="1"]');
  await as("rider"); assert.match(await text("#rname"), /Sara/); assert.match(await text(".offer"), /Leave in \d+ min/); await p.click(`[data-refuse="${id}"]`);
  await as("rider"); assert.match(await text("#rname"), /Daan/); await p.click(`[data-acj="${id}"]`);
  // Fine turno prima del ritiro: l'ordine passa a un altro rider in turno
  await p.click("#ronline"); await as("manager"); await p.click('[data-mt="live"]'); assert.match(await text("#mbody"), /no free rider|has to confirm/);

  // Serata simulata
  await p.click("[data-sim]"); let batched = false;
  for (let i = 0; i < 100; i++) {
    await p.clock.runFor(1000);
    const s = await p.evaluate(async () => {
      const { orders, jobsOf } = await import("./js/services/orders.js"), { fleet } = await import("./js/services/fleet.js");
      return { load: Math.max(...fleet.map(r => jobsOf(r.id).length)), sim: orders.filter(o => o.sim) };
    });
    assert.ok(s.load <= 2); batched ||= s.sim.some(o => o.batch);
    if (s.sim.length == 12 && s.sim.every(o => o.status == "delivered")) { s.sim.forEach(o => assert.ok(o.rider && o.pickedAt >= o.readyAt && o.doneAt > o.pickedAt, JSON.stringify(o))); break; }
    assert.ok(i < 99, "simulazione non conclusa: " + JSON.stringify(s.sim.map(o => [o.id, o.status, o.rider])));
  }
  await p.click('[data-mt="numbers"]'); console.log((await p.locator("#mbody .stat").allInnerTexts()).join(" | ").replace(/\n/g, " "), "| raggruppati:", batched);
  // 15,29 × 1,35 = 20,64 all'ora; diviso 3 = 6,88; 4,50 − 0,70 − 6,88 = −3,08
  assert.match(await text("#mres"), /€20,64[^]*€6,88[^]*−€3,08[^]*5,5/);
  await p.fill('[data-cost="rate"]', "6"); assert.match(await text("#mres"), /€0,36/);
  assert.deepEqual(errors, []);
  console.log("OK: centrale operativa");
});
