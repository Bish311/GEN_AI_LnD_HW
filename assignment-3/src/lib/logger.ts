export function logInfo(message: string): void {
  console.log(`[info] ${message}`);
}

export function logError(tag: string, message: string): void {
  console.error(`[${tag}] ${message}`);
}
