export function logInfo(message) {
  console.log(`[info] ${message}`);
}

export function logError(tag, message) {
  console.error(`[${tag}] ${message}`);
}

export function logToolCall(tool, input) {
  console.log(`[tool] ${tool} ${JSON.stringify(input)}`);
}
