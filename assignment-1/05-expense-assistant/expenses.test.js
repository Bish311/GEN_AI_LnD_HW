import { test } from "node:test";
import assert from "node:assert/strict";
import { EXPENSES, MONTHLY_BUDGET } from "./expense-data.js";
import { getBudgetStatus, getCategoryExpenses, getExpenseBreakdown, getTotalExpenses } from "./expenses.js";
import { createExpenseTools } from "./tools.js";
import { EXPENSE_SYSTEM_PROMPT } from "./prompt.js";

const snapshot = structuredClone(EXPENSES);

test("total matches the reference table", () => {
  assert.equal(getTotalExpenses(EXPENSES), 13500);
  assert.equal(getTotalExpenses([]), 0);
});

test("category totals ignore case and spacing", () => {
  assert.deepEqual(getCategoryExpenses(EXPENSES, " Food "), { found: true, category: "food", total: 2200, currency: "INR" });
});

test("unknown categories are reported, not zeroed", () => {
  const result = getCategoryExpenses(EXPENSES, "rent");
  assert.equal(result.found, false);
  assert.equal(result.total, undefined);
});

test("breakdown groups by category, highest first", () => {
  const breakdown = getExpenseBreakdown(EXPENSES);
  assert.equal(breakdown.length, 5);
  assert.deepEqual(breakdown[0], { category: "shopping", total: 5500 });
  assert.deepEqual(breakdown, [
    { category: "shopping", total: 5500 },
    { category: "food", total: 2200 },
    { category: "entertainment", total: 2200 },
    { category: "travel", total: 1800 },
    { category: "utilities", total: 1800 },
  ]);
});

test("budget status reports remaining balance", () => {
  assert.deepEqual(getBudgetStatus(EXPENSES, MONTHLY_BUDGET), { budget: 20000, total: 13500, remaining: 6500, currency: "INR" });
});

test("a proposed purchase over budget reports the overshoot", () => {
  const status = getBudgetStatus(EXPENSES, MONTHLY_BUDGET, 8000);
  assert.equal(status.remainingAfterPurchase, -1500);
  assert.equal(status.exceedsBy, 1500);
});

test("a purchase equal to the remaining budget does not exceed it", () => {
  const status = getBudgetStatus(EXPENSES, MONTHLY_BUDGET, 6500);
  assert.equal(status.remainingAfterPurchase, 0);
  assert.equal("exceedsBy" in status, false);
});

test("calculations never mutate the starter data", () => {
  getExpenseBreakdown(EXPENSES);
  getBudgetStatus(EXPENSES, MONTHLY_BUDGET, 100);
  assert.deepEqual(EXPENSES, snapshot);
});

test("four tools with the contract names", () => {
  const names = createExpenseTools({ expenses: EXPENSES }).map((item) => item.name);
  assert.deepEqual(names, ["get_total_expenses", "get_category_expenses", "get_expense_breakdown", "get_budget_status"]);
});

test("budget tool computes from data and rejects negative amounts", async () => {
  const budgetTool = createExpenseTools({ expenses: EXPENSES }).at(-1);
  assert.equal(JSON.parse(await budgetTool.invoke({ proposedAmount: 8000 })).exceedsBy, 1500);
  await assert.rejects(budgetTool.invoke({ proposedAmount: -5 }));
});

test("system prompt forbids model arithmetic", () => {
  assert.match(EXPENSE_SYSTEM_PROMPT, /never (calculate|do arithmetic)/i);
});

test("addExpense appends with the next id and never touches the starter data", async () => {
  const { addExpense } = await import("./expenses.js");
  const store = { expenses: structuredClone(EXPENSES) };
  assert.deepEqual(addExpense(store, { category: " Food ", amount: 300 }), { added: { id: 11, category: "food", amount: 300 } });
  assert.equal(getTotalExpenses(store.expenses), 13800);
  assert.deepEqual(EXPENSES, snapshot);
});

test("addExpense rejects zero, negative and infinite amounts", async () => {
  const { addExpense } = await import("./expenses.js");
  for (const amount of [0, -1, Infinity, Number.NaN]) {
    assert.throws(() => addExpense({ expenses: [] }, { category: "food", amount }));
  }
});

test("add_expense tool exists only in the write tool set", async () => {
  const { createAddExpenseTool } = await import("./tools.js");
  const names = createExpenseTools({ expenses: [] }).map((item) => item.name);
  assert.equal(names.includes("add_expense"), false);
  assert.equal(createAddExpenseTool({ expenses: [] }).name, "add_expense");
});

test("add_expense tool rejects a whitespace-only category", async () => {
  const { createAddExpenseTool } = await import("./tools.js");
  await assert.rejects(createAddExpenseTool({ expenses: [] }).invoke({ category: "  ", amount: 10 }));
});
