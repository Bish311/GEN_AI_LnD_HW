export function nonEmptyLines(text: string): string[] {
  const lines: string[] = [];
  for (const line of text.split("\n")) {
    if (line.trim()) lines.push(line.trim());
  }
  return lines;
}
