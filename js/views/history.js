import { itemsHtml } from "../items.js";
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
            `<div class="card hist"><span class="thumb" style="--c:${STORES[o.s].g}">${STORES[o.s].e}</span><div><b>${esc(STORES[o.s].n)}</b><small>${new Date(o.ts).toLocaleDateString(state.lang, { day: "numeric", month: "short" })} · ${eur(o.total)}</small><p>${itemsHtml(o.items)}</p></div><button class="sm" data-re="${i}">${T("Reorder")}</button></div>`,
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
  re: t => reorder(myOrders[+t.dataset.re]),
};
