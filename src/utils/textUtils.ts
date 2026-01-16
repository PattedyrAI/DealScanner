/**
 * Normalizes a store name for comparison and matching
 * Removes punctuation, lowercases, and collapses whitespace
 */
export function normalizeStoreName(name: string): string {
  return name
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9\s]/g, '')
    .replace(/\s+/g, ' ');
}

/**
 * Extracts the domain from an email address
 */
export function extractEmailDomain(email: string): string {
  const match = email.match(/@([^>]+)/);
  return match ? match[1].toLowerCase() : '';
}

/**
 * Cleans HTML content by removing tags and decoding entities
 */
export function stripHtml(html: string): string {
  return html
    .replace(/<script[^>]*>[\s\S]*?<\/script>/gi, '')
    .replace(/<style[^>]*>[\s\S]*?<\/style>/gi, '')
    .replace(/<[^>]+>/g, ' ')
    .replace(/&nbsp;/g, ' ')
    .replace(/&amp;/g, '&')
    .replace(/&lt;/g, '<')
    .replace(/&gt;/g, '>')
    .replace(/&quot;/g, '"')
    .replace(/&#39;/g, "'")
    .replace(/\s+/g, ' ')
    .trim();
}

/**
 * Truncates text to a maximum length with ellipsis
 */
export function truncateText(text: string, maxLength: number): string {
  if (text.length <= maxLength) return text;
  return text.substring(0, maxLength - 3) + '...';
}

/**
 * Extracts potential discount values from text
 */
export function extractDiscountFromText(text: string): {
  type: 'percentage' | 'fixed' | 'bogo' | 'other';
  value?: number;
} | null {
  // Check for percentage discounts
  const percentMatch = text.match(/(\d+)\s*%\s*(off|discount|savings?)/i);
  if (percentMatch) {
    return { type: 'percentage', value: parseInt(percentMatch[1], 10) };
  }

  // Check for fixed dollar discounts
  const dollarMatch = text.match(/\$\s*(\d+(?:\.\d{2})?)\s*(off|discount|savings?)/i);
  if (dollarMatch) {
    return { type: 'fixed', value: parseFloat(dollarMatch[1]) };
  }

  // Check for BOGO deals
  const bogoMatch = text.match(/buy\s+(\d+)\s+get\s+(\d+)/i);
  if (bogoMatch) {
    return { type: 'bogo' };
  }

  // Check for "save $X" patterns
  const saveMatch = text.match(/save\s+\$\s*(\d+(?:\.\d{2})?)/i);
  if (saveMatch) {
    return { type: 'fixed', value: parseFloat(saveMatch[1]) };
  }

  // Check for "X% off" without the word "off" explicitly
  const percentOnlyMatch = text.match(/(\d+)\s*%/);
  if (percentOnlyMatch && parseInt(percentOnlyMatch[1], 10) <= 100) {
    return { type: 'percentage', value: parseInt(percentOnlyMatch[1], 10) };
  }

  return null;
}

/**
 * Generates a unique ID
 */
export function generateUniqueId(): string {
  return `${Date.now()}-${Math.random().toString(36).substring(2, 9)}`;
}

/**
 * Capitalizes the first letter of each word
 */
export function titleCase(str: string): string {
  return str
    .toLowerCase()
    .split(' ')
    .map(word => word.charAt(0).toUpperCase() + word.slice(1))
    .join(' ');
}

/**
 * Checks if a string contains any of the given keywords (case-insensitive)
 */
export function containsKeywords(text: string, keywords: string[]): boolean {
  const lowerText = text.toLowerCase();
  return keywords.some(keyword => lowerText.includes(keyword.toLowerCase()));
}

/**
 * Extracts all URLs from a text string
 */
export function extractUrls(text: string): string[] {
  const urlPattern = /https?:\/\/[^\s<>"{}|\\^`[\]]+/g;
  return text.match(urlPattern) || [];
}

/**
 * Decodes base64 string (for Gmail API responses)
 */
export function decodeBase64(encoded: string): string {
  try {
    // Gmail uses URL-safe base64, need to convert
    const base64 = encoded.replace(/-/g, '+').replace(/_/g, '/');
    return atob(base64);
  } catch {
    return '';
  }
}
