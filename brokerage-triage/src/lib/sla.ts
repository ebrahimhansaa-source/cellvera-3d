import { config } from '../config';

/**
 * Business-hours SLA math (spec §6). Adds N business hours to a start time,
 * counting only the configured working window (default 09:00–17:00) Mon–Fri.
 * Deliberately simple — no holiday calendar in v1; the owner tunes the window
 * via env (§9).
 */
export function addBusinessHours(start: Date, hours: number): Date {
  const dayStart = config.businessDayStart;
  const dayEnd = config.businessDayEnd;
  const hoursPerDay = Math.max(1, dayEnd - dayStart);

  let remaining = hours;
  const cur = new Date(start.getTime());

  // Clamp the starting point into a business window.
  advanceIntoBusinessWindow(cur, dayStart, dayEnd);

  while (remaining > 0) {
    const endOfDay = new Date(cur);
    endOfDay.setHours(dayEnd, 0, 0, 0);
    const availableMs = endOfDay.getTime() - cur.getTime();
    const availableHours = availableMs / 3_600_000;

    if (remaining <= availableHours) {
      cur.setTime(cur.getTime() + remaining * 3_600_000);
      remaining = 0;
    } else {
      remaining -= availableHours;
      // jump to next business day's start
      cur.setDate(cur.getDate() + 1);
      cur.setHours(dayStart, 0, 0, 0);
      advanceIntoBusinessWindow(cur, dayStart, dayEnd);
    }
  }
  void hoursPerDay;
  return cur;
}

function advanceIntoBusinessWindow(d: Date, dayStart: number, dayEnd: number): void {
  // Skip weekends.
  while (d.getDay() === 0 || d.getDay() === 6) {
    d.setDate(d.getDate() + 1);
    d.setHours(dayStart, 0, 0, 0);
  }
  if (d.getHours() < dayStart) {
    d.setHours(dayStart, 0, 0, 0);
  } else if (d.getHours() >= dayEnd) {
    d.setDate(d.getDate() + 1);
    d.setHours(dayStart, 0, 0, 0);
    advanceIntoBusinessWindow(d, dayStart, dayEnd);
  }
}

/** The SLA deadline for a protected (policy/claim) task created at `createdAt`. */
export function slaDeadline(createdAt: Date): Date {
  return addBusinessHours(createdAt, config.slaBusinessHours);
}

export function isOverdue(createdAtIso: string, now: Date = new Date()): boolean {
  return now.getTime() > slaDeadline(new Date(createdAtIso)).getTime();
}
