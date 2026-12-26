import { HttpError } from "@/lib/errors";

const millisecondsPerDay = 86_400_000;
const maxDays = 30;

function utcDayNumber(date: Date): number {
  return Math.floor(date.getTime() / millisecondsPerDay);
}

export function planWindow(deadline: Date, hoursPerDay: number, now: Date) {
  const days = utcDayNumber(deadline) - utcDayNumber(now) + 1;
  if (days < 1) throw new HttpError(400, "The deadline has passed");
  if (days > maxDays) throw new HttpError(400, `A plan can cover at most ${maxDays} days`);
  return { days, availableHours: Math.round(days * hoursPerDay * 100) / 100 };
}
