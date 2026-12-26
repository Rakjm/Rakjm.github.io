import { parseItem } from "../items.js";
import { cover } from "./art.js";
import { openOptions } from "./options.js";
import { EMOJI, OPTIONS, STORES } from "../data/demo.js";
import { T } from "../i18n.js";
import { isOpen, soldOut } from "../services/stores.js";
import { cart, state } from "../state.js";
import { $, eur, esc, icon } from "../ui.js";
import { renderCart, totals } from "./cart.js";

let tab = Object.keys(state.menu)[0];

export function renderStore() {
  $("#tabs").innerHTML = Object.keys(state.menu)
    .map(t => `<button class="tab" role="tab" aria-selected="${t == tab}" data-t="${t}">${T(t)}</button>`)
    .join("");
  $("#pausedmsg").hidden = isOpen(state.store);
  $("#list").innerHTML = Object.keys(state.menu)
    .map(c => `<section data-section="${c}"><h2 class="sec">${T(c)}</h2>${state.menu[c].map(row).join("")}</section>`)
    .join("");
  const t = totals(),
    b = $("#open");
  b.disabled = !t.c;
  $("#cnt").textContent = t.c ? `${T("View basket")} · ${t.c} ${T(t.c > 1 ? "items" : "item")}` : T("Basket is empty");
  $("#sub").textContent = t.c ? eur(t.st) : "";
}

function row([n, d, p]) {
  const q = variants(n).reduce((a, k) => a + cart[k], 0),
    off = soldOut.has(n);
  const button = off
    ? ""
    : q
      ? `<div class="qty"><button data-less="${esc(n)}" aria-label="${T("Remove one")} ${esc(n)}">−</button><span>${q}</span><button data-add="${esc(n)}" aria-label="${T("Add one")} ${esc(n)}">+</button></div>`
      : `<button class="add" data-add="${esc(n)}" aria-label="${T("Add")} ${esc(n)}">+</button>`;
  return `<div class="item${off ? " off" : ""}" data-row="${esc(n)}"><div><h3>${esc(n)}</h3><p>${esc(T(d))}</p><span class="price">${off ? T("Sold out today") : eur(p)}</span></div><div class="rt"><div class="thumb">${EMOJI[n] || state.store.e}</div>${button}</div></div>`;
}
const smooth = () => (matchMedia("(prefers-reduced-motion: reduce)").matches ? "auto" : "smooth");
function selectTab(name) {
  tab = name;
  document.querySelectorAll("#tabs [data-t]").forEach(b => {
    b.setAttribute("aria-selected", b.dataset.t == name);
    if (b.dataset.t == name) $("#tabs").scrollTo({ left: b.offsetLeft - 20 });
  });
}
// La scheda attiva segue la sezione visibile.
export function onScroll() {
  if ($(".app").hidden) return;
  const line = $("#tabs").getBoundingClientRect().bottom + 24,
    all = [...document.querySelectorAll("#list [data-section]")];
  const atEnd = innerHeight + scrollY >= document.documentElement.scrollHeight - 2;
  const now = atEnd ? all.at(-1) : all.filter(s => s.getBoundingClientRect().top <= line).at(-1) || all[0];
  if (now && now.dataset.section != tab) selectTab(now.dataset.section);
}
export function showDish(name) {
  const r = [...document.querySelectorAll("[data-row]")].find(r => r.dataset.row == name);
  r?.scrollIntoView({ block: "center" });
  r?.classList.add("flash");
}

export function renderStoreHeader() {
  const s = state.store;
  $("#cover").innerHTML = cover(s);
  $(".storecard h1").textContent = s.n;
  $("#tagline").textContent = T(s.tag);
  $(".info").innerHTML =
    `<span><b>${icon("star")}${s.r}</b>${T("Rating")}</span><span><b>${s.eta} min</b>${T(state.mode == "pickup" ? "Pickup" : "delivery")}</span><span><b>${state.mode == "pickup" ? T("Free") : eur(s.fee)}</b>${T("Fee")}</span><span><b>${eur(s.min)}</b>${T("Min. order")}</span>`;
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
  renderStoreHeader();
  $("#home").hidden = true;
  $("#nav").hidden = true;
  $(".app").hidden = false;
  $(".bar").hidden = false;
  renderStore();
  scrollTo(0, 0);
}
// Voci del carrello dello stesso piatto, con qualunque opzione.
const variants = name => Object.keys(cart).filter(k => parseItem(k).name == name);
export function changeQty(n, by) {
  cart[n] = (cart[n] || 0) + by;
  if (cart[n] <= 0) delete cart[n];
  renderStore();
  if (!$("#cart").hidden) renderCart();
}
export const storeClicks = {
  add: t => (OPTIONS[t.dataset.add] ? openOptions(t.dataset.add) : changeQty(t.dataset.add, 1)),
  less: t => changeQty(variants(t.dataset.less).at(-1), -1),
  t: t => {
    const s = [...document.querySelectorAll("[data-section]")].find(s => s.dataset.section == t.dataset.t);
    s.scrollIntoView({ behavior: smooth() });
  },
  p: t => changeQty(t.dataset.p, 1),
  m: t => changeQty(t.dataset.m, -1),
};
