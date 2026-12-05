import { tool } from "@langchain/core/tools";
import { z } from "zod";
import { MONTHLY_BUDGET } from "./expense-data.js";
import { addExpense, getBudgetStatus, getCategoryExpenses, getExpenseBreakdown, getTotalExpenses } from "./expenses.js";

const noArguments = z.object({});

export function createExpenseTools(store) {
  return [
    tool(() => JSON.stringify({ total: getTotalExpenses(store.expenses), currency: "INR" }), {
      name: "get_total_expenses",
      description: "Total amount spent this month across all categories, in INR.",
      schema: noArguments,
    }),
    tool(({ category }) => JSON.stringify(getCategoryExpenses(store.expenses, category)), {
      name: "get_category_expenses",
      description: "Amount spent this month in one category, in INR. Reports when a category has no recorded expenses.",
      schema: z.object({
        category: z.string().describe("Spending category, for example food, travel, shopping, entertainment or utilities"),
      }),
    }),
    tool(() => JSON.stringify(getExpenseBreakdown(store.expenses)), {
      name: "get_expense_breakdown",
      description: "Spending grouped by category with totals in INR, highest first. Use for comparisons and saving suggestions.",
      schema: noArguments,
    }),
    tool(({ proposedAmount }) => JSON.stringify(getBudgetStatus(store.expenses, MONTHLY_BUDGET, proposedAmount)), {
      name: "get_budget_status",
      description:
        "Monthly budget, total spent and remaining balance in INR. Pass proposedAmount to check whether a planned purchase fits and by how much it exceeds the budget.",
      schema: z.object({
        proposedAmount: z.number().positive().finite().optional().describe("Planned extra spending in INR"),
      }),
    }),
  ];
}

export function createAddExpenseTool(store) {
  return tool(({ category, amount }) => JSON.stringify(addExpense(store, { category, amount })), {
    name: "add_expense",
    description: "Record one new expense in INR for this month. Only available after the user confirmed the change in the app.",
    schema: z.object({
      category: z.string().trim().min(1).describe("Spending category, for example food"),
      amount: z.number().positive().finite().describe("Amount in INR"),
    }),
  });
}
