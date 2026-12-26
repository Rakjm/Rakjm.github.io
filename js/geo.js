import { STORES } from "./data/demo.js";
import { T } from "./i18n.js";
import { RIDER } from "./services/location.js";
import { state } from "./state.js";

const NOMINATIM = "https://nominatim.openstreetmap.org/";

export function shortAddr(r) {
  const x = r.address || {},
    st = [x.road || x.pedestrian || x.neighbourhood, x.house_number].filter(Boolean).join(" "),
    pl = [x.postcode, x.city || x.town || x.village].filter(Boolean).join(" ");
  return [st || String(r.display_name || "").split(",")[0], pl].filter(Boolean).join(", ");
}

export function distanceKm(a, b) {
  const r = Math.PI / 180,
    dl = (b[0] - a[0]) * r,
    dn = (b[1] - a[1]) * r,
    x = Math.sin(dl / 2) ** 2 + Math.cos(a[0] * r) * Math.cos(b[0] * r) * Math.sin(dn / 2) ** 2;
  return 12742 * Math.asin(Math.sqrt(x));
}

export const storeLatLng = o => o.sl || STORES[o.s].ll;

function pathOf(o) {
  const a = storeLatLng(o),
    c = o.ll;
  return [a, [a[0], c[1]], c];
}

function totKm(o) {
  const P = pathOf(o);
  return distanceKm(P[0], P[1]) + distanceKm(P[1], P[2]);
}

export function etaMin(o) {
  return Math.max(
    1,
    Math.round(((RIDER.live && RIDER.ll ? distanceKm(RIDER.ll, o.ll) : totKm(o) * (1 - o.prog)) / 18) * 60),
  );
}

function along(o, f) {
  const P = pathOf(o),
    l1 = distanceKm(P[0], P[1]),
    l2 = distanceKm(P[1], P[2]),
    d = f * (l1 + l2 || 1);
  if (d <= l1) {
    const k = l1 ? d / l1 : 0;
    return [P[0][0] + (P[1][0] - P[0][0]) * k, P[0][1] + (P[1][1] - P[0][1]) * k];
  }
  const k = l2 ? (d - l1) / l2 : 1;
  return [P[1][0] + (P[2][0] - P[1][0]) * k, P[1][1] + (P[2][1] - P[1][1]) * k];
}

export function riderPos(o) {
  if (RIDER.live && RIDER.ll) return RIDER.ll;
  return o.status == "ontheway" || o.status == "delivered"
    ? along(o, o.prog)
    : RIDER.ll || [storeLatLng(o)[0] + 0.006, storeLatLng(o)[1] - 0.009];
}

// Sfondo illustrato: isolati, un parco e i canali. Non corrisponde a strade reali.
const CITY = (() => {
  let blocks = "";
  for (let x = 0; x < 7; x++)
    for (let y = 0; y < 5; y++)
      blocks += `<rect x="${x * 52 - 6}" y="${y * 48 - 4}" width="44" height="40" rx="7" class="${(x * 3 + y) % 11 == 4 ? "park" : "block"}"/>`;
  return `${blocks}<path d="M-10 62Q90 22 170 82T350 52M-10 172Q110 122 200 177T350 142" class="canal"/>`;
})();

export function mapSVG(o) {
  const R = STORES[o.s],
    a = storeLatLng(o),
    c = o.ll,
    r = o.rider ? riderPos(o) : null,
    pts = [a, c].concat(r ? [r] : []),
    W = 340,
    H = 230,
    pad = 34,
    k = Math.cos((a[0] * Math.PI) / 180);
  const lo = pts.map(p => p[1]),
    la = pts.map(p => p[0]),
    x0 = Math.min(...lo),
    x1 = Math.max(...lo),
    y0 = Math.min(...la),
    y1 = Math.max(...la);
  const s = Math.min((W - 2 * pad) / Math.max((x1 - x0) * k, 0.004), (H - 2 * pad) / Math.max(y1 - y0, 0.004));
  const px = p => [
      +(W / 2 + (p[1] - (x0 + x1) / 2) * k * s).toFixed(1),
      +(H / 2 - (p[0] - (y0 + y1) / 2) * s).toFixed(1),
    ],
    P = pathOf(o).map(px);
  const pin = (q, e, bg) =>
    `<circle cx="${q[0]}" cy="${q[1]}" r="17" fill="${bg}" stroke="#fff" stroke-width="3" class="mk"/><text x="${q[0]}" y="${q[1] + 6}" font-size="17" text-anchor="middle">${e}</text>`;
  return `<svg class="map" viewBox="0 0 ${W} ${H}" role="img" aria-label="Map">${CITY}<polyline points="${P.map(q => q.join(",")).join(" ")}" fill="none" stroke="#17130F" stroke-width="7" stroke-linecap="round" stroke-linejoin="round"/><polyline points="${P.map(q => q.join(",")).join(" ")}" fill="none" stroke="#FFD23F" stroke-width="3" stroke-linecap="round" stroke-linejoin="round"/>${pin(P[0], R.e, "#fff")}${pin(P[2], "🏠", "#FF9DBB")}${r ? pin(px(r), "🛵", "#FFD23F") : ""}</svg>`;
}

export function gpsErr(er) {
  return !window.isSecureContext
    ? T("GPS needs a secure page (https).")
    : er && er.code == 1
      ? T(
          "Location permission denied. Allow location for this site in the browser settings (lock icon next to the address).",
        )
      : er && er.code == 3
        ? T("Location timed out. Try again, ideally outdoors.")
        : T("Position unavailable. Turn on the phone's location (GPS) and try again.");
}
export async function geocode(text) {
  const r = await fetch(
    NOMINATIM +
      "search?format=jsonv2&addressdetails=1&limit=5&countrycodes=nl&accept-language=" +
      state.lang +
      "&q=" +
      encodeURIComponent(text),
  );
  return r.json();
}
export async function reverseGeocode(lat, lon) {
  const r = await fetch(
    `${NOMINATIM}reverse?format=jsonv2&addressdetails=1&accept-language=${state.lang}&lat=${lat}&lon=${lon}`,
  );
  return shortAddr(await r.json());
}
