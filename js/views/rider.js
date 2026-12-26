import { STORES } from "../data/demo.js";
import { distanceKm, etaMin, gpsErr, mapSVG, riderPos, storeLatLng } from "../geo.js";
import { T } from "../i18n.js";
import { RIDER, startTracking, stopTracking, updateRider } from "../services/location.js";
import { deliver, orders, pickUp, simulateRide, takeJob } from "../services/orders.js";
import { $, eur, esc } from "../ui.js";
import { renderTracking } from "./tracking.js";

let gpsError = "";

export const openJobs = () =>
  orders.filter(o => ["preparing", "ready"].includes(o.status) && !o.rider && o.mode != "pickup");

export function renderRider() {
  const b = $("#rbody2");
  $("#gpserr").hidden = !gpsError;
  $("#gpserr").textContent = gpsError;
  $("#rgps").textContent = T(RIDER.live ? "Stop GPS" : "Use my GPS");
  $("#rgps").setAttribute("aria-pressed", !!RIDER.live);
  $("#gpsnote").hidden = !RIDER.live;
  $("#ronline").textContent = T(RIDER.online ? "Go offline" : "Go online");
  $("#ronline").setAttribute("aria-pressed", RIDER.online);
  if (!RIDER.online) {
    b.innerHTML = `<p>${T("You are offline. Go online to receive orders.")}</p>`;
    return;
  }
  const j = orders.find(o => o.rider && o.status != "delivered" && o.status != "rejected");
  if (j) {
    const R = STORES[j.s],
      st = j.status,
      km = distanceKm(riderPos(j), storeLatLng(j));
    const btn =
      st == "ontheway"
        ? j.prog >= 1 || RIDER.live
          ? `<button class="cta" data-del="${j.id}"><span>${T("Mark delivered")}</span></button>`
          : `<button class="cta" disabled><span>${T("On the way")} · ${etaMin(j)} min</span></button>`
        : st == "ready"
          ? `<button class="cta" data-pick="${j.id}"><span>${T("Picked up · start delivery")}</span></button>`
          : `<button class="cta" disabled><span>${T("Waiting for the order to be ready")}</span></button>`;
    b.innerHTML = `<div class="card"><b>#${j.id} · ${esc(R.n)}</b><div class="mut">${T("Pickup")}: ${esc(R.n)}${st == "ontheway" ? "" : " · " + km.toFixed(1) + " km"}<br>${T("Drop-off")}: ${esc(j.addr)}<br>${T("Earnings")} ${eur(3 + (j.tip || 0))}</div></div>${mapSVG(j)}<div style="margin-top:14px">${btn}</div>`;
    return;
  }
  const of = openJobs();
  b.innerHTML = of.length
    ? of
        .map(o => {
          const R = STORES[o.s];
          return `<div class="card"><b>${esc(R.n)}</b> → ${esc(o.addr)}<div class="mut">${distanceKm(storeLatLng(o), o.ll).toFixed(1)} km · ${T("Earnings")} ${eur(3 + (o.tip || 0))}</div><button class="sm" data-acj="${o.id}">${T("Accept job")}</button></div>`;
        })
        .join("")
    : `<p>${T("No orders nearby yet. New orders will appear here.")}</p>`;
}
function refresh() {
  renderRider();
  renderTracking();
}
function toggleLive() {
  if (RIDER.live) {
    stopTracking();
    gpsError = "";
    refresh();
    return;
  }
  updateRider({ online: true });
  if (!navigator.geolocation || !window.isSecureContext) {
    gpsError = gpsErr();
    renderRider();
    return;
  }
  gpsError = T("Finding your location…");
  renderRider();
  startTracking(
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
  if (simulateRide()) {
    renderTracking();
    if (!$("#rider").hidden) renderRider();
  }
}
export const riderClicks = {
  "#ronline": () => {
    updateRider({ online: !RIDER.online });
    renderRider();
  },
  "#rgps": toggleLive,
  acj: t => {
    takeJob(t.dataset.acj);
    refresh();
  },
  pick: t => {
    pickUp(t.dataset.pick);
    refresh();
  },
  del: t => {
    deliver(t.dataset.del);
    refresh();
  },
};
