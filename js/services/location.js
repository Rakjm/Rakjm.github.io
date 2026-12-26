// Posizione del rider.
import { mutate, share } from "./sync.js";

export const RIDER = { name: "Daan", online: false, ll: null, live: false };
share(
  "rider",
  () => RIDER,
  v => Object.assign(RIDER, v),
);
export const updateRider = values => mutate(() => Object.assign(RIDER, values));

let watchId = null;
export function stopTracking() {
  if (watchId !== null) navigator.geolocation.clearWatch(watchId);
  watchId = null;
  updateRider({ live: false });
}
export function startTracking(onMove, onError) {
  watchId = navigator.geolocation.watchPosition(
    p => {
      updateRider({ ll: [p.coords.latitude, p.coords.longitude], live: true });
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
export function dropStaleGps() {
  if (watchId === null && RIDER.live) updateRider({ live: false });
}
// Se il rider chiude la pagina, il cliente non deve restare fermo sull'ultima posizione.
addEventListener("pagehide", () => {
  if (watchId !== null) stopTracking();
});
