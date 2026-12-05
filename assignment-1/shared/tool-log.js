export function logToolCall(tool, input) {
  console.log(`[tool] ${tool} ${JSON.stringify(input)}`);
}
