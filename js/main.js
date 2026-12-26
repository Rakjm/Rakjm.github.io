// Avvio dell'app e gestione degli eventi.
// Ogni vista esporta una mappa di click: "#id" per un pulsante preciso, altrimenti il nome dell'attributo data-.
import { T, saveLang, savedLang, translatePage } from "./i18n.js";
import { state } from "./state.js";
import { $ } from "./ui.js";
import { addressClicks, searchAddr } from "./views/address.js";
import { authClicks, authLabel, authSubmit, greet, startAuth } from "./views/auth.js";
import { cartClicks, renderCart } from "./views/cart.js";
import { historyClicks, renderHistory } from "./views/history.js";
import { homeClicks, renderHome, setSearch, setSort } from "./views/home.js";
import { onMenuChange, renderRestaurant, restaurantClicks } from "./views/restaurant.js";
import { renderRider, riderClicks, tick } from "./views/rider.js";
import { renderStore, renderStoreHeader, storeClicks } from "./views/store.js";
import { renderTracking, trackingClicks } from "./views/tracking.js";

const CLICKS = {
  ...homeClicks,
  ...storeClicks,
  ...cartClicks,
  ...historyClicks,
  ...trackingClicks,
  ...restaurantClicks,
  ...riderClicks,
  ...addressClicks,
  ...authClicks,
};
document.addEventListener("click", e => {
  const t = e.target.closest("button");
  if (!t) return;
  const k = ["#" + t.id, ...Object.keys(t.dataset)].find(k => Object.hasOwn(CLICKS, k));
  if (k) CLICKS[k](t);
});
document.addEventListener("change", e => {
  if (e.target.id == "sort") setSort(e.target.value);
  else if (e.target.matches(".langsel")) setLang(e.target.value);
  else onMenuChange(e.target);
});
document.addEventListener("keydown", e => {
  if (e.key != "Enter") return;
  if (e.target.id == "aq") searchAddr();
  else if (e.target.id == "ae" || e.target.id == "ap") authSubmit();
});
$("#q").addEventListener("input", e => setSearch(e.target.value));

function setLang(l) {
  saveLang(l);
  document.querySelectorAll(".langsel").forEach(s => (s.value = l));
  translatePage();
  $("#when").value = T("As soon as possible");
  renderStore();
  renderRestaurant();
  renderCart();
  renderTracking();
  renderStoreHeader();
  renderHome();
  renderHistory();
  $("#q").placeholder = T("Search restaurants and stores");
  $("#aq").placeholder = T("Street, number, city");
  renderRider();
  authLabel();
  if (state.user && state.role == "customer") greet();
}

setLang(savedLang());
startAuth();
setInterval(tick, 1000);
if ("serviceWorker" in navigator)
  addEventListener("load", () => navigator.serviceWorker.register("sw.js").catch(() => {}));
