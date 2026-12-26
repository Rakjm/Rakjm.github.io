import { STORES } from "../data/demo.js";
import { T } from "../i18n.js";
import { RIDER } from "../services/location.js";
import { STATUS_LABELS, acceptOrder, declineOrder, deliver, markReady, orders } from "../services/orders.js";
import { setAvailable, setOpen, setPrice, soldOut } from "../services/stores.js";
import { state } from "../state.js";
import { $, eur, setPressed } from "../ui.js";
import { renderTracking } from "./tracking.js";

let restaurantTab = "orders";
const NEXT = { preparing: "Mark as ready" };
export function renderRestaurant() {
  $("#rest .in>p").textContent = state.store.n + " · " + T("accepting orders");
  const ml = orders.filter(o => o.s == STORES.indexOf(state.store)),
    open = ml.filter(o => o.status != "delivered").length,
    rev = ml.reduce((a, o) => a + o.total, 0) + 312;
  $("#stats").innerHTML =
    `<div class="stat"><b>${ml.length + 12}</b><span>${T("Orders today")}</span></div><div class="stat"><b>${open}</b><span>${T("Open now")}</span></div><div class="stat"><b>${eur(rev)}</b><span>${T("Revenue")}</span></div>`;
  document.querySelectorAll("[data-rt]").forEach(b => b.setAttribute("aria-selected", b.dataset.rt == restaurantTab));
  $("#rbody").innerHTML =
    restaurantTab == "orders"
      ? ml
          .map(
            o =>
              `<div class="card"><div class="row" style="padding:0"><b>${T("Order")} #${o.id}</b><span class="badge ${o.status}">${T(STATUS_LABELS[o.status])}</span></div><div style="color:var(--muted);font-size:14px;margin-top:6px">${Object.keys(
                o.items,
              )
                .map(n => o.items[n] + "× " + n)
                .join(
                  ", ",
                )}<br>${o.addr} · ${eur(o.total)}</div>${orderActions(o)}${NEXT[o.status] ? `<button class="sm" data-o="${o.id}">${T(NEXT[o.status])}</button>` : ""}</div>`,
          )
          .join("")
      : Object.keys(state.menu)
          .map(
            c =>
              `<h3 style="margin:16px 0 4px;font-size:18px">${T(c)}</h3>` +
              state.menu[c]
                .map(
                  i =>
                    `<div class="card"><div class="row" style="padding:0"><b>${i[0]}</b><label style="margin:0;color:var(--ink)"><input type="checkbox" style="width:auto" data-a="${i[0]}" ${soldOut.has(i[0]) ? "" : "checked"}> ${T("Available")}</label></div><label>${T("Price (€)")}</label><input class="price-in" type="number" step="0.5" min="0" value="${i[2]}" data-pr="${i[0]}"></div>`,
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
      `<div class="seg" style="margin-top:10px">${[10, 20, 30].map(m => `<button data-acc="${o.id}:${m}">${T("Accept")} · ${m} min</button>`).join("")}</div><div class="seg" style="margin-top:8px">${["Too busy", "Item unavailable", "Closing soon"].map(r => `<button data-dec="${o.id}:${r}">✕ ${T(r)}</button>`).join("")}</div>`
    );
  if (o.status == "ready" && o.mode == "pickup")
    return `<button class="sm" data-hand="${o.id}">${T("Handed to customer")}</button>`;
  if (o.mode != "pickup" && (o.status == "preparing" || o.status == "ready"))
    return `<div class="mut">🛵 ${o.rider ? T("Rider {0} accepted your order.", RIDER.name) : T("Waiting for a rider")}</div>`;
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
    setOpen(t.dataset.open == "1");
    setPressed("open", t.dataset.open);
  },
};
export function onMenuChange(t) {
  if (t.dataset.a) setAvailable(t.dataset.a, t.checked);
  if (t.dataset.pr) setPrice(t.dataset.pr, +t.value || 0);
}
