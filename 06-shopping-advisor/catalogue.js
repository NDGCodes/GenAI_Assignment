import { CURRENCY, products as defaultProducts } from "./data.js";

/**
 * Deterministic store logic (no AI). Each function accepts the catalogue as an
 * optional last argument so it can be tested with other data.
 */

const normalize = (text) => text.trim().toLowerCase().replace(/\s+/g, " ");

/** "16GB" -> 16. Products without RAM (accessories) -> null. */
export function parseRamGB(ram) {
  const match = /^(\d+(?:\.\d+)?)\s*gb$/i.exec(ram?.trim() ?? "");
  return match ? Number(match[1]) : null;
}

/** Public view of a product with an explicit availability flag. */
function describe(product) {
  return {
    name: product.name,
    category: product.category,
    priceINR: product.price,
    ram: product.ram ?? "not applicable",
    stock: product.stock,
    available: product.stock > 0,
  };
}

/** Finds products whose name contains the search text (case-insensitive). */
export function searchProduct(productName, products = defaultProducts) {
  const wanted = normalize(productName);
  const matches = products.filter((p) => normalize(p.name).includes(wanted) || wanted.includes(normalize(p.name)));

  if (matches.length === 0) {
    return { found: false, query: productName, message: "This product is not in our store catalogue." };
  }
  return { found: true, currency: CURRENCY, products: matches.map(describe) };
}

/**
 * Filters by category, an inclusive maximum price and a minimum RAM.
 * Out-of-stock products are returned with available=false so they can be disclosed.
 */
export function filterProducts({ category, maxPrice, minRamGB }, products = defaultProducts) {
  const wantedCategory = normalize(category);

  const matches = products.filter((p) => {
    if (p.category !== wantedCategory) return false;
    if (maxPrice !== undefined && p.price > maxPrice) return false;
    if (minRamGB !== undefined) {
      const ram = parseRamGB(p.ram);
      if (ram === null || ram < minRamGB) return false;
    }
    return true;
  });

  return {
    currency: CURRENCY,
    filters: { category: wantedCategory, maxPrice: maxPrice ?? null, minRamGB: minRamGB ?? null },
    count: matches.length,
    products: matches.map(describe),
    knownCategories: [...new Set(products.map((p) => p.category))],
  };
}

export function checkStock(productName, products = defaultProducts) {
  const result = searchProduct(productName, products);
  if (!result.found) return result;

  return {
    found: true,
    products: result.products.map(({ name, stock, available }) => ({
      name,
      stock,
      status: available ? "in stock" : "out of stock",
    })),
  };
}

/**
 * Bonus: combined price of selected products, with an optional budget check.
 * @param {{productName: string, quantity: number}[]} items
 */
export function calculateBundleTotal(items, budget, products = defaultProducts) {
  const lines = [];
  const problems = [];

  for (const { productName, quantity } of items) {
    const product = products.find((p) => normalize(p.name) === normalize(productName));
    if (!product) {
      problems.push(`"${productName}" is not in the catalogue (use the exact product name).`);
      continue;
    }
    if (product.stock < quantity) {
      problems.push(`${product.name}: only ${product.stock} in stock, requested ${quantity}.`);
    }
    lines.push({ name: product.name, unitPriceINR: product.price, quantity, lineTotalINR: product.price * quantity });
  }

  const totalINR = lines.reduce((total, line) => total + line.lineTotalINR, 0);
  const result = { currency: CURRENCY, lines, totalINR, problems };

  if (budget === undefined) return result;
  return {
    ...result,
    budgetINR: budget,
    withinBudget: totalINR <= budget,
    remainingINR: budget - totalINR,
  };
}
