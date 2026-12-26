// Disponibilità, prezzi e apertura dei locali.
import { state } from "../state.js";

export const soldOut = new Set();

export function price(n) {
  for (const c in state.menu) for (const i of state.menu[c]) if (i[0] == n) return i[2];
}
let open = true;
export const isOpen = () => open;
export function setOpen(v) {
  open = v;
}
export function setAvailable(name, on) {
  on ? soldOut.delete(name) : soldOut.add(name);
}
export function setPrice(name, value) {
  for (const c in state.menu) for (const i of state.menu[c]) if (i[0] == name) i[2] = Math.max(0, value);
}
