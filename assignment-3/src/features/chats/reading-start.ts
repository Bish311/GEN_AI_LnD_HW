// A question that fills over half the box would push its reply out of sight, so reading starts at the reply.
export function readingStart<Item>(question: Item, reply: Item | null, questionHeight: number, viewHeight: number): Item {
  return reply !== null && questionHeight > viewHeight / 2 ? reply : question;
}
