"use strict";

function defaultDesigner() {
  return {
    shapes: [
      { id: "round", name: "Round", price: 0 },
      { id: "square", name: "Square", price: 1500 },
      { id: "heart", name: "Heart", price: 2500 },
    ],
    sizes: [
      { inches: 6, price: 12000, servings: 14 },
      { inches: 8, price: 18000, servings: 24 },
      { inches: 10, price: 26000, servings: 38 },
      { inches: 12, price: 35000, servings: 56 },
    ],
    tierPrices: { 4: 7000, 6: 12000, 8: 18000, 10: 26000, 12: 35000 },
    maxTiers: 3,
    flavours: [
      { name: "Chocolate", price: 0 },
      { name: "Vanilla", price: 0 },
      { name: "Red Velvet", price: 2000 },
      { name: "Strawberry", price: 1500 },
      { name: "Lemon", price: 1500 },
      { name: "Coconut", price: 1500 },
      { name: "Marble", price: 1000 },
    ],
    fillings: [
      { name: "None", price: 0 },
      { name: "Buttercream", price: 1000 },
      { name: "Chocolate Ganache", price: 2500 },
      { name: "Strawberry Jam", price: 1500 },
      { name: "Cream Cheese", price: 2000 },
      { name: "Caramel", price: 2000 },
    ],
    frostings: [
      { name: "Buttercream", price: 0 },
      { name: "Whipped Cream", price: 0 },
      { name: "Fondant", price: 5000 },
      { name: "Ganache", price: 3000 },
      { name: "Naked", price: -1000 },
    ],
    colours: [
      { name: "Cream", hex: "#f6ead6" },
      { name: "Chocolate", hex: "#5a341f" },
      { name: "Blush Pink", hex: "#f2c4c8" },
      { name: "Gold", hex: "#d9ad5b" },
      { name: "White", hex: "#ffffff" },
      { name: "Lavender", hex: "#cdbbe6" },
      { name: "Sky Blue", hex: "#bcd8ef" },
      { name: "Mint", hex: "#bfe3cf" },
      { name: "Red", hex: "#b8283a" },
    ],
    toppings: [
      { id: "strawberries", name: "Strawberries", price: 2500 },
      { id: "blueberries", name: "Blueberries", price: 2000 },
      { id: "sprinkles", name: "Sprinkles", price: 800 },
      { id: "gold", name: "Gold Leaf", price: 4000 },
      { id: "drip", name: "Chocolate Drip", price: 2000 },
      { id: "macarons", name: "Macarons", price: 4500 },
      { id: "flowers", name: "Flowers", price: 3500 },
      { id: "candles", name: "Candles", price: 500 },
      { id: "topper-star", name: "Gold Star Topper", price: 1500 },
      { id: "topper-heart", name: "Heart Topper", price: 1500 },
    ],
    textColours: [
      { name: "Chocolate", hex: "#3a1f12" },
      { name: "White", hex: "#ffffff" },
      { name: "Gold", hex: "#d4a24c" },
      { name: "Red", hex: "#b8283a" },
      { name: "Pink", hex: "#e88ba0" },
    ],
    messagePrice: 500,
    rushFee: 3000,
    roundTo: 500,
    pricingMode: "simple",
    tierHeightIn: 4,
    portions: { party: 8, wedding: 4 },
    leadTime: { minNoticeDays: 3, extraDaysPerTier: 1, extraDaysIfDecor: 1, extraDaysFondant: 2 },
    cost: {
      defaultFlavourPerCubicInch: 55,
      defaultFrostingPerSqInch: 18,
      flavourPerCubicInch: { Chocolate: 58, Vanilla: 52, "Red Velvet": 64, Strawberry: 60, Lemon: 58, Coconut: 60, Marble: 56 },
      fillingPerCubicInch: { None: 0, Buttercream: 4, "Chocolate Ganache": 8, "Strawberry Jam": 6, "Cream Cheese": 7, Caramel: 7 },
      frostingPerSqInch: { Buttercream: 16, "Whipped Cream": 14, Fondant: 28, Ganache: 24, Naked: 8 },
      labourPerTier: 1800,
      marginPercent: 30,
    },
  };
}

function money(value, fallback = 0) {
  const n = Number(value);
  if (!Number.isFinite(n)) return fallback;
  return Math.round(n);
}

function cleanName(value, fallback) {
  const name = String(value || "").trim().slice(0, 40);
  return name || fallback;
}

function cleanHex(value, fallback) {
  const hex = String(value || "").trim();
  return /^#[0-9a-fA-F]{6}$/.test(hex) ? hex.toLowerCase() : fallback;
}

function sanitizeList(list, mapItem, fallback) {
  if (!Array.isArray(list) || !list.length) return fallback;
  return list.slice(0, 24).map(mapItem).filter(Boolean);
}

function sanitizeDesigner(raw) {
  const base = defaultDesigner();
  const src = raw && typeof raw === "object" ? raw : {};
  const tierPrices = { ...base.tierPrices };
  if (src.tierPrices && typeof src.tierPrices === "object") {
    for (const key of Object.keys(tierPrices)) {
      if (src.tierPrices[key] != null) tierPrices[key] = Math.max(0, money(src.tierPrices[key], tierPrices[key]));
    }
  }
  return {
    shapes: sanitizeList(src.shapes, (item, i) => ({
      id: cleanName(item.id, base.shapes[i] ? base.shapes[i].id : `shape-${i}`).toLowerCase().replace(/[^a-z0-9-]+/g, "-"),
      name: cleanName(item.name, "Shape"),
      price: money(item.price, 0),
    }), base.shapes),
    sizes: sanitizeList(src.sizes, (item) => {
      const inches = Math.max(4, Math.min(16, money(item.inches, 8)));
      return { inches, price: Math.max(0, money(item.price, 0)), servings: Math.max(1, money(item.servings, 12)) };
    }, base.sizes),
    tierPrices,
    maxTiers: Math.max(1, Math.min(3, money(src.maxTiers, 3))),
    flavours: sanitizeList(src.flavours, (item) => ({ name: cleanName(item.name, "Flavour"), price: money(item.price, 0) }), base.flavours),
    fillings: sanitizeList(src.fillings, (item) => ({ name: cleanName(item.name, "Filling"), price: money(item.price, 0) }), base.fillings),
    frostings: sanitizeList(src.frostings, (item) => ({ name: cleanName(item.name, "Frosting"), price: money(item.price, 0) }), base.frostings),
    colours: sanitizeList(src.colours, (item) => ({ name: cleanName(item.name, "Colour"), hex: cleanHex(item.hex, "#f6ead6") }), base.colours),
    toppings: sanitizeList(src.toppings, (item, i) => ({
      id: cleanName(item.id, `topping-${i}`).toLowerCase().replace(/[^a-z0-9-]+/g, "-"),
      name: cleanName(item.name, "Topping"),
      price: money(item.price, 0),
    }), base.toppings),
    textColours: sanitizeList(src.textColours, (item) => ({ name: cleanName(item.name, "Colour"), hex: cleanHex(item.hex, "#3a1f12") }), base.textColours),
    messagePrice: Math.max(0, money(src.messagePrice, base.messagePrice)),
    rushFee: Math.max(0, money(src.rushFee, base.rushFee)),
    roundTo: Math.max(1, money(src.roundTo, base.roundTo)),
    pricingMode: src.pricingMode === "cost" ? "cost" : "simple",
    tierHeightIn: Math.max(2, Math.min(8, money(src.tierHeightIn, base.tierHeightIn))),
    portions: {
      party: Math.max(1, money(src.portions && src.portions.party, base.portions.party)),
      wedding: Math.max(1, money(src.portions && src.portions.wedding, base.portions.wedding)),
    },
    leadTime: {
      minNoticeDays: Math.max(1, money(src.leadTime && src.leadTime.minNoticeDays, base.leadTime.minNoticeDays)),
      extraDaysPerTier: Math.max(0, money(src.leadTime && src.leadTime.extraDaysPerTier, base.leadTime.extraDaysPerTier)),
      extraDaysIfDecor: Math.max(0, money(src.leadTime && src.leadTime.extraDaysIfDecor, base.leadTime.extraDaysIfDecor)),
      extraDaysFondant: Math.max(0, money(src.leadTime && src.leadTime.extraDaysFondant, base.leadTime.extraDaysFondant)),
    },
    cost: {
      defaultFlavourPerCubicInch: Math.max(0, money(src.cost && src.cost.defaultFlavourPerCubicInch, base.cost.defaultFlavourPerCubicInch)),
      defaultFrostingPerSqInch: Math.max(0, money(src.cost && src.cost.defaultFrostingPerSqInch, base.cost.defaultFrostingPerSqInch)),
      flavourPerCubicInch: { ...base.cost.flavourPerCubicInch, ...((src.cost && src.cost.flavourPerCubicInch) || {}) },
      fillingPerCubicInch: { ...base.cost.fillingPerCubicInch, ...((src.cost && src.cost.fillingPerCubicInch) || {}) },
      frostingPerSqInch: { ...base.cost.frostingPerSqInch, ...((src.cost && src.cost.frostingPerSqInch) || {}) },
      labourPerTier: Math.max(0, money(src.cost && src.cost.labourPerTier, base.cost.labourPerTier)),
      marginPercent: Math.max(0, Math.min(200, money(src.cost && src.cost.marginPercent, base.cost.marginPercent))),
    },
  };
}

module.exports = { defaultDesigner, sanitizeDesigner };
