// Disponibilità, prezzi e apertura dei locali.
import { state } from "../state.js";

export const soldOut = new Set();

export function price(n) {
  for (const c in state.menu) for (const i of state.menu[c]) if (i[0] == n) return i[2];
}
const paused = new Set();
export const isOpen = store => !paused.has(store);
export function setOpen(store, on) {
  on ? paused.delete(store) : paused.add(store);
}
export function setAvailable(name, on) {
  on ? soldOut.delete(name) : soldOut.add(name);
}
export function setPrice(name, value) {
  for (const c in state.menu) for (const i of state.menu[c]) if (i[0] == name) i[2] = Math.max(0, value);
}
