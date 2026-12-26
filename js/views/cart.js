import { optionsText, parseItem } from "../items.js";
import { EMOJI, STORES } from "../data/demo.js";
import { T } from "../i18n.js";
import { addToHistory, createOrder, isFirstOrder } from "../services/orders.js";
import { isOpen, price } from "../services/stores.js";
import { cart, state } from "../state.js";
import { $, eur, show, esc } from "../ui.js";
import { renderTracking } from "./tracking.js";

export function totals() {
  let st = 0,
    c = 0;
  for (const n in cart) {
    st += cart[n] * price(n);
    c += cart[n];
  }
  const fee = state.mode == "pickup" || st >= state.freeFrom || !c || isFirstOrder() ? 0 : state.fee,
    disc = state.promo ? +(st * 0.1).toFixed(2) : 0,
    tip = state.mode == "pickup" ? 0 : state.tip;
  return { st, c, fee, disc, tip };
}

export function renderCart() {
  const t = totals();
  $("#lines").innerHTML = Object.keys(cart)
    .map(
      n =>
        `<div class="cl"><span class="thumb">${EMOJI[parseItem(n).name] || state.store.e}</span><div><h3>${esc(parseItem(n).name)}</h3>${optionsText(n) ? `<p>${esc(optionsText(n))}</p>` : ""}<span class="price">${eur(price(n) * cart[n])}</span></div><div class="qty"><button data-m="${esc(n)}" aria-label="${T("Remove one")} ${esc(parseItem(n).name)}">−</button><span>${cart[n]}</span><button data-p="${esc(n)}" aria-label="${T("Add one")} ${esc(parseItem(n).name)}">+</button></div></div>`,
    )
    .join("");
  $("#st").textContent = eur(t.st);
  $("#fee").textContent = t.fee ? eur(t.fee) : T("Free");
  const TOT = t.st + t.fee - t.disc + t.tip;
  $("#tt").textContent = eur(TOT);
  $("#pt").textContent = eur(TOT);
  paintCartExtras(t);
  $("#cstore").textContent = state.store.n;
  const need = state.minOrder - t.st,
    free = state.freeFrom - t.st;
  $("#hint").textContent =
    need > 0
      ? T("Add {0} more to reach the minimum order.", eur(need))
      : free > 0 && !isFirstOrder() && state.mode != "pickup"
        ? T("Add {0} more for free delivery.", eur(free))
        : state.mode == "pickup"
          ? T("Pickup at the restaurant")
          : T("You get free delivery.");
  const goal = need > 0 ? state.minOrder : state.freeFrom,
    reached = need <= 0 && (free <= 0 || isFirstOrder() || state.mode == "pickup");
  $("#gbar").style.width = (reached ? 100 : Math.min(100, (t.st / goal) * 100)) + "%";
  $("#pay").disabled = false;
  if (!t.c) show("cart", false);
}

function paintCartExtras(t) {
  $("#dr").hidden = !t.disc;
  $("#dv").textContent = "−" + eur(t.disc);
  $("#tr").hidden = !t.tip;
  $("#tv").textContent = eur(t.tip);
  const pk = state.mode == "pickup";
  $("#addrbox").hidden = pk;
  $("#pk").hidden = !pk;
  $("#tipbox").hidden = pk;
  $("#tips").innerHTML = [0, 1, 2, 3]
    .map(v => `<button data-tip="${v}" aria-pressed="${v == state.tip}">${v ? eur(v) : T("No tip")}</button>`)
    .join("");
  $("#promo").placeholder = T("Promo code");
  document.querySelectorAll("[data-pm]").forEach(b => b.setAttribute("aria-pressed", b.dataset.pm == state.payment));
}
export function clearCart() {
  for (const k in cart) delete cart[k];
}
function placeOrder() {
  if (!isOpen(state.store)) {
    $("#hint").textContent = T("The restaurant is not accepting orders right now.");
    return;
  }
  const t = totals();
  state.order = createOrder({
    items: { ...cart },
    total: t.st + t.fee - t.disc + t.tip,
    addr: $("#addr").value,
    ll: [state.address.lat, state.address.lon],
    s: STORES.indexOf(state.store),
    tip: t.tip,
    mode: state.mode,
    note: $("#onote").value.trim(),
  });
  addToHistory(state.order);
  state.promo = false;
  state.tip = 0;
  $("#pmsg").textContent = "";
  $("#onote").value = "";
  show("cart", false);
  show("done", true);
  renderTracking();
}
export const cartClicks = {
  "#open": () => {
    renderCart();
    show("cart", true);
  },
  close: () => show("cart", false),
  "#pay": placeOrder,
  "#applyp": () => {
    state.promo = $("#promo").value.trim().toUpperCase() == "WELCOME10";
    $("#pmsg").textContent = T(state.promo ? "Code applied" : "Invalid code");
    renderCart();
  },
  tip: t => {
    state.tip = +t.dataset.tip;
    renderCart();
  },
  pm: t => {
    state.payment = t.dataset.pm;
    paintCartExtras(totals());
  },
};
