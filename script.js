// WhatsApp number (international format, digits only, no +). Updated from /api/catalog.
let WHATSAPP_NUMBER = "2349068563859";
let SITE = {
  whatsapp: WHATSAPP_NUMBER,
  email: "hello@example.com",
  instagramHandle: "",
  instagramUrl: "",
  heroEyebrow: "Cakes · Snacks · Sweet Treats",
  heroTitle: "Every bite,",
  heroEmphasis: "a little indulgence.",
  heroText: "Rich chocolate cakes, golden meat pies, fluffy puff-puff and treats baked fresh to order, just for your cravings.",
};

// Designer options and prices load from /api/catalog so the owner can edit them in /admin.
let DESIGNER = {
  shapes: [{ id: "round", name: "Round", price: 0 }, { id: "square", name: "Square", price: 1500 }, { id: "heart", name: "Heart", price: 2500 }],
  sizes: [{ inches: 6, price: 12000, servings: 14 }, { inches: 8, price: 18000, servings: 24 }, { inches: 10, price: 26000, servings: 38 }, { inches: 12, price: 35000, servings: 56 }],
  tierPrices: { 4: 7000, 6: 12000, 8: 18000, 10: 26000, 12: 35000 },
  maxTiers: 3,
  flavours: [{ name: "Chocolate", price: 0 }, { name: "Vanilla", price: 0 }, { name: "Red Velvet", price: 2000 }, { name: "Strawberry", price: 1500 }, { name: "Lemon", price: 1500 }, { name: "Coconut", price: 1500 }, { name: "Marble", price: 1000 }],
  fillings: [{ name: "None", price: 0 }, { name: "Buttercream", price: 1000 }, { name: "Chocolate Ganache", price: 2500 }, { name: "Strawberry Jam", price: 1500 }, { name: "Cream Cheese", price: 2000 }, { name: "Caramel", price: 2000 }],
  frostings: [{ name: "Buttercream", price: 0 }, { name: "Whipped Cream", price: 0 }, { name: "Fondant", price: 5000 }, { name: "Ganache", price: 3000 }, { name: "Naked", price: -1000 }],
  colours: [{ name: "Cream", hex: "#f6ead6" }, { name: "Chocolate", hex: "#5a341f" }, { name: "Blush Pink", hex: "#f2c4c8" }, { name: "Gold", hex: "#d9ad5b" }, { name: "White", hex: "#ffffff" }, { name: "Lavender", hex: "#cdbbe6" }, { name: "Sky Blue", hex: "#bcd8ef" }, { name: "Mint", hex: "#bfe3cf" }, { name: "Red", hex: "#b8283a" }],
  toppings: [{ id: "strawberries", name: "Strawberries", price: 2500 }, { id: "blueberries", name: "Blueberries", price: 2000 }, { id: "sprinkles", name: "Sprinkles", price: 800 }, { id: "gold", name: "Gold Leaf", price: 4000 }, { id: "drip", name: "Chocolate Drip", price: 2000 }, { id: "macarons", name: "Macarons", price: 4500 }, { id: "flowers", name: "Flowers", price: 3500 }, { id: "candles", name: "Candles", price: 500 }, { id: "topper-star", name: "Gold Star Topper", price: 1500 }, { id: "topper-heart", name: "Heart Topper", price: 1500 }],
  textColours: [{ name: "Chocolate", hex: "#3a1f12" }, { name: "White", hex: "#ffffff" }, { name: "Gold", hex: "#d4a24c" }, { name: "Red", hex: "#b8283a" }, { name: "Pink", hex: "#e88ba0" }],
  messagePrice: 500, rushFee: 3000, roundTo: 500,
};
const MIN_BASE_FOR_TIERS = { 1: 6, 2: 6, 3: 8 };
const OCCASIONS = ["Birthday", "Wedding", "Anniversary", "Baby Shower", "Graduation", "Bridal Shower", "Just Because", "Other"];
const PAIRINGS = {
  "Chocolate": { filling: "Chocolate Ganache", frosting: "Ganache" }, "Vanilla": { filling: "Strawberry Jam", frosting: "Buttercream" },
  "Red Velvet": { filling: "Cream Cheese", frosting: "Buttercream" }, "Strawberry": { filling: "Cream Cheese", frosting: "Whipped Cream" },
  "Lemon": { filling: "Buttercream", frosting: "Whipped Cream" }, "Coconut": { filling: "Caramel", frosting: "Buttercream" }, "Marble": { filling: "Chocolate Ganache", frosting: "Buttercream" },
};
const PRESETS = {
  "Birthday": { shape: "round", size: 8, tiers: 2, flavour: "Chocolate", filling: "Chocolate Ganache", frosting: "Buttercream", colour: "Blush Pink", colourHex: "#f2c4c8", toppings: ["drip", "sprinkles", "strawberries", "candles"], message: "Happy Birthday!", msgPlace: "Side", msgTier: 1, msgFont: "Script", msgStyle: "Piped", msgColour: "Chocolate", msgColourHex: "#3a1f12", occasion: "Birthday" },
  "Wedding": { shape: "round", size: 10, tiers: 3, flavour: "Vanilla", filling: "Buttercream", frosting: "Fondant", colour: "White", colourHex: "#ffffff", toppings: ["flowers", "gold"], message: "", msgPlace: "Top", msgTier: 1, msgFont: "Script", msgStyle: "Piped", msgColour: "Gold", msgColourHex: "#d4a24c", occasion: "Wedding" },
  "Kids": { shape: "round", size: 6, tiers: 1, flavour: "Vanilla", filling: "Strawberry Jam", frosting: "Whipped Cream", colour: "Sky Blue", colourHex: "#bcd8ef", toppings: ["sprinkles", "macarons", "candles", "topper-star"], message: "Yay, you're 5!", msgPlace: "Side", msgTier: 1, msgFont: "Modern", msgStyle: "Printed", msgColour: "White", msgColourHex: "#ffffff", occasion: "Birthday" },
  "Anniversary": { shape: "heart", size: 8, tiers: 2, flavour: "Red Velvet", filling: "Cream Cheese", frosting: "Buttercream", colour: "Red", colourHex: "#b8283a", toppings: ["strawberries", "gold", "flowers", "topper-heart"], message: "Happy Anniversary", msgPlace: "Side", msgTier: 1, msgFont: "Script", msgStyle: "Piped", msgColour: "Gold", msgColourHex: "#d4a24c", occasion: "Anniversary" },
};
const priceOf = (list, name) => (list.find(x => x.name === name) || {}).price || 0;
const toppingById = id => DESIGNER.toppings.find(t => t.id === id);
const sizeInfo = inches => DESIGNER.sizes.find(s => s.inches === inches) || DESIGNER.sizes[0];
const tierSizes = d => (window.CakeMath ? CakeMath.tierDiameters(d) : Array.from({ length: d.tiers }, (_, i) => Math.max(4, d.size - 2 * i)));
const cakeServings = d => window.CakeMath ? CakeMath.cakeServings(d, DESIGNER) : tierSizes(d).length * 12;
const hoursUntil = (date, now = new Date()) => date ? (new Date(date + "T12:00:00") - now) / 36e5 : Infinity;
const tierName = (i, n) => n === 1 ? "the cake" : ["bottom", "middle", "top"][n === 2 && i === 1 ? 2 : i] + " tier";
function suggestForGuests(g) {
  const opts = [];
  for (let t = 1; t <= DESIGNER.maxTiers; t++) for (const s of DESIGNER.sizes) {
    if (s.inches < MIN_BASE_FOR_TIERS[t]) continue;
    const sv = cakeServings({ size: s.inches, tiers: t });
    if (sv >= g) opts.push({ size: s.inches, tiers: t, sv });
  }
  const last = DESIGNER.sizes[DESIGNER.sizes.length - 1];
  return opts.sort((a, b) => a.sv - b.sv)[0] || { size: last.inches, tiers: DESIGNER.maxTiers, sv: cakeServings({ size: last.inches, tiers: DESIGNER.maxTiers }) };
}
function cakeBreakdown(d, now) {
  if (window.CakeMath) return CakeMath.cakeBreakdown(d, DESIGNER, now);
  return [];
}
function cakeEstimate(d, now) {
  if (window.CakeMath) return CakeMath.cakeEstimate(d, DESIGNER, now);
  return 0;
}
function msgPlacementText(d) { return d.msgPlace === "Top" ? "on top of the cake" : `on the side of ${d.tiers > 1 ? "the " : ""}${tierName(Math.min(d.msgTier, d.tiers) - 1, d.tiers)}`; }
function cakeMessage(d, now) {
  const shape = (DESIGNER.shapes.find(s => s.id === d.shape) || {}).name || d.shape;
  const tops = d.toppings.map(id => (toppingById(id) || {}).name || id);
  return [
    "Hello Heavora's Cravings! 🎂 I'd like to order a custom cake:", "",
    `Shape: ${shape}`,
    `Size: ${d.size}″ base, ${d.tiers} tier${d.tiers > 1 ? "s" : ""} (${tierSizes(d).map(s => s + "″").join(" + ")}), serves about ${cakeServings(d)} (${d.portionStyle === "wedding" ? "wedding" : "party"} portions)`,
    `Flavour: ${d.flavour}`, `Filling: ${d.filling}`, `Frosting: ${d.frosting} (${d.colour})`,
    `Decorations: ${tops.length ? tops.join(", ") : "None"}`,
    d.message ? `Message: "${d.message}", ${msgPlacementText(d)}, ${d.msgStyle} ${d.msgFont} lettering in ${d.msgColour}` : "Message: None",
    `Occasion: ${d.occasion}`, `Needed by: ${d.date || "Not set"}${hoursUntil(d.date, now) < 48 ? " (rush, under 48h)" : ""}`,
    window.CakeMath ? `Bake note: ${CakeMath.bakeEstimate(d, DESIGNER).flourG}g flour, ${CakeMath.bakeEstimate(d, DESIGNER).eggs} eggs, about ${CakeMath.bakeEstimate(d, DESIGNER).volume} cubic inches` : "",
    d.referenceUrl ? `Reference photo: ${d.referenceUrl}` : "Reference photo: none uploaded",
    "", `Estimated price: ₦${cakeEstimate(d, now).toLocaleString("en-NG")} (estimate, please confirm final price)`,
    "", "Please confirm availability.",
  ].join("\n");
}

// Catalog is loaded from /api/catalog so admin edits appear without a redeploy.
let MENU = [];
let CATEGORIES = [];
let PRODUCTS = [];

const naira = n => "₦" + Number(n).toLocaleString("en-NG");
const waUrl = msg => `https://wa.me/${WHATSAPP_NUMBER}?text=${encodeURIComponent(msg)}`;
const esc = t => String(t ?? "").replace(/[&<>"]/g, c => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c]));
const formatPrice = p => p.priceMode === "request" || p.price == null ? "Price on request" : (p.priceMode === "from" ? "From " : "") + naira(p.price);
const categoryName = id => (CATEGORIES.find(c => c.id === id) || {}).name || "";
const itemLink = i => {
  const cat = categoryName(i.categoryId);
  const enquire = i.priceMode === "request" || (CATEGORIES.find(c => c.id === i.categoryId) || {}).section !== "menu";
  return enquire
    ? waUrl(`Hello Heavora's Cravings! I'd like to enquire about: ${i.name} (${cat}) - ${formatPrice(i)}. Please share availability and a quote.`)
    : waUrl(`Hello Heavora's Cravings! I'd like to order: ${i.name} (${cat}) - ${formatPrice(i)}. Quantity: 1. Please confirm availability.`);
};
if (typeof module !== "undefined") module.exports = { MENU, itemLink, DESIGNER, cakeEstimate, cakeBreakdown, cakeMessage, cakeServings, suggestForGuests, tierSizes, waUrl };

const reduce = matchMedia("(prefers-reduced-motion: reduce)").matches;
const io = ("IntersectionObserver" in window && !reduce) ? new IntersectionObserver(es => es.forEach(e => { if (e.isIntersecting) { e.target.classList.add("in"); io.unobserve(e.target); } }), { threshold: 0.01, rootMargin: "0px 0px -40px 0px" }) : null;
function observeStagger(root) {
  [...root.children].forEach((el, k) => { el.style.setProperty("--sd", (k % 4) * 0.1 + "s"); if (io) io.observe(el); else el.classList.add("in"); });
}
if (!io) document.documentElement.classList.add("js-off");

const grid = document.getElementById("menu-grid");
function cardHtml(i, enquire) {
  const cat = categoryName(i.categoryId);
  return `<article class="card"><div class="ph"><img src="${esc(i.image)}" alt="${esc(i.name)}" loading="lazy"><span class="cat">${esc(cat)}</span></div>
    <div class="body"><h3>${esc(i.name)}</h3><p>${esc(i.description)}</p>
    <div class="row"><span class="price">${esc(formatPrice(i))}</span>
    <a class="order-btn" href="${itemLink(i)}" target="_blank" rel="noopener">${enquire ? "Enquire" : "Order"} →</a></div></div></article>`;
}
function render(cat = "all") {
  const menuCats = new Set(CATEGORIES.filter(c => c.section === "menu").map(c => c.id));
  grid.innerHTML = PRODUCTS.filter(i => menuCats.has(i.categoryId) && (cat === "all" || i.categoryId === cat)).map(i => cardHtml(i, false)).join("");
  observeStagger(grid);
}
function renderSection(section, gridId) {
  const el = document.getElementById(gridId);
  if (!el) return;
  const ids = new Set(CATEGORIES.filter(c => c.section === section).map(c => c.id));
  el.innerHTML = PRODUCTS.filter(i => ids.has(i.categoryId)).map(i => cardHtml(i, true)).join("");
  observeStagger(el);
}
function renderTabs() {
  const tabs = document.getElementById("menu-tabs");
  const menuCats = CATEGORIES.filter(c => c.section === "menu");
  tabs.innerHTML = `<button class="tab active" data-cat="all">All</button>` + menuCats.map(c => `<button class="tab" data-cat="${esc(c.id)}">${esc(c.name)}</button>`).join("");
}
document.getElementById("menu-tabs").addEventListener("click", e => {
  const t = e.target.closest(".tab"); if (!t) return;
  document.querySelectorAll("#menu-tabs .tab").forEach(x => x.classList.remove("active"));
  t.classList.add("active"); render(t.dataset.cat);
});

const select = document.getElementById("item-select");
function fillOrderSelect() {
  select.innerHTML = PRODUCTS.map(i => `<option>${esc(i.name)}</option>`).join("") + "<option>Other / Custom</option>";
}

document.getElementById("order-form").addEventListener("submit", e => {
  e.preventDefault();
  const f = Object.fromEntries(new FormData(e.target));
  const msg = `Hello Heavora's Cravings! 🍰\nI'd like to place an order:\n\nName: ${f.name}\nPhone: ${f.phone || "-"}\nItem: ${f.item}\nQuantity: ${f.qty}\nDate needed: ${f.date || "-"}\n${f.mode}\nDetails: ${f.notes || "-"}`;
  window.open(waUrl(msg), "_blank");
});

function formatPhone(digits) {
  const d = String(digits || "").replace(/\D/g, "");
  if (d.startsWith("234") && d.length >= 13) return `+${d.slice(0, 3)} ${d.slice(3, 6)} ${d.slice(6, 9)} ${d.slice(9)}`;
  return d ? `+${d}` : "";
}
function applySettings(settings) {
  SITE = { ...SITE, ...settings };
  WHATSAPP_NUMBER = String(SITE.whatsapp || WHATSAPP_NUMBER).replace(/\D/g, "");
  const hi = waUrl("Hello Heavora's Cravings! I'd like to make an enquiry.");
  const waLink = document.getElementById("wa-link");
  waLink.href = hi;
  waLink.textContent = `WhatsApp: ${formatPhone(WHATSAPP_NUMBER)}`;
  document.getElementById("wa-float").href = hi;
  const email = document.getElementById("email-link");
  email.href = `mailto:${SITE.email || ""}`;
  email.textContent = SITE.email || "Email";
  const ig = document.getElementById("ig-link");
  const handle = SITE.instagramHandle ? `@${SITE.instagramHandle.replace(/^@/, "")}` : "Instagram";
  ig.textContent = handle;
  ig.href = SITE.instagramUrl || (SITE.instagramHandle ? `https://instagram.com/${SITE.instagramHandle.replace(/^@/, "")}` : "#");
  const setText = (id, value) => { const el = document.getElementById(id); if (el && value) el.textContent = value; };
  setText("hero-eyebrow", SITE.heroEyebrow);
  setText("hero-title", SITE.heroTitle);
  setText("hero-emphasis", SITE.heroEmphasis);
  setText("hero-text", SITE.heroText);
  if (window.cakeUpdate) window.cakeUpdate("settings");
}
function applyCatalog(data) {
  CATEGORIES = data.categories || [];
  PRODUCTS = data.products || [];
  MENU = PRODUCTS;
  applySettings(data.settings || {});
  if (data.designer) { DESIGNER = data.designer; if (window.cakeReload) window.cakeReload(); }
  renderTabs();
  render("all");
  renderSection("surprise", "surprise-grid");
  renderSection("wedding", "wedding-grid");
  renderSection("catering", "catering-grid");
  fillOrderSelect();
}
async function loadCatalog() {
  try {
    const res = await fetch("/api/catalog", { cache: "no-store" });
    if (!res.ok) throw new Error("catalog");
    applyCatalog(await res.json());
  } catch (err) {
    console.warn("Could not load live catalog", err);
  }
}
loadCatalog();

const burger = document.querySelector(".burger"), links = document.getElementById("links");
burger.addEventListener("click", () => burger.setAttribute("aria-expanded", links.classList.toggle("open")));
links.addEventListener("click", e => { if (e.target.tagName === "A") { links.classList.remove("open"); burger.setAttribute("aria-expanded", "false"); } });
document.getElementById("yr").textContent = new Date().getFullYear();


// Scroll reveal
document.querySelectorAll(".reveal").forEach(el => io ? io.observe(el) : el.classList.add("in"));
document.querySelectorAll(".stagger").forEach(observeStagger);

// Nav background on scroll + gentle parallax
const nav = document.getElementById("nav");
const px = [...document.querySelectorAll("[data-parallax]")];
let ticking = false;
function onScroll() {
  nav.classList.toggle("scrolled", scrollY > 40);
  if (!reduce && innerWidth > 760) px.forEach(el => {
    const r = el.getBoundingClientRect(), mid = r.top + r.height / 2 - innerHeight / 2;
    el.style.translate = `0 ${(-mid * el.dataset.parallax).toFixed(1)}px`;
  });
  ticking = false;
}
addEventListener("scroll", () => { if (!ticking) { ticking = true; requestAnimationFrame(onScroll); } }, { passive: true });
onScroll();

// ===== Design Your Cake: UI, smart helpers & 2D fallback preview =====
(() => {
  const form = document.getElementById("cake-form"); if (!form) return;
  const $ = id => document.getElementById(id);
  const attr = v => String(v).replace(/&/g, "&amp;").replace(/"/g, "&quot;").replace(/</g, "&lt;");
  const esc = t => String(t).replace(/[&<>"]/g, c => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c]));
  const blank = () => Object.assign({ guests: "", date: "", referenceUrl: "", budget: "", portionStyle: "party", msgScale: 1 }, structuredClone(PRESETS.Birthday), { message: "Happy Birthday!" });
  const d = blank();
  window.cakeDesign = d;
  const history = [];
  const snapshot = () => structuredClone(d);
  function remember() {
    history.push(snapshot());
    if (history.length > 40) history.shift();
    $("undo").disabled = history.length === 0;
  }

  const OPTS = { shape: [], size: [], tiers: [], frosting: [], toppings: [], portionStyle: [["party", "Party slices"], ["wedding", "Wedding slices"]], msgPlace: [["Top", "On top"], ["Side", "On the side"]], msgStyle: [["Piped", "Piped"], ["Printed", "Printed"]], msgFont: [["Script", "Script"], ["Serif", "Serif"], ["Modern", "Modern"], ["Piped", "Piped"]], msgTier: [] };
  const pillBox = n => form.querySelector(`[data-name="${n}"]`);
  function renderPills(n) {
    const box = pillBox(n); if (!box) return;
    box.innerHTML = OPTS[n].map(([v, l], i) => `<button type="button" class="pill" data-i="${i}" aria-pressed="false">${esc(l)}</button>`).join("");
  }
  function colourMap(list) { return Object.fromEntries(list.map(c => [c.name, c.hex])); }
  function hexFor(list, name, fallback) { return (list.find(c => c.name === name) || {}).hex || fallback; }

  function rebuildOptions() {
    OPTS.shape = DESIGNER.shapes.map(s => [s.id, s.price ? `${s.name} (+${naira(s.price)})` : s.name]);
    OPTS.size = DESIGNER.sizes.map(s => [s.inches, `${s.inches}″`]);
    OPTS.tiers = Array.from({ length: DESIGNER.maxTiers }, (_, i) => [i + 1, `${i + 1} tier${i ? "s" : ""}`]);
    OPTS.frosting = DESIGNER.frostings.map(f => [f.name, f.name]);
    OPTS.toppings = DESIGNER.toppings.map(t => [t.id, t.name]);
    ["shape", "size", "tiers", "frosting", "toppings", "portionStyle", "msgPlace", "msgStyle", "msgFont"].forEach(renderPills);
    const fill = (n, opts) => { if (form[n]) form[n].innerHTML = opts.map(o => `<option value="${attr(o)}">${esc(o)}</option>`).join(""); };
    fill("flavour", DESIGNER.flavours.map(f => f.name));
    fill("filling", DESIGNER.fillings.map(f => f.name));
    fill("occasion", OCCASIONS);
    paintSwatches(form.querySelector(".swatches"), DESIGNER.colours, "colour", "colourHex");
    paintSwatches($("msg-colours"), DESIGNER.textColours, "msgColour", "msgColourHex");
    if (!DESIGNER.shapes.some(s => s.id === d.shape)) d.shape = DESIGNER.shapes[0].id;
    if (!DESIGNER.sizes.some(s => s.inches === d.size)) d.size = DESIGNER.sizes[0].inches;
    if (!DESIGNER.flavours.some(f => f.name === d.flavour)) d.flavour = DESIGNER.flavours[0].name;
    if (!DESIGNER.fillings.some(f => f.name === d.filling)) d.filling = DESIGNER.fillings[0].name;
    if (!DESIGNER.frostings.some(f => f.name === d.frosting)) d.frosting = DESIGNER.frostings[0].name;
    d.toppings = d.toppings.filter(id => DESIGNER.toppings.some(t => t.id === id));
  }

  function paintSwatches(el, list, key, hexKey) {
    el.innerHTML = list.map((c, i) => `<button type="button" class="sw" role="radio" title="${attr(c.name)}" aria-label="${attr(c.name)}" data-i="${i}" style="--c:${c.hex}"></button>`).join("");
    el.onclick = e => {
      const b = e.target.closest(".sw"); if (!b) return;
      remember();
      const c = list[+b.dataset.i];
      d[key] = c.name; d[hexKey] = c.hex; update(key);
    };
  }

  form.addEventListener("click", e => {
    const b = e.target.closest(".pill"); if (!b) return;
    const n = b.parentElement.dataset.name, v = OPTS[n][+b.dataset.i][0];
    remember();
    if (n === "toppings") d.toppings = d.toppings.includes(v) ? d.toppings.filter(x => x !== v) : [...d.toppings, v];
    else d[n] = v;
    if (n === "size" || n === "tiers") enforceTiers(n);
    update(n);
  });

  form.addEventListener("input", e => {
    const n = e.target.name; if (!n) return;
    if (n === "message" || n === "guests" || n === "date" || n === "budget") {
      d[n] = e.target.value; update(n);
    }
  });
  form.addEventListener("change", e => {
    const n = e.target.name; if (n === "flavour" || n === "filling" || n === "occasion") { remember(); d[n] = e.target.value; update(n); }
  });

  $("colour-custom").addEventListener("input", e => { remember(); d.colour = "Custom"; d.colourHex = e.target.value; update("colour"); });
  $("msgcol-custom").addEventListener("input", e => { remember(); d.msgColour = "Custom"; d.msgColourHex = e.target.value; update("msgColour"); });

  const today = new Date(); const iso = x => new Date(x - x.getTimezoneOffset() * 6e4).toISOString().slice(0, 10);
  form.date.min = iso(today);

  const toastEl = $("toast"); let tt;
  const toast = m => { toastEl.textContent = m; toastEl.classList.add("show"); clearTimeout(tt); tt = setTimeout(() => toastEl.classList.remove("show"), 3200); };
  function enforceTiers(changed) {
    const min = MIN_BASE_FOR_TIERS[d.tiers] || 6;
    if (d.size < min) {
      if (changed === "tiers") { d.size = DESIGNER.sizes.find(s => s.inches >= min)?.inches || d.size; toast(`${d.tiers} tiers need at least a ${min}″ base.`); }
      else { d.tiers = Math.min(2, DESIGNER.maxTiers); toast(`A ${d.size}″ base fits up to 2 tiers.`); }
    }
    if (d.msgTier > d.tiers) d.msgTier = d.tiers;
  }

  const STEPS = ["Shape", "Tiers", "Flavour", "Frosting", "Decor", "Message", "Review"]; let step = 0;
  $("steps").innerHTML = STEPS.map((s, i) => `<button type="button" role="tab" class="step" data-s="${i}"><b>${i + 1}</b>${s}</button>`).join("");
  const panels = [...form.querySelectorAll(".panel")];
  function go(s) {
    step = Math.max(0, Math.min(STEPS.length - 1, s));
    panels.forEach((p, i) => { p.hidden = i !== step; if (i === step) { p.classList.remove("in-panel"); void p.offsetWidth; p.classList.add("in-panel"); } });
    form.querySelectorAll(".step").forEach((b, i) => { b.classList.toggle("on", i === step); b.classList.toggle("done", i < step); b.setAttribute("aria-selected", i === step); });
    $("progress-bar").style.width = ((step + 1) / STEPS.length * 100) + "%";
    $("prev").disabled = step === 0;
    $("next").innerHTML = step === STEPS.length - 1 ? "Order on WhatsApp <span>→</span>" : "Next <span>→</span>";
    form.querySelector(".step.on")?.scrollIntoView({ inline: "center", block: "nearest", behavior: "smooth" });
  }
  $("steps").addEventListener("click", e => { const b = e.target.closest(".step"); if (b) go(+b.dataset.s); });
  $("prev").onclick = () => go(step - 1);
  $("next").onclick = () => step === STEPS.length - 1 ? window.open($("cake-order").href, "_blank", "noopener") : go(step + 1);

  $("presets").innerHTML = Object.keys(PRESETS).map(p => `<button type="button" class="preset" data-p="${attr(p)}">${{ Birthday: "🎉", Wedding: "💍", Kids: "🧸", Anniversary: "❤️" }[p]} ${esc(p)}</button>`).join("");
  $("presets").addEventListener("click", e => {
    const b = e.target.closest(".preset"); if (!b) return;
    remember();
    Object.assign(d, structuredClone(PRESETS[b.dataset.p]));
    update("preset"); toast(`${b.dataset.p} design applied. Tweak anything you like.`);
  });

  $("undo").onclick = () => {
    const prev = history.pop(); if (!prev) return;
    Object.keys(d).forEach(k => delete d[k]); Object.assign(d, prev);
    $("undo").disabled = history.length === 0; update("undo"); toast("Undid the last change.");
  };
  $("reset").onclick = () => { remember(); Object.keys(d).forEach(k => delete d[k]); Object.assign(d, blank()); $("ref-photo").value = ""; update("reset"); toast("Design reset."); };
  $("undo").disabled = true;

  const pick = a => a[Math.floor(Math.random() * a.length)];
  $("surprise").onclick = () => {
    remember();
    const tiers = pick(Array.from({ length: DESIGNER.maxTiers }, (_, i) => i + 1));
    const flav = pick(DESIGNER.flavours).name; const p = PAIRINGS[flav] || {};
    const tops = DESIGNER.toppings.filter(() => Math.random() < 0.4).map(t => t.id);
    const size = pick(DESIGNER.sizes.filter(s => s.inches >= (MIN_BASE_FOR_TIERS[tiers] || 6))) || DESIGNER.sizes[0];
    const colour = pick(DESIGNER.colours), msgc = pick(DESIGNER.textColours);
    Object.assign(d, {
      shape: pick(DESIGNER.shapes).id, tiers, size: size.inches, flavour: flav,
      filling: DESIGNER.fillings.some(f => f.name === p.filling) ? p.filling : DESIGNER.fillings[0].name,
      frosting: DESIGNER.frostings.some(f => f.name === p.frosting) ? p.frosting : DESIGNER.frostings[0].name,
      colour: colour.name, colourHex: colour.hex, toppings: tops.length ? tops : [DESIGNER.toppings[0].id],
      msgPlace: pick(["Top", "Side"]), msgFont: pick(["Script", "Serif", "Modern", "Piped"]), msgStyle: pick(["Piped", "Printed"]),
      msgColour: msgc.name, msgColourHex: msgc.hex, msgTier: 1,
    });
    update("surprise"); toast("Surprise! Here's a fresh idea.");
  };

  $("download").onclick = async () => {
    const url = window.Cake3D && window.Cake3D.ready ? window.Cake3D.snapshot() : await svgToPng();
    if (!url) return toast("Couldn't create the image. Please try again.");
    const a = document.createElement("a"); a.href = url; a.download = "heavoras-cake-design.png"; a.click(); toast("Design image downloaded.");
  };
  function svgToPng() {
    return new Promise(res => {
      const svg = $("cake-svg"), img = new Image(), c = document.createElement("canvas"); c.width = c.height = 960;
      img.onerror = () => res(null);
      img.onload = () => { const x = c.getContext("2d"); x.fillStyle = "#1e110b"; x.fillRect(0, 0, 960, 960); x.drawImage(img, 0, 0, 960, 960); res(c.toDataURL("image/png")); };
      img.src = "data:image/svg+xml;charset=utf-8," + encodeURIComponent((x => x.includes("xmlns=") ? x : x.replace("<svg", '<svg xmlns="http://www.w3.org/2000/svg"'))(new XMLSerializer().serializeToString(svg)).replace(/ hidden=""/, ""));
    });
  }

  $("ref-photo").addEventListener("change", async e => {
    const file = e.target.files[0]; if (!file) return;
    $("ref-hint").textContent = "Uploading reference photo…";
    try {
      const fd = new FormData(); fd.append("photo", file);
      const res = await fetch("/api/reference", { method: "POST", body: fd });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "Upload failed");
      remember(); d.referenceUrl = data.url; update("reference");
      $("ref-hint").textContent = "Photo uploaded. The WhatsApp message will include the link.";
    } catch (err) {
      $("ref-hint").textContent = err.message || "Couldn't upload that photo.";
    }
  });

  const svg = $("cake-svg");
  const shade = (hex, k) => { const n = parseInt(hex.slice(1), 16); const f = v => Math.max(0, Math.min(255, Math.round(v * k))); return "#" + [n >> 16, n >> 8 & 255, n & 255].map(v => f(v).toString(16).padStart(2, "0")).join(""); };
  function draw2D() {
    const c = d.colourHex || "#f6ead6", naked = d.frosting === "Naked", sizes = tierSizes(d);
    const W = sizes.map(s => 220 * (0.42 + 0.58 * s / 12)), H = sizes.map((_, i) => [72, 58, 48][i] * (d.tiers === 3 ? 0.9 : 1));
    let y = 268, out = `<ellipse cx="160" cy="292" rx="118" ry="12" fill="#00000033"/><ellipse cx="160" cy="286" rx="108" ry="10" fill="#efe4d2"/><rect x="148" y="268" width="24" height="16" rx="4" fill="#f7f1e6"/><ellipse cx="160" cy="268" rx="112" ry="11" fill="#fbf5ec"/><ellipse cx="160" cy="266" rx="112" ry="4" fill="none" stroke="#d4a24c" stroke-width="2"/>`;
    const tops = [];
    for (let i = 0; i < d.tiers; i++) {
      const w = W[i], h = H[i], x = 160 - w / 2, top = y - h, body = naked ? "#c99a63" : c;
      if (d.shape === "heart") out += `<path d="M160,${y} C${x},${y - h * 0.35} ${x},${top} 160,${top + h * 0.28} C${x + w},${top} ${x + w},${y - h * 0.35} 160,${y}Z" fill="${body}"/>`;
      else if (d.shape === "square") out += `<rect x="${x + 8}" y="${top}" width="${w - 16}" height="${h}" rx="8" fill="${body}"/>`;
      else out += `<rect x="${x}" y="${top}" width="${w}" height="${h}" rx="12" fill="${body}"/>`;
      if (!naked) out += `<ellipse cx="160" cy="${top}" rx="${w / 2}" ry="9" fill="${shade(body, 1.08)}"/>`;
      if (naked) for (let k = 1; k < 3; k++) out += `<rect x="${x + 6}" y="${top + h * k / 3 - 3}" width="${w - 12}" height="6" rx="3" fill="#f6ead6"/>`;
      if (d.toppings.includes("drip")) { let p = `M${x},${top}`; const n = Math.round(w / 16); for (let k = 0; k < n; k++) { const sx = x + k * w / n, ex = sx + w / n, dl = 10 + ((k * 37 + i * 13) % 5) * 5; p += ` L${sx},${top + 6} Q${sx + w / n / 2},${top + 6 + dl * 2} ${ex},${top + 6}`; } out += `<path d="${p} L${x + w},${top} Z" fill="#3a1f12"/>`; }
      if (d.toppings.includes("sprinkles")) for (let k = 0; k < Math.round(w / 10); k++) { const sx = x + 8 + (k * 53 % Math.max(8, w - 16)), sy = top + 14 + (k * 29 % Math.max(10, h - 24)); out += `<rect x="${sx}" y="${sy}" width="6" height="2.4" rx="1.2" fill="${["#c8283c", "#d4a24c", "#fff", "#7fb7e6", "#f2c4c8"][k % 5]}" transform="rotate(${(k * 47) % 180} ${sx + 3} ${sy + 1})"/>`; }
      if (d.toppings.includes("gold")) for (let k = 0; k < 6; k++) { const sx = x + 12 + (k * 41 % Math.max(8, w - 24)), sy = top + 12 + (k * 17 % Math.max(8, h - 20)); out += `<path d="M${sx},${sy} l5,-2 l2,4 l-4,3 z" fill="#e8c06a"/>`; }
      if (d.toppings.includes("flowers") && i === 0) [.14, .86].forEach(f => { const fx = x + w * f, fy = top + h * 0.45; out += [0, 72, 144, 216, 288].map(a => `<ellipse cx="${fx}" cy="${fy - 7}" rx="5" ry="8" fill="#f7d9dc" transform="rotate(${a} ${fx} ${fy})"/>`).join("") + `<circle cx="${fx}" cy="${fy}" r="4" fill="#d4a24c"/>`; });
      tops.push({ top, w, h }); y = top;
    }
    const t = tops[tops.length - 1], ty = t.top - 4;
    if (d.message) {
      const font = d.msgFont === "Script" ? "Great Vibes, cursive" : d.msgFont === "Modern" ? "Inter, sans-serif" : "Playfair Display, serif";
      const col = d.msgColourHex || "#3a1f12";
      const stroke = d.msgStyle === "Printed" ? "" : ` stroke="${col}" stroke-width="1.4" paint-order="stroke"`;
      if (d.msgPlace === "Top") out += `<text x="160" y="${t.top + 4}" text-anchor="middle" font-family="${font}" font-weight="700" font-size="${Math.max(8, Math.min(14, t.w / (d.message.length * 0.55)))}" fill="${col}"${stroke}>${esc(d.message)}</text>`;
      else { const ti = tops[Math.min(d.msgTier, d.tiers) - 1]; out += `<text x="160" y="${ti.top + ti.h / 2 + 8}" text-anchor="middle" font-family="${font}" font-weight="700" font-size="${Math.max(9, Math.min(18, (ti.w - 24) / (d.message.length * 0.55)))}" fill="${col}"${stroke}>${esc(d.message)}</text>`; }
    }
    if (d.toppings.includes("strawberries")) [-0.28, 0, 0.28].forEach(f => { const sx = 160 + f * t.w; out += `<path d="M${sx - 9},${ty - 12} Q${sx},${ty - 18} ${sx + 9},${ty - 12} Q${sx + 7},${ty + 2} ${sx},${ty + 4} Q${sx - 7},${ty + 2} ${sx - 9},${ty - 12}Z" fill="#c8283c"/><path d="M${sx - 6},${ty - 14} l6,-6 l6,6 z" fill="#3e7a3a"/>`; });
    if (d.toppings.includes("blueberries")) [-0.18, 0.18].forEach(f => { out += `<circle cx="${160 + f * t.w}" cy="${ty - 2}" r="5" fill="#2c3f86"/>`; });
    if (d.toppings.includes("macarons")) [-0.4, 0.4].forEach(f => { const sx = 160 + f * t.w * 0.9; out += `<ellipse cx="${sx}" cy="${ty - 4}" rx="11" ry="5" fill="#cdbbe6"/><rect x="${sx - 10}" y="${ty - 9}" width="20" height="3" fill="#fbf5ec"/><ellipse cx="${sx}" cy="${ty - 11}" rx="11" ry="5" fill="#cdbbe6"/>`; });
    if (d.toppings.includes("candles")) [-0.14, 0, 0.14].forEach((f, k) => { const sx = 160 + f * t.w; out += `<rect x="${sx - 2.5}" y="${ty - 34}" width="5" height="26" rx="2" fill="${["#f2c4c8", "#d4a24c", "#bcd8ef"][k]}"/><path class="flame" d="M${sx},${ty - 46} Q${sx + 5},${ty - 39} ${sx},${ty - 35} Q${sx - 5},${ty - 39} ${sx},${ty - 46}Z" fill="#ffb238"/>`; });
    if (d.toppings.includes("topper-star")) out += `<path d="M160,${ty - 52} l4,9 10,1 -7,7 2,10 -9,-5 -9,5 2,-10 -7,-7 10,-1z" fill="#e0b45a"/>`;
    if (d.toppings.includes("topper-heart")) out += `<path d="M160,${ty - 28} c-10,-12 -22,-2 -16,8 l16,14 16,-14 c6,-10 -6,-20 -16,-8z" fill="#c8283c"/>`;
    svg.innerHTML = out;
  }
  let mode = "loading";
  function use2D(reason) { if (mode === "3d") return; mode = "2d"; $("cake-canvas").hidden = true; svg.removeAttribute("hidden"); $("stage-loading").hidden = true; $("mode-badge").textContent = "2D preview"; draw2D(); if (reason) console.info("Cake preview using 2D fallback:", reason); }
  window.addEventListener("cake:3d-ready", () => { if (mode === "2d") return; mode = "3d"; $("stage-loading").hidden = true; svg.setAttribute("hidden", ""); });
  window.addEventListener("cake:3d-failed", e => use2D(e.detail));
  setTimeout(() => mode === "loading" && use2D("3D took too long to load"), 9000);
  if (/[?&]no3d\b/.test(location.search)) setTimeout(() => use2D("forced"), 0);

  function update(changed = "init") {
    form.querySelectorAll(".pills").forEach(box => {
      const n = box.dataset.name;
      box.querySelectorAll(".pill").forEach(p => {
        const v = OPTS[n][+p.dataset.i][0];
        const on = n === "toppings" ? d.toppings.includes(v) : d[n] === v;
        p.classList.toggle("on", on); p.setAttribute("aria-pressed", on);
      });
    });
    form.querySelector(".swatches").querySelectorAll(".sw").forEach((b, i) => { const on = DESIGNER.colours[i] && DESIGNER.colours[i].name === d.colour; b.classList.toggle("on", on); b.setAttribute("aria-checked", on); });
    $("msg-colours").querySelectorAll(".sw").forEach((b, i) => { const on = DESIGNER.textColours[i] && DESIGNER.textColours[i].name === d.msgColour; b.classList.toggle("on", on); b.setAttribute("aria-checked", on); });
    $("colour-name").textContent = d.colour; $("msgcol-name").textContent = d.msgColour;
    $("colour-custom").value = d.colourHex || "#f6ead6"; $("msgcol-custom").value = d.msgColourHex || "#3a1f12";
    ["flavour", "filling", "occasion"].forEach(n => { if (form[n]) form[n].value = d[n]; });
    if (changed !== "message") form.message.value = d.message;
    if (changed !== "date") form.date.value = d.date || "";
    if (changed !== "guests") form.guests.value = d.guests || "";
    if (changed !== "budget" && form.budget) form.budget.value = d.budget || "";
    OPTS.msgTier = Array.from({ length: d.tiers }, (_, i) => [i + 1, d.tiers === 1 ? "Only tier" : ["Bottom", "Middle", "Top"][d.tiers === 2 && i === 1 ? 2 : i]]);
    renderPills("msgTier");
    pillBox("msgTier").querySelectorAll(".pill").forEach(p => { const on = OPTS.msgTier[+p.dataset.i][0] === d.msgTier; p.classList.toggle("on", on); p.setAttribute("aria-pressed", on); });
    $("msg-tier-wrap").hidden = d.msgPlace !== "Side" || d.tiers === 1;
    $("msg-opts").classList.toggle("dim", !d.message);
    $("msg-count").textContent = `${d.message.length}/30`;
    $("serves").textContent = `Serves ~${cakeServings(d)}`;
    const g = parseInt(d.guests, 10), gh = $("guest-hint"), alts = $("guest-alts");
    if (g > 0 && window.CakeMath) {
      const plan = CakeMath.planForGuests(g, d, DESIGNER);
      const fits = cakeServings(d) >= g;
      if (fits) gh.textContent = `This cake should feed about ${cakeServings(d)} people, enough for ${g} guests.`;
      else if (plan.best) gh.innerHTML = `For ${g} guests, a <b>${plan.best.size}″ ${plan.best.tiers}-tier</b> cake is the best fit and should serve about ${plan.best.servings}. <button type="button" class="link" id="apply-guest">Use this size</button>`;
      else gh.textContent = `Even our largest cake may be tight for ${g} guests. Message us and we will plan it with you.`;
      const ab = $("apply-guest"); if (ab && plan.best) ab.onclick = () => { remember(); d.size = plan.best.size; d.tiers = plan.best.tiers; update("guests-apply"); };
      alts.innerHTML = plan.alternatives.length ? "Other good options: " + plan.alternatives.map((a, i) => `<button type="button" class="link" data-alt="${i}">${a.size}″, ${a.tiers} tier${a.tiers > 1 ? "s" : ""}, serves ~${a.servings}</button>`).join(" · ") : "";
      alts.querySelectorAll("[data-alt]").forEach(btn => { btn.onclick = () => { const a = plan.alternatives[+btn.dataset.alt]; remember(); d.size = a.size; d.tiers = a.tiers; update("guests-alt"); }; });
    } else { gh.textContent = "Tip: enter your guest count and we'll recommend a size."; if (alts) alts.textContent = ""; }
    const budget = parseInt(d.budget, 10), bh = $("budget-hint");
    if (budget > 0 && window.CakeMath) {
      const fit = CakeMath.budgetDesign(budget, d, DESIGNER);
      if (!fit.best) bh.textContent = "That budget is below our smallest cake. Try a higher amount, or message us.";
      else if (cakeEstimate(d) <= budget) bh.textContent = `This design fits your budget of ${naira(budget)}.`;
      else bh.innerHTML = `To stay under ${naira(budget)}, we can make ${fit.tradeoffs.join(", ") || "a simpler cake"}. It should serve about ${fit.best.servings}. <button type="button" class="link" id="apply-budget">Use this design</button>`;
      const bb = $("apply-budget"); if (bb && fit.best) bb.onclick = () => { remember(); d.size = fit.best.design.size; d.tiers = fit.best.design.tiers; d.toppings = fit.best.design.toppings.slice(); update("budget-apply"); };
    } else if (bh) bh.textContent = "";
    const p = PAIRINGS[d.flavour], ph = $("pair-hint");
    if (p && (p.filling !== d.filling || p.frosting !== d.frosting)) { ph.innerHTML = `${esc(d.flavour)} pairs well with <b>${esc(p.filling)}</b> filling and <b>${esc(p.frosting)}</b> frosting. <button type="button" class="link" id="apply-pair">Use pairing</button>`; $("apply-pair").onclick = () => { remember(); d.filling = p.filling; d.frosting = p.frosting; update("pairing"); toast("Pairing applied."); }; }
    else ph.textContent = p ? "That's our recommended pairing." : "";
    const dh = $("date-hint");
    if (window.CakeMath) {
      const check = CakeMath.dateCheck(d, DESIGNER);
      form.date.min = check.earliest;
      dh.className = "hint" + (d.date && !check.ok ? " warn" : "");
      dh.innerHTML = esc(check.text) + (d.date && !check.ok ? ` <button type="button" class="link" id="apply-date">Use ${esc(check.earliest)}</button>` : "");
      const db = $("apply-date"); if (db) db.onclick = () => { remember(); d.date = check.earliest; update("date"); };
    }
    const checks = window.CakeMath ? CakeMath.designChecks(d, DESIGNER) : { checks: [], fit: { scale: 1 } };
    d.msgScale = checks.fit.scale || 1;
    const checkBox = $("check-hint");
    if (checkBox) checkBox.innerHTML = checks.checks.filter(c => c.id === "tiers" || c.id === "heart" || c.id === "heavy").map(c => `${esc(c.text)} <button type="button" class="link" data-fix="${c.fix}">Fix this</button>`).join("<br>");
    const msgBox = $("message-hint");
    if (msgBox) msgBox.innerHTML = checks.checks.filter(c => c.id === "text" || c.id === "contrast").map(c => `${esc(c.text)} <button type="button" class="link" data-fix="${c.fix}">Fix this</button>`).join("<br>");
    form.querySelectorAll("[data-fix]").forEach(btn => {
      btn.onclick = () => {
        remember();
        if (btn.dataset.fix === "two-tiers") d.tiers = 2;
        if (btn.dataset.fix === "safer-tiers" && d.size < 10) d.size = Math.min(12, d.size + 2);
        if (btn.dataset.fix === "trim-heavy") d.toppings = d.toppings.filter((id, i, arr) => !["strawberries", "macarons", "flowers", "topper-star", "topper-heart"].includes(id) || arr.filter(x => ["strawberries", "macarons", "flowers", "topper-star", "topper-heart"].includes(x)).indexOf(id) < 3);
        if (btn.dataset.fix === "contrast") { const pick = CakeMath.suggestContrast(d, DESIGNER); if (pick) { d.msgColour = pick.name; d.msgColourHex = pick.hex; } }
        if (btn.dataset.fix === "fit-text") d.msgScale = checks.fit.scale;
        update("fix");
      };
    });
    const palette = window.CakeMath ? CakeMath.paletteFor(d) : null;
    if ($("palette-hint") && palette) $("palette-hint").innerHTML = `Writing that shows well on this frosting: ${palette.text.map(hex => `<button type="button" class="link" data-ink="${hex}">${hex}</button>`).join(" ")}`;
    form.querySelectorAll("[data-ink]").forEach(btn => { btn.onclick = () => { remember(); d.msgColour = "Suggested"; d.msgColourHex = btn.dataset.ink; update("palette"); }; });
    if ($("theme-hint") && window.CakeMath) {
      const ids = CakeMath.themeDecor(d.occasion).filter(id => DESIGNER.toppings.some(t => t.id === id));
      $("theme-hint").innerHTML = ids.length ? `Decorations that suit ${esc(d.occasion)}: <button type="button" class="link" id="apply-theme">Add them</button>` : "";
      const tb = $("apply-theme"); if (tb) tb.onclick = () => { remember(); d.toppings = [...new Set([...d.toppings, ...ids])]; update("theme"); };
    }
    const rows = cakeBreakdown(d), total = cakeEstimate(d), price = $("cake-price");
    if (price.textContent !== naira(total)) { price.textContent = naira(total); price.classList.remove("bump"); void price.offsetWidth; price.classList.add("bump"); }
    $("breakdown").innerHTML = rows.map(([l, v]) => `<li><span>${esc(l)}</span><b>${v < 0 ? "−" : ""}${naira(Math.abs(v))}</b></li>`).join("") + `<li class="tot"><span>Estimated total</span><b>${naira(total)}</b></li>`;
    $("summary").innerHTML = `<h4>Your cake</h4><p>${esc(cakeMessage(d).split("\n").slice(2, -2).join("\n"))}</p>`;
    $("cake-order").href = waUrl(cakeMessage(d));
    if (mode !== "3d") draw2D();
    window.cakeDesign = d;
    window.dispatchEvent(new CustomEvent("cake:change", { detail: { design: structuredClone(d), changed } }));
  }
  window.cakeUpdate = update;
  window.cakeReload = () => { rebuildOptions(); update("config"); };
  rebuildOptions();
  go(0); update();
})();
