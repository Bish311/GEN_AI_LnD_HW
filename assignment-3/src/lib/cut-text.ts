// A stored title's length; the screen uses it too, so a title does not change on refresh.
export const savedTitleLength = 100;

// Whole graphemes, so an emoji or flag at the cut stays intact.
export function cutText(text: string, max: number): string {
  const characters = Array.from(new Intl.Segmenter().segment(text), (part) => part.segment);
  return characters.slice(0, max).join("");
}
