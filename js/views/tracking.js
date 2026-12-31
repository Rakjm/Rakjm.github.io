import { showHome } from "./home.js";
import { etaMin, mapSVG } from "../geo.js";
import { T } from "../i18n.js";
import { riderById, riderName } from "../services/fleet.js";
import {
  STATUSES,
  STATUS_ICONS,
  STEPS,
  closeOrder,
  createOrder,
  followedOrders,
  isFinal,
  rateOrder,
} from "../services/orders.js";
import { state } from "../state.js";
import { STORES } from "../data/demo.js";
import { itemsHtml } from "../items.js";
import { $, esc, eur, show } from "../ui.js";
import { cover } from "./art.js";
import { clearCart } from "./cart.js";
import { renderStore } from "./store.js";

export function renderTracking() {
  if (!state.order) return;
  const rj = state.order.status == "rejected",
    i = rj ? 0 : STATUSES.indexOf(state.order.status);
  $("#steps").innerHTML = rj
    ? ""
    : STEPS.map((s, k) => `<li class="${k < i || i == 4 ? "done" : k == i ? "now" : ""}">${T(s)}</li>`).join("");
  $("#onum").textContent = "#" + state.order.id;
  $("#semoji").textContent = STATUS_ICONS[state.order.status];
  $("#parts").innerHTML = STEPS.map(
    (_, k) => `<i class="${!rj && k <= i ? "on" : ""}${k == i && i < 4 ? " live" : ""}"></i>`,
  ).join("");
  $("#status").className = "card status " + state.order.status;
  $("#eta").textContent = rj
    ? T("Your order was declined: {0}.", T(state.order.reason || "Too busy"))
    : i == 4
      ? T("Enjoy your meal.")
      : i == 3
        ? state.order.startedAt || riderById(state.order.rider)?.live
          ? T("Rider {0} is on the way · arrives in about {1} min", riderName(state.order), etaMin(state.order))
          : T("Rider {0} has another stop first, then comes to you.", riderName(state.order))
        : i == 0
          ? T("Waiting for the restaurant to accept your order.")
          : state.order.rider && state.order.ack
            ? T("Rider {0} accepted your order.", riderName(state.order))
            : i == 1 && state.order.prep
              ? T("The kitchen needs about {0} min.", state.order.prep)
              : i == 2 && state.order.mode == "pickup"
                ? T("Your order is ready to collect.")
                : T("Waiting for a rider");
  $("#steps").hidden = rj;
  $("#trk").innerHTML =
    !rj && state.order.mode != "pickup" && i >= 1 ? mapSVG(state.order) : cover(STORES[state.order.s]);
  $("#osum").innerHTML =
    `<h3>${esc(STORES[state.order.s].n)}</h3><p>${itemsHtml(state.order.items)}</p><p class="mut">${state.order.mode == "pickup" ? T("Pickup at the restaurant") : esc(state.order.addr)}</p><div class="row total"><span>${T("Total")}</span><span>${eur(state.order.total)}</span></div>`;
  $("#rate").hidden = i != 4;
  $("#stars").innerHTML = [1, 2, 3, 4, 5]
    .map(
      n =>
        `<button class="star" data-star="${n}" aria-label="${n}">${n <= (state.order.stars || 0) ? "★" : "☆"}</button>`,
    )
    .join("");
  $("#rmsg").textContent = state.order.stars ? T("Thanks for your rating!") : "";
}
// Un ordine finito, una volta visto, non serve più nella home.
function leaveOrder() {
  if (state.order && isFinal(state.order)) closeOrder(state.order.id);
}
// Ordine di prova senza carrello né pagamento, vicino alla posizione reale se disponibile.
function quickOrder() {
  const mk = (la, lo, t) => {
    state.order = createOrder({
      items: { "Bitterballen (8)": 1, "Nasi goreng speciaal": 1 },
      total: 23,
      addr: t,
      ll: [la + 0.004, lo + 0.006],
      sl: [la - 0.004, lo - 0.006],
      s: 0,
      tip: 0,
      mode: "delivery",
    });
    show("account", false);
    show("done", true);
    renderTracking();
  };
  const fb = () => mk(state.address.lat, state.address.lon, state.address.t);
  navigator.geolocation
    ? navigator.geolocation.getCurrentPosition(
        p => mk(p.coords.latitude, p.coords.longitude, T("Test address near your position")),
        fb,
        { timeout: 6000 },
      )
    : fb();
}
export const trackingClicks = {
  "#testo": quickOrder,
  track: t => {
    state.order = followedOrders().find(o => o.id == t.dataset.track);
    renderTracking();
    show("done", true);
  },
  dclose: () => {
    leaveOrder();
    show("done", false);
    showHome();
  },
  "#again": () => {
    leaveOrder();
    clearCart();
    show("done", false);
    show("cart", false);
    renderStore();
  },
  star: t => {
    if (state.order) {
      rateOrder(state.order.id, +t.dataset.star);
      renderTracking();
    }
  },
};
