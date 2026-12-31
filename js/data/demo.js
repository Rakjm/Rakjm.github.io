// Dati finti: da togliere quando arrivano i partner veri.
const GEVEL_MENU = {
  Snacks: [
    ["Bitterballen (8)", "Crispy beef ragout, served with mustard.", 8.5],
    ["Haring broodje", "Dutch new herring, onion and pickle on a soft bun.", 6.5],
    ["Kaassoufflé", "Fried cheese pastry with chilli jam.", 5.5],
  ],
  Mains: [
    ["Boerenkool stamppot", "Mash with kale, smoked sausage and gravy.", 15.5],
    ["Nasi goreng speciaal", "Fried rice, chicken satay, fried egg and atjar.", 14.5],
    ["Kipsaté met pindasaus", "Four skewers, peanut sauce, rice and cucumber.", 13.5],
    ["Vegetarische rijsttafel", "Seven small dishes with rice, for one.", 17.5],
  ],
  "Dessert & drinks": [
    ["Stroopwafel met ijs", "Warm stroopwafel, vanilla ice cream, caramel.", 6.5],
    ["Radler 0.33 l", "Beer with lemon, light and fresh.", 4.5],
    ["Verse muntthee", "Fresh mint tea.", 3.5],
  ],
};
const plainMenu = a => a.map(([n, p]) => [n, "", p]);

export const STORES = [
  {
    n: "Café De Gevel",
    c: "Restaurants",
    e: "🍲",
    g: "#B4412F",
    eta: "30–40",
    fee: 2.5,
    min: 15,
    free: 35,
    r: "4.7",
    tag: "Dutch and Indonesian classics, Jordaan, Amsterdam",
    m: GEVEL_MENU,
  },
  {
    n: "McDonald's",
    c: "Fast food",
    e: "🍔",
    g: "#D9480F",
    eta: "20–30",
    fee: 1.99,
    min: 10,
    free: 25,
    r: "4.5",
    tag: "Burgers, fries and shakes",
    m: {
      Burgers: plainMenu([
        ["Classic Burger", 6.5],
        ["Cheeseburger", 7],
        ["Double Beef", 9.5],
        ["Crispy Chicken", 8],
      ]),
      "Sides & drinks": plainMenu([
        ["Fries", 3.5],
        ["Nuggets (6)", 5.5],
        ["Cola 0.5 l", 3],
        ["Milkshake", 4.5],
      ]),
    },
  },
  {
    n: "Pizzeria Napoli",
    c: "Restaurants",
    e: "🍕",
    g: "#9A3412",
    eta: "25–35",
    fee: 2.5,
    min: 15,
    free: 40,
    r: "4.8",
    tag: "Wood-fired pizza and more",
    m: {
      Pizza: plainMenu([
        ["Margherita", 10.5],
        ["Salame", 12.5],
        ["Quattro Formaggi", 13],
        ["Diavola", 12.5],
      ]),
      "Desserts & drinks": plainMenu([
        ["Tiramisù", 5.5],
        ["Mineral water", 2.5],
        ["Birra 0.33 l", 4.5],
      ]),
    },
  },
  {
    n: "Albert Heijn",
    c: "Groceries",
    e: "🛒",
    g: "#0F766E",
    eta: "15–25",
    fee: 1.99,
    min: 10,
    free: 30,
    r: "4.4",
    tag: "Groceries delivered in minutes",
    m: {
      Fresh: plainMenu([
        ["Bananen 1 kg", 1.99],
        ["Halfvolle melk 1 L", 1.29],
        ["Eieren (10)", 2.79],
        ["Jonge kaas plakken", 2.49],
      ]),
      Pantry: plainMenu([
        ["Volkoren brood", 2.15],
        ["Pasta 500 g", 1.19],
        ["Koffie 500 g", 5.99],
        ["Stroopwafels", 2.29],
      ]),
    },
  },
];
[
  [52.3745, 4.8836],
  [52.3629, 4.8845],
  [52.3676, 4.9041],
  [52.373, 4.8932],
].forEach((l, i) => (STORES[i].ll = l));
export const EMOJI = {
  "Bitterballen (8)": "🧆",
  "Haring broodje": "🐟",
  Kaassoufflé: "🧀",
  "Boerenkool stamppot": "🥬",
  "Nasi goreng speciaal": "🍛",
  "Kipsaté met pindasaus": "🍢",
  "Vegetarische rijsttafel": "🥗",
  "Stroopwafel met ijs": "🍦",
  "Radler 0.33 l": "🍺",
  "Verse muntthee": "🍵",
  "Classic Burger": "🍔",
  Cheeseburger: "🍔",
  "Double Beef": "🍔",
  "Crispy Chicken": "🍗",
  Fries: "🍟",
  "Nuggets (6)": "🍗",
  "Cola 0.5 l": "🥤",
  Milkshake: "🥤",
  Margherita: "🍕",
  Salame: "🍕",
  "Quattro Formaggi": "🍕",
  Diavola: "🌶️",
  Tiramisù: "🍰",
  "Mineral water": "💧",
  "Birra 0.33 l": "🍺",
  "Bananen 1 kg": "🍌",
  "Halfvolle melk 1 L": "🥛",
  "Eieren (10)": "🥚",
  "Jonge kaas plakken": "🧀",
  "Volkoren brood": "🍞",
  "Pasta 500 g": "🍝",
  "Koffie 500 g": "☕",
  Stroopwafels: "🍪",
};

const BURGER = [
  ["No onion", 0],
  ["No pickles", 0],
  ["Extra cheese", 1],
  ["Bacon", 1.5],
];
const PIZZA = [
  ["Extra mozzarella", 1.5],
  ["Extra spicy", 0],
  ["Gluten-free base", 2],
];
// Opzioni per piatto: [testo inglese, sovrapprezzo]
export const OPTIONS = {
  "Haring broodje": [
    ["No onion", 0],
    ["No pickles", 0],
  ],
  "Boerenkool stamppot": [
    ["Vegetarian sausage", 0],
    ["Extra gravy", 1],
  ],
  "Nasi goreng speciaal": [
    ["No onion", 0],
    ["Extra spicy", 0],
    ["Extra satay", 2.5],
  ],
  "Kipsaté met pindasaus": [
    ["Extra spicy", 0],
    ["Extra peanut sauce", 1],
  ],
  "Classic Burger": BURGER,
  Cheeseburger: BURGER,
  "Double Beef": BURGER,
  "Crispy Chicken": BURGER,
  Margherita: PIZZA,
  Salame: PIZZA,
  "Quattro Formaggi": PIZZA,
  Diavola: PIZZA,
};

export const INVITES = { "CAFE-2026": ["restaurant", 0], "PIZZA-2026": ["restaurant", 2], "RIDER-2026": ["rider"] };
export const DEMO_USERS = [
  ["Demo customer", "cliente@demo.nl", "customer"],
  ["Café De Gevel", "ristorante@demo.nl", "restaurant", 0],
  ["Daan", "rider@demo.nl", "rider"],
  ["Yalla", "manager@demo.nl", "manager"],
];
export const DEMO_PASSWORD = "demo1234";
export const DEMO_ORDERS = [
  {
    id: 1041,
    items: { "Bitterballen (8)": 2, "Radler 0.33 l": 2 },
    total: 26,
    addr: "Egelantiersgracht 40",
    status: "preparing",
    s: 0,
    ll: [52.3772, 4.883],
    prog: 0,
    rider: false,
    tip: 1,
    mode: "pickup",
  },
  {
    id: 1042,
    items: { "Nasi goreng speciaal": 1, Kaassoufflé: 1 },
    total: 20,
    addr: "Westerstraat 18",
    status: "new",
    s: 0,
    ll: [52.3795, 4.8902],
    prog: 0,
    rider: false,
    tip: 0,
    mode: "delivery",
  },
];
export const DEMO_HISTORY = [
  {
    s: 1,
    items: { "Classic Burger": 2, Fries: 1 },
    total: 19.99,
    ts: new Date(2026, 11, 12),
    pm: "iDEAL",
    u: "cliente@demo.nl",
  },
];
// Numeri di partenza del pannello ristorante, solo per la presentazione.
export const DEMO_STATS = { orders: 12, revenue: 312 };

// Flotta di partenza. Le zone sono indicative: l'assegnazione guarda la posizione, non la zona.
export const FLEET = [
  { id: "daan", name: "Daan", zone: "Centrum", ll: [52.3738, 4.886] },
  { id: "sara", name: "Sara", zone: "De Pijp", ll: [52.3556, 4.8925] },
  { id: "milan", name: "Milan", zone: "Zuid", ll: [52.3505, 4.8785] },
  { id: "noor", name: "Noor", zone: "Floater", ll: [52.3645, 4.899] },
  { id: "luca", name: "Luca", zone: "Floater", ll: [52.3632, 4.8812] },
].map(r => ({ ...r, online: false, live: false }));

// Impostazioni della centrale. I costi sono ipotesi modificabili dal pannello:
// wage = minimo legale olandese dai 21 anni dal 1° gennaio 2027; load = oneri del datore di lavoro, stima da verificare.
export const SETTINGS = {
  auto: true,
  max: 2,
  simStart: 0,
  simNext: 0,
  rev: 4.5,
  wage: 15.29,
  load: 35,
  rate: 3,
  other: 0.7,
};

// Serata simulata: [minuto di arrivo, locale, minuti dichiarati, minuti reali, indirizzo, posizione].
export const SIM_ORDERS = [
  [0, 0, 10, 10, "Prinsengracht 263", [52.3752, 4.884]],
  [1, 1, 8, 9, "Ceintuurbaan 120", [52.3545, 4.8885]],
  [2, 2, 12, 12, "Sarphatistraat 40", [52.3617, 4.9045]],
  [3, 1, 9, 8, "Frans Halsstraat 26", [52.3565, 4.8895]],
  [5, 3, 5, 5, "Nieuwmarkt 4", [52.3723, 4.9003]],
  [6, 2, 12, 21, "Plantage Middenlaan 14", [52.3666, 4.9125]],
  [8, 0, 12, 12, "Rozengracht 88", [52.3727, 4.8785]],
  [9, 1, 10, 10, "Cornelis Schuytstraat 30", [52.3535, 4.8735]],
  [11, 1, 9, 10, "Van Baerlestraat 55", [52.3572, 4.8795]],
  [13, 2, 10, 10, "Weesperstraat 61", [52.3643, 4.9075]],
  [14, 0, 10, 10, "Haarlemmerdijk 70", [52.3822, 4.8885]],
  [16, 1, 8, 8, "Gerard Doustraat 90", [52.3565, 4.8925]],
];
