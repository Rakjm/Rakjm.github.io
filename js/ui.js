import { state } from "./state.js";

export const $ = s => document.querySelector(s);

export const eur = n => "€" + n.toFixed(2).replace(".", ",");
const ENTITIES = { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" };
// Da usare per ogni testo scritto da utenti o arrivato da fuori, prima di metterlo in innerHTML.
export const esc = s => String(s ?? "").replace(/[&<>"']/g, c => ENTITIES[c]);
// Icone definite come <symbol> in index.html.
export const icon = name => `<svg class="i" aria-hidden="true"><use href="#i-${name}"/></svg>`;
// Ruolo richiesto da ogni pannello. È solo un controllo visivo: i permessi veri spettano al server.
const NEEDS = {
  rest: "restaurant",
  rider: "rider",
  manager: "manager",
  cart: "customer",
  done: "customer",
  mine: "customer",
  loc: "customer",
  opts: "customer",
  account: "customer",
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
