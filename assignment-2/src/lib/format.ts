// Deadlines are calendar days stored at UTC midnight, so they are read in UTC.
const deadlineFormat = new Intl.DateTimeFormat("en-GB", { dateStyle: "medium", timeZone: "UTC" });
const savedFormat = new Intl.DateTimeFormat("en-GB", { dateStyle: "medium", timeStyle: "short" });

export function formatDay(iso: string): string {
  return deadlineFormat.format(new Date(iso));
}

export function formatSavedDate(iso: string): string {
  return savedFormat.format(new Date(iso));
}

export function isoDay(iso: string): string {
  return iso.slice(0, 10);
}
