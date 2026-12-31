"use strict";

const { defaultDesigner } = require("./designer");

const CLOUD = "https://res.cloudinary.com/jnciah3k/image/upload/f_auto,q_auto";

const DEFAULT_SETTINGS = {
  whatsapp: "2349068563859",
  email: "hello@example.com",
  instagramHandle: "",
  instagramUrl: "",
  heroEyebrow: "Cakes · Snacks · Sweet Treats",
  heroTitle: "Every bite,",
  heroEmphasis: "a little indulgence.",
  heroText: "Rich chocolate cakes, golden meat pies, fluffy puff-puff and treats baked fresh to order, just for your cravings.",
};

function cat(id, name, section, sortOrder) {
  return { id, name, slug: id, section, sortOrder, hidden: false };
}

function item(id, categoryId, name, description, price, priceMode, image, sortOrder) {
  return { id, categoryId, name, description, price, priceMode, image, sortOrder, hidden: false };
}

function seedCatalog() {
  const categories = [
    cat("cakes", "Cakes", "menu", 0),
    cat("snacks", "Snacks", "menu", 1),
    cat("sweet-treats", "Sweet Treats", "menu", 2),
    cat("donuts", "Donuts", "menu", 3),
    cat("surprise-packages", "Surprise Packages", "surprise", 0),
    cat("wedding-decoration", "Wedding Decoration", "wedding", 1),
    cat("modern-catering", "Modern Catering", "catering", 2),
  ];

  const products = [
    item("chocolate-fudge-cake", "cakes", "Chocolate Fudge Cake", "Rich, moist chocolate layers with fudge frosting.", 15000, "fixed", `${CLOUD}/v1797771662/heavoras-cravings/hero-chocolate-cake.jpg`, 0),
    item("red-velvet-cake", "cakes", "Red Velvet Cake", "Velvety red crumb with cream cheese frosting (also as cupcakes).", 18000, "fixed", `${CLOUD}/v1797771670/heavoras-cravings/red-velvet.jpg`, 1),
    item("vanilla-celebration-cake", "cakes", "Vanilla Celebration Cake", "Classic vanilla sponge, custom decorated.", 14000, "fixed", `${CLOUD}/v1797771644/heavoras-cravings/celebration-cake.jpg`, 2),

    item("meat-pie", "snacks", "Meat Pie", "Buttery pastry filled with seasoned minced meat.", 800, "fixed", `${CLOUD}/v1797771665/heavoras-cravings/meat-pie.jpg`, 0),
    item("puff-puff", "snacks", "Puff-Puff (pack of 10)", "Soft, fluffy, golden Nigerian doughballs.", 1000, "fixed", `${CLOUD}/v1797771668/heavoras-cravings/puff-puff.jpg`, 1),
    item("chin-chin", "snacks", "Chin Chin (500g)", "Crunchy, lightly sweet fried bites.", 2500, "fixed", `${CLOUD}/v1797771646/heavoras-cravings/chin-chin.jpg`, 2),
    item("sausage-roll", "snacks", "Sausage Roll", "Flaky pastry wrapped around spiced sausage.", 700, "fixed", `${CLOUD}/v1797771672/heavoras-cravings/sausage-roll.jpg`, 3),

    item("cupcakes-6", "sweet-treats", "Cupcakes (box of 6)", "Assorted flavours with swirled frosting.", 6000, "fixed", `${CLOUD}/v1797771647/heavoras-cravings/cupcakes.jpg`, 0),
    item("glazed-doughnuts-6", "sweet-treats", "Glazed Doughnuts (box of 6)", "Soft doughnuts with sugar or chocolate glaze.", 4500, "fixed", `${CLOUD}/v1797771649/heavoras-cravings/doughnuts.jpg`, 1),
    item("cake-parfait", "sweet-treats", "Cake Parfait", "Layers of cake, cream and toppings in a cup.", 3500, "fixed", `${CLOUD}/v1797771667/heavoras-cravings/parfait.jpg`, 2),

    item("donut-glazed", "donuts", "Glazed Donuts", "Soft rings with a shiny sugar glaze.", 800, "fixed", "/assets/donut-glazed.jpg", 0),
    item("donut-chocolate", "donuts", "Chocolate Donuts", "Fluffy donuts finished with chocolate glaze.", 900, "fixed", "/assets/donut-chocolate.jpg", 1),
    item("donut-sugar", "donuts", "Sugar Donuts", "Warm donuts tossed in fine sugar.", 700, "fixed", "/assets/donut-sugar.jpg", 2),
    item("donut-filled", "donuts", "Filled Donuts", "Soft donuts filled with jam or custard.", 1000, "fixed", "/assets/donut-filled.jpg", 3),
    item("donut-sprinkle", "donuts", "Sprinkle Donuts", "Chocolate-glazed donuts with colourful sprinkles.", 1000, "fixed", "/assets/donut-sprinkle.jpg", 4),
    item("donut-box-6", "donuts", "Donut Box of 6", "A mixed box of six fresh donuts.", 4500, "fixed", "/assets/donut-box-6.jpg", 5),
    item("donut-box-12", "donuts", "Donut Box of 12", "A mixed box of twelve fresh donuts for sharing.", 8500, "fixed", "/assets/donut-box-12.jpg", 6),

    item("money-bouquet", "surprise-packages", "Money Bouquet", "A styled cash bouquet for birthdays, graduations and big surprises.", 25000, "from", "/assets/surprise-money-bouquet.jpg", 0),
    item("cake-snacks-box", "surprise-packages", "Cake + Snacks Box", "A celebration cake packed with favourite snacks in one gift box.", 18000, "from", "/assets/surprise-cake-snacks.jpg", 1),
    item("birthday-surprise", "surprise-packages", "Birthday Surprise", "Cake, treats and a personal note, ready to gift.", 22000, "from", "/assets/surprise-birthday.jpg", 2),
    item("breakfast-tray", "surprise-packages", "Breakfast Tray", "A morning tray with breakfast bites, fruit and a sweet treat.", 15000, "from", "/assets/surprise-breakfast.jpg", 3),
    item("valentine-box", "surprise-packages", "Valentine / Anniversary Box", "A romantic box of cake, sweets and a handwritten card.", 20000, "from", "/assets/surprise-valentine.jpg", 4),

    item("hall-decor", "wedding-decoration", "Hall Decor", "Full hall styling with drapes, florals and a coordinated colour theme.", 150000, "from", "/assets/wedding-hall.jpg", 0),
    item("table-setup", "wedding-decoration", "Table Setup", "Guest table settings, centrepieces and place styling.", 80000, "from", "/assets/wedding-table.jpg", 1),
    item("backdrop", "wedding-decoration", "Backdrop", "A photo backdrop with florals, lights or fabric.", 50000, "from", "/assets/wedding-backdrop.jpg", 2),
    item("flowers", "wedding-decoration", "Flowers", "Bouquets, aisle flowers and reception arrangements.", 35000, "from", "/assets/wedding-flowers.jpg", 3),
    item("cake-table-styling", "wedding-decoration", "Cake Table Styling", "Cake table dressing with florals, stands and finishing details.", 40000, "from", "/assets/wedding-cake-table.jpg", 4),

    item("small-chops", "modern-catering", "Small Chops", "Party platters of puff-puff, samosa, spring rolls and more.", 15000, "from", "/assets/catering-small-chops.jpg", 0),
    item("party-jollof", "modern-catering", "Party Jollof and Trays", "Party jollof rice and sharing trays for events.", 25000, "from", "/assets/catering-jollof.jpg", 1),
    item("event-catering", "modern-catering", "Event Catering Packages", "Full event catering, quoted for your guest count and menu.", null, "request", "/assets/catering-event.jpg", 2),
    item("dessert-tables", "modern-catering", "Dessert Tables", "A styled dessert table with cakes, donuts and sweet treats.", 45000, "from", "/assets/catering-dessert.jpg", 3),
  ];

  return {
    categories,
    products,
    settings: { ...DEFAULT_SETTINGS },
    designer: defaultDesigner(),
  };
}

module.exports = { seedCatalog, DEFAULT_SETTINGS };
