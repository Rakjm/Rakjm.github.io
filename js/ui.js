import { state } from "./state.js";

export const $ = s => document.querySelector(s);

export const eur = n => "€" + n.toFixed(2).replace(".", ",");
// Ruolo richiesto da ogni pannello. È solo un controllo visivo: i permessi veri spettano al server.
const NEEDS = {
  rest: "restaurant",
  rider: "rider",
  cart: "customer",
  done: "customer",
  mine: "customer",
  loc: "customer",
};
export function show(id, on) {
  if (on && NEEDS[id] && NEEDS[id] !== state.role) return;
  $("#" + id).hidden = !on;
  document.body.style.overflow = on ? "hidden" : "";
}
export function setPressed(attr, value) {
  document
    .querySelectorAll("[data-" + attr + "]")
    .forEach(b => b.setAttribute("aria-pressed", b.getAttribute("data-" + attr) == value));
}
