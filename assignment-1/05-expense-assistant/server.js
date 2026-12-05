import { createAgent } from "langchain";
import { createApp } from "./app.js";
import { EXPENSES } from "./expense-data.js";
import { EXPENSE_SYSTEM_PROMPT } from "./prompt.js";
import { createAddExpenseTool, createExpenseTools } from "./tools.js";
import { createChatModel } from "../shared/chat-model.js";
import { PORTS } from "../shared/config.js";
import { logInfo } from "../shared/logger.js";

const store = { expenses: structuredClone(EXPENSES) };
const model = createChatModel();
const readTools = createExpenseTools(store);

const agent = createAgent({ model, tools: readTools, systemPrompt: EXPENSE_SYSTEM_PROMPT });
const writeAgent = createAgent({
  model,
  tools: [...readTools, createAddExpenseTool(store)],
  systemPrompt: EXPENSE_SYSTEM_PROMPT,
});

createApp({ agent, writeAgent }).listen(PORTS.a5, () => {
  logInfo(`Expense assistant API listening on http://localhost:${PORTS.a5}`);
});
