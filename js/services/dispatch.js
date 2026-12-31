// Motore di assegnazione: calcola quale rider può consegnare prima un ordine e quando deve partire.
// Tutti i tempi sono in minuti da adesso. Non modifica nulla: lo fa orders.js.
import { distanceKm, nearby, position, storeLatLng } from "../geo.js";
import { fleet, settings } from "./fleet.js";

const KMH = 18, // media in bici
  DETOUR = 1.3, // le strade non sono in linea retta
  HANDOVER = 2, // minuti per consegnare alla porta
  NEAR_KM = 0.8, // distanza massima tra due ristoranti dello stesso viaggio
  BATCH_BONUS = 4; // quanto si preferisce un viaggio già in corso, a parità di velocità
export const MAX_DELAY = 5; // ritardo massimo che il secondo ordine può causare al primo
export const SIM_MINUTE = 1500; // nella simulazione un minuto dura un secondo e mezzo

// Durante la simulazione l'orologio viene spostato sull'ora di ogni evento.
let fixed = null;
export const clock = () => fixed ?? Date.now();
export const at = (time, run) => {
  fixed = time;
  try {
    return run();
  } finally {
    fixed = null;
  }
};
export const minuteOf = o => (o.sim ? SIM_MINUTE : 60000);
export const minutesTo = (time, o) => (time - clock()) / minuteOf(o);
export const inMinutes = (m, o) => clock() + m * minuteOf(o);
export const travel = (a, b) => ((distanceKm(a, b) * DETOUR) / KMH) * 60;
export const rideTime = (from, o) => travel(from, o.ll) + HANDOVER;

const readyIn = o => (o.status == "ready" ? 0 : Math.max(0, minutesTo(o.readyAt || clock(), o)));

function plan(o, r, jobs) {
  const store = storeLatLng(o),
    from = nearby(position(r), store);
  if (!jobs.length) {
    const to = travel(from, store),
      pickup = Math.max(to, readyIn(o)),
      ride = rideTime(store, o);
    return { r, from, to, leave: pickup - to, done: pickup + ride, mins: to + ride, seq: 1 };
  }
  const j = jobs[0],
    first = storeLatLng(j);
  // Gli ordini simulati avanzano da soli: non si mescolano con quelli fatti a mano.
  if (!j.sim != !o.sim) return null;
  if (jobs.length >= settings.max || j.status == "ontheway" || distanceKm(first, store) > NEAR_KM) return null;
  const toFirst = travel(from, first),
    firstPickup = Math.max(toFirst, readyIn(j)),
    alone = firstPickup + rideTime(first, j),
    arrive = firstPickup + travel(first, store),
    pickup = Math.max(arrive, readyIn(o));
  const jThenO = pickup + rideTime(store, j),
    oThenJ = pickup + rideTime(store, o);
  const routes = [
    { other: jThenO, done: jThenO + rideTime(j.ll, o), seq: j.seq + 1 },
    { other: oThenJ + rideTime(o.ll, j), done: oThenJ, seq: j.seq - 1 },
  ]
    .filter(x => x.other - alone <= MAX_DELAY)
    .sort((a, b) => a.done - b.done);
  if (!routes.length) return null;
  const x = routes[0];
  return {
    r,
    from,
    to: arrive,
    leave: 0,
    ...x,
    mins: Math.max(HANDOVER, Math.max(x.done, x.other) - alone),
    batch: j.id,
    delay: Math.max(0, x.other - alone),
  };
}

// Tutti i rider in turno, dal più adatto al meno adatto. Chi non può prendere l'ordine è in fondo, senza piano.
export function rank(o, orders) {
  const active = r =>
    orders
      .filter(x => x.id != o.id && x.rider == r.id && !["delivered", "rejected"].includes(x.status))
      .sort((a, b) => a.seq - b.seq);
  const score = p => p.done - (p.batch ? BATCH_BONUS : 0);
  return fleet
    .filter(r => r.online)
    .map(r => plan(o, r, active(r)) || { r, busy: true })
    .sort((a, b) => !!a.busy - !!b.busy || (a.busy ? 0 : score(a) - score(b)));
}
