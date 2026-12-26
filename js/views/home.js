import { storage } from "../services/auth.js";
import { STATUSES, STATUS_ICONS, STEPS, followedOrders, isFirstOrder } from "../services/orders.js";
import { isOpen } from "../services/stores.js";
import { EMOJI, STORES } from "../data/demo.js";
import { T } from "../i18n.js";
import { favourites, state } from "../state.js";
import { $, eur, setPressed, esc, icon } from "../ui.js";
import { renderCart } from "./cart.js";
import { cover } from "./art.js";
import { setNav } from "./account.js";
import { openStore, showDish, renderStore, renderStoreHeader } from "./store.js";

let filter = "All",
  query = "",
  sort = "rec";
export function renderHome() {
  $("#sort").innerHTML = [
    ["rec", "Recommended"],
    ["fast", "Fastest"],
    ["top", "Top rated"],
  ]
    .map(([v, l]) => `<option value="${v}">${T(l)}</option>`)
    .join("");
  $("#sort").value = sort;
  const ic = { All: "🍽️", Restaurants: "🥘", "Fast food": "🍔", Groceries: "🛒", Favourites: "❤️" };
  $("#chips").innerHTML = Object.keys(ic)
    .map(c => `<button class="cat" data-f="${c}" aria-pressed="${c == filter}"><i>${ic[c]}</i>${T(c)}</button>`)
    .join("");
  // I caroselli servono a scoprire: spariscono quando si cerca o si filtra.
  $("#extra").hidden = filter != "All" || query != "";
  $("#fast").innerHTML = STORES.map((s, i) => [s, i])
    .sort((a, b) => parseInt(a[0].eta) - parseInt(b[0].eta))
    .map(([s, i]) => storeCard(s, i))
    .join("");
  $("#dishes").innerHTML = STORES.flatMap((s, i) =>
    Object.values(s.m)
      .flat()
      .slice(0, 2)
      .map(
        d =>
          `<button class="dishcard" data-dish="${i}:${esc(d[0])}"><span class="thumb" style="--c:${s.g}">${EMOJI[d[0]] || s.e}</span><b>${esc(d[0])}</b><small>${esc(s.n)}</small><span>${eur(d[2])}</span></button>`,
      ),
  ).join("");
  const f = STORES.map((s, i) => [s, i])
    .filter(
      ([s, i]) =>
        (filter == "All" || (filter == "Favourites" ? favourites.has(i) : s.c == filter)) &&
        (
          s.n +
          " " +
          Object.values(s.m)
            .flat()
            .map(x => x[0])
            .join(" ")
        )
          .toLowerCase()
          .includes(query),
    )
    .sort((a, b) => (sort == "fast" ? parseInt(a[0].eta) - parseInt(b[0].eta) : sort == "top" ? b[0].r - a[0].r : 0));
  $("#promobox").innerHTML = isFirstOrder()
    ? `<b>${T("Free delivery on your first order")}</b><small>${T("Applied automatically in your basket.")}</small>`
    : `<b>${T("10% off with code {0}", "WELCOME10")}</b><small>${T("Enter it in your basket.")}</small>`;
  $("#active").innerHTML = followedOrders()
    .map(
      o =>
        `<button class="act" data-track="${o.id}"><i aria-hidden="true">${STATUS_ICONS[o.status]}</i><span><b>${T("Order")} #${o.id} · ${esc(STORES[o.s].n)}</b><small>${o.status == "rejected" ? T("Declined") : T(STEPS[STATUSES.indexOf(o.status)])}</small></span>${icon("next")}</button>`,
    )
    .join("");
  $("#stores").innerHTML = f.length ? f.map(([s, i]) => storeCard(s, i)).join("") : `<p>${T("No results")}</p>`;
}
function storeCard(s, i) {
  const fav = favourites.has(i),
    cost = state.mode == "pickup" ? icon("bag") + T("Pickup") : icon("bike") + eur(s.fee);
  return `<div class="sc${isOpen(s) ? "" : " closed"}"><button class="heart" data-fav="${i}" aria-pressed="${fav}" aria-label="${T("Favourites")}">${icon("heart")}</button><button class="store" data-s="${i}">${cover(s)}${isOpen(s) ? "" : `<span class="tagc">${T("Paused")}</span>`}<span class="sb"><b>${esc(s.n)}</b><span class="score">${icon("star")}${s.r}</span><span class="meta"><span>${icon("clock")}${s.eta} min</span><span>${cost}</span><span>Min. ${eur(s.min)}</span></span></span></button></div>`;
}

export function showHome() {
  $(".app").hidden = true;
  $(".bar").hidden = true;
  $("#home").hidden = false;
  $("#nav").hidden = false;
  setNav("home");
  renderHome();
  scrollTo(0, 0);
}
export function setSearch(text) {
  query = text.toLowerCase();
  renderHome();
}
export function setSort(v) {
  sort = v;
  renderHome();
}
export const homeClicks = {
  s: t => openStore(+t.dataset.s),
  f: t => {
    filter = t.dataset.f;
    renderHome();
  },
  home: showHome,
  dish: t => {
    const [i, ...name] = t.dataset.dish.split(":");
    openStore(+i);
    showDish(name.join(":"));
  },
  mode: t => {
    state.mode = t.dataset.mode;
    setPressed("mode", state.mode);
    renderHome();
    renderStoreHeader();
    renderStore();
    if (!$("#cart").hidden) renderCart();
  },
  fav: t => {
    const i = +t.dataset.fav;
    favourites.has(i) ? favourites.delete(i) : favourites.add(i);
    storage.set("yd_fav", [...favourites]);
    renderHome();
  },
};
