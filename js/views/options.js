import { EMOJI, OPTIONS } from "../data/demo.js";
import { T } from "../i18n.js";
import { itemKey } from "../items.js";
import { price } from "../services/stores.js";
import { state } from "../state.js";
import { $, esc, eur, show } from "../ui.js";
import { changeQty } from "./store.js";

let dish = "",
  chosen = new Set();
const key = () =>
  itemKey(
    dish,
    OPTIONS[dish].map(o => o[0]).filter(o => chosen.has(o)),
  );

export function openOptions(name) {
  dish = name;
  chosen = new Set();
  renderOptions();
  show("opts", true);
}
export function renderOptions() {
  if (!dish) return;
  $("#oname").textContent = dish;
  $("#oemoji").textContent = EMOJI[dish] || state.store.e;
  $("#odesc").textContent = T(
    Object.values(state.menu)
      .flat()
      .find(d => d[0] == dish)?.[1] || "",
  );
  $("#olist").innerHTML = OPTIONS[dish]
    .map(
      ([n, p]) =>
        `<button class="opt" data-opt="${esc(n)}" aria-pressed="${chosen.has(n)}"><i aria-hidden="true">${chosen.has(n) ? "✓" : ""}</i><span>${esc(T(n))}</span><b>${p ? "+" + eur(p) : ""}</b></button>`,
    )
    .join("");
  $("#oadd").innerHTML = `<span>${T("Add to basket")}</span><span>${eur(price(key()))}</span>`;
}
export const optionsClicks = {
  opt: t => {
    const n = t.dataset.opt;
    chosen.has(n) ? chosen.delete(n) : chosen.add(n);
    renderOptions();
  },
  "#oadd": () => {
    changeQty(key(), 1);
    show("opts", false);
  },
  xclose: () => show("opts", false),
};
