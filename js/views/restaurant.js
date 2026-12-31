import { itemsHtml } from "../items.js";
import { STORES, DEMO_STATS } from "../data/demo.js";
import { T } from "../i18n.js";
import { riderName } from "../services/fleet.js";
import { STATUS_LABELS, acceptOrder, declineOrder, deliver, isFinal, markReady, orders } from "../services/orders.js";
import { setAvailable, setOpen, setPrice, soldOut, isOpen } from "../services/stores.js";
import { state } from "../state.js";
import { $, eur, setPressed, esc } from "../ui.js";
import { renderTracking } from "./tracking.js";

let restaurantTab = "orders";
const NEXT = { preparing: "Mark as ready" };
export function renderRestaurant() {
  $("#rest .in>p").textContent = state.store.n + " · " + T(isOpen(state.store) ? "accepting orders" : "Paused");
  setPressed("open", isOpen(state.store) ? "1" : "0");
  const ml = orders.filter(o => o.s == STORES.indexOf(state.store) && !o.sim),
    valid = ml.filter(o => o.status != "rejected"),
    open = valid.filter(o => o.status != "delivered").length,
    rev = valid.reduce((a, o) => a + o.total, 0) + DEMO_STATS.revenue;
  $("#stats").innerHTML =
    `<div class="stat"><b>${valid.length + DEMO_STATS.orders}</b><span>${T("Orders today")}</span></div><div class="stat"><b>${open}</b><span>${T("Open now")}</span></div><div class="stat"><b>${eur(rev)}</b><span>${T("Revenue")}</span></div>`;
  document.querySelectorAll("[data-rt]").forEach(b => b.setAttribute("aria-selected", b.dataset.rt == restaurantTab));
  $("#rbody").innerHTML =
    restaurantTab == "orders"
      ? [
          ["New", o => o.status == "new"],
          ["In progress", o => ["preparing", "ready", "ontheway"].includes(o.status)],
          ["Completed", o => isFinal(o)],
        ]
          .map(([title, test]) => [title, ml.filter(test)])
          .filter(([, l]) => l.length)
          .map(([title, l]) => `<h3 class="grp">${T(title)} <i>${l.length}</i></h3>` + l.map(orderCard).join(""))
          .join("")
      : Object.keys(state.menu)
          .map(
            c =>
              `<h3 class="grp">${T(c)}</h3>` +
              state.menu[c]
                .map(
                  i =>
                    `<div class="card"><div class="row" style="padding:0"><b>${esc(i[0])}</b><label style="margin:0;color:var(--ink)"><input type="checkbox" style="width:auto" data-a="${esc(i[0])}" ${soldOut.has(i[0]) ? "" : "checked"}> ${T("Available")}</label></div><label>${T("Price (€)")}</label><input class="price-in" type="number" step="0.5" min="0" value="${i[2]}" data-pr="${esc(i[0])}"></div>`,
                )
                .join(""),
          )
          .join("");
}

function orderActions(o) {
  let w = o.warn
    ? `<div class="note">⚠ ${T("Some items are sold out. Decline the order or mark them as available.")}</div>`
    : "";
  if (o.status == "new")
    return (
      w +
      `<label>${T("Accept, ready in")}</label><div class="trio">${[10, 20, 30].map(m => `<button data-acc="${o.id}:${m}">${m} min</button>`).join("")}</div><details class="dec"><summary>${T("Decline")}</summary><div class="seg">${["Too busy", "Item unavailable", "Closing soon"].map(r => `<button data-dec="${o.id}:${r}">✕ ${T(r)}</button>`).join("")}</div></details>`
    );
  if (o.status == "ready" && o.mode == "pickup")
    return `<button class="sm" data-hand="${o.id}">${T("Handed to customer")}</button>`;
  if (o.mode != "pickup" && (o.status == "preparing" || o.status == "ready"))
    return `<div class="mut">🛵 ${o.rider ? T("Rider {0} is assigned", esc(riderName(o))) : T("Waiting for a rider")}</div>`;
  return "";
}
function refresh() {
  renderRestaurant();
  renderTracking();
}
export const restaurantClicks = {
  rt: t => {
    restaurantTab = t.dataset.rt;
    renderRestaurant();
  },
  o: t => {
    markReady(t.dataset.o);
    renderRestaurant();
  },
  acc: t => {
    const [id, m] = t.dataset.acc.split(":");
    acceptOrder(id, +m);
    refresh();
  },
  dec: t => {
    const [id, reason] = t.dataset.dec.split(":");
    declineOrder(id, reason);
    refresh();
  },
  hand: t => {
    deliver(t.dataset.hand);
    refresh();
  },
  open: t => {
    setOpen(state.store, t.dataset.open == "1");
    renderRestaurant();
  },
};
export function onMenuChange(t) {
  if (t.dataset.a) setAvailable(t.dataset.a, t.checked);
  if (t.dataset.pr) setPrice(t.dataset.pr, +t.value || 0);
}
// Rifà la vista quando cambia qualcosa in un'altra scheda, senza interrompere chi scrive un prezzo.
export function syncRestaurant() {
  if (!$("#rbody").contains(document.activeElement)) renderRestaurant();
}

function orderCard(o) {
  return `<div class="card ord ${o.status}"><div class="row" style="padding:0"><b>${T("Order")} #${o.id}</b><span class="badge ${o.status}">${T(STATUS_LABELS[o.status])}</span></div><div class="body">${itemsHtml(o.items)}<br>${esc(o.addr)} · ${eur(o.total)}${o.note ? `<br>📝 ${esc(o.note)}` : ""}</div>${orderActions(o)}${NEXT[o.status] ? `<button class="sm" data-o="${o.id}">${T(NEXT[o.status])}</button>` : ""}</div>`;
}
