// Ordini e cambi di stato. Oggi stanno nel browser: con il backend cambiano questo file e sync.js.
import { parseItem } from "../items.js";
import { mutate, share } from "./sync.js";
import { rideDone, storeLatLng } from "../geo.js";
import { DEMO_HISTORY, DEMO_ORDERS, SIM_ORDERS, STORES } from "../data/demo.js";
import { at, clock, inMinutes, minuteOf, rank, rideTime, travel } from "./dispatch.js";
import { fleet, riderById, settings, updateRider } from "./fleet.js";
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
const RIDE_MS = 25000; // durata della corsa simulata per gli ordini fatti a mano
const PROMISE = 15; // minuti promessi al cliente dopo la preparazione
const findOrder = id => orders.find(o => o.id == id);
const change = (id, values) => mutate(() => Object.assign(findOrder(id), values));
const nextId = () => Math.max(1042, ...orders.map(o => o.id)) + 1;

export function createOrder(data) {
  return mutate(() => {
    const o = { id: nextId(), status: "new", prog: 0, rider: false, createdAt: clock(), u: state.user.e, ...data };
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

// --- Cucina
function accept(o, minutes) {
  Object.assign(o, {
    status: "preparing",
    prep: minutes,
    warn: false,
    readyAt: inMinutes(minutes, o),
    due: inMinutes(minutes + PROMISE, o),
  });
  dispatchAll();
}
export function acceptOrder(id, minutes) {
  mutate(() => {
    const o = findOrder(id);
    if (Object.keys(o.items).some(k => soldOut.has(parseItem(k).name))) o.warn = true;
    else accept(o, minutes);
  });
}
export const declineOrder = (id, reason) => change(id, { status: "rejected", reason });
const ready = o => Object.assign(o, { status: "ready", readyAt: clock() });
export const markReady = id =>
  mutate(() => {
    ready(findOrder(id));
    dispatchAll();
  });

// --- Assegnazione
export const needsRider = o => ["preparing", "ready"].includes(o.status) && !o.rider && o.mode != "pickup";
export const jobsOf = id => orders.filter(o => id && o.rider === id && !isFinal(o)).sort((a, b) => a.seq - b.seq);
export const ranking = o => rank(o, orders);
const best = o => ranking(o).find(p => !p.busy && !o.skip?.includes(p.r.id));

function assign(o, p) {
  Object.assign(o, {
    rider: p.r.id,
    ack: !!o.sim,
    seq: p.seq,
    start: p.from,
    leaveAt: inMinutes(p.leave, o),
    arriveAt: inMinutes(p.leave + p.to, o),
    eta: inMinutes(p.done, o),
    mins: p.mins,
    batch: p.batch || null,
  });
  const other = p.batch && findOrder(p.batch);
  if (other) Object.assign(other, { batch: o.id, eta: inMinutes(p.other, other) });
}
function release(o) {
  const other = o.batch && findOrder(o.batch);
  if (other && !isFinal(other)) other.batch = null;
  Object.assign(o, { rider: false, ack: false, batch: null, eta: null });
}
// Assegna gli ordini in attesa, dal più vecchio. Va chiamata dentro mutate().
function dispatchAll() {
  if (!settings.auto) return;
  for (const o of orders.filter(needsRider).reverse()) {
    const p = best(o);
    if (p) assign(o, p);
  }
}
// Il responsabile sceglie il rider a mano. Restituisce false se quel rider non può prenderlo.
export const assignTo = (id, riderId) =>
  mutate(() => {
    const o = findOrder(id);
    if (!["preparing", "ready"].includes(o.status)) return false;
    const p = ranking(o).find(x => x.r.id == riderId && !x.busy);
    if (!p) return false;
    release(o);
    assign(o, p);
    return true;
  });
export const saveSettings = values =>
  mutate(() => {
    Object.assign(settings, values);
    dispatchAll();
  });
// A fine turno gli ordini non ancora ritirati tornano in attesa.
export function setOnline(id, online) {
  updateRider(id, { online, ...(online ? {} : { live: false }) });
  mutate(() => {
    if (!online)
      jobsOf(id)
        .filter(o => o.status != "ontheway")
        .forEach(release);
    dispatchAll();
  });
}

// --- Rider
export const takeJob = id => change(id, { ack: true });
export const refuseJob = id =>
  mutate(() => {
    const o = findOrder(id);
    o.skip = [...(o.skip || []), o.rider];
    release(o);
    dispatchAll();
  });
const moveRider = (id, ll) => {
  const r = riderById(id);
  if (r && !r.live) r.ll = ll;
};
function startLeg(o, from) {
  const start = from || storeLatLng(o);
  Object.assign(o, {
    startedAt: clock(),
    from: from || null,
    rideMs: o.sim ? rideTime(start, o) * minuteOf(o) : RIDE_MS,
  });
  o.eta = o.startedAt + (o.sim ? o.rideMs : rideTime(start, o) * minuteOf(o));
}
function collect(o) {
  Object.assign(o, { status: "ontheway", pickedAt: clock() });
  const store = storeLatLng(o),
    jobs = jobsOf(o.rider),
    waiting = jobs.filter(x => x.ack && x.status != "ontheway");
  moveRider(o.rider, store);
  // Con due ordini si parte solo quando sono stati ritirati entrambi.
  for (const x of waiting)
    Object.assign(x, { start: store, leaveAt: clock(), arriveAt: inMinutes(travel(store, storeLatLng(x)), x) });
  if (!waiting.length && !jobs.some(x => x.startedAt)) startLeg(jobs.find(x => x.status == "ontheway"));
}
export const pickUp = id => mutate(() => collect(findOrder(id)));
function complete(o) {
  Object.assign(o, { status: "delivered", doneAt: clock() });
  if (!o.rider) return;
  moveRider(o.rider, o.ll);
  const jobs = jobsOf(o.rider),
    next = jobs.find(x => x.status == "ontheway");
  if (next && !next.startedAt && !jobs.some(x => x.ack && x.status != "ontheway")) startLeg(next, o.ll);
  dispatchAll();
}
export const deliver = id => mutate(() => complete(findOrder(id)));

// --- Serata simulata: gli ordini con sim avanzano da soli, un evento alla volta e all'ora giusta.
export function startSimulation() {
  mutate(() => {
    orders.splice(0, orders.length, ...orders.filter(o => !o.sim));
    fleet.forEach(r => (r.online = true));
    Object.assign(settings, { simStart: Date.now(), simNext: 0 });
  });
}
export const simRunning = () =>
  !!settings.simStart && (settings.simNext < SIM_ORDERS.length || orders.some(o => o.sim && !isFinal(o)));

function nextEvent() {
  const events = [],
    minute = minuteOf({ sim: true }),
    next = settings.simStart && SIM_ORDERS[settings.simNext];
  if (next) {
    const [min, s, prep, real, addr, ll] = next,
      time = settings.simStart + min * minute,
      item = Object.values(STORES[s].m)[0][0];
    events.push([
      time,
      () => {
        settings.simNext++;
        const o = { id: nextId(), sim: true, status: "new", prog: 0, rider: false, createdAt: time, mode: "delivery" };
        orders.unshift({ ...o, s, addr, ll, prep, real, tip: 0, items: { [item[0]]: 2 }, total: item[2] * 2 });
      },
    ]);
  }
  for (const o of orders.filter(o => o.sim)) {
    if (o.status == "new") events.push([o.createdAt + minute, () => accept(o, o.prep)]);
    if (o.status == "preparing") events.push([o.readyAt + (o.real - o.prep) * minute, () => ready(o)]);
    if (o.status == "ready" && o.rider) events.push([Math.max(o.readyAt, o.arriveAt), () => collect(o)]);
    if (o.status == "ontheway" && o.startedAt) events.push([o.startedAt + o.rideMs, () => complete(o)]);
  }
  return events.filter(e => e[0] <= Date.now()).sort((a, b) => a[0] - b[0])[0];
}
// Chiamata ogni secondo. Restituisce true se qualcosa è cambiato.
export function tickOrders() {
  let ch = false;
  if (nextEvent()) {
    ch = true;
    mutate(() => {
      for (let e; (e = nextEvent());) at(e[0], e[1]);
    });
  }
  if (settings.auto && orders.some(o => needsRider(o) && best(o))) {
    ch = true;
    mutate(dispatchAll);
  }
  // Posizione simulata quando il GPS è spento: dipende dall'ora di partenza, quindi è uguale in ogni scheda.
  orders.forEach(o => {
    if (o.status == "ontheway" && o.startedAt && o.prog < 1 && !riderById(o.rider)?.live) {
      o.prog = rideDone(o);
      ch = true;
    }
  });
  return ch;
}
