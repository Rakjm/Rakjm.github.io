// Centrale operativa: mappa dei rider, assegnazioni, anomalie, prestazioni e costi.
import { STORES } from "../data/demo.js";
import { fleetMapSVG } from "../geo.js";
import { T } from "../i18n.js";
import { clock, minutesTo } from "../services/dispatch.js";
import { fleet, riderById, riderName, settings } from "../services/fleet.js";
import {
  STATUS_LABELS,
  assignTo,
  isFinal,
  jobsOf,
  needsRider,
  orders,
  ranking,
  saveSettings,
  setOnline,
  simRunning,
  startSimulation,
} from "../services/orders.js";
import { state } from "../state.js";
import { $, esc, eur } from "../ui.js";

const MAX_WAIT = 5; // attesa massima desiderata al ristorante, in minuti
let tab = "live",
  choosing = null, // ordine di cui si sta scegliendo il rider
  holding = false;

const min = m => Math.max(0, Math.round(m)) + " min";
const zone = r => T(r.zone);
const hourly = () => settings.wage * (1 + settings.load / 100);
const riderCost = o => (o.mins / 60) * hourly();
const deliveries = () => orders.filter(o => o.mode != "pickup");
const isLate = o => o.due && (isFinal(o) ? o.doneAt : Math.max(clock(), o.eta || 0)) > o.due;

function problems() {
  const list = [];
  for (const o of deliveries()) {
    if (isFinal(o)) continue;
    const id = "#" + o.id;
    if (o.status == "new" && -minutesTo(o.createdAt || clock(), o) > 3)
      list.push(T("{0}: the restaurant has not replied yet", id));
    if (needsRider(o)) list.push(T("{0}: no free rider right now", id));
    else if (isLate(o)) list.push(T("{0}: at risk of being late", id));
    else if (o.status == "ready" && -minutesTo(o.readyAt, o) > MAX_WAIT)
      list.push(T("{0}: ready and still not collected", id));
    else if (o.sim && o.status == "preparing" && o.rider && -minutesTo(o.arriveAt, o) > 1)
      list.push(T("{0}: {1} is waiting at the restaurant", id, esc(riderName(o))));
  }
  return list;
}

const stat = (value, label) => `<div class="stat"><b>${value}</b><span>${T(label)}</span></div>`;
function statsHtml() {
  const open = deliveries().filter(o => !isFinal(o));
  return (
    stat(open.length, "Open now") +
    stat(open.filter(needsRider).length, "Waiting for a rider") +
    stat(
      `${fleet.filter(r => r.online && !jobsOf(r.id).length).length}/${fleet.filter(r => r.online).length}`,
      "Free riders",
    )
  );
}

function choices(o) {
  const list = ranking(o);
  if (!list.length) return `<p class="mut">${T("No riders on shift.")}</p>`;
  if (list.every(p => p.busy))
    return `<p class="mut">${T(settings.auto ? "All riders are busy. It is assigned as soon as one is free." : "Busy")}</p>`;
  return `<div class="rank">${list
    .map((p, i) =>
      p.busy
        ? `<div class="line"><span><b>${esc(p.r.name)}</b><small>${T("Busy")}</small></span></div>`
        : `<div class="line"><span><b>${esc(p.r.name)}</b><small>${i ? "" : `${T("Fastest")} · `}${T("at the restaurant in {0}", min(p.to + p.leave))} · ${T("delivered in {0}", min(p.done))}${p.batch ? ` · ${T("with #{0}", p.batch)}` : ""}</small></span>${p.r.id == o.rider ? `<small>${T("Assigned")}</small>` : `<button class="sm" data-give="${o.id}:${p.r.id}">${T("Assign")}</button>`}</div>`,
    )
    .join("")}</div>`;
}
function progress(o) {
  const name = esc(riderName(o));
  if (o.status == "new") return T("Waiting for the restaurant");
  if (needsRider(o)) return T("Waiting for a rider");
  if (o.status == "ontheway")
    return o.startedAt ? `${name} · ${T("arrives in {0}", min(minutesTo(o.eta, o)))}` : `${name} · ${T("collected")}`;
  if (!o.ack) return `${name} · ${T("has to confirm")}`;
  const leave = minutesTo(o.leaveAt, o),
    arrive = minutesTo(o.arriveAt, o);
  return `${name} · ${leave > 0.5 ? T("leaves in {0}", min(leave)) : arrive > 0.5 ? T("at the restaurant in {0}", min(arrive)) : T("at the restaurant")}`;
}
function orderCard(o) {
  const movable = ["preparing", "ready"].includes(o.status),
    open = movable && (choosing == o.id || needsRider(o));
  return `<div class="card ord ${o.status}"><div class="row" style="padding:0"><b>#${o.id} · ${esc(STORES[o.s].n)}</b><span class="badge ${o.status}">${T(STATUS_LABELS[o.status])}</span></div><div class="mut">→ ${esc(o.addr)}<br>🛵 ${progress(o)}</div>${o.batch ? `<span class="chip">${T("Same trip as #{0}", o.batch)}</span>` : ""}${isLate(o) ? `<span class="chip bad">${T("Late")}</span>` : ""}${open ? choices(o) : movable ? `<button class="link" data-choose="${o.id}">${T("Change rider")}</button>` : ""}</div>`;
}

function liveHtml() {
  const open = deliveries().filter(o => !isFinal(o)),
    list = problems();
  return (
    `<button class="cta" data-sim ${simRunning() ? "disabled" : ""}><span>${T(simRunning() ? "Simulation running" : "Simulate an evening")}</span></button>
<p class="mut">${T("12 test orders and 5 riders. One minute lasts a second and a half.")}</p>` +
    fleetMapSVG(fleet, open) +
    (list.length
      ? `<div class="note">${list.map(x => `<div>⚠ ${x}</div>`).join("")}</div>`
      : `<p class="ok">✓ ${T("No problems")}</p>`) +
    `<h3 class="grp">${T("Open orders")} <i>${open.length}</i></h3>` +
    (open.length
      ? open
          .slice()
          .sort((a, b) => needsRider(b) - needsRider(a))
          .map(orderCard)
          .join("")
      : `<p class="mut">${T("No open orders.")}</p>`)
  );
}

const pressed = on => `aria-pressed="${!!on}"`;
function ridersHtml() {
  return (
    `<div class="card"><h3>${T("Assignment")}</h3><div class="seg"><button data-auto="1" ${pressed(settings.auto)}>${T("Automatic")}</button><button data-auto="0" ${pressed(!settings.auto)}>${T("Manual")}</button></div>
<p class="mut">${T("Automatic: each order goes to the rider who can deliver it first, not to the nearest one.")}</p>
<h3 style="margin-top:16px">${T("Orders per trip")}</h3><div class="seg"><button data-max="1" ${pressed(settings.max == 1)}>${T("One")}</button><button data-max="2" ${pressed(settings.max == 2)}>${T("Up to two")}</button></div>
<p class="mut">${T("Two orders travel together only if the second delays the first by 5 minutes at most.")}</p></div>` +
    fleet
      .map(r => {
        const jobs = jobsOf(r.id),
          done = orders.filter(o => o.rider === r.id && o.status == "delivered").length;
        return `<div class="card line"><span><b>${esc(r.name)}</b><small>${zone(r)} · ${!r.online ? T("Off shift") : jobs.length ? jobs.map(o => "#" + o.id).join(", ") : T("Free")} · ${T("{0} delivered", done)}</small></span><button class="sm" data-shift="${esc(r.id)}">${T(r.online ? "End shift" : "Start shift")}</button></div>`;
      })
      .join("") +
    `<p class="note">${T("Position is shared only during the shift. Staff must be told about GPS tracking.")}</p>`
  );
}

const FIELDS = [
  ["rev", "Income per order (€)", 0.1],
  ["wage", "Gross hourly wage (€)", 0.01],
  ["load", "Employer costs on top (%)", 1],
  ["rate", "Deliveries per hour per rider", 0.1],
  ["other", "Other costs per order (€)", 0.1],
];
function resultHtml() {
  const perDelivery = settings.rate > 0 ? hourly() / settings.rate : 0,
    margin = settings.rev - settings.other - perDelivery,
    even = settings.rev > settings.other ? hourly() / (settings.rev - settings.other) : 0;
  const row = (label, v, cls = "") => `<div class="row ${cls}"><span>${T(label)}</span><span>${v}</span></div>`;
  return (
    row("Rider cost per hour", eur(hourly())) +
    row("Rider cost per delivery", eur(perDelivery)) +
    row(
      "Margin per order",
      `<span class="${margin < 0 ? "neg" : "pos"}">${(margin < 0 ? "−" : "") + eur(Math.abs(margin))}</span>`,
      "total",
    ) +
    `<p class="mut">${even ? T("You break even at {0} deliveries per hour per rider.", (Math.ceil(even * 10) / 10).toFixed(1).replace(".", ",")) : ""}</p>`
  );
}
function numbersHtml() {
  const done = deliveries().filter(o => o.status == "delivered" && o.mins && o.due),
    n = done.length,
    sim = done.filter(o => o.sim),
    avg = (l, f) => (l.length ? l.reduce((a, o) => a + f(o), 0) / l.length : 0),
    pct = k => (n ? Math.round((k / n) * 100) + "%" : "–");
  return (
    `<div class="stats">${stat(n, "Delivered")}${stat(pct(done.filter(o => !isLate(o)).length), "On time (target 90%)")}</div>
<div class="stats">${stat(sim.length ? min(avg(sim, o => (o.pickedAt - Math.min(o.arriveAt, o.pickedAt)) / 1500)) : "–", "Average wait at the restaurant (max 5)")}${stat(pct(done.filter(o => o.batch).length), "Orders that shared a trip")}</div>
<div class="card" id="mcalc"><h3>${T("What a delivery costs")}</h3>${FIELDS.map(([k, label, step]) => `<label>${T(label)}</label><input type="number" inputmode="decimal" min="0" step="${step}" value="${settings[k]}" data-cost="${k}">`).join("")}<div id="mres">${resultHtml()}</div></div>
<p class="note">${T("Wage: Dutch legal minimum from age 21, from 1 January 2027. Employer costs are an estimate: check them, and any collective agreement, with an accountant.")}</p>` +
    (n
      ? `<h3 class="grp">${T("Delivered orders")} <i>${n}</i></h3><p class="mut">${T("Cost of the active minutes only: waiting between orders is not included.")}</p>${done
          .map(
            o =>
              `<div class="line"><span><b>#${o.id} · ${esc(riderName(o))}</b><small>${min(o.mins)}${o.batch ? " · " + T("Same trip as #{0}", o.batch) : ""}${isLate(o) ? " · " + T("Late") : ""}</small></span><b>${eur(riderCost(o))}</b></div>`,
          )
          .join("")}`
      : "")
  );
}

let shown = "";
export function renderManager() {
  if (state.role != "manager") return;
  $("#mstats").innerHTML = statsHtml();
  document.querySelectorAll("[data-mt]").forEach(b => b.setAttribute("aria-selected", b.dataset.mt == tab));
  const html = tab == "live" ? liveHtml() : tab == "riders" ? ridersHtml() : numbersHtml();
  if (html != shown || !$("#mbody").firstChild) $("#mbody").innerHTML = shown = html;
}
// Ridisegno automatico: non interrompe un tocco né chi sta scrivendo un numero.
export function syncManager() {
  if (!holding && !$("#mbody").contains(document.activeElement?.closest("input"))) renderManager();
}
addEventListener("pointerdown", () => (holding = true), true);
for (const e of ["pointerup", "pointercancel"]) addEventListener(e, () => setTimeout(() => (holding = false)), true);

export function onCostInput(t) {
  const v = parseFloat(t.value);
  if (!(v >= 0)) return;
  saveSettings({ [t.dataset.cost]: v });
  $("#mres").innerHTML = resultHtml();
}
const then = run => t => {
  run(t);
  renderManager();
};
export const managerClicks = {
  mt: then(t => (tab = t.dataset.mt)),
  sim: then(startSimulation),
  choose: then(t => (choosing = +t.dataset.choose)),
  give: then(t => {
    const [id, rider] = t.dataset.give.split(/:(.*)/);
    if (riderById(rider)) assignTo(+id, rider);
    choosing = null;
  }),
  auto: then(t => saveSettings({ auto: t.dataset.auto == "1" })),
  max: then(t => saveSettings({ max: +t.dataset.max })),
  shift: then(t => setOnline(t.dataset.shift, !riderById(t.dataset.shift).online)),
};
