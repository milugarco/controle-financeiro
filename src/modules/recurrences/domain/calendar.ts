import type { RecurrenceFrequency } from "@/generated/prisma/enums";
import { parseCivilDate } from "@/modules/transactions/domain/financial-input";

function fromParts(year: number, monthIndex: number, day: number): string | null {
  const date = new Date(0);
  date.setUTCHours(0, 0, 0, 0);
  date.setUTCFullYear(year, monthIndex, day);
  if (date.getUTCFullYear() !== year || date.getUTCMonth() !== monthIndex || date.getUTCDate() !== day) return null;
  return `${String(year).padStart(4, "0")}-${String(monthIndex + 1).padStart(2, "0")}-${String(day).padStart(2, "0")}`;
}

export function addCivilDays(value: string, days: number): string | null {
  if (!parseCivilDate(value) || !Number.isInteger(days)) return null;
  const [year, month, day] = value.split("-").map(Number);
  const date = new Date(0);
  date.setUTCHours(0, 0, 0, 0);
  date.setUTCFullYear(year, month - 1, day + days);
  const result = `${String(date.getUTCFullYear()).padStart(4, "0")}-${String(date.getUTCMonth() + 1).padStart(2, "0")}-${String(date.getUTCDate()).padStart(2, "0")}`;
  return parseCivilDate(result) ? result : null;
}

export function nextOccurrenceDate(
  value: string,
  frequency: RecurrenceFrequency,
  intervalDays: number | null,
  monthlyAnchorDay: number | null
): string | null {
  if (!parseCivilDate(value)) return null;
  if (frequency === "DAILY") return addCivilDays(value, 1);
  if (frequency === "WEEKLY") return addCivilDays(value, 7);
  if (frequency === "CUSTOM") {
    return intervalDays && intervalDays >= 1 && intervalDays <= 365
      ? addCivilDays(value, intervalDays)
      : null;
  }
  if (frequency !== "MONTHLY" || !monthlyAnchorDay || monthlyAnchorDay < 1 || monthlyAnchorDay > 31) return null;

  const [year, month] = value.split("-").map(Number);
  const monthIndex = month;
  const nextYear = year + Math.floor(monthIndex / 12);
  const nextMonthIndex = monthIndex % 12;
  const firstOfFollowingMonth = new Date(0);
  firstOfFollowingMonth.setUTCHours(0, 0, 0, 0);
  firstOfFollowingMonth.setUTCFullYear(nextYear, nextMonthIndex + 1, 0);
  const day = Math.min(monthlyAnchorDay, firstOfFollowingMonth.getUTCDate());
  return fromParts(nextYear, nextMonthIndex, day);
}

export function firstOccurrenceOnOrAfter(
  startsOn: string,
  earliest: string,
  frequency: RecurrenceFrequency,
  intervalDays: number | null,
  monthlyAnchorDay: number | null
): string | null {
  if (!parseCivilDate(startsOn) || !parseCivilDate(earliest)) return null;
  if (startsOn >= earliest) return startsOn;

  if (frequency === "DAILY" || frequency === "WEEKLY" || frequency === "CUSTOM") {
    const daysPerOccurrence = frequency === "DAILY" ? 1 : frequency === "WEEKLY" ? 7 : intervalDays;
    if (!daysPerOccurrence || daysPerOccurrence < 1 || daysPerOccurrence > (frequency === "CUSTOM" ? 365 : 7)) return null;
    const startTime = new Date(`${startsOn}T00:00:00.000Z`).getTime();
    const targetTime = new Date(`${earliest}T00:00:00.000Z`).getTime();
    const daysApart = Math.floor((targetTime - startTime) / 86_400_000);
    const steps = Math.ceil(daysApart / daysPerOccurrence);
    return addCivilDays(startsOn, steps * daysPerOccurrence);
  }

  let occurrence = startsOn;
  for (let count = 0; count < 120_000 && occurrence < earliest; count += 1) {
    const next = nextOccurrenceDate(occurrence, frequency, intervalDays, monthlyAnchorDay);
    if (!next) return null;
    occurrence = next;
  }
  return occurrence >= earliest ? occurrence : null;
}
