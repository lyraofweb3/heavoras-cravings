const $ = (id) => document.getElementById(id);
const state = { catalog: null, filter: "all" };

function showStatus(msg, isError) {
  const el = $("status");
  el.textContent = msg || "";
  el.style.color = isError ? "#c8283c" : "#3d6b3a";
}

async function api(path, opts = {}) {
  const res = await fetch(path, {
    credentials: "same-origin",
    headers: opts.body instanceof FormData ? undefined : { "Content-Type": "application/json" },
    ...opts,
  });
  const data = await res.json().catch(() => ({}));
  if (!res.ok) throw new Error(data.error || "Request failed");
  return data;
}

function naira(n) {
  return "₦" + Number(n).toLocaleString("en-NG");
}

function priceLabel(p) {
  if (p.priceMode === "request" || p.price == null) return "Price on request";
  return (p.priceMode === "from" ? "From " : "") + naira(p.price);
}

function catName(id) {
  return (state.catalog.categories.find((c) => c.id === id) || {}).name || "Uncategorised";
}

function fillCategorySelects() {
  const cats = state.catalog.categories;
  $("filter-cat").innerHTML = `<option value="all">All categories</option>` + cats.map((c) => `<option value="${c.id}">${c.name}</option>`).join("");
  $("filter-cat").value = state.filter;
  document.querySelector("#product-form [name=categoryId]").innerHTML = cats.map((c) => `<option value="${c.id}">${c.name}</option>`).join("");
}

function renderProducts() {
  const list = $("product-list");
  const products = state.catalog.products.filter((p) => state.filter === "all" || p.categoryId === state.filter);
  if (!products.length) {
    list.innerHTML = `<p class="muted">No products in this category yet.</p>`;
    return;
  }
  list.innerHTML = products.map((p, i) => `
    <article class="card">
      <img src="${p.image || ""}" alt="">
      <div>
        <h3>${escapeHtml(p.name)}</h3>
        <p>${escapeHtml(p.description || "")}</p>
        <div class="meta">
          <span class="pill">${escapeHtml(catName(p.categoryId))}</span>
          <span class="pill">${escapeHtml(priceLabel(p))}</span>
          ${p.hidden ? `<span class="pill hide">Hidden</span>` : ""}
        </div>
        <div class="row">
          <button type="button" data-edit="${p.id}">Edit</button>
          <button type="button" data-hide="${p.id}">${p.hidden ? "Show" : "Hide"}</button>
          <button type="button" data-up="${p.id}" ${i === 0 ? "disabled" : ""}>Up</button>
          <button type="button" data-down="${p.id}" ${i === products.length - 1 ? "disabled" : ""}>Down</button>
        </div>
      </div>
    </article>`).join("");
}

function renderCategories() {
  $("category-list").innerHTML = state.catalog.categories.map((c, i, arr) => `
    <article class="card" style="grid-template-columns:1fr">
      <div>
        <h3>${escapeHtml(c.name)}</h3>
        <div class="meta">
          <span class="pill">${escapeHtml(c.section)}</span>
          ${c.hidden ? `<span class="pill hide">Hidden</span>` : ""}
        </div>
        <div class="row">
          <button type="button" data-cat-hide="${c.id}">${c.hidden ? "Show" : "Hide"}</button>
          <button type="button" data-cat-up="${c.id}" ${i === 0 ? "disabled" : ""}>Up</button>
          <button type="button" data-cat-down="${c.id}" ${i === arr.length - 1 ? "disabled" : ""}>Down</button>
          <button type="button" data-cat-del="${c.id}">Delete</button>
        </div>
      </div>
    </article>`).join("");
}

function fillSettings() {
  const s = state.catalog.settings;
  const form = $("settings-form");
  ["whatsapp", "email", "instagramHandle", "instagramUrl", "heroEyebrow", "heroTitle", "heroEmphasis", "heroText"].forEach((k) => {
    form[k].value = s[k] || "";
  });
}

function escapeHtml(t) {
  return String(t ?? "").replace(/[&<>"]/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c]));
}

async function refresh() {
  state.catalog = await api("/api/admin/catalog");
  fillCategorySelects();
  renderProducts();
  renderCategories();
  fillSettings();
  fillDesigner();
}

function designerRow(group, index, item, fields) {
  return `<div class="drow" data-group="${group}" data-i="${index}">${fields.map((f) => `<label>${f.label}<input data-f="${f.key}" value="${escapeHtml(item[f.key] ?? "")}" ${f.type ? `type="${f.type}"` : ""}></label>`).join("")}</div>`;
}

function fillDesigner() {
  const d = state.catalog.designer;
  if (!d) return;
  const box = $("designer-fields");
  const section = (title, group, items, fields) => `<h3>${title}</h3>` + items.map((item, i) => designerRow(group, i, item, fields)).join("");
  box.innerHTML =
    section("Shapes", "shapes", d.shapes, [{ key: "name", label: "Name" }, { key: "price", label: "Price (₦)", type: "number" }]) +
    section("Sizes", "sizes", d.sizes, [{ key: "inches", label: "Inches", type: "number" }, { key: "price", label: "Base price (₦)", type: "number" }, { key: "servings", label: "Servings", type: "number" }]) +
    `<h3>Tier prices</h3>` + Object.keys(d.tierPrices).sort((a, b) => a - b).map((k) => `<label>${k}″ tier<input data-tier="${k}" type="number" value="${d.tierPrices[k]}"></label>`).join("") +
    section("Flavours", "flavours", d.flavours, [{ key: "name", label: "Name" }, { key: "price", label: "Price (₦)", type: "number" }]) +
    section("Fillings", "fillings", d.fillings, [{ key: "name", label: "Name" }, { key: "price", label: "Price (₦)", type: "number" }]) +
    section("Frostings", "frostings", d.frostings, [{ key: "name", label: "Name" }, { key: "price", label: "Price per tier (₦)", type: "number" }]) +
    section("Toppings", "toppings", d.toppings, [{ key: "name", label: "Name" }, { key: "price", label: "Price (₦)", type: "number" }]);
  $("designer-form").messagePrice.value = d.messagePrice;
  $("designer-form").rushFee.value = d.rushFee;
  $("designer-form").pricingMode.value = d.pricingMode || "simple";
  $("designer-form").tierHeightIn.value = d.tierHeightIn || 4;
  $("designer-form").partyPortion.value = (d.portions && d.portions.party) || 8;
  $("designer-form").weddingPortion.value = (d.portions && d.portions.wedding) || 4;
  $("designer-form").flavourRate.value = (d.cost && d.cost.defaultFlavourPerCubicInch) || 55;
  $("designer-form").frostRate.value = (d.cost && d.cost.defaultFrostingPerSqInch) || 18;
  $("designer-form").labourPerTier.value = (d.cost && d.cost.labourPerTier) || 1800;
  $("designer-form").marginPercent.value = (d.cost && d.cost.marginPercent) || 30;
  $("designer-form").minNoticeDays.value = (d.leadTime && d.leadTime.minNoticeDays) || 3;
}

function readDesigner() {
  const d = structuredClone(state.catalog.designer);
  document.querySelectorAll("#designer-fields .drow").forEach((row) => {
    const item = d[row.dataset.group][+row.dataset.i];
    row.querySelectorAll("input").forEach((input) => {
      item[input.dataset.f] = input.type === "number" ? Number(input.value) : input.value;
    });
  });
  document.querySelectorAll("#designer-fields [data-tier]").forEach((input) => {
    d.tierPrices[input.dataset.tier] = Number(input.value);
  });
  d.messagePrice = Number($("designer-form").messagePrice.value);
  d.rushFee = Number($("designer-form").rushFee.value);
  d.pricingMode = $("designer-form").pricingMode.value;
  d.tierHeightIn = Number($("designer-form").tierHeightIn.value);
  d.portions = { party: Number($("designer-form").partyPortion.value), wedding: Number($("designer-form").weddingPortion.value) };
  d.cost = {
    ...(d.cost || {}),
    defaultFlavourPerCubicInch: Number($("designer-form").flavourRate.value),
    defaultFrostingPerSqInch: Number($("designer-form").frostRate.value),
    labourPerTier: Number($("designer-form").labourPerTier.value),
    marginPercent: Number($("designer-form").marginPercent.value),
  };
  d.leadTime = { ...(d.leadTime || {}), minNoticeDays: Number($("designer-form").minNoticeDays.value) };
  return d;
}

function openEditor(product) {
  const form = $("product-form");
  $("editor-title").textContent = product ? "Edit product" : "Add product";
  form.id.value = product ? product.id : "";
  form.name.value = product ? product.name : "";
  form.categoryId.value = product ? product.categoryId : (state.filter !== "all" ? state.filter : (state.catalog.categories[0] || {}).id || "");
  form.description.value = product ? product.description : "";
  form.priceMode.value = product ? product.priceMode : "fixed";
  form.price.value = product && product.price != null ? product.price : "";
  form.image.value = product ? product.image : "";
  form.hidden.checked = product ? product.hidden : false;
  form.photo.value = "";
  $("price-wrap").hidden = form.priceMode.value === "request";
  const preview = $("photo-preview");
  if (product && product.image) { preview.src = product.image; preview.hidden = false; }
  else preview.hidden = true;
  $("delete-product").hidden = !product;
  $("editor").hidden = false;
}

function closeEditor() {
  $("editor").hidden = true;
}

async function moveProduct(id, dir) {
  const visible = state.catalog.products.filter((p) => state.filter === "all" || p.categoryId === state.filter);
  const i = visible.findIndex((p) => p.id === id);
  const j = i + dir;
  if (i < 0 || j < 0 || j >= visible.length) return;
  const ids = visible.map((p) => p.id);
  [ids[i], ids[j]] = [ids[j], ids[i]];
  await api("/api/admin/products/reorder", { method: "POST", body: JSON.stringify({ ids }) });
  await refresh();
}

async function moveCategory(id, dir) {
  const ids = state.catalog.categories.map((c) => c.id);
  const i = ids.indexOf(id);
  const j = i + dir;
  if (i < 0 || j < 0 || j >= ids.length) return;
  [ids[i], ids[j]] = [ids[j], ids[i]];
  await api("/api/admin/categories/reorder", { method: "POST", body: JSON.stringify({ ids }) });
  await refresh();
}

async function boot() {
  const session = await api("/api/admin/session");
  if (session.locked) {
    $("login-help").textContent = "Admin is locked because ADMIN_PASSWORD is not set on the server.";
    $("login-form").hidden = true;
    return;
  }
  if (session.authenticated) {
    $("login-panel").hidden = true;
    $("app").hidden = false;
    await refresh();
  }
}

$("login-form").addEventListener("submit", async (e) => {
  e.preventDefault();
  $("login-error").textContent = "";
  try {
    await api("/api/admin/login", { method: "POST", body: JSON.stringify({ password: e.target.password.value }) });
    $("login-panel").hidden = true;
    $("app").hidden = false;
    await refresh();
  } catch (err) {
    $("login-error").textContent = err.message;
  }
});

$("logout").addEventListener("click", async () => {
  await api("/api/admin/logout", { method: "POST", body: "{}" });
  location.reload();
});

document.querySelectorAll(".tab[data-view]").forEach((tab) => {
  tab.addEventListener("click", () => {
    document.querySelectorAll(".tab[data-view]").forEach((t) => t.classList.remove("active"));
    tab.classList.add("active");
    document.querySelectorAll(".view").forEach((v) => { v.hidden = v.id !== `view-${tab.dataset.view}`; });
    showStatus("");
  });
});

$("filter-cat").addEventListener("change", (e) => {
  state.filter = e.target.value;
  renderProducts();
});

$("add-product").addEventListener("click", () => openEditor(null));
$("close-editor").addEventListener("click", closeEditor);
$("editor").addEventListener("click", (e) => { if (e.target.id === "editor") closeEditor(); });

$("product-form").priceMode.addEventListener("change", (e) => {
  $("price-wrap").hidden = e.target.value === "request";
});

$("product-form").photo.addEventListener("change", (e) => {
  const file = e.target.files[0];
  if (!file) return;
  $("photo-preview").src = URL.createObjectURL(file);
  $("photo-preview").hidden = false;
});

$("product-form").addEventListener("submit", async (e) => {
  e.preventDefault();
  const form = e.target;
  try {
    let image = form.image.value;
    if (form.photo.files[0]) {
      const fd = new FormData();
      fd.append("photo", form.photo.files[0]);
      const uploaded = await api("/api/admin/upload", { method: "POST", body: fd });
      image = uploaded.url;
    }
    const payload = {
      name: form.name.value,
      categoryId: form.categoryId.value,
      description: form.description.value,
      priceMode: form.priceMode.value,
      price: form.price.value,
      image,
      hidden: form.hidden.checked,
    };
    if (form.id.value) await api(`/api/admin/products/${form.id.value}`, { method: "PUT", body: JSON.stringify(payload) });
    else await api("/api/admin/products", { method: "POST", body: JSON.stringify(payload) });
    closeEditor();
    await refresh();
    showStatus("Product saved. Refresh the public site to see it.");
  } catch (err) {
    showStatus(err.message, true);
  }
});

$("delete-product").addEventListener("click", async () => {
  const id = $("product-form").id.value;
  if (!id || !confirm("Delete this product?")) return;
  await api(`/api/admin/products/${id}`, { method: "DELETE" });
  closeEditor();
  await refresh();
  showStatus("Product deleted.");
});

$("product-list").addEventListener("click", async (e) => {
  const edit = e.target.dataset.edit;
  const hide = e.target.dataset.hide;
  const up = e.target.dataset.up;
  const down = e.target.dataset.down;
  try {
    if (edit) openEditor(state.catalog.products.find((p) => p.id === edit));
    if (hide) {
      const p = state.catalog.products.find((x) => x.id === hide);
      await api(`/api/admin/products/${hide}`, { method: "PUT", body: JSON.stringify({ hidden: !p.hidden }) });
      await refresh();
    }
    if (up) await moveProduct(up, -1);
    if (down) await moveProduct(down, 1);
  } catch (err) {
    showStatus(err.message, true);
  }
});

$("cat-form").addEventListener("submit", async (e) => {
  e.preventDefault();
  try {
    await api("/api/admin/categories", { method: "POST", body: JSON.stringify({ name: e.target.name.value, section: e.target.section.value }) });
    e.target.reset();
    await refresh();
    showStatus("Category added.");
  } catch (err) {
    showStatus(err.message, true);
  }
});

$("category-list").addEventListener("click", async (e) => {
  const hide = e.target.dataset.catHide;
  const up = e.target.dataset.catUp;
  const down = e.target.dataset.catDown;
  const del = e.target.dataset.catDel;
  try {
    if (hide) {
      const c = state.catalog.categories.find((x) => x.id === hide);
      await api(`/api/admin/categories/${hide}`, { method: "PUT", body: JSON.stringify({ hidden: !c.hidden }) });
      await refresh();
    }
    if (up) await moveCategory(up, -1);
    if (down) await moveCategory(down, 1);
    if (del && confirm("Delete this category and its products?")) {
      await api(`/api/admin/categories/${del}`, { method: "DELETE" });
      await refresh();
    }
  } catch (err) {
    showStatus(err.message, true);
  }
});

$("settings-form").addEventListener("submit", async (e) => {
  e.preventDefault();
  const f = e.target;
  try {
    await api("/api/admin/settings", {
      method: "PUT",
      body: JSON.stringify({
        whatsapp: f.whatsapp.value,
        email: f.email.value,
        instagramHandle: f.instagramHandle.value,
        instagramUrl: f.instagramUrl.value,
        heroEyebrow: f.heroEyebrow.value,
        heroTitle: f.heroTitle.value,
        heroEmphasis: f.heroEmphasis.value,
        heroText: f.heroText.value,
      }),
    });
    await refresh();
    showStatus("Settings saved. Refresh the public site to see them.");
  } catch (err) {
    showStatus(err.message, true);
  }
});

$("designer-form").addEventListener("submit", async (e) => {
  e.preventDefault();
  try {
    const saved = await api("/api/admin/designer", { method: "PUT", body: JSON.stringify(readDesigner()) });
    state.catalog.designer = saved.designer;
    fillDesigner();
    showStatus("Designer prices saved. Refresh the public site to see them.");
  } catch (err) {
    showStatus(err.message, true);
  }
});

boot().catch((err) => {
  $("login-error").textContent = err.message;
});
