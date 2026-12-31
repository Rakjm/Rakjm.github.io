import { STORES } from "./data/demo.js";
import { T } from "./i18n.js";
import { clock } from "./services/dispatch.js";
import { riderById } from "./services/fleet.js";
import { jobsOf } from "./services/orders.js";
import { state } from "./state.js";
import { esc } from "./ui.js";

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
  // from: la corsa parte dal cliente precedente, non dal ristorante.
  const a = o.from || storeLatLng(o),
    c = o.ll;
  return [a, [a[0], c[1]], c];
}

function totKm(o) {
  const P = pathOf(o);
  return distanceKm(P[0], P[1]) + distanceKm(P[1], P[2]);
}

const isLive = o => riderById(o.rider)?.live;
export function etaMin(o) {
  return Math.max(1, Math.round(((isLive(o) ? distanceKm(riderPos(o), o.ll) : totKm(o) * (1 - o.prog)) / 18) * 60));
}
export const rideDone = o => Math.min(1, (clock() - o.startedAt) / o.rideMs);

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

// Dove si trova un rider: GPS, oppure posizione calcolata dalle sue corse.
export function position(r) {
  if (r.live) return r.ll;
  const jobs = jobsOf(r.id),
    leg = jobs.find(o => o.status == "ontheway" && o.startedAt);
  if (leg) return along(leg, rideDone(leg));
  const o = jobs.filter(o => o.sim && o.status != "ontheway").sort((a, b) => a.arriveAt - b.arriveAt)[0];
  if (!o) return r.ll;
  const k = Math.min(1, Math.max(0, (clock() - o.leaveAt) / Math.max(1, o.arriveAt - o.leaveAt))),
    c = storeLatLng(o);
  return [0, 1].map(i => o.start[i] + (c[i] - o.start[i]) * k);
}
export function riderPos(o) {
  const r = riderById(o.rider);
  if (!r || o.status == "delivered") return o.ll;
  const p = position(r),
    c = storeLatLng(o);
  return r.live ? p : nearby(p, c);
}
// Ordine di prova fatto lontano da Amsterdam: il rider simulato parte vicino al ristorante.
export const nearby = (p, store) => (distanceKm(p, store) < 15 ? p : [store[0] + 0.006, store[1] - 0.009]);

// Sfondo illustrato: isolati, un parco e i canali. Non corrisponde a strade reali.
const CITY = (() => {
  let blocks = "";
  for (let x = 0; x < 7; x++)
    for (let y = 0; y < 5; y++)
      blocks += `<rect x="${x * 52 - 6}" y="${y * 48 - 4}" width="44" height="40" rx="7" class="${(x * 3 + y) % 11 == 4 ? "park" : "block"}"/>`;
  return `${blocks}<path d="M-10 62Q90 22 170 82T350 52M-10 172Q110 122 200 177T350 142" class="canal"/>`;
})();

// Riquadro che contiene tutti i punti. Restituisce la funzione da coordinate a pixel.
const W = 340,
  H = 230;
function projection(pts, pad = 34) {
  const k = Math.cos((pts[0][0] * Math.PI) / 180),
    lo = pts.map(p => p[1]),
    la = pts.map(p => p[0]),
    x0 = Math.min(...lo),
    x1 = Math.max(...lo),
    y0 = Math.min(...la),
    y1 = Math.max(...la),
    s = Math.min((W - 2 * pad) / Math.max((x1 - x0) * k, 0.004), (H - 2 * pad) / Math.max(y1 - y0, 0.004));
  return p => [+(W / 2 + (p[1] - (x0 + x1) / 2) * k * s).toFixed(1), +(H / 2 - (p[0] - (y0 + y1) / 2) * s).toFixed(1)];
}
const pin = (q, e, bg, r = 17, size = 17) =>
  `<circle cx="${q[0]}" cy="${q[1]}" r="${r}" fill="${bg}" stroke="#fff" stroke-width="3" class="mk"/><text x="${q[0]}" y="${q[1] + size * 0.35}" font-size="${size}" font-weight="800" fill="#17130F" text-anchor="middle">${e}</text>`;
const route = (points, w) =>
  ["#17130F", "#FFD23F"]
    .map(
      (c, i) =>
        `<polyline points="${points.map(q => q.join(",")).join(" ")}" fill="none" stroke="${c}" stroke-width="${i ? w * 0.43 : w}" stroke-linecap="round" stroke-linejoin="round"/>`,
    )
    .join("");
const svg = body => `<svg class="map" viewBox="0 0 ${W} ${H}" role="img" aria-label="${T("Map")}">${CITY}${body}</svg>`;

export function mapSVG(o) {
  const r = o.rider && o.ack ? riderPos(o) : null,
    P = pathOf(o),
    px = projection([storeLatLng(o), ...P, ...(r ? [r] : [])]);
  return svg(
    route(P.map(px), 7) +
      pin(px(storeLatLng(o)), STORES[o.s].e, "#fff") +
      pin(px(o.ll), "🏠", "#FF9DBB") +
      (r ? pin(px(r), "🛵", "#FFD23F") : ""),
  );
}
// Mappa della centrale: locali, clienti in attesa e rider con l'iniziale del nome.
export function fleetMapSVG(riders, open) {
  const spots = riders.map(r => [r, position(r)]).filter(([, p]) => distanceKm(p, STORES[0].ll) < 15),
    near = open.filter(o => distanceKm(o.ll, STORES[0].ll) < 15),
    px = projection([...STORES.map(s => s.ll), ...near.map(o => o.ll), ...spots.map(x => x[1])], 22);
  return svg(
    near.map(o => (o.status == "ontheway" && o.startedAt ? route(pathOf(o).map(px), 5) : "")).join("") +
      STORES.map(s => pin(px(s.ll), s.e, "#fff", 12, 12)).join("") +
      near.map(o => pin(px(o.ll), "", "#FF9DBB", 6)).join("") +
      spots.map(([r, p]) => pin(px(p), esc(r.name[0]), r.online ? "#FFD23F" : "#cfc8bb", 12, 13)).join(""),
  );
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
