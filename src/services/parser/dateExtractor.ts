import { parseDealDate, extractDateRange as extractDateRangeUtil } from '../../utils/dateUtils';

interface ExtractedDateInfo {
  startDate?: Date;
  endDate?: Date;
  confidence: 'high' | 'medium' | 'low';
  rawMatch: string;
}

/**
 * Extracts date information from deal text
 * @param text Text to search for dates
 * @returns Extracted date information or null
 */
export function extractDealDates(text: string): ExtractedDateInfo | null {
  // Try various date extraction strategies in order of reliability

  // 1. Look for explicit date ranges
  const rangeResult = extractExplicitRange(text);
  if (rangeResult) return rangeResult;

  // 2. Look for "valid through/until" patterns
  const throughResult = extractValidThrough(text);
  if (throughResult) return throughResult;

  // 3. Look for "expires" patterns
  const expiresResult = extractExpires(text);
  if (expiresResult) return expiresResult;

  // 4. Look for standalone dates
  const standaloneResult = extractStandaloneDates(text);
  if (standaloneResult) return standaloneResult;

  return null;
}

/**
 * Extracts explicit date ranges like "1/5 - 1/12" or "January 5-12"
 */
function extractExplicitRange(text: string): ExtractedDateInfo | null {
  const patterns = [
    // M/D - M/D or M/D/YYYY - M/D/YYYY
    /(\d{1,2}\/\d{1,2}(?:\/\d{2,4})?)\s*[-–—to]+\s*(\d{1,2}\/\d{1,2}(?:\/\d{2,4})?)/i,
    // Month D - D or Month D - Month D
    /([A-Za-z]+\.?\s+\d{1,2})\s*[-–—to]+\s*(?:([A-Za-z]+\.?\s+)?\d{1,2})(?:,?\s*(\d{4}))?/i,
  ];

  for (const pattern of patterns) {
    const match = text.match(pattern);
    if (match) {
      const startDate = parseDealDate(match[1]);
      const endDate = parseDealDate(match[2] || match[0].split(/[-–—to]+/)[1]);

      if (startDate && endDate) {
        return {
          startDate,
          endDate,
          confidence: 'high',
          rawMatch: match[0],
        };
      }
    }
  }

  return null;
}

/**
 * Extracts "valid through/until" style dates
 */
function extractValidThrough(text: string): ExtractedDateInfo | null {
  const patterns = [
    /valid\s+(?:through|thru|until)\s*[:\s]*(\d{1,2}\/\d{1,2}(?:\/\d{2,4})?)/i,
    /valid\s+(?:through|thru|until)\s*[:\s]*([A-Za-z]+\.?\s+\d{1,2}(?:,?\s*\d{4})?)/i,
    /good\s+(?:through|thru|until)\s*[:\s]*(\d{1,2}\/\d{1,2}(?:\/\d{2,4})?)/i,
  ];

  for (const pattern of patterns) {
    const match = text.match(pattern);
    if (match) {
      const endDate = parseDealDate(match[1]);
      if (endDate) {
        return {
          startDate: new Date(),
          endDate,
          confidence: 'high',
          rawMatch: match[0],
        };
      }
    }
  }

  return null;
}

/**
 * Extracts "expires" style dates
 */
function extractExpires(text: string): ExtractedDateInfo | null {
  const patterns = [
    /expires?\s*[:\s]*(\d{1,2}\/\d{1,2}(?:\/\d{2,4})?)/i,
    /expires?\s*[:\s]*([A-Za-z]+\.?\s+\d{1,2}(?:,?\s*\d{4})?)/i,
    /ends?\s*[:\s]*(\d{1,2}\/\d{1,2}(?:\/\d{2,4})?)/i,
    /offer\s+ends?\s*[:\s]*(\d{1,2}\/\d{1,2})/i,
  ];

  for (const pattern of patterns) {
    const match = text.match(pattern);
    if (match) {
      const endDate = parseDealDate(match[1]);
      if (endDate) {
        return {
          startDate: new Date(),
          endDate,
          confidence: 'medium',
          rawMatch: match[0],
        };
      }
    }
  }

  return null;
}

/**
 * Extracts standalone dates and tries to determine context
 */
function extractStandaloneDates(text: string): ExtractedDateInfo | null {
  const datePattern = /(\d{1,2}\/\d{1,2}(?:\/\d{2,4})?)/g;
  const matches = text.match(datePattern);

  if (!matches || matches.length === 0) return null;

  // If we have exactly 2 dates, assume they're start and end
  if (matches.length === 2) {
    const date1 = parseDealDate(matches[0]);
    const date2 = parseDealDate(matches[1]);

    if (date1 && date2) {
      const startDate = date1 < date2 ? date1 : date2;
      const endDate = date1 < date2 ? date2 : date1;

      return {
        startDate,
        endDate,
        confidence: 'medium',
        rawMatch: `${matches[0]} - ${matches[1]}`,
      };
    }
  }

  // If we have one date, assume it's the end date
  if (matches.length === 1) {
    const endDate = parseDealDate(matches[0]);
    if (endDate) {
      return {
        startDate: new Date(),
        endDate,
        confidence: 'low',
        rawMatch: matches[0],
      };
    }
  }

  return null;
}

/**
 * Detects relative date expressions like "this weekend" or "next week"
 */
export function extractRelativeDates(text: string): ExtractedDateInfo | null {
  const today = new Date();
  const lowerText = text.toLowerCase();

  // "this weekend"
  if (lowerText.includes('this weekend')) {
    const saturday = new Date(today);
    const dayOfWeek = saturday.getDay();
    saturday.setDate(saturday.getDate() + (6 - dayOfWeek));

    const sunday = new Date(saturday);
    sunday.setDate(sunday.getDate() + 1);

    return {
      startDate: saturday,
      endDate: sunday,
      confidence: 'medium',
      rawMatch: 'this weekend',
    };
  }

  // "today only"
  if (lowerText.includes('today only') || lowerText.includes('one day only')) {
    return {
      startDate: today,
      endDate: today,
      confidence: 'high',
      rawMatch: 'today only',
    };
  }

  // "this week"
  if (lowerText.includes('this week')) {
    const endOfWeek = new Date(today);
    const dayOfWeek = endOfWeek.getDay();
    endOfWeek.setDate(endOfWeek.getDate() + (6 - dayOfWeek));

    return {
      startDate: today,
      endDate: endOfWeek,
      confidence: 'medium',
      rawMatch: 'this week',
    };
  }

  // "limited time"
  if (lowerText.includes('limited time')) {
    const endDate = new Date(today);
    endDate.setDate(endDate.getDate() + 7); // Assume 1 week

    return {
      startDate: today,
      endDate,
      confidence: 'low',
      rawMatch: 'limited time',
    };
  }

  return null;
}
