import { STORES } from "../data/demo.js";
import { T } from "../i18n.js";
import { myOrders } from "../services/orders.js";
import { cart, state } from "../state.js";
import { $, eur, show, esc } from "../ui.js";
import { clearCart, renderCart } from "./cart.js";
import { openStore, renderStore } from "./store.js";

export function renderHistory() {
  const l = myOrders.map((o, i) => [o, i]).filter(([o]) => state.user && o.u == state.user.e);
  $("#mylist").innerHTML = l.length
    ? l
        .map(
          ([o, i]) =>
            `<div class="card"><div class="row" style="padding:0"><b>${esc(STORES[o.s].n)}</b><span>${o.ts.toLocaleDateString(state.lang, { day: "numeric", month: "short" })}</span></div><div style="color:var(--muted);font-size:14px;margin-top:6px">${Object.keys(
              o.items,
            )
              .map(n => o.items[n] + "× " + esc(n))
              .join(
                ", ",
              )}</div><div class="row" style="padding:8px 0 0"><b>${eur(o.total)}</b><button class="sm" style="margin:0" data-re="${i}">${T("Reorder")}</button></div></div>`,
        )
        .join("")
    : `<p>${T("No orders yet")}</p>`;
}
function reorder(o) {
  show("mine", false);
  openStore(o.s);
  clearCart();
  Object.assign(cart, o.items);
  renderStore();
  renderCart();
  show("cart", true);
}
export const historyClicks = {
  orders: () => {
    renderHistory();
    show("mine", true);
  },
  oclose: () => show("mine", false),
  re: t => reorder(myOrders[+t.dataset.re]),
};
