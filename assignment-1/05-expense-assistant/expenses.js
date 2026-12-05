import { CURRENCY } from "./expense-data.js";

export function getTotalExpenses(expenses) {
  return expenses.reduce((sum, expense) => sum + expense.amount, 0);
}

export function getCategoryExpenses(expenses, category) {
  const wanted = category.trim().toLowerCase();
  const matching = expenses.filter((expense) => expense.category === wanted);
  if (matching.length === 0) {
    return { found: false, category: wanted, message: "No expenses recorded for this category." };
  }
  return { found: true, category: wanted, total: getTotalExpenses(matching), currency: CURRENCY };
}

export function getExpenseBreakdown(expenses) {
  const totals = new Map();
  for (const expense of expenses) {
    totals.set(expense.category, (totals.get(expense.category) ?? 0) + expense.amount);
  }
  return [...totals]
    .map(([category, total]) => ({ category, total }))
    .sort((a, b) => b.total - a.total);
}

export function getBudgetStatus(expenses, budget, proposedAmount) {
  const total = getTotalExpenses(expenses);
  const status = { budget, total, remaining: budget - total, currency: CURRENCY };
  if (proposedAmount === undefined) {
    return status;
  }
  status.proposedAmount = proposedAmount;
  status.remainingAfterPurchase = status.remaining - proposedAmount;
  if (status.remainingAfterPurchase < 0) {
    status.exceedsBy = -status.remainingAfterPurchase;
  }
  return status;
}

export function addExpense(store, { category, amount }) {
  if (typeof amount !== "number" || !Number.isFinite(amount) || amount <= 0) {
    throw new RangeError("amount must be a positive finite number");
  }
  let lastId = 0;
  for (const expense of store.expenses) {
    lastId = Math.max(lastId, expense.id);
  }
  const added = { id: lastId + 1, category: category.trim().toLowerCase(), amount };
  store.expenses.push(added);
  return { added };
}
