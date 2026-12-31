// Avvio dell'app e gestione degli eventi.
// Ogni vista esporta una mappa di click: "#id" per un pulsante preciso, altrimenti il nome dell'attributo data-.
import { T, saveLang, savedLang, translatePage } from "./i18n.js";
import { STORES } from "./data/demo.js";
import { alertUser } from "./notify.js";
import { storage } from "./services/auth.js";
import { needsRider, orders } from "./services/orders.js";
import { loadShared, onRemoteChange } from "./services/sync.js";
import { favourites, state } from "./state.js";
import { optionsClicks, renderOptions } from "./views/options.js";
import { $, show } from "./ui.js";
import { accountClicks } from "./views/account.js";
import { addressClicks, searchAddr } from "./views/address.js";
import { authClicks, authLabel, authSubmit, greet, startAuth } from "./views/auth.js";
import { cartClicks, renderCart } from "./views/cart.js";
import { historyClicks, renderHistory } from "./views/history.js";
import { homeClicks, renderHome, setSearch, setSort } from "./views/home.js";
import { managerClicks, onCostInput, renderManager, syncManager } from "./views/manager.js";
import { onMenuChange, renderRestaurant, restaurantClicks, syncRestaurant } from "./views/restaurant.js";
import { newJobs, renderRider, riderClicks, tick } from "./views/rider.js";
import { onScroll, renderStore, renderStoreHeader, storeClicks } from "./views/store.js";
import { renderTracking, trackingClicks } from "./views/tracking.js";

const CLICKS = {
  ...homeClicks,
  ...accountClicks,
  ...storeClicks,
  ...cartClicks,
  ...optionsClicks,
  ...historyClicks,
  ...trackingClicks,
  ...restaurantClicks,
  ...riderClicks,
  ...managerClicks,
  ...addressClicks,
  ...authClicks,
};
document.addEventListener("click", e => {
  const t = e.target.closest("button");
  if (!t) return;
  const k = ["#" + t.id, ...Object.keys(t.dataset)].find(k => Object.hasOwn(CLICKS, k));
  if (k) CLICKS[k](t);
  renderDemoBar();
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
document.addEventListener("input", e => e.target.dataset.cost && onCostInput(e.target));
addEventListener("scroll", onScroll, { passive: true });
// Toccare lo sfondo chiude il pannello delle opzioni.
$("#opts").addEventListener("click", e => e.target.id == "opts" && show("opts", false));
$("#q").addEventListener("input", e => setSearch(e.target.value));

function setLang(l) {
  saveLang(l);
  document.querySelectorAll(".langsel").forEach(s => (s.value = l));
  translatePage();
  $("#when").value = T("As soon as possible");
  renderStore();
  renderRestaurant();
  renderCart();
  renderOptions();
  renderTracking();
  renderStoreHeader();
  renderHome();
  renderHistory();
  $("#q").placeholder = T("Search restaurants and stores");
  $("#aq").placeholder = T("Street, number, city");
  renderRider();
  renderManager();
  authLabel();
  if (state.user && state.role == "customer") greet();
}

// Modifiche arrivate da un'altra scheda: ridisegna la vista del ruolo attivo e avvisa delle novità.
const newOrders = () =>
  orders
    .filter(o => o.status == "new" && !o.sim && state.role == "restaurant" && STORES[o.s] == state.store)
    .map(o => o.id);
const toHandle = () =>
  state.role == "rider"
    ? newJobs().map(o => o.id)
    : state.role == "manager"
      ? orders.filter(o => needsRider(o) && !o.sim).map(o => o.id)
      : newOrders();
onRemoteChange(toHandle, before => {
  const fresh = toHandle().find(id => !before.includes(id));
  if (state.role == "restaurant") {
    syncRestaurant();
    if (fresh) alertUser(T("New order") + " #" + fresh);
  } else if (state.role == "rider") {
    renderRider();
    if (fresh) alertUser(T("New delivery available") + " #" + fresh);
  } else if (state.role == "manager") {
    syncManager();
    if (fresh) alertUser(T("{0}: no free rider right now", "#" + fresh));
  } else if (state.role == "customer") {
    renderTracking();
    renderHome();
    renderStore();
    if (!$("#cart").hidden) renderCart();
  }
});

storage.get("yd_fav", []).forEach(i => favourites.add(i));
loadShared();
setLang(savedLang());
startAuth();
// Numeri sulla barra di prova: ordini da accettare e consegne da prendere.
function renderDemoBar() {
  const real = orders.filter(o => !o.sim),
    counts = {
      restaurant: real.filter(o => o.status == "new").length,
      rider: real.filter(o => o.rider && !o.ack).length,
      manager: real.filter(needsRider).length,
    };
  for (const r in counts) {
    const i = $(`[data-as="${r}"] i`);
    i.textContent = counts[r];
    i.hidden = !counts[r];
  }
}
renderDemoBar();
setInterval(() => {
  tick();
  if (state.role == "manager") syncManager();
  renderDemoBar();
}, 1000);
if ("serviceWorker" in navigator)
  addEventListener("load", () => navigator.serviceWorker.register("sw.js").catch(() => {}));
