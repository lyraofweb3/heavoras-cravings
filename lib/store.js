"use strict";

const fs = require("fs");
const path = require("path");
const { seedCatalog, DEFAULT_SETTINGS } = require("./seed");
const { defaultDesigner, sanitizeDesigner } = require("./designer");

const DATA_DIR = path.join(__dirname, "..", "data");
const FILE_STORE = path.join(DATA_DIR, "store.json");
const MEDIA_DIR = path.join(DATA_DIR, "uploads");

function uid(prefix) {
  return `${prefix}-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 8)}`;
}

function slugify(name) {
  return String(name || "")
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-|-$/g, "")
    .slice(0, 48) || "item";
}

function clone(value) {
  return JSON.parse(JSON.stringify(value));
}

function ensureDirs() {
  fs.mkdirSync(DATA_DIR, { recursive: true });
  fs.mkdirSync(MEDIA_DIR, { recursive: true });
}

function normalizeCatalog(raw) {
  const seed = seedCatalog();
  const categories = Array.isArray(raw && raw.categories) ? raw.categories : seed.categories;
  const products = Array.isArray(raw && raw.products) ? raw.products : seed.products;
  const settings = { ...DEFAULT_SETTINGS, ...(raw && raw.settings ? raw.settings : {}) };
  const designer = sanitizeDesigner(raw && raw.designer ? raw.designer : defaultDesigner());
  return { categories, products, settings, designer };
}

class FileStore {
  constructor() {
    this.kind = "file";
  }

  async init() {
    ensureDirs();
    if (!fs.existsSync(FILE_STORE)) {
      const seeded = seedCatalog();
      this.write(seeded);
      return seeded;
    }
    const raw = JSON.parse(fs.readFileSync(FILE_STORE, "utf8"));
    const catalog = normalizeCatalog(raw);
    if (!raw.designer) this.write(catalog);
    return catalog;
  }

  write(catalog) {
    ensureDirs();
    fs.writeFileSync(FILE_STORE, JSON.stringify(catalog, null, 2));
  }

  async save(catalog) {
    this.write(catalog);
  }

  async saveMedia(id, mime, bytes) {
    ensureDirs();
    fs.writeFileSync(path.join(MEDIA_DIR, id), bytes);
    fs.writeFileSync(path.join(MEDIA_DIR, `${id}.json`), JSON.stringify({ mime }));
  }

  async getMedia(id) {
    const file = path.join(MEDIA_DIR, id);
    const meta = path.join(MEDIA_DIR, `${id}.json`);
    if (!fs.existsSync(file) || !fs.existsSync(meta)) return null;
    return {
      mime: JSON.parse(fs.readFileSync(meta, "utf8")).mime || "application/octet-stream",
      bytes: fs.readFileSync(file),
    };
  }
}

class PgStore {
  constructor(pool) {
    this.kind = "postgres";
    this.pool = pool;
  }

  async init() {
    await this.pool.query(`
      CREATE TABLE IF NOT EXISTS categories (
        id TEXT PRIMARY KEY,
        name TEXT NOT NULL,
        slug TEXT NOT NULL,
        section TEXT NOT NULL,
        sort_order INTEGER NOT NULL DEFAULT 0,
        hidden BOOLEAN NOT NULL DEFAULT FALSE
      );
      CREATE TABLE IF NOT EXISTS products (
        id TEXT PRIMARY KEY,
        category_id TEXT NOT NULL REFERENCES categories(id) ON DELETE CASCADE,
        name TEXT NOT NULL,
        description TEXT NOT NULL DEFAULT '',
        price INTEGER,
        price_mode TEXT NOT NULL DEFAULT 'fixed',
        image TEXT NOT NULL DEFAULT '',
        sort_order INTEGER NOT NULL DEFAULT 0,
        hidden BOOLEAN NOT NULL DEFAULT FALSE
      );
      CREATE TABLE IF NOT EXISTS settings (
        key TEXT PRIMARY KEY,
        value TEXT NOT NULL
      );
      CREATE TABLE IF NOT EXISTS media (
        id TEXT PRIMARY KEY,
        mime TEXT NOT NULL,
        bytes BYTEA NOT NULL,
        created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
      );
      CREATE TABLE IF NOT EXISTS designer_config (
        id INTEGER PRIMARY KEY,
        data JSONB NOT NULL
      );
    `);

    const { rows } = await this.pool.query("SELECT COUNT(*)::int AS n FROM categories");
    if (!rows[0].n) {
      const seeded = seedCatalog();
      await this.save(seeded);
      return seeded;
    }
    return this.load();
  }

  async load() {
    const cats = await this.pool.query("SELECT * FROM categories ORDER BY sort_order, name");
    const products = await this.pool.query("SELECT * FROM products ORDER BY sort_order, name");
    const settingsRows = await this.pool.query("SELECT key, value FROM settings");
    const settings = { ...DEFAULT_SETTINGS };
    for (const row of settingsRows.rows) settings[row.key] = row.value;
    const designerRows = await this.pool.query("SELECT data FROM designer_config WHERE id = 1");
    const designer = sanitizeDesigner(designerRows.rows[0] ? designerRows.rows[0].data : defaultDesigner());
    if (!designerRows.rows[0]) {
      await this.pool.query(
        "INSERT INTO designer_config (id, data) VALUES (1, $1::jsonb) ON CONFLICT (id) DO NOTHING",
        [JSON.stringify(designer)]
      );
    }
    return {
      categories: cats.rows.map((r) => ({
        id: r.id,
        name: r.name,
        slug: r.slug,
        section: r.section,
        sortOrder: r.sort_order,
        hidden: r.hidden,
      })),
      products: products.rows.map((r) => ({
        id: r.id,
        categoryId: r.category_id,
        name: r.name,
        description: r.description,
        price: r.price,
        priceMode: r.price_mode,
        image: r.image,
        sortOrder: r.sort_order,
        hidden: r.hidden,
      })),
      settings,
      designer,
    };
  }

  async save(catalog) {
    const client = await this.pool.connect();
    try {
      await client.query("BEGIN");
      await client.query("DELETE FROM products");
      await client.query("DELETE FROM categories");
      for (const c of catalog.categories) {
        await client.query(
          "INSERT INTO categories (id, name, slug, section, sort_order, hidden) VALUES ($1,$2,$3,$4,$5,$6)",
          [c.id, c.name, c.slug, c.section, c.sortOrder, !!c.hidden]
        );
      }
      for (const p of catalog.products) {
        await client.query(
          "INSERT INTO products (id, category_id, name, description, price, price_mode, image, sort_order, hidden) VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9)",
          [p.id, p.categoryId, p.name, p.description || "", p.price, p.priceMode || "fixed", p.image || "", p.sortOrder, !!p.hidden]
        );
      }
      for (const [key, value] of Object.entries(catalog.settings || {})) {
        await client.query(
          "INSERT INTO settings (key, value) VALUES ($1,$2) ON CONFLICT (key) DO UPDATE SET value = EXCLUDED.value",
          [key, String(value ?? "")]
        );
      }
      await client.query(
        "INSERT INTO designer_config (id, data) VALUES (1, $1::jsonb) ON CONFLICT (id) DO UPDATE SET data = EXCLUDED.data",
        [JSON.stringify(sanitizeDesigner(catalog.designer))]
      );
      await client.query("COMMIT");
    } catch (err) {
      await client.query("ROLLBACK");
      throw err;
    } finally {
      client.release();
    }
  }

  async saveMedia(id, mime, bytes) {
    await this.pool.query(
      "INSERT INTO media (id, mime, bytes) VALUES ($1,$2,$3) ON CONFLICT (id) DO UPDATE SET mime = EXCLUDED.mime, bytes = EXCLUDED.bytes",
      [id, mime, bytes]
    );
  }

  async getMedia(id) {
    const { rows } = await this.pool.query("SELECT mime, bytes FROM media WHERE id = $1", [id]);
    if (!rows[0]) return null;
    return { mime: rows[0].mime, bytes: rows[0].bytes };
  }
}

async function createStore() {
  if (process.env.DATABASE_URL) {
    const { Pool } = require("pg");
    const pool = new Pool({
      connectionString: process.env.DATABASE_URL,
      ssl: process.env.DATABASE_URL.includes("localhost") ? false : { rejectUnauthorized: false },
    });
    const store = new PgStore(pool);
    const catalog = await store.init();
    return { store, catalog };
  }
  const store = new FileStore();
  const catalog = await store.init();
  return { store, catalog };
}

module.exports = { createStore, uid, slugify, clone, DEFAULT_SETTINGS, sanitizeDesigner };
