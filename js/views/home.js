import { storage } from "../services/auth.js";
import { STATUSES, STEPS, followedOrders, isFirstOrder } from "../services/orders.js";
import { isOpen } from "../services/stores.js";
import { STORES } from "../data/demo.js";
import { T } from "../i18n.js";
import { favourites, state } from "../state.js";
import { $, eur, setPressed, esc } from "../ui.js";
import { renderCart } from "./cart.js";
import { openStore, renderStore, renderStoreHeader } from "./store.js";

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
    .map(c => `<button class="chip" data-f="${c}" aria-pressed="${c == filter}"><span>${ic[c]}</span>${T(c)}</button>`)
    .join("");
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
    ? `🛵 ${T("Free delivery on your first order")}`
    : `🎁 ${T("10% off with code {0}", "WELCOME10")}`;
  $("#active").innerHTML = followedOrders()
    .map(
      o =>
        `<button class="act" data-track="${o.id}"><span><b>${T("Order")} #${o.id} · ${esc(STORES[o.s].n)}</b><small>${o.status == "rejected" ? T("Declined") : T(STEPS[STATUSES.indexOf(o.status)])}</small></span><span aria-hidden="true">›</span></button>`,
    )
    .join("");
  $("#stores").innerHTML = f.length
    ? f
        .map(
          ([s, i]) =>
            `<div class="sc"><button class="heart" data-fav="${i}" aria-label="${T("Favourites")}">${favourites.has(i) ? "❤️" : "🤍"}</button><button class="store" data-s="${i}"><div class="cover" style="--c:${s.g}"><div class="pills"><span class="pill">⭐ ${s.r}</span><span class="pill">${s.eta} min</span></div><em>${s.e}</em></div><div class="sb"><b>${esc(s.n)}</b><small>${esc(T(s.tag))}</small><span>${!isOpen(s) ? "⏸ " + T("Paused") : state.mode == "pickup" ? "🛍 " + T("Pickup") : "🛵 " + eur(s.fee)}</span></div></button></div>`,
        )
        .join("")
    : `<p>${T("No results")}</p>`;
}

export function showHome() {
  $(".app").hidden = true;
  $(".bar").hidden = true;
  $("#home").hidden = false;
  document.documentElement.style.removeProperty("--brand");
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
