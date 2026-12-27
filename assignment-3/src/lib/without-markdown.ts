// Fenced block, inline code, link or image, bold, then a heading, quote or bullet marker.
const marks = /```[^\n]*\n?([\s\S]*?)(?:```|(?![\s\S]))|`([^`\n]+)`|!?\[([^\]\n]*)\]\([^)\s]*\)|\*\*|^ {0,3}(?:#{1,6}|>|[-*+]) +/gm;

// For announcements: a screen reader would spell these marks out. Code stays as written.
export function withoutMarkdown(text: string): string {
  return text.replace(marks, (_match, block, inline, label) => block ?? inline ?? label ?? "");
}
