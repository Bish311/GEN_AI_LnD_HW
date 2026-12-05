import { createAgent } from "langchain";
import { createApp } from "./app.js";
import { EXPENSES } from "./expense-data.js";
import { EXPENSE_SYSTEM_PROMPT } from "./prompt.js";
import { createExpenseTools } from "./tools.js";
import { createChatModel } from "../shared/chat-model.js";
import { PORTS } from "../shared/config.js";

const agent = createAgent({
  model: createChatModel(),
  tools: createExpenseTools({ expenses: EXPENSES }),
  systemPrompt: EXPENSE_SYSTEM_PROMPT,
});

createApp({ agent }).listen(PORTS.a5, () => {
  console.log(`Expense assistant API listening on http://localhost:${PORTS.a5}`);
});
