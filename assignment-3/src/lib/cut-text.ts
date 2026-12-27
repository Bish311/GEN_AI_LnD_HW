// Whole graphemes, so an emoji or flag at the cut stays intact.
export function cutText(text: string, max: number): string {
  const characters = Array.from(new Intl.Segmenter().segment(text), (part) => part.segment);
  return characters.slice(0, max).join("");
}
