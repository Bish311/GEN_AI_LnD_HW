// For a list that was loading while something was saved: neither side may drop or repeat an item.
export function mergeById<T extends { _id: string }>(extra: T[], list: T[]): T[] {
  const missing: T[] = [];
  for (const item of extra) {
    if (!list.some((other) => other._id === item._id)) missing.push(item);
  }
  return [...missing, ...list];
}
