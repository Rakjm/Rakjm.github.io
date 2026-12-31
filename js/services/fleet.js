// Rider in servizio, posizione GPS e impostazioni della centrale operativa.
import { FLEET, SETTINGS } from "../data/demo.js";
import { mutate, share } from "./sync.js";

export const fleet = structuredClone(FLEET);
export const settings = { ...SETTINGS };
share(
  "fleet",
  () => fleet,
  v => fleet.splice(0, fleet.length, ...v),
);
share(
  "settings",
  () => settings,
  v => Object.assign(settings, v),
);
export const riderById = id => fleet.find(r => r.id == id);
export const riderName = o => riderById(o.rider)?.name || "";
export const updateRider = (id, values) => mutate(() => Object.assign(riderById(id) || {}, values));
// Un rider appena registrato entra nella flotta come jolly.
export function ensureRider(u) {
  if (u.e == "rider@demo.nl") return fleet[0].id;
  if (!riderById(u.e))
    mutate(() => fleet.push({ ...structuredClone(FLEET[3]), id: u.e, name: u.n.split(" ")[0], online: false }));
  return u.e;
}

let watchId = null,
  tracked = null;
export function stopTracking() {
  if (watchId === null) return;
  navigator.geolocation.clearWatch(watchId);
  watchId = null;
  updateRider(tracked, { live: false });
}
export function startTracking(id, onMove, onError) {
  stopTracking();
  tracked = id;
  watchId = navigator.geolocation.watchPosition(
    p => {
      updateRider(id, { ll: [p.coords.latitude, p.coords.longitude], live: true });
      onMove();
    },
    er => {
      stopTracking();
      onError(er);
    },
    { enableHighAccuracy: true, maximumAge: 2000, timeout: 15000 },
  );
}
// Dopo un ricaricamento il GPS non è più attivo, anche se era salvato come tale.
export function dropStaleGps(id) {
  if (watchId === null && riderById(id)?.live) updateRider(id, { live: false });
}
// Se il rider chiude la pagina, il cliente non deve restare fermo sull'ultima posizione.
addEventListener("pagehide", stopTracking);
