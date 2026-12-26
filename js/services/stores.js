// Disponibilità, prezzi e apertura dei locali.
import { OPTIONS, STORES } from "../data/demo.js";
import { parseItem } from "../items.js";
import { mutate, share } from "./sync.js";

export const soldOut = new Set();
// indici dei locali in pausa
const paused = new Set();
const allDishes = () => STORES.flatMap(s => Object.values(s.m).flat());
const refill = (set, values) => {
  set.clear();
  values.forEach(v => set.add(v));
};
share(
  "soldOut",
  () => [...soldOut],
  v => refill(soldOut, v),
);
share(
  "paused",
  () => [...paused],
  v => refill(paused, v),
);
share(
  "prices",
  () => Object.fromEntries(allDishes().map(d => [d[0], d[2]])),
  v => allDishes().forEach(d => (d[2] = v[d[0]] ?? d[2])),
);

// Prezzo di una voce del carrello, opzioni comprese.
export function price(key) {
  const { name, options } = parseItem(key),
    extra = (OPTIONS[name] || []).filter(o => options.includes(o[0])).reduce((a, o) => a + o[1], 0);
  return allDishes().find(d => d[0] == name)[2] + extra;
}
export const isOpen = store => !paused.has(STORES.indexOf(store));
export function setOpen(store, on) {
  const i = STORES.indexOf(store);
  mutate(() => (on ? paused.delete(i) : paused.add(i)));
}
export function setAvailable(name, on) {
  mutate(() => (on ? soldOut.delete(name) : soldOut.add(name)));
}
export function setPrice(name, value) {
  mutate(() => (allDishes().find(d => d[0] == name)[2] = Math.max(0, value)));
}
