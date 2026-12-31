(function (root, factory) {
  const api = factory();
  if (typeof module !== "undefined" && module.exports) module.exports = api;
  root.CakeMath = api;
})(typeof globalThis !== "undefined" ? globalThis : this, function () {
  const HEART_AREA = 0.72;
  const HEAVY = new Set(["strawberries", "macarons", "flowers", "topper-star", "topper-heart"]);

  function num(value, fallback) {
    const n = Number(value);
    return Number.isFinite(n) ? n : fallback;
  }

  function tierDiameters(design) {
    const tiers = Math.max(1, Math.min(3, num(design.tiers, 1)));
    const base = Math.max(4, num(design.size, 8));
    return Array.from({ length: tiers }, (_, i) => Math.max(4, base - 2 * i));
  }

  function tierHeight(config) {
    return Math.max(2, num(config && config.tierHeightIn, 4));
  }

  function tierArea(shape, diameter) {
    if (shape === "square") return diameter * diameter;
    if (shape === "heart") return HEART_AREA * diameter * diameter;
    return Math.PI * (diameter / 2) * (diameter / 2);
  }

  function tierPerimeter(shape, diameter) {
    if (shape === "square") return 4 * diameter;
    if (shape === "heart") return 3.6 * diameter;
    return Math.PI * diameter;
  }

  function cakeVolume(design, config) {
    const h = tierHeight(config);
    return tierDiameters(design).reduce((sum, d) => sum + tierArea(design.shape, d) * h, 0);
  }

  function frostingArea(design, config) {
    const h = tierHeight(config);
    return tierDiameters(design).reduce((sum, d) => sum + tierPerimeter(design.shape, d) * h + tierArea(design.shape, d), 0);
  }

  function portionVolume(design, config) {
    const style = design.portionStyle === "wedding" || design.occasion === "Wedding" ? "wedding" : "party";
    const portions = (config && config.portions) || {};
    return Math.max(1, num(portions[style], style === "wedding" ? 4 : 8));
  }

  function cakeServings(design, config) {
    return Math.max(1, Math.floor(cakeVolume(design, config) / portionVolume(design, config)));
  }

  function priceOf(list, name) {
    const item = (list || []).find((x) => x.name === name);
    return item ? num(item.price, 0) : 0;
  }

  function roundPrice(value, roundTo) {
    const step = Math.max(1, num(roundTo, 500));
    return Math.round(value / step) * step;
  }

  function hoursUntil(date, now) {
    if (!date) return Infinity;
    return (new Date(date + "T12:00:00") - (now || new Date())) / 36e5;
  }

  function simpleBreakdown(design, config, now) {
    const rows = [];
    tierDiameters(design).forEach((size, i) => {
      const price = num((config.tierPrices || {})[size], 0);
      rows.push([`${size}″ tier${design.tiers > 1 ? ` (${i + 1})` : ""}`, price]);
    });
    const shape = (config.shapes || []).find((s) => s.id === design.shape);
    if (shape && shape.price) rows.push([`${shape.name} shape`, shape.price]);
    const flavour = priceOf(config.flavours, design.flavour);
    if (flavour) rows.push([`${design.flavour} flavour`, flavour]);
    const filling = priceOf(config.fillings, design.filling);
    if (filling) rows.push([`${design.filling} filling`, filling]);
    const frost = priceOf(config.frostings, design.frosting);
    if (frost) rows.push([`${design.frosting} × ${design.tiers}`, frost * design.tiers]);
    (design.toppings || []).forEach((id) => {
      const topping = (config.toppings || []).find((t) => t.id === id);
      if (topping) rows.push([topping.name, num(topping.price, 0)]);
    });
    if (design.message) rows.push(["Custom message", num(config.messagePrice, 0)]);
    if (hoursUntil(design.date, now) < 48) rows.push(["Rush fee", num(config.rushFee, 0)]);
    return rows;
  }

  function costBreakdown(design, config, now) {
    const cost = config.cost || {};
    const volume = cakeVolume(design, config);
    const area = frostingArea(design, config);
    const flavourRate = num((cost.flavourPerCubicInch || {})[design.flavour], num(cost.defaultFlavourPerCubicInch, 55));
    const fillingRate = num((cost.fillingPerCubicInch || {})[design.filling], 0);
    const frostRate = num((cost.frostingPerSqInch || {})[design.frosting], num(cost.defaultFrostingPerSqInch, 18));
    const rows = [
      [`Cake and filling (${Math.round(volume)} cubic inches)`, Math.round(volume * (flavourRate + fillingRate))],
      [`Frosting (${Math.round(area)} square inches)`, Math.round(area * frostRate)],
      [`Finishing, ${design.tiers} tier${design.tiers > 1 ? "s" : ""}`, Math.round(design.tiers * num(cost.labourPerTier, 1800))],
    ];
    const shape = (config.shapes || []).find((s) => s.id === design.shape);
    if (shape && shape.price) rows.push([`${shape.name} shape`, shape.price]);
    (design.toppings || []).forEach((id) => {
      const topping = (config.toppings || []).find((t) => t.id === id);
      if (topping) rows.push([topping.name, num(topping.price, 0)]);
    });
    if (design.message) rows.push(["Custom message", num(config.messagePrice, 0)]);
    if (hoursUntil(design.date, now) < 48) rows.push(["Rush fee", num(config.rushFee, 0)]);
    const subtotal = rows.reduce((sum, row) => sum + row[1], 0);
    const margin = Math.round(subtotal * (num(cost.marginPercent, 30) / 100));
    rows.push(["Kitchen margin", margin]);
    return rows;
  }

  function cakeBreakdown(design, config, now) {
    return config.pricingMode === "cost" ? costBreakdown(design, config, now) : simpleBreakdown(design, config, now);
  }

  function cakeEstimate(design, config, now) {
    const total = cakeBreakdown(design, config, now).reduce((sum, row) => sum + row[1], 0);
    return roundPrice(total, config.roundTo);
  }

  function planForGuests(guests, design, config) {
    const count = Math.max(1, num(guests, 1));
    const options = [];
    const sizes = config.sizes || [];
    for (let tiers = 1; tiers <= num(config.maxTiers, 3); tiers++) {
      for (const size of sizes) {
        if (tiers === 3 && size.inches < 8) continue;
        const candidate = { ...design, size: size.inches, tiers };
        const servings = cakeServings(candidate, config);
        if (servings >= count) {
          options.push({
            size: size.inches,
            tiers,
            servings,
            price: cakeEstimate(candidate, config),
            spare: servings - count,
          });
        }
      }
    }
    options.sort((a, b) => a.price - b.price || a.spare - b.spare || a.tiers - b.tiers);
    return { best: options[0] || null, alternatives: options.slice(1, 3), guests: count };
  }

  function budgetDesign(budget, design, config) {
    const cap = Math.max(0, num(budget, 0));
    const decorSets = [
      design.toppings || [],
      (design.toppings || []).filter((id) => id === "sprinkles" || id === "candles"),
      [],
    ];
    const candidates = [];
    for (const size of config.sizes || []) {
      for (let tiers = 1; tiers <= num(config.maxTiers, 3); tiers++) {
        if (tiers === 3 && size.inches < 8) continue;
        decorSets.forEach((toppings, decorLevel) => {
          const candidate = { ...design, size: size.inches, tiers, toppings: toppings.slice() };
          const price = cakeEstimate(candidate, config);
          if (price <= cap) {
            candidates.push({
              design: candidate,
              price,
              servings: cakeServings(candidate, config),
              decorLevel,
            });
          }
        });
      }
    }
    candidates.sort((a, b) => b.servings - a.servings || a.decorLevel - b.decorLevel || a.price - b.price);
    const best = candidates[0] || null;
    const tradeoffs = [];
    if (best) {
      if (best.design.size < design.size) tradeoffs.push(`a ${best.design.size}″ cake instead of ${design.size}″`);
      if (best.design.tiers < design.tiers) tradeoffs.push(`${best.design.tiers} tier${best.design.tiers > 1 ? "s" : ""} instead of ${design.tiers}`);
      if (best.decorLevel > 0) tradeoffs.push(best.decorLevel === 2 ? "no extra decorations" : "simpler decorations");
    }
    return { best, tradeoffs, budget: cap };
  }

  function relativeLuminance(hex) {
    const raw = String(hex || "#000000").replace("#", "");
    const rgb = [0, 2, 4].map((i) => {
      const c = parseInt(raw.slice(i, i + 2), 16) / 255;
      return c <= 0.03928 ? c / 12.92 : Math.pow((c + 0.055) / 1.055, 2.4);
    });
    return 0.2126 * rgb[0] + 0.7152 * rgb[1] + 0.0722 * rgb[2];
  }

  function contrastRatio(a, b) {
    const l1 = relativeLuminance(a);
    const l2 = relativeLuminance(b);
    const light = Math.max(l1, l2);
    const dark = Math.min(l1, l2);
    return (light + 0.05) / (dark + 0.05);
  }

  function messageFit(design, config) {
    const text = String(design.message || "");
    if (!text) return { fits: true, scale: 1, needed: 0, available: 0 };
    const diameters = tierDiameters(design);
    const tierIndex = design.msgPlace === "Top" ? diameters.length - 1 : Math.min(Math.max(1, num(design.msgTier, 1)), diameters.length) - 1;
    const diameter = diameters[tierIndex];
    const available = design.msgPlace === "Top" ? diameter * 0.78 : tierPerimeter(design.shape, diameter) * 0.42;
    const widthFactor = design.msgFont === "Script" ? 0.42 : 0.52;
    const needed = text.length * widthFactor;
    const scale = Math.min(1, available / Math.max(needed, 0.01));
    return { fits: needed <= available, scale: Math.max(0.55, scale), needed, available, text };
  }

  function designChecks(design, config) {
    const checks = [];
    const diameters = tierDiameters(design);
    for (let i = 1; i < diameters.length; i++) {
      if (diameters[i] > diameters[i - 1] * 0.8) {
        checks.push({ id: "tiers", level: "warn", text: "The upper tier is quite wide for the one below. A smaller top tier will stand more safely.", fix: "safer-tiers" });
      }
    }
    if (design.shape === "heart" && design.tiers > 2) {
      checks.push({ id: "heart", level: "warn", text: "A heart cake is happiest with one or two tiers. Two tiers will be steadier.", fix: "two-tiers" });
    }
    const heavy = (design.toppings || []).filter((id) => HEAVY.has(id));
    if (heavy.length > 3) {
      checks.push({ id: "heavy", level: "warn", text: "That is a lot of heavy decorations for the top. Removing one will keep the cake steadier.", fix: "trim-heavy" });
    }
    const fit = messageFit(design, config);
    if (design.message && !fit.fits) {
      checks.push({ id: "text", level: "warn", text: "This message is a little long for that spot. We can shrink the lettering, or you can shorten the words.", fix: "fit-text", scale: fit.scale });
    }
    if (design.message && contrastRatio(design.colourHex || "#f6ead6", design.msgColourHex || "#3a1f12") < 2.4) {
      checks.push({ id: "contrast", level: "warn", text: "The writing may be hard to read on this frosting colour. A stronger contrast will show up better.", fix: "contrast" });
    }
    return { checks, fit };
  }

  function suggestContrast(design, config) {
    const frosting = design.colourHex || "#f6ead6";
    const options = config.textColours || [];
    return options.slice().sort((a, b) => contrastRatio(frosting, b.hex) - contrastRatio(frosting, a.hex))[0] || null;
  }

  function paletteFor(design) {
    const hex = (design.colourHex || "#f6ead6").toLowerCase();
    const dark = relativeLuminance(hex) < 0.25;
    if (dark) return { text: ["#ffffff", "#d4a24c", "#f2c4c8"], decor: ["gold", "flowers", "strawberries"] };
    if (hex === "#b8283a" || hex === "#f2c4c8") return { text: ["#3a1f12", "#ffffff", "#d4a24c"], decor: ["strawberries", "flowers", "gold"] };
    return { text: ["#3a1f12", "#b8283a", "#d4a24c"], decor: ["sprinkles", "macarons", "candles"] };
  }

  function themeDecor(occasion) {
    if (occasion === "Wedding") return ["flowers", "gold"];
    if (occasion === "Birthday") return ["drip", "sprinkles", "candles"];
    if (occasion === "Anniversary") return ["strawberries", "flowers", "topper-heart"];
    return ["sprinkles", "candles"];
  }

  function noticeDays(design, config) {
    const lead = config.leadTime || {};
    let days = Math.max(1, num(lead.minNoticeDays, 3));
    if (design.tiers > 1) days += (design.tiers - 1) * num(lead.extraDaysPerTier, 1);
    if ((design.toppings || []).length >= 3) days += num(lead.extraDaysIfDecor, 1);
    if (design.frosting === "Fondant" || design.occasion === "Wedding") days += num(lead.extraDaysFondant, 2);
    return days;
  }

  function earliestDate(design, config, now) {
    const start = now ? new Date(now) : new Date();
    const date = new Date(start.getFullYear(), start.getMonth(), start.getDate() + noticeDays(design, config));
    const mm = String(date.getMonth() + 1).padStart(2, "0");
    const dd = String(date.getDate()).padStart(2, "0");
    return `${date.getFullYear()}-${mm}-${dd}`;
  }

  function dateCheck(design, config, now) {
    const earliest = earliestDate(design, config, now);
    if (!design.date) return { ok: true, earliest, days: noticeDays(design, config), text: `This design needs about ${noticeDays(design, config)} days. The earliest date is ${earliest}.` };
    if (design.date < earliest) return { ok: false, earliest, days: noticeDays(design, config), text: `That date is too soon for this design. The earliest we can do is ${earliest}.` };
    return { ok: true, earliest, days: noticeDays(design, config), text: `Good news: ${design.date} works for this design.` };
  }

  function bakeEstimate(design, config) {
    const volume = cakeVolume(design, config);
    return {
      volume: Math.round(volume),
      flourG: Math.round(volume * 7.5),
      sugarG: Math.round(volume * 6.5),
      butterG: Math.round(volume * 5.5),
      eggs: Math.max(2, Math.round(volume / 45)),
      note: "Rough bake estimate for the kitchen, not a customer quote.",
    };
  }

  return {
    tierDiameters,
    cakeVolume,
    frostingArea,
    cakeServings,
    cakeBreakdown,
    cakeEstimate,
    planForGuests,
    budgetDesign,
    contrastRatio,
    messageFit,
    designChecks,
    suggestContrast,
    paletteFor,
    themeDecor,
    noticeDays,
    earliestDate,
    dateCheck,
    bakeEstimate,
  };
});
