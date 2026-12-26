// Ordini e cambi di stato. Oggi stanno in memoria: con il backend cambia solo questo file.
import { DEMO_HISTORY, DEMO_ORDERS } from "../data/demo.js";
import { RIDER } from "./location.js";
import { soldOut } from "./stores.js";
import { state } from "../state.js";

export const STATUSES = ["new", "preparing", "ready", "ontheway", "delivered"];

export const STATUS_LABELS = {
  new: "New",
  preparing: "Preparing",
  ready: "Ready for courier",
  ontheway: "On the way",
  delivered: "Delivered",
  rejected: "Declined",
};

export const STEPS = [
  "Order received",
  "Kitchen is preparing your food",
  "Ready for pickup",
  "Courier is on the way",
  "Delivered",
];
export const orders = DEMO_ORDERS,
  myOrders = DEMO_HISTORY;
const findOrder = id => orders.find(o => o.id == id);
export function createOrder(data) {
  const o = { id: 1043 + orders.length - 2, status: "new", prog: 0, rider: false, u: state.user.e, ...data };
  orders.unshift(o);
  return o;
}
export function addToHistory(o) {
  myOrders.unshift({
    s: o.s,
    items: { ...o.items },
    total: o.total,
    ts: new Date(),
    pm: state.payment,
    u: state.user.e,
  });
}
export function acceptOrder(id, minutes) {
  const o = findOrder(id);
  if (Object.keys(o.items).some(n => soldOut.has(n))) {
    o.warn = true;
    return;
  }
  o.status = "preparing";
  o.prep = minutes;
  o.warn = false;
}
export function declineOrder(id, reason) {
  const o = findOrder(id);
  o.status = "rejected";
  o.reason = reason;
}
export function markReady(id) {
  findOrder(id).status = "ready";
}
export function takeJob(id) {
  findOrder(id).rider = true;
}
export function pickUp(id) {
  findOrder(id).status = "ontheway";
}
export function deliver(id) {
  findOrder(id).status = "delivered";
}
// Movimento simulato del rider quando il GPS è spento. Restituisce true se qualcosa è cambiato.
export function simulateRide() {
  let ch = false;
  orders.forEach(o => {
    if (o.status == "ontheway" && o.prog < 1 && !RIDER.live) {
      o.prog = Math.min(1, o.prog + 0.04);
      ch = true;
    }
  });
  return ch;
}
