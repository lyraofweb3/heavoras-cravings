"use strict";

const crypto = require("crypto");
const path = require("path");
const express = require("express");
const cookieParser = require("cookie-parser");
const multer = require("multer");
const { createStore, uid, slugify, DEFAULT_SETTINGS, sanitizeDesigner } = require("./lib/store");

const PORT = Number(process.env.PORT) || 3000;
const ROOT = __dirname;
const COOKIE = "hc_admin";
const SESSION_MS = 7 * 24 * 60 * 60 * 1000;
const LOGIN_WINDOW_MS = 15 * 60 * 1000;
const LOGIN_MAX = 8;
const ALLOWED_MIME = new Set(["image/jpeg", "image/png", "image/webp", "image/gif"]);
const SECTIONS = new Set(["menu", "surprise", "wedding", "catering"]);
const PRICE_MODES = new Set(["fixed", "from", "request"]);

const sessionSecret = process.env.SESSION_SECRET || crypto.randomBytes(32).toString("hex");
const loginAttempts = new Map();

const upload = multer({
  storage: multer.memoryStorage(),
  limits: { fileSize: 8 * 1024 * 1024 },
});

let store;
let catalog;

function isProd() {
  return process.env.NODE_ENV === "production" || Boolean(process.env.RAILWAY_ENVIRONMENT);
}

function adminPassword() {
  return process.env.ADMIN_PASSWORD || "";
}

function adminLocked() {
  return !adminPassword();
}

function signSession() {
  const payload = Buffer.from(JSON.stringify({ exp: Date.now() + SESSION_MS })).toString("base64url");
  const sig = crypto.createHmac("sha256", sessionSecret).update(payload).digest("base64url");
  return `${payload}.${sig}`;
}

function readSession(token) {
  if (!token || !token.includes(".")) return null;
  const [payload, sig] = token.split(".");
  const expected = crypto.createHmac("sha256", sessionSecret).update(payload).digest("base64url");
  const a = Buffer.from(sig);
  const b = Buffer.from(expected);
  if (a.length !== b.length || !crypto.timingSafeEqual(a, b)) return null;
  try {
    const data = JSON.parse(Buffer.from(payload, "base64url").toString("utf8"));
    if (!data.exp || data.exp < Date.now()) return null;
    return data;
  } catch {
    return null;
  }
}

function passwordsMatch(input, expected) {
  const left = crypto.createHash("sha256").update(String(input || "")).digest();
  const right = crypto.createHash("sha256").update(String(expected || "")).digest();
  return crypto.timingSafeEqual(left, right);
}

function clientIp(req) {
  return req.ip || req.socket.remoteAddress || "unknown";
}

function tooManyLogins(ip) {
  const now = Date.now();
  const rec = loginAttempts.get(ip);
  if (!rec || now - rec.start > LOGIN_WINDOW_MS) {
    loginAttempts.set(ip, { start: now, count: 0 });
    return false;
  }
  return rec.count >= LOGIN_MAX;
}

function noteLoginFailure(ip) {
  const now = Date.now();
  const rec = loginAttempts.get(ip);
  if (!rec || now - rec.start > LOGIN_WINDOW_MS) loginAttempts.set(ip, { start: now, count: 1 });
  else rec.count += 1;
}

function clearLogins(ip) {
  loginAttempts.delete(ip);
}

function cookieOptions() {
  return {
    httpOnly: true,
    sameSite: "lax",
    secure: isProd(),
    path: "/",
    maxAge: SESSION_MS,
  };
}

function requireAdmin(req, res, next) {
  if (adminLocked()) return res.status(503).json({ error: "Admin is locked until ADMIN_PASSWORD is set." });
  if (!readSession(req.cookies[COOKIE])) return res.status(401).json({ error: "Please log in." });
  next();
}

const SECTION_RANK = { menu: 0, surprise: 1, wedding: 2, catering: 3 };

function sortCategories(list) {
  return list.slice().sort((a, b) => (SECTION_RANK[a.section] ?? 9) - (SECTION_RANK[b.section] ?? 9) || a.sortOrder - b.sortOrder || a.name.localeCompare(b.name));
}

function publicCatalog() {
  const categories = sortCategories(catalog.categories.filter((c) => !c.hidden));
  const visibleIds = new Set(categories.map((c) => c.id));
  const products = catalog.products
    .filter((p) => !p.hidden && visibleIds.has(p.categoryId))
    .slice()
    .sort((a, b) => a.sortOrder - b.sortOrder || a.name.localeCompare(b.name));
  return { categories, products, settings: catalog.settings, designer: catalog.designer };
}

function adminCatalog() {
  return {
    categories: sortCategories(catalog.categories),
    products: catalog.products.slice().sort((a, b) => a.sortOrder - b.sortOrder || a.name.localeCompare(b.name)),
    settings: catalog.settings,
    designer: catalog.designer,
    storage: store.kind,
    cloudinary: cloudinaryReady(),
  };
}

function cloudinaryReady() {
  return Boolean(process.env.CLOUDINARY_CLOUD_NAME && process.env.CLOUDINARY_API_KEY && process.env.CLOUDINARY_API_SECRET);
}

async function persist() {
  await store.save(catalog);
}

function findCategory(id) {
  return catalog.categories.find((c) => c.id === id);
}

function findProduct(id) {
  return catalog.products.find((p) => p.id === id);
}

function nextSort(list, key, value) {
  const items = list.filter((x) => x[key] === value);
  return items.reduce((max, x) => Math.max(max, x.sortOrder), -1) + 1;
}

function parsePrice(body) {
  const mode = PRICE_MODES.has(body.priceMode) ? body.priceMode : "fixed";
  if (mode === "request") return { priceMode: mode, price: null };
  const n = Number(body.price);
  if (!Number.isFinite(n) || n < 0) {
    const err = new Error("Enter a valid price in Naira.");
    err.status = 400;
    throw err;
  }
  return { priceMode: mode, price: Math.round(n) };
}

function cleanText(value, max) {
  return String(value || "").trim().slice(0, max);
}

async function uploadToCloudinary(file) {
  const cloud = process.env.CLOUDINARY_CLOUD_NAME;
  const key = process.env.CLOUDINARY_API_KEY;
  const secret = process.env.CLOUDINARY_API_SECRET;
  const timestamp = Math.floor(Date.now() / 1000);
  const folder = "heavoras-cravings";
  const signature = crypto.createHash("sha1").update(`folder=${folder}&timestamp=${timestamp}${secret}`).digest("hex");
  const form = new FormData();
  form.append("file", new Blob([file.buffer], { type: file.mimetype }), file.originalname || "upload.jpg");
  form.append("api_key", key);
  form.append("timestamp", String(timestamp));
  form.append("folder", folder);
  form.append("signature", signature);
  const res = await fetch(`https://api.cloudinary.com/v1_1/${cloud}/image/upload`, { method: "POST", body: form });
  const data = await res.json();
  if (!res.ok || !data.secure_url) {
    const err = new Error(data.error && data.error.message ? data.error.message : "Cloudinary upload failed.");
    err.status = 502;
    throw err;
  }
  return data.secure_url;
}

async function storeUpload(file) {
  if (!file) {
    const err = new Error("Choose a photo to upload.");
    err.status = 400;
    throw err;
  }
  if (!ALLOWED_MIME.has(file.mimetype)) {
    const err = new Error("Use a JPG, PNG, WEBP or GIF photo.");
    err.status = 400;
    throw err;
  }
  if (cloudinaryReady()) return uploadToCloudinary(file);
  const id = uid("img");
  await store.saveMedia(id, file.mimetype, file.buffer);
  return `/media/${id}`;
}

function blockedStatic(reqPath) {
  return (
    reqPath === "/server.js" ||
    reqPath === "/package.json" ||
    reqPath === "/package-lock.json" ||
    reqPath === "/README.md" ||
    (reqPath.startsWith("/lib/") && reqPath !== "/lib/cake-math.js") ||
    reqPath.startsWith("/data/") ||
    reqPath.startsWith("/node_modules/") ||
    reqPath.startsWith("/.git")
  );
}

async function main() {
  const created = await createStore();
  store = created.store;
  catalog = created.catalog;

  const app = express();
  app.set("trust proxy", 1);
  app.disable("x-powered-by");
  app.use(cookieParser());
  app.use(express.json({ limit: "1mb" }));

  app.get("/api/health", (_req, res) => {
    res.json({ ok: true, storage: store.kind });
  });

  app.get("/api/catalog", (_req, res) => {
    res.set("Cache-Control", "no-store");
    res.json(publicCatalog());
  });

  app.get("/media/:id", async (req, res) => {
    const media = await store.getMedia(req.params.id);
    if (!media) return res.status(404).end();
    res.set("Content-Type", media.mime);
    res.set("Cache-Control", "public, max-age=31536000, immutable");
    res.send(media.bytes);
  });

  app.get("/api/admin/session", (req, res) => {
    res.json({
      locked: adminLocked(),
      authenticated: !adminLocked() && Boolean(readSession(req.cookies[COOKIE])),
    });
  });

  app.post("/api/admin/login", (req, res) => {
    if (adminLocked()) return res.status(503).json({ error: "Admin is locked until ADMIN_PASSWORD is set." });
    const ip = clientIp(req);
    if (tooManyLogins(ip)) return res.status(429).json({ error: "Too many login attempts. Try again later." });
    if (!passwordsMatch(req.body && req.body.password, adminPassword())) {
      noteLoginFailure(ip);
      return res.status(401).json({ error: "Wrong password." });
    }
    clearLogins(ip);
    res.cookie(COOKIE, signSession(), cookieOptions());
    res.json({ ok: true });
  });

  app.post("/api/admin/logout", (req, res) => {
    res.clearCookie(COOKIE, { path: "/", sameSite: "lax", secure: isProd() });
    res.json({ ok: true });
  });

  app.get("/api/admin/catalog", requireAdmin, (_req, res) => {
    res.set("Cache-Control", "no-store");
    res.json(adminCatalog());
  });

  app.put("/api/admin/settings", requireAdmin, async (req, res) => {
    const body = req.body || {};
    const next = { ...DEFAULT_SETTINGS, ...catalog.settings };
    if (body.whatsapp != null) next.whatsapp = String(body.whatsapp).replace(/\D/g, "").slice(0, 16);
    if (body.email != null) next.email = cleanText(body.email, 120);
    if (body.instagramHandle != null) next.instagramHandle = cleanText(body.instagramHandle, 60).replace(/^@/, "");
    if (body.instagramUrl != null) next.instagramUrl = cleanText(body.instagramUrl, 200);
    if (body.heroEyebrow != null) next.heroEyebrow = cleanText(body.heroEyebrow, 80);
    if (body.heroTitle != null) next.heroTitle = cleanText(body.heroTitle, 80);
    if (body.heroEmphasis != null) next.heroEmphasis = cleanText(body.heroEmphasis, 80);
    if (body.heroText != null) next.heroText = cleanText(body.heroText, 400);
    if (!next.whatsapp) return res.status(400).json({ error: "WhatsApp number is required." });
    catalog.settings = next;
    await persist();
    res.json({ settings: catalog.settings });
  });

  app.post("/api/admin/categories", requireAdmin, async (req, res) => {
    const name = cleanText(req.body && req.body.name, 60);
    const section = SECTIONS.has(req.body && req.body.section) ? req.body.section : "menu";
    if (!name) return res.status(400).json({ error: "Category name is required." });
    const idBase = slugify(name);
    let id = idBase;
    let n = 2;
    while (findCategory(id)) id = `${idBase}-${n++}`;
    const category = {
      id,
      name,
      slug: id,
      section,
      sortOrder: nextSort(catalog.categories, "section", section),
      hidden: false,
    };
    catalog.categories.push(category);
    await persist();
    res.status(201).json({ category });
  });

  app.put("/api/admin/categories/:id", requireAdmin, async (req, res) => {
    const category = findCategory(req.params.id);
    if (!category) return res.status(404).json({ error: "Category not found." });
    if (req.body.name != null) {
      const name = cleanText(req.body.name, 60);
      if (!name) return res.status(400).json({ error: "Category name is required." });
      category.name = name;
    }
    if (req.body.section != null) {
      if (!SECTIONS.has(req.body.section)) return res.status(400).json({ error: "Unknown section." });
      category.section = req.body.section;
    }
    if (req.body.hidden != null) category.hidden = Boolean(req.body.hidden);
    await persist();
    res.json({ category });
  });

  app.delete("/api/admin/categories/:id", requireAdmin, async (req, res) => {
    const category = findCategory(req.params.id);
    if (!category) return res.status(404).json({ error: "Category not found." });
    catalog.categories = catalog.categories.filter((c) => c.id !== category.id);
    catalog.products = catalog.products.filter((p) => p.categoryId !== category.id);
    await persist();
    res.json({ ok: true });
  });

  app.post("/api/admin/categories/reorder", requireAdmin, async (req, res) => {
    const ids = Array.isArray(req.body && req.body.ids) ? req.body.ids : [];
    ids.forEach((id, i) => {
      const category = findCategory(id);
      if (category) category.sortOrder = i;
    });
    await persist();
    res.json({ ok: true });
  });

  app.post("/api/admin/products", requireAdmin, async (req, res) => {
    const body = req.body || {};
    const category = findCategory(body.categoryId);
    if (!category) return res.status(400).json({ error: "Choose a category." });
    const name = cleanText(body.name, 80);
    if (!name) return res.status(400).json({ error: "Product name is required." });
    const { price, priceMode } = parsePrice(body);
    const product = {
      id: uid("prd"),
      categoryId: category.id,
      name,
      description: cleanText(body.description, 400),
      price,
      priceMode,
      image: cleanText(body.image, 500),
      sortOrder: nextSort(catalog.products, "categoryId", category.id),
      hidden: Boolean(body.hidden),
    };
    catalog.products.push(product);
    await persist();
    res.status(201).json({ product });
  });

  app.put("/api/admin/products/:id", requireAdmin, async (req, res) => {
    const product = findProduct(req.params.id);
    if (!product) return res.status(404).json({ error: "Product not found." });
    const body = req.body || {};
    if (body.categoryId != null) {
      if (!findCategory(body.categoryId)) return res.status(400).json({ error: "Choose a category." });
      product.categoryId = body.categoryId;
    }
    if (body.name != null) {
      const name = cleanText(body.name, 80);
      if (!name) return res.status(400).json({ error: "Product name is required." });
      product.name = name;
    }
    if (body.description != null) product.description = cleanText(body.description, 400);
    if (body.priceMode != null || body.price != null) {
      const parsed = parsePrice({ priceMode: body.priceMode ?? product.priceMode, price: body.price ?? product.price });
      product.priceMode = parsed.priceMode;
      product.price = parsed.price;
    }
    if (body.image != null) product.image = cleanText(body.image, 500);
    if (body.hidden != null) product.hidden = Boolean(body.hidden);
    await persist();
    res.json({ product });
  });

  app.delete("/api/admin/products/:id", requireAdmin, async (req, res) => {
    const product = findProduct(req.params.id);
    if (!product) return res.status(404).json({ error: "Product not found." });
    catalog.products = catalog.products.filter((p) => p.id !== product.id);
    await persist();
    res.json({ ok: true });
  });

  app.post("/api/admin/products/reorder", requireAdmin, async (req, res) => {
    const ids = Array.isArray(req.body && req.body.ids) ? req.body.ids : [];
    ids.forEach((id, i) => {
      const product = findProduct(id);
      if (product) product.sortOrder = i;
    });
    await persist();
    res.json({ ok: true });
  });

  app.put("/api/admin/designer", requireAdmin, async (req, res) => {
    catalog.designer = sanitizeDesigner(req.body || {});
    await persist();
    res.json({ designer: catalog.designer });
  });

  const referenceHits = new Map();
  app.post("/api/reference", upload.single("photo"), async (req, res) => {
    try {
      const ip = clientIp(req);
      const now = Date.now();
      const rec = referenceHits.get(ip);
      if (!rec || now - rec.start > 15 * 60 * 1000) referenceHits.set(ip, { start: now, count: 1 });
      else {
        rec.count += 1;
        if (rec.count > 8) return res.status(429).json({ error: "Too many photo uploads. Try again later." });
      }
      const url = await storeUpload(req.file);
      const absolute = url.startsWith("http") ? url : `${req.protocol}://${req.get("host")}${url}`;
      res.json({ url: absolute });
    } catch (err) {
      res.status(err.status || 500).json({ error: err.message || "Upload failed." });
    }
  });

  app.post("/api/admin/upload", requireAdmin, upload.single("photo"), async (req, res) => {
    try {
      const url = await storeUpload(req.file);
      res.json({ url });
    } catch (err) {
      res.status(err.status || 500).json({ error: err.message || "Upload failed." });
    }
  });

  app.get(["/admin", "/admin/"], (_req, res) => {
    res.sendFile(path.join(ROOT, "admin.html"));
  });

  app.use((req, res, next) => {
    if (blockedStatic(req.path)) return res.status(404).end();
    next();
  });

  app.use(express.static(ROOT, { index: "index.html", extensions: ["html"] }));

  app.use((err, _req, res, _next) => {
    const status = err.status || (err.code === "LIMIT_FILE_SIZE" ? 400 : 500);
    res.status(status).json({ error: err.message || "Something went wrong." });
  });

  app.listen(PORT, "0.0.0.0", () => {
    console.log(`Heavora's Cravings listening on ${PORT} (${store.kind} store)`);
  });
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
