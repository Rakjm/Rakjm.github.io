// Posizione del rider.
export const RIDER = { name: "Daan", online: false, ll: null };

let watchId = null;
export function stopTracking() {
  navigator.geolocation.clearWatch(watchId);
  RIDER.live = false;
}
export function startTracking(onMove, onError) {
  watchId = navigator.geolocation.watchPosition(
    p => {
      RIDER.ll = [p.coords.latitude, p.coords.longitude];
      RIDER.live = true;
      onMove();
    },
    er => {
      stopTracking();
      onError(er);
    },
    { enableHighAccuracy: true, maximumAge: 2000, timeout: 15000 },
  );
}
