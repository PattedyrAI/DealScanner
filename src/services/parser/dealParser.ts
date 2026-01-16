import { DealCreate, DiscountType } from '../../types/deal';
import { extractDiscountFromText } from '../../utils/textUtils';
import { extractDateRange, getDefaultEndDate, parseDealDate } from '../../utils/dateUtils';
import { identifyStore } from './storeIdentifier';

interface ParsedDeal {
  title: string;
  description: string;
  discountType: DiscountType;
  discountValue?: number;
  startDate: Date;
  endDate: Date;
  storeName?: string;
  rawText: string;
}

/**
 * Parses text content to extract deal information
 * @param text Raw text from email or OCR
 * @param senderDomain Optional email sender domain for store identification
 * @returns Array of parsed deals found in the text
 */
export function parseDealsFromText(text: string, senderDomain?: string): ParsedDeal[] {
  const deals: ParsedDeal[] = [];
  const lines = text.split(/\n+/);

  // Try to identify the store from the text or sender
  const identifiedStore = identifyStore(text, senderDomain);

  // Split text into potential deal segments
  const segments = splitIntoDealSegments(text);

  for (const segment of segments) {
    const deal = parseDealSegment(segment, identifiedStore);
    if (deal) {
      deals.push(deal);
    }
  }

  // If no segments found, try parsing the entire text as one deal
  if (deals.length === 0) {
    const deal = parseDealSegment(text, identifiedStore);
    if (deal) {
      deals.push(deal);
    }
  }

  return deals;
}

/**
 * Splits text into segments that might each contain a deal
 */
function splitIntoDealSegments(text: string): string[] {
  const segments: string[] = [];

  // Split by common deal separators
  const separatorPatterns = [
    /={3,}/g,           // ===
    /-{3,}/g,           // ---
    /\*{3,}/g,          // ***
    /\n{3,}/g,          // Multiple newlines
    /(?=\d+%\s*off)/gi, // Before percentage discounts
    /(?=save\s+\$)/gi,  // Before "save $X"
  ];

  let workingText = text;

  // First, try splitting by visual separators
  const splitByVisual = workingText.split(/={3,}|-{3,}|\*{3,}/);
  if (splitByVisual.length > 1) {
    return splitByVisual.filter(s => s.trim().length > 20);
  }

  // Try splitting by paragraph breaks
  const paragraphs = workingText.split(/\n{2,}/);
  if (paragraphs.length > 1) {
    // Group paragraphs that look like they belong together
    let currentSegment = '';
    for (const para of paragraphs) {
      const hasDiscount = extractDiscountFromText(para) !== null;
      const hasDate = extractDateRange(para) !== null;

      if (hasDiscount || hasDate) {
        if (currentSegment) {
          segments.push(currentSegment);
        }
        currentSegment = para;
      } else {
        currentSegment += '\n' + para;
      }
    }
    if (currentSegment) {
      segments.push(currentSegment);
    }
  }

  return segments.length > 0 ? segments : [text];
}

/**
 * Parses a single segment of text for deal information
 */
function parseDealSegment(text: string, storeName?: string): ParsedDeal | null {
  // Extract discount information
  const discount = extractDiscountFromText(text);
  if (!discount) {
    // No discount found, probably not a deal
    return null;
  }

  // Extract dates
  const dateRange = extractDateRange(text);
  const startDate = dateRange?.start || new Date();
  const endDate = dateRange?.end || getDefaultEndDate();

  // Extract title (first line or first sentence with discount)
  const title = extractDealTitle(text, discount);

  // Build description
  const description = extractDealDescription(text, title);

  return {
    title,
    description,
    discountType: discount.type,
    discountValue: discount.value,
    startDate,
    endDate,
    storeName,
    rawText: text,
  };
}

/**
 * Extracts a title for the deal
 */
function extractDealTitle(text: string, discount: { type: DiscountType; value?: number }): string {
  const lines = text.split('\n').filter(l => l.trim());

  // Look for a line that contains the discount
  for (const line of lines) {
    const lineDiscount = extractDiscountFromText(line);
    if (lineDiscount && lineDiscount.type === discount.type) {
      // Clean up the line and use as title
      const cleanLine = line.trim().replace(/[*_#]+/g, '').substring(0, 100);
      if (cleanLine.length > 10) {
        return cleanLine;
      }
    }
  }

  // Build a generic title from the discount
  if (discount.type === 'percentage' && discount.value) {
    return `${discount.value}% Off`;
  } else if (discount.type === 'fixed' && discount.value) {
    return `$${discount.value} Off`;
  } else if (discount.type === 'bogo') {
    return 'Buy One Get One';
  }

  // Use first meaningful line
  for (const line of lines) {
    const cleaned = line.trim().replace(/[*_#]+/g, '');
    if (cleaned.length >= 10 && cleaned.length <= 100) {
      return cleaned;
    }
  }

  return 'Special Offer';
}

/**
 * Extracts description from text, excluding the title
 */
function extractDealDescription(text: string, title: string): string {
  // Remove the title from the text
  let description = text.replace(title, '').trim();

  // Clean up excessive whitespace
  description = description.replace(/\s+/g, ' ').trim();

  // Limit length
  if (description.length > 500) {
    description = description.substring(0, 497) + '...';
  }

  return description;
}

/**
 * Converts parsed deals to database format
 */
export function convertToDealCreate(
  parsedDeal: ParsedDeal,
  storeId: string,
  storeName: string,
  sourceEmailId: string
): DealCreate {
  return {
    storeId,
    storeName,
    title: parsedDeal.title,
    description: parsedDeal.description,
    discountType: parsedDeal.discountType,
    discountValue: parsedDeal.discountValue,
    startDate: parsedDeal.startDate,
    endDate: parsedDeal.endDate,
    sourceEmailId,
    rawText: parsedDeal.rawText,
  };
}

/**
 * Validates if text likely contains deal information
 */
export function textContainsDeal(text: string): boolean {
  const dealIndicators = [
    /\d+\s*%\s*(off|discount|savings?)/i,
    /\$\d+(\.\d{2})?\s*(off|discount|savings?)/i,
    /save\s+\$?\d+/i,
    /buy\s+\d+\s+get\s+\d+/i,
    /free\s+shipping/i,
    /limited\s+time/i,
    /while\s+supplies\s+last/i,
    /expires?\s+\d/i,
    /valid\s+(through|until|thru)/i,
    /promo\s*code/i,
    /coupon/i,
  ];

  return dealIndicators.some(pattern => pattern.test(text));
}
