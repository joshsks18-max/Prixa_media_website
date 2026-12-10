import { brand } from "@/config/brand";

/**
 * Business-hours maths in India Standard Time (UTC+05:30, no daylight saving).
 * Business days: Monday–Saturday. Hours: 9:00–18:00 IST.
 */
const IST_OFFSET_MIN = 330;

function toIst(d: Date) {
  return new Date(d.getTime() + IST_OFFSET_MIN * 60_000);
}
function fromIst(d: Date) {
  return new Date(d.getTime() - IST_OFFSET_MIN * 60_000);
}

export function isBusinessDay(d: Date) {
  return (brand.hours.days as readonly number[]).includes(toIst(d).getUTCDay());
}

export function isWithinBusinessHours(d: Date) {
  if (!isBusinessDay(d)) return false;
  const ist = toIst(d);
  const mins = ist.getUTCHours() * 60 + ist.getUTCMinutes();
  return mins >= brand.hours.open.hour * 60 + brand.hours.open.minute && mins < brand.hours.close.hour * 60 + brand.hours.close.minute;
}

/** The next moment business hours are open (now if already open). */
export function nextOpening(d: Date): Date {
  if (isWithinBusinessHours(d)) return d;
  let ist = toIst(d);
  const mins = ist.getUTCHours() * 60 + ist.getUTCMinutes();
  const openMins = brand.hours.open.hour * 60 + brand.hours.open.minute;
  if (isBusinessDay(d) && mins < openMins) {
    ist.setUTCHours(brand.hours.open.hour, brand.hours.open.minute, 0, 0);
    return fromIst(ist);
  }
  for (let i = 0; i < 8; i++) {
    ist = new Date(Date.UTC(ist.getUTCFullYear(), ist.getUTCMonth(), ist.getUTCDate() + 1, brand.hours.open.hour, brand.hours.open.minute));
    if ((brand.hours.days as readonly number[]).includes(ist.getUTCDay())) return fromIst(ist);
  }
  throw new Error("No business day found within a week");
}

/** When a response is due: one business hour after the enquiry, counted only during open hours. */
export function responseDueAt(received: Date): Date {
  let start = nextOpening(received);
  let remaining = 60; // minutes
  const closeMins = brand.hours.close.hour * 60 + brand.hours.close.minute;
  for (let guard = 0; guard < 10; guard++) {
    const ist = toIst(start);
    const mins = ist.getUTCHours() * 60 + ist.getUTCMinutes();
    const available = closeMins - mins;
    if (available >= remaining) return new Date(start.getTime() + remaining * 60_000);
    remaining -= available;
    start = nextOpening(new Date(start.getTime() + available * 60_000 + 60_000));
  }
  return start;
}

/**
 * Add N business days, landing at 10:00 IST on the target day (a sensible time to send follow-ups).
 */
export function addBusinessDays(d: Date, n: number, atHour = 10): Date {
  let ist = toIst(d);
  let added = 0;
  while (added < n) {
    ist = new Date(Date.UTC(ist.getUTCFullYear(), ist.getUTCMonth(), ist.getUTCDate() + 1, atHour, 0));
    if ((brand.hours.days as readonly number[]).includes(ist.getUTCDay())) added++;
  }
  return fromIst(ist);
}
