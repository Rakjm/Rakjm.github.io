import { STORES } from "../data/demo.js";
import { etaMin, gpsErr, mapSVG } from "../geo.js";
import { T } from "../i18n.js";
import { minutesTo } from "../services/dispatch.js";
import { riderById, startTracking, stopTracking } from "../services/fleet.js";
import { deliver, jobsOf, pickUp, refuseJob, setOnline, takeJob, tickOrders } from "../services/orders.js";
import { state } from "../state.js";
import { $, eur, esc } from "../ui.js";
import { renderTracking } from "./tracking.js";

let gpsError = "";
const me = () => riderById(state.rider);

// Consegne assegnate dalla centrale che il rider deve ancora confermare.
export const newJobs = () => jobsOf(state.rider).filter(o => !o.ack);

function offerCard(o) {
  const leave = Math.round(minutesTo(o.leaveAt, o));
  return `<div class="card offer"><b>${esc(STORES[o.s].n)}</b> → ${esc(o.addr)}<div class="mut">#${o.id} · ${leave > 0 ? T("Leave in {0} min: you arrive when the food is ready.", leave) : T("Leave now.")}${o.batch ? `<br>${T("Same trip as #{0}", o.batch)}` : ""}${o.tip ? `<br>${T("Tip")} ${eur(o.tip)}` : ""}</div><div class="seg" style="margin-top:12px"><button class="sm" data-acj="${o.id}">${T("Accept job")}</button><button data-refuse="${o.id}">${T("I can't")}</button></div></div>`;
}
function jobCard(o) {
  const live = me().live,
    off = text => `<button class="cta" disabled><span>${text}</span></button>`,
    btn = o.sim
      ? off(T("Simulated order"))
      : o.status == "ontheway"
        ? live || (o.startedAt && o.prog >= 1)
          ? `<button class="cta" data-del="${o.id}"><span>${T("Mark delivered")}</span></button>`
          : off(o.startedAt ? `${T("On the way")} · ${etaMin(o)} min` : T("After the other stop"))
        : o.status == "ready"
          ? `<button class="cta" data-pick="${o.id}"><span>${T("Picked up · start delivery")}</span></button>`
          : off(T("Waiting for the order to be ready"));
  return `<div class="card"><b>#${o.id} · ${esc(STORES[o.s].n)}</b><div class="mut">${T("Pickup")}: ${esc(STORES[o.s].n)}<br>${T("Drop-off")}: ${esc(o.addr)}${o.batch ? `<br>${T("Same trip as #{0}", o.batch)}` : ""}${o.tip ? `<br>${T("Tip")} ${eur(o.tip)}` : ""}</div></div>${mapSVG(o)}<div style="margin:14px 0">${btn}</div>`;
}
export function renderRider() {
  const r = me();
  if (!r) return;
  $("#rname").textContent = r.name + " · " + T(r.zone);
  $("#gpserr").hidden = !gpsError;
  $("#gpserr").textContent = gpsError;
  $("#rgps").textContent = T(r.live ? "Stop GPS" : "Use my GPS");
  $("#rgps").setAttribute("aria-pressed", !!r.live);
  $("#gpsnote").hidden = !r.live;
  $("#ronline").textContent = T(r.online ? "Go offline" : "Go online");
  $("#ronline").setAttribute("aria-pressed", r.online);
  const jobs = jobsOf(r.id);
  $("#rbody2").innerHTML = jobs.length
    ? newJobs().map(offerCard).join("") +
      jobs
        .filter(o => o.ack)
        .map(jobCard)
        .join("")
    : `<p>${T(r.online ? "No deliveries for you yet. The next one will appear here." : "You are offline. Go online to receive orders.")}</p>`;
}
function refresh() {
  renderRider();
  renderTracking();
}
function toggleLive() {
  if (me().live) {
    stopTracking();
    gpsError = "";
    refresh();
    return;
  }
  setOnline(state.rider, true);
  if (!navigator.geolocation || !window.isSecureContext) {
    gpsError = gpsErr();
    renderRider();
    return;
  }
  gpsError = T("Finding your location…");
  renderRider();
  startTracking(
    state.rider,
    () => {
      gpsError = "";
      refresh();
    },
    er => {
      gpsError = gpsErr(er);
      renderRider();
    },
  );
}
export function tick() {
  if (!tickOrders()) return false;
  renderTracking();
  if (!$("#rider").hidden) renderRider();
  return true;
}
const act = (name, run) => t => {
  run(+t.dataset[name]);
  refresh();
};
export const riderClicks = {
  "#ronline": () => {
    const online = !me().online;
    if (!online) stopTracking();
    setOnline(state.rider, online);
    renderRider();
  },
  "#rgps": toggleLive,
  acj: act("acj", takeJob),
  refuse: act("refuse", refuseJob),
  pick: act("pick", pickUp),
  del: act("del", deliver),
};
