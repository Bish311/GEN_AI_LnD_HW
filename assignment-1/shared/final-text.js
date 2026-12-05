export function messageText(message) {
  return (message?.text ?? "").trim();
}

export function finalAgentText(result) {
  return messageText(result?.messages?.at(-1));
}

export function countToolMessages(result, toolName) {
  let count = 0;
  for (const message of result?.messages ?? []) {
    if (message.type === "tool" && (!toolName || message.name === toolName)) {
      count += 1;
    }
  }
  return count;
}
