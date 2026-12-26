import { geocode, gpsErr, reverseGeocode, shortAddr } from "../geo.js";
import { T } from "../i18n.js";
import { state } from "../state.js";
import { $, show, esc } from "../ui.js";

let pending = null;

let results = [];

function showMap(a) {
  const d = 0.004;
  $("#map").src =
    `https://www.openstreetmap.org/export/embed.html?bbox=${a.lon - d},${a.lat - d / 1.6},${a.lon + d},${a.lat + d / 1.6}&layer=mapnik&marker=${a.lat},${a.lon}`;
  $("#map").hidden = false;
}

function setAddr(a) {
  state.address = a;
  $("#addr").value = a.t;
  $("#addrtxt").textContent = "📍 " + a.t.split(",")[0];
}
export async function searchAddr() {
  const v = $("#aq").value.trim();
  if (!v) return;
  $("#amsg").textContent = T("Searching…");
  try {
    results = await geocode(v);
    $("#alist").innerHTML = results
      .map((x, i) => `<button class="res" data-ai="${i}">${esc(shortAddr(x))}</button>`)
      .join("");
    $("#amsg").textContent = results.length ? "" : T("No results");
  } catch (e) {
    $("#amsg").textContent = T("Search is not available right now.");
  }
}
function useGps() {
  if (!navigator.geolocation) {
    $("#amsg").textContent = T("Location is not available on this device.");
    return;
  }
  $("#amsg").textContent = T("Finding your location…");
  navigator.geolocation.getCurrentPosition(
    async p => {
      const lat = p.coords.latitude,
        lon = p.coords.longitude;
      let t = lat.toFixed(5) + ", " + lon.toFixed(5);
      try {
        t = (await reverseGeocode(lat, lon)) || t;
      } catch (e) {}
      choose({ t, lat, lon });
      $("#amsg").textContent = "";
    },
    er => {
      $("#amsg").textContent = gpsErr(er);
    },
    { enableHighAccuracy: true, timeout: 10000 },
  );
}
function choose(a) {
  pending = a;
  $("#aq").value = a.t;
  $("#alist").innerHTML = "";
  showMap(a);
}
export const addressClicks = {
  loc: () => {
    pending = null;
    $("#aq").value = "";
    $("#alist").innerHTML = "";
    $("#amsg").textContent = "";
    showMap(state.address);
    show("loc", true);
  },
  lclose: () => show("loc", false),
  "#gps": useGps,
  "#asearch": searchAddr,
  ai: t => {
    const x = results[+t.dataset.ai];
    choose({ t: shortAddr(x), lat: +x.lat, lon: +x.lon });
  },
  "#aok": () => {
    if (pending) setAddr(pending);
    show("loc", false);
  },
};
