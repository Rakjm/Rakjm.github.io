import { showHome } from "./home.js";
import { etaMin, mapSVG } from "../geo.js";
import { T } from "../i18n.js";
import { RIDER } from "../services/location.js";
import { STATUSES, STEPS, closeOrder, createOrder, followedOrders, isFinal, rateOrder } from "../services/orders.js";
import { state } from "../state.js";
import { $, show } from "../ui.js";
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
  $("#semoji").textContent = rj ? "😕" : ["🧾", "👨‍🍳", "🛍️", "🛵", "🎉"][i];
  $("#sbar").style.width = (rj ? 0 : (i + 1) * 20) + "%";
  $("#status").className = "status " + state.order.status;
  $("#eta").textContent = rj
    ? T("Your order was declined: {0}.", T(state.order.reason || "Too busy"))
    : i == 4
      ? T("Enjoy your meal.")
      : i == 3
        ? T("Rider {0} is on the way · arrives in about {1} min", RIDER.name, etaMin(state.order))
        : i == 0
          ? T("Waiting for the restaurant to accept your order.")
          : state.order.rider
            ? T("Rider {0} accepted your order.", RIDER.name)
            : i == 1 && state.order.prep
              ? T("The kitchen needs about {0} min.", state.order.prep)
              : i == 2 && state.order.mode == "pickup"
                ? T("Your order is ready to collect.")
                : T("Waiting for a rider");
  $("#trk").innerHTML = !rj && state.order.mode != "pickup" && i >= 1 ? mapSVG(state.order) : "";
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
