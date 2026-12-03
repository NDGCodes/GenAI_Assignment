// Run with: npm test   (no API keys needed — these test plain JavaScript only)
import assert from "node:assert/strict";
import { describe, it } from "node:test";

import { getUniversityInformation } from "../04-university-helpdesk/lookup.js";
import { getUniversityInformationTool } from "../04-university-helpdesk/tools.js";
import { starterExpenses } from "../05-expense-assistant/data.js";
import {
  createExpenseStore,
  getBudgetStatus,
  getCategoryExpenses,
  getExpenseBreakdown,
  getTotalExpenses,
} from "../05-expense-assistant/expenses.js";
import { createExpenseTools } from "../05-expense-assistant/tools.js";
import {
  calculateBundleTotal,
  checkStock,
  filterProducts,
  parseRamGB,
  searchProduct,
} from "../06-shopping-advisor/catalogue.js";

describe("04 university lookup", () => {
  it("finds topics case-insensitively and with extra spaces", () => {
    assert.equal(getUniversityInformation("  Library ").information, "The library is open from 8 AM to 10 PM.");
  });

  it("accepts simple variants like 'exam'", () => {
    assert.equal(getUniversityInformation("exam").topic, "examination");
  });

  it("returns a not-found result for unknown topics", () => {
    const result = getUniversityInformation("hostel wifi");
    assert.equal(result.found, false);
    assert.ok(result.availableTopics.includes("fees"));
  });

  it("tool rejects invalid argument types via Zod", async () => {
    await assert.rejects(() => getUniversityInformationTool.invoke({ topic: 42 }));
  });

  it("tool returns JSON for a valid topic", async () => {
    const output = JSON.parse(await getUniversityInformationTool.invoke({ topic: "fees" }));
    assert.equal(output.found, true);
    assert.match(output.information, /December 5/);
  });
});

describe("05 expense calculations match the reference table", () => {
  it("total is 13,500", () => {
    assert.equal(getTotalExpenses(starterExpenses).totalSpent, 13500);
  });

  it("food is 2,200 (case-insensitive)", () => {
    assert.equal(getCategoryExpenses(starterExpenses, " Food ").totalSpent, 2200);
  });

  it("unknown category returns found=false", () => {
    assert.equal(getCategoryExpenses(starterExpenses, "rent").found, false);
  });

  it("breakdown is grouped by amount with shopping highest", () => {
    const { categories } = getExpenseBreakdown(starterExpenses);
    assert.deepEqual(categories[0], { category: "shopping", amount: 5500, shareOfTotalPercent: 40.7 });
    assert.equal(categories.find((c) => c.category === "entertainment").amount, 2200);
    assert.equal(categories.length, 5);
  });

  it("remaining budget is 6,500", () => {
    assert.equal(getBudgetStatus(starterExpenses).remaining, 6500);
  });

  it("a proposed INR 8,000 purchase exceeds the budget by 1,500", () => {
    const status = getBudgetStatus(starterExpenses, 8000);
    assert.equal(status.fitsInBudget, false);
    assert.equal(status.exceedsBudgetBy, 1500);
  });

  it("handles empty data", () => {
    assert.equal(getTotalExpenses([]).totalSpent, 0);
    assert.deepEqual(getExpenseBreakdown([]).categories, []);
  });

  it("store does not mutate the starter data", () => {
    const store = createExpenseStore();
    store.addExpense("rent", 5000);
    assert.equal(store.list().length, 11);
    assert.equal(starterExpenses.length, 10);
  });

  it("add_expense refuses to write without explicit authorization", async () => {
    const store = createExpenseStore();
    const addExpense = createExpenseTools(store).find((t) => t.name === "add_expense");
    const output = JSON.parse(await addExpense.invoke({ category: "rent", amount: 5000 }));
    assert.equal(output.added, false);
    assert.equal(store.list().length, 10);
  });

  it("add_expense rejects non-positive amounts", async () => {
    const addExpense = createExpenseTools(createExpenseStore()).find((t) => t.name === "add_expense");
    await assert.rejects(() => addExpense.invoke({ category: "rent", amount: -5 }));
  });
});

describe("06 store catalogue", () => {
  it("parses RAM strings safely", () => {
    assert.equal(parseRamGB("16GB"), 16);
    assert.equal(parseRamGB(undefined), null);
  });

  it("finds MacBook Air at INR 90,000", () => {
    assert.equal(searchProduct("macbook air").products[0].priceINR, 90000);
  });

  it("unknown product is not found", () => {
    assert.equal(searchProduct("iPhone").found, false);
  });

  it("maxPrice is inclusive: laptops <= 60,000 are Lenovo, ASUS and Dell", () => {
    const names = filterProducts({ category: "laptop", maxPrice: 60000 }).products.map((p) => p.name);
    assert.deepEqual(names, ["Lenovo IdeaPad", "ASUS Vivobook", "Dell Inspiron"]);
  });

  it("16GB within 60,000 returns ASUS (available) and Dell (out of stock)", () => {
    const products = filterProducts({ category: "laptop", maxPrice: 60000, minRamGB: 16 }).products;
    assert.deepEqual(products.map((p) => [p.name, p.available]), [["ASUS Vivobook", true], ["Dell Inspiron", false]]);
  });

  it("accessories are excluded when a RAM requirement is given", () => {
    assert.equal(filterProducts({ category: "accessories", minRamGB: 8 }).count, 0);
  });

  it("Dell Inspiron is out of stock", () => {
    assert.equal(checkStock("Dell Inspiron").products[0].status, "out of stock");
  });

  it("bundle total checks budget", () => {
    const result = calculateBundleTotal(
      [{ productName: "ASUS Vivobook", quantity: 1 }, { productName: "Logitech Mouse", quantity: 1 }],
      60000
    );
    assert.equal(result.totalINR, 56500);
    assert.equal(result.withinBudget, true);
    assert.equal(result.remainingINR, 3500);
  });

  it("bundle reports unknown products and insufficient stock", () => {
    const result = calculateBundleTotal([{ productName: "Dell Inspiron", quantity: 1 }, { productName: "Nope", quantity: 1 }]);
    assert.equal(result.problems.length, 2);
  });
});
