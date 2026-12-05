import { CURRENCY, PRODUCTS } from "./catalogue.js";

function normalise(text) {
  return text.trim().toLowerCase();
}

function withStock(product) {
  return { ...product, currency: CURRENCY, inStock: product.stock > 0 };
}

export function parseRamGb(ram) {
  const match = /^\s*(\d+)\s*gb\s*$/i.exec(ram ?? "");
  return match ? Number(match[1]) : null;
}

export function searchProduct(productName) {
  const wanted = normalise(productName);
  const exact = PRODUCTS.find((product) => normalise(product.name) === wanted);
  if (exact) {
    return { found: true, product: withStock(exact) };
  }
  const partial = PRODUCTS.filter((product) => normalise(product.name).includes(wanted));
  if (partial.length === 1) {
    return { found: true, product: withStock(partial[0]) };
  }
  if (partial.length > 1) {
    return {
      found: false,
      message: "Several products match. Ask the customer which one they mean.",
      candidates: partial.map((product) => product.name),
    };
  }
  return { found: false, message: `No product named "${productName}" in the store catalogue.` };
}

export function filterProducts({ category, maxPrice, minRamGB }) {
  const wanted = normalise(category);
  const categories = [...new Set(PRODUCTS.map((product) => product.category))];
  if (!categories.includes(wanted)) {
    return { found: false, message: `The store has no "${category}" category.`, categories };
  }
  return PRODUCTS.filter((product) => {
    if (product.category !== wanted) return false;
    if (maxPrice !== undefined && product.price > maxPrice) return false;
    if (minRamGB === undefined) return true;
    const ram = parseRamGb(product.ram);
    return ram !== null && ram >= minRamGB;
  }).map(withStock);
}

export function checkStock(productName) {
  const result = searchProduct(productName);
  if (!result.found) {
    return result;
  }
  const { name, stock, inStock } = result.product;
  return { found: true, name, stock, inStock };
}

export function calculateBundle(items, budget) {
  const bundle = { items: [], total: 0, currency: CURRENCY, unknown: [] };
  for (const { productName, quantity } of items) {
    const result = searchProduct(productName);
    if (!result.found) {
      bundle.unknown.push(productName);
      continue;
    }
    const { name, price, inStock } = result.product;
    const lineTotal = price * quantity;
    bundle.items.push({ name, unitPrice: price, quantity, lineTotal, inStock });
    bundle.total += lineTotal;
  }
  bundle.complete = bundle.unknown.length === 0;
  if (budget !== undefined) {
    bundle.budget = budget;
  }
  if (budget !== undefined && bundle.complete) {
    bundle.withinBudget = bundle.total <= budget;
    if (!bundle.withinBudget) {
      bundle.exceedsBy = bundle.total - budget;
    }
  }
  return bundle;
}
