// Ordini e cambi di stato. Oggi stanno nel browser: con il backend cambiano questo file e sync.js.
import { parseItem } from "../items.js";
import { mutate, share } from "./sync.js";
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

export const STATUS_ICONS = {
  new: "🧾",
  preparing: "👨‍🍳",
  ready: "🛍️",
  ontheway: "🛵",
  delivered: "🎉",
  rejected: "😕",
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
share(
  "orders",
  () => orders,
  v => {
    orders.splice(0, orders.length, ...v);
    if (state.order) state.order = findOrder(state.order.id) || null;
  },
);
share(
  "history",
  () => myOrders,
  v => myOrders.splice(0, myOrders.length, ...v),
);
const RIDE_MS = 25000;
const findOrder = id => orders.find(o => o.id == id);
const change = (id, values) => mutate(() => Object.assign(findOrder(id), values));

export function createOrder(data) {
  return mutate(() => {
    const o = { id: 1043 + orders.length - 2, status: "new", prog: 0, rider: false, u: state.user.e, ...data };
    orders.unshift(o);
    return o;
  });
}
export function addToHistory(o) {
  mutate(() =>
    myOrders.unshift({
      s: o.s,
      items: { ...o.items },
      total: o.total,
      ts: Date.now(),
      pm: state.payment,
      u: state.user.e,
    }),
  );
}
export const isFirstOrder = () => !!state.user && !myOrders.some(o => o.u == state.user.e);
export const isFinal = o => ["delivered", "rejected"].includes(o.status);
// Ordini che il cliente non ha ancora chiuso dopo la consegna o il rifiuto.
export const followedOrders = () => orders.filter(o => state.user && o.u == state.user.e && !o.closed);
export const closeOrder = id => change(id, { closed: true });
export const rateOrder = (id, stars) => change(id, { stars });

export function acceptOrder(id, minutes) {
  const missing = Object.keys(findOrder(id).items).some(k => soldOut.has(parseItem(k).name));
  change(id, missing ? { warn: true } : { status: "preparing", prep: minutes, warn: false });
}
export const declineOrder = (id, reason) => change(id, { status: "rejected", reason });
export const markReady = id => change(id, { status: "ready" });
export const takeJob = id => change(id, { rider: true });
export const pickUp = id => change(id, { status: "ontheway", startedAt: Date.now() });
export const deliver = id => change(id, { status: "delivered" });

// Movimento simulato del rider quando il GPS è spento. Dipende dall'ora di partenza,
// quindi è uguale in ogni scheda. Restituisce true se qualcosa è cambiato.
export function simulateRide() {
  let ch = false;
  orders.forEach(o => {
    if (o.status == "ontheway" && o.prog < 1 && !RIDER.live) {
      o.prog = Math.min(1, (Date.now() - o.startedAt) / RIDE_MS);
      ch = true;
    }
  });
  return ch;
}
