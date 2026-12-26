// Stato condiviso. Una variabile importata è in sola lettura, quindi ciò che
// viene riassegnato da più moduli sta dentro questo oggetto.
import { STORES } from "./data/demo.js";

export const state = {
  lang: "en",
  user: null,
  role: null,
  // locale aperto dal cliente, oppure quello gestito dal ristorante
  store: STORES[0],
  menu: STORES[0].m,
  minOrder: 15,
  fee: 2.5,
  freeFrom: 35,
  mode: "delivery",
  promo: false,
  tip: 0,
  payment: "iDEAL",
  address: { t: "Prinsengracht 123, 1015 DV Amsterdam", lat: 52.3744, lon: 4.8897 },
  // ordine seguito dal cliente
  order: null,
};
// nome del piatto → quantità
export const cart = {};
export const favourites = new Set();
