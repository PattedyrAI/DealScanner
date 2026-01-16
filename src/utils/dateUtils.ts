import { format, startOfWeek, endOfWeek, isWithinInterval, differenceInDays, addDays, parseISO } from 'date-fns';

/**
 * Gets the start of the current week (Sunday)
 */
export function getStartOfCurrentWeek(): Date {
  return startOfWeek(new Date(), { weekStartsOn: 0 });
}

/**
 * Gets the end of the current week (Saturday)
 */
export function getEndOfCurrentWeek(): Date {
  return endOfWeek(new Date(), { weekStartsOn: 0 });
}

/**
 * Formats a date range as "Jan 5 - Jan 11"
 */
export function formatDateRange(startDate: Date, endDate: Date): string {
  const startMonth = format(startDate, 'MMM');
  const endMonth = format(endDate, 'MMM');
  const startDay = format(startDate, 'd');
  const endDay = format(endDate, 'd');

  if (startMonth === endMonth) {
    return `${startMonth} ${startDay} - ${endDay}`;
  }
  return `${startMonth} ${startDay} - ${endMonth} ${endDay}`;
}

/**
 * Gets the current week's date range as a formatted string
 */
export function getCurrentWeekRange(): string {
  return formatDateRange(getStartOfCurrentWeek(), getEndOfCurrentWeek());
}

/**
 * Checks if a deal is active during the current week
 */
export function isDealActiveThisWeek(startDate: Date, endDate: Date): boolean {
  const weekStart = getStartOfCurrentWeek();
  const weekEnd = getEndOfCurrentWeek();

  // Deal is active this week if it overlaps with the current week
  return startDate <= weekEnd && endDate >= weekStart;
}

/**
 * Checks if a deal is currently active
 */
export function isDealCurrentlyActive(startDate: Date, endDate: Date): boolean {
  const now = new Date();
  return startDate <= now && endDate >= now;
}

/**
 * Gets the number of days remaining for a deal
 */
export function getDaysRemaining(endDate: Date): number {
  const today = new Date();
  today.setHours(0, 0, 0, 0);
  const end = new Date(endDate);
  end.setHours(0, 0, 0, 0);

  return differenceInDays(end, today);
}

/**
 * Formats days remaining as a human-readable string
 */
export function formatDaysRemaining(endDate: Date): string {
  const days = getDaysRemaining(endDate);

  if (days < 0) {
    return 'Expired';
  }
  if (days === 0) {
    return 'Ends today';
  }
  if (days === 1) {
    return 'Ends tomorrow';
  }
  if (days <= 7) {
    return `${days} days left`;
  }
  return `Ends ${format(endDate, 'MMM d')}`;
}

/**
 * Formats a date for display
 */
export function formatDate(date: Date): string {
  return format(date, 'MMM d, yyyy');
}

/**
 * Formats a date for compact display
 */
export function formatDateCompact(date: Date): string {
  return format(date, 'M/d');
}

/**
 * Parses a date string from various formats commonly found in emails
 */
export function parseDealDate(dateStr: string): Date | null {
  // Try various common date formats
  const formats = [
    /(\d{1,2})\/(\d{1,2})\/(\d{2,4})/,  // M/D/YYYY or M/D/YY
    /(\d{1,2})-(\d{1,2})-(\d{2,4})/,    // M-D-YYYY
    /(\w+)\s+(\d{1,2}),?\s*(\d{4})?/,   // Month D, YYYY
    /(\d{1,2})\s+(\w+)\s*(\d{4})?/,     // D Month YYYY
  ];

  // Try M/D/YYYY format
  const slashMatch = dateStr.match(/(\d{1,2})\/(\d{1,2})(?:\/(\d{2,4}))?/);
  if (slashMatch) {
    const month = parseInt(slashMatch[1], 10) - 1;
    const day = parseInt(slashMatch[2], 10);
    let year = slashMatch[3] ? parseInt(slashMatch[3], 10) : new Date().getFullYear();
    if (year < 100) year += 2000;
    return new Date(year, month, day);
  }

  // Try month name formats
  const monthNames = ['jan', 'feb', 'mar', 'apr', 'may', 'jun', 'jul', 'aug', 'sep', 'oct', 'nov', 'dec'];
  const monthMatch = dateStr.toLowerCase().match(/([a-z]+)\s*(\d{1,2})(?:,?\s*(\d{4}))?/);
  if (monthMatch) {
    const monthIndex = monthNames.findIndex(m => monthMatch[1].startsWith(m));
    if (monthIndex !== -1) {
      const day = parseInt(monthMatch[2], 10);
      const year = monthMatch[3] ? parseInt(monthMatch[3], 10) : new Date().getFullYear();
      return new Date(year, monthIndex, day);
    }
  }

  return null;
}

/**
 * Extracts date ranges from text (e.g., "valid 1/5 - 1/12")
 */
export function extractDateRange(text: string): { start: Date; end: Date } | null {
  // Look for patterns like "valid through", "expires", "until", etc.
  const throughPattern = /(?:valid|good|expires?|through|until|thru)\s*[:\s]*(\d{1,2}\/\d{1,2}(?:\/\d{2,4})?)/i;
  const throughMatch = text.match(throughPattern);

  if (throughMatch) {
    const endDate = parseDealDate(throughMatch[1]);
    if (endDate) {
      // Assume deal starts today if no start date specified
      return { start: new Date(), end: endDate };
    }
  }

  // Look for date ranges like "1/5 - 1/12"
  const rangePattern = /(\d{1,2}\/\d{1,2}(?:\/\d{2,4})?)\s*[-–—to]+\s*(\d{1,2}\/\d{1,2}(?:\/\d{2,4})?)/i;
  const rangeMatch = text.match(rangePattern);

  if (rangeMatch) {
    const startDate = parseDealDate(rangeMatch[1]);
    const endDate = parseDealDate(rangeMatch[2]);
    if (startDate && endDate) {
      return { start: startDate, end: endDate };
    }
  }

  return null;
}

/**
 * Creates a default end date (7 days from now) if none specified
 */
export function getDefaultEndDate(): Date {
  return addDays(new Date(), 7);
}
