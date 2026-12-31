const test = require("node:test");
const assert = require("node:assert/strict");
const math = require("../lib/cake-math");
const { defaultDesigner, sanitizeDesigner } = require("../lib/designer");

const config = () => sanitizeDesigner({ ...defaultDesigner(), pricingMode: "simple" });

const base = {
  shape: "round",
  size: 8,
  tiers: 2,
  flavour: "Chocolate",
  filling: "Chocolate Ganache",
  frosting: "Buttercream",
  colourHex: "#f2c4c8",
  toppings: ["drip", "sprinkles"],
  message: "Happy Birthday!",
  msgPlace: "Side",
  msgTier: 1,
  msgFont: "Script",
  msgColourHex: "#3a1f12",
  occasion: "Birthday",
  portionStyle: "party",
  date: "",
};

test("round cake volume uses radius, height and tier count", () => {
  const one = math.cakeVolume({ shape: "round", size: 8, tiers: 1 }, config());
  assert.equal(Math.round(one), Math.round(Math.PI * 16 * 4));
  const two = math.cakeVolume(base, config());
  assert.ok(two > one);
});

test("square and heart cakes have different volumes from a round cake", () => {
  const round = math.cakeVolume({ ...base, shape: "round", tiers: 1 }, config());
  const square = math.cakeVolume({ ...base, shape: "square", tiers: 1 }, config());
  const heart = math.cakeVolume({ ...base, shape: "heart", tiers: 1 }, config());
  assert.ok(square > round);
  assert.ok(heart < square);
});

test("party servings are smaller than wedding servings for the same cake", () => {
  const party = math.cakeServings({ ...base, portionStyle: "party", occasion: "Birthday" }, config());
  const wedding = math.cakeServings({ ...base, portionStyle: "wedding", occasion: "Wedding" }, config());
  assert.ok(party >= 20 && party <= 40);
  assert.ok(wedding > party);
});

test("guest planner recommends a cake that feeds everyone and lists alternatives", () => {
  const plan = math.planForGuests(30, base, config());
  assert.ok(plan.best);
  assert.ok(plan.best.servings >= 30);
  assert.ok(plan.alternatives.length >= 1);
});

test("budget mode stays under the budget and reports tradeoffs", () => {
  const rich = { ...base, size: 12, tiers: 3, toppings: ["strawberries", "macarons", "flowers", "gold"] };
  const result = math.budgetDesign(25000, rich, config());
  assert.ok(result.best);
  assert.ok(result.best.price <= 25000);
  assert.ok(result.tradeoffs.length >= 1);
});

test("simple pricing still uses tier prices", () => {
  const price = math.cakeEstimate({ ...base, toppings: [], message: "", date: "" }, config());
  assert.equal(price, 32500);
});

test("cost pricing grows with cake volume and margin", () => {
  const costConfig = sanitizeDesigner({ ...defaultDesigner(), pricingMode: "cost" });
  const small = math.cakeEstimate({ ...base, size: 6, tiers: 1, toppings: [], message: "" }, costConfig);
  const large = math.cakeEstimate({ ...base, size: 12, tiers: 1, toppings: [], message: "" }, costConfig);
  assert.ok(large > small);
  const rows = math.cakeBreakdown({ ...base, size: 8, tiers: 1 }, costConfig);
  assert.ok(rows.some((row) => row[0] === "Kitchen margin"));
});

test("contrast ratio is high for dark writing on pale frosting", () => {
  assert.ok(math.contrastRatio("#f6ead6", "#3a1f12") > 4);
  assert.ok(math.contrastRatio("#5a341f", "#3a1f12") < 2.4);
});

test("long messages are flagged and given a smaller fit scale", () => {
  const fit = math.messageFit({ ...base, size: 6, tiers: 1, message: "Happy Birthday Wonderful Adaeze", msgPlace: "Top" }, config());
  assert.equal(fit.fits, false);
  assert.ok(fit.scale < 1);
});

test("design checks warn about weak contrast and heavy toppings", () => {
  const result = math.designChecks({
    ...base,
    colourHex: "#5a341f",
    msgColourHex: "#3a1f12",
    toppings: ["strawberries", "macarons", "flowers", "topper-star"],
  }, config());
  assert.ok(result.checks.some((c) => c.id === "contrast"));
  assert.ok(result.checks.some((c) => c.id === "heavy"));
});

test("lead time grows with tiers and fondant, and a too-soon date is rejected", () => {
  const now = new Date("2026-12-31T09:00:00");
  const simple = math.noticeDays({ ...base, tiers: 1, toppings: [], frosting: "Buttercream", occasion: "Birthday" }, config());
  const fancy = math.noticeDays({ ...base, tiers: 3, toppings: ["flowers", "gold", "candles"], frosting: "Fondant", occasion: "Wedding" }, config());
  assert.ok(fancy > simple);
  const check = math.dateCheck({ ...base, date: "2027-01-01" }, config(), now);
  assert.equal(check.ok, false);
  assert.ok(check.earliest > "2027-01-01");
});

test("bake estimate scales with volume", () => {
  const small = math.bakeEstimate({ ...base, size: 6, tiers: 1 }, config());
  const large = math.bakeEstimate({ ...base, size: 12, tiers: 2 }, config());
  assert.ok(large.flourG > small.flourG);
  assert.ok(large.eggs >= small.eggs);
});

test("sanitize keeps cost settings and pricing mode", () => {
  const saved = sanitizeDesigner({ pricingMode: "cost", cost: { marginPercent: 25, labourPerTier: 2200 }, leadTime: { minNoticeDays: 4 } });
  assert.equal(saved.pricingMode, "cost");
  assert.equal(saved.cost.marginPercent, 25);
  assert.equal(saved.cost.labourPerTier, 2200);
  assert.equal(saved.leadTime.minNoticeDays, 4);
});
