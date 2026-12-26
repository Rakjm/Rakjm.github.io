import { EMOJI, STORES } from "../data/demo.js";
import { T } from "../i18n.js";
import { soldOut } from "../services/stores.js";
import { cart, state } from "../state.js";
import { $, eur, setPressed, esc } from "../ui.js";
import { renderCart, totals } from "./cart.js";

let tab = Object.keys(state.menu)[0];

export function renderStore() {
  $("#tabs").innerHTML = Object.keys(state.menu)
    .map(t => `<button class="tab" role="tab" aria-selected="${t == tab}" data-t="${t}">${T(t)}</button>`)
    .join("");
  $("#list").innerHTML = state.menu[tab]
    .map(([n, d, p]) => {
      const q = cart[n] || 0;
      if (soldOut.has(n))
        return `<div class="item off"><div><h3>${esc(n)}</h3><p>${esc(T(d))}</p><span class="price">${T("Sold out today")}</span></div></div>`;
      return (
        `<div class="item"><div><h3>${esc(n)}</h3><p>${esc(T(d))}</p><span class="price">${eur(p)}</span></div>` +
        '<div class="rt"><div class="thumb">' +
        (EMOJI[n] || state.store.e) +
        "</div>" +
        (q
          ? `<div class="qty"><button data-m="${esc(n)}" aria-label="${T("Remove one")} ${esc(n)}">−</button><span>${q}</span><button data-p="${esc(n)}" aria-label="${T("Add one")} ${esc(n)}">+</button></div>`
          : `<button class="add" data-p="${esc(n)}" aria-label="${T("Add")} ${esc(n)}">+</button>`) +
        `</div></div>`
      );
    })
    .join("");
  const t = totals(),
    b = $("#open");
  b.disabled = !t.c;
  $("#cnt").textContent = t.c ? `${T("View basket")} · ${t.c} ${T(t.c > 1 ? "items" : "item")}` : T("Basket is empty");
  $("#sub").textContent = t.c ? eur(t.st) : "";
}

export function renderStoreHeader() {
  $(".hero h1").textContent = state.store.n;
  $(".hero p").textContent = T(state.store.tag);
  $(".info").innerHTML =
    `<span><b>${state.store.eta} min</b> ${T("delivery")}</span><span>${T("Min. order")} <b>${eur(state.store.min)}</b></span><span>${T("Fee")} <b>${state.mode == "pickup" ? T("Pickup") : eur(state.store.fee)}</b></span>`;
}

export function openStore(i) {
  const s = STORES[i];
  if (state.store !== s) for (const k in cart) delete cart[k];
  state.store = s;
  state.menu = s.m;
  state.minOrder = s.min;
  state.fee = s.fee;
  state.freeFrom = s.free;
  tab = Object.keys(state.menu)[0];
  document.documentElement.style.setProperty("--brand", s.g);
  renderStoreHeader();
  $("#home").hidden = true;
  $(".app").hidden = false;
  $(".bar").hidden = false;
  renderStore();
  scrollTo(0, 0);
}
function changeQty(n, by) {
  cart[n] = (cart[n] || 0) + by;
  if (cart[n] <= 0) delete cart[n];
  renderStore();
  if (!$("#cart").hidden) renderCart();
}
export const storeClicks = {
  t: t => {
    tab = t.dataset.t;
    renderStore();
  },
  p: t => changeQty(t.dataset.p, 1),
  m: t => changeQty(t.dataset.m, -1),
  c: t => {
    document.documentElement.style.setProperty("--brand", t.dataset.c);
    setPressed("c", t.dataset.c);
  },
};
