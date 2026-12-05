import { test } from "node:test";
import assert from "node:assert/strict";
import { calculateBundle, checkStock, filterProducts, parseRamGb, searchProduct } from "./catalogue-queries.js";
import { catalogueTools } from "./tools.js";

function names(products) {
  return products.map((product) => product.name);
}

function toolNamed(name) {
  return catalogueTools.find((item) => item.name === name);
}

test("parseRamGb reads gigabytes and tolerates missing RAM", () => {
  assert.equal(parseRamGb("16GB"), 16);
  assert.equal(parseRamGb(" 8 gb "), 8);
  assert.equal(parseRamGb(undefined), null);
});

test("searchProduct finds by name regardless of case", () => {
  assert.equal(searchProduct("macbook air").product.price, 90000);
  assert.equal(searchProduct("asus").product.name, "ASUS Vivobook");
});

test("searchProduct reports unknown and ambiguous names", () => {
  assert.equal(searchProduct("Pixel").found, false);
  const ambiguous = searchProduct("book");
  assert.equal(ambiguous.found, false);
  assert.deepEqual(ambiguous.candidates, ["ASUS Vivobook", "MacBook Air"]);
});

test("filter includes a price equal to the budget and flags stock", () => {
  const laptops = filterProducts({ category: "laptop", maxPrice: 60000 });
  assert.deepEqual(names(laptops), ["Lenovo IdeaPad", "ASUS Vivobook", "Dell Inspiron"]);
  assert.equal(laptops.find((item) => item.name === "Dell Inspiron").inStock, false);
});

test("filter applies minimum RAM and excludes products without RAM", () => {
  assert.deepEqual(names(filterProducts({ category: "laptop", maxPrice: 60000, minRamGB: 16 })), ["ASUS Vivobook", "Dell Inspiron"]);
  assert.deepEqual(filterProducts({ category: "accessories", minRamGB: 8 }), []);
  assert.deepEqual(names(filterProducts({ category: " Accessories " })), ["Logitech Mouse", "Mechanical Keyboard"]);
});

test("checkStock reports out-of-stock products", () => {
  assert.deepEqual(checkStock("Dell Inspiron"), { found: true, name: "Dell Inspiron", stock: 0, inStock: false });
  assert.equal(checkStock("Pixel").found, false);
});

test("calculateBundle totals quantities", () => {
  const bundle = calculateBundle(
    [
      { productName: "ASUS Vivobook", quantity: 1 },
      { productName: "Logitech Mouse", quantity: 2 },
      { productName: "Pixel", quantity: 1 },
    ],
    60000,
  );
  assert.equal(bundle.total, 58000);
  assert.deepEqual(bundle.unknown, ["Pixel"]);
  assert.equal(bundle.items[1].lineTotal, 3000);
});

test("calculateBundle checks a complete bundle against the budget", () => {
  const bundle = calculateBundle([{ productName: "ASUS Vivobook", quantity: 1 }, { productName: "Logitech Mouse", quantity: 2 }], 60000);
  assert.equal(bundle.complete, true);
  assert.equal(bundle.withinBudget, true);
});

test("calculateBundle reports how far a bundle exceeds the budget", () => {
  const bundle = calculateBundle([{ productName: "MacBook Air", quantity: 1 }], 60000);
  assert.equal(bundle.withinBudget, false);
  assert.equal(bundle.exceedsBy, 30000);
});

test("filter tool rejects string and negative prices", async () => {
  const filterTool = toolNamed("filter_products");
  await assert.rejects(filterTool.invoke({ category: "laptop", maxPrice: "60000" }));
  await assert.rejects(filterTool.invoke({ category: "laptop", maxPrice: -1 }));
});

test("bundle tool rejects zero quantity", async () => {
  await assert.rejects(toolNamed("calculate_bundle").invoke({ items: [{ productName: "ASUS Vivobook", quantity: 0 }] }));
});

test("custom tools use the contract names", () => {
  assert.deepEqual(names(catalogueTools), ["search_product", "filter_products", "check_stock", "calculate_bundle"]);
});

test("filter reports an unknown category instead of an empty list", () => {
  const result = filterProducts({ category: "phones" });
  assert.equal(result.found, false);
  assert.deepEqual(result.categories, ["laptop", "accessories"]);
});

test("bundle with unknown items is marked incomplete and gives no budget verdict", () => {
  const bundle = calculateBundle([{ productName: "MacBook Air", quantity: 1 }, { productName: "Pixel", quantity: 1 }], 95000);
  assert.equal(bundle.complete, false);
  assert.equal("withinBudget" in bundle, false);
});

test("product tools reject whitespace-only names", async () => {
  await assert.rejects(toolNamed("search_product").invoke({ productName: "   " }));
});
