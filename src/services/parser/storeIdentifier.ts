import { KNOWN_STORES } from '../../types/store';
import { normalizeStoreName } from '../../utils/textUtils';

/**
 * Store domain to name mapping
 */
const DOMAIN_TO_STORE: Record<string, string> = {
  'walmart.com': 'Walmart',
  'target.com': 'Target',
  'bestbuy.com': 'Best Buy',
  'amazon.com': 'Amazon',
  'costco.com': 'Costco',
  'homedepot.com': 'Home Depot',
  'lowes.com': 'Lowes',
  'kroger.com': 'Kroger',
  'walgreens.com': 'Walgreens',
  'cvs.com': 'CVS',
  'kohls.com': 'Kohls',
  'macys.com': 'Macys',
  'nordstrom.com': 'Nordstrom',
  'jcpenney.com': 'JCPenney',
  'bedbathandbeyond.com': 'Bed Bath Beyond',
  'michaels.com': 'Michaels',
  'hobbylobby.com': 'Hobby Lobby',
  'officedepot.com': 'Office Depot',
  'staples.com': 'Staples',
  'petsmart.com': 'PetSmart',
  'petco.com': 'Petco',
  'safeway.com': 'Safeway',
  'wholefoodsmarket.com': 'Whole Foods',
  'traderjoes.com': 'Trader Joes',
  'aldi.us': 'Aldi',
  'publix.com': 'Publix',
  'meijer.com': 'Meijer',
  'dollargeneral.com': 'Dollar General',
  'dollartree.com': 'Dollar Tree',
  'familydollar.com': 'Family Dollar',
};

/**
 * Identifies the store from text content and/or email domain
 * @param text Text content to search for store names
 * @param emailDomain Optional email domain (e.g., "walmart.com")
 * @returns Identified store name or undefined
 */
export function identifyStore(text: string, emailDomain?: string): string | undefined {
  // First, try to identify from email domain
  if (emailDomain) {
    const domainLower = emailDomain.toLowerCase();
    for (const [domain, storeName] of Object.entries(DOMAIN_TO_STORE)) {
      if (domainLower.includes(domain) || domainLower.endsWith(domain)) {
        return storeName;
      }
    }
  }

  // Try to find store name in text
  const textLower = text.toLowerCase();

  // Check against known stores
  for (const store of KNOWN_STORES) {
    const normalized = normalizeStoreName(store);
    if (textLower.includes(normalized)) {
      return store;
    }
  }

  // Try to extract store name from common patterns
  const patterns = [
    /(?:from|at|visit)\s+([A-Z][a-zA-Z\s]+?)(?:\s+store|\s+today|[.,!])/,
    /([A-Z][a-zA-Z]+(?:\s+[A-Z][a-zA-Z]+)?)\s+(?:sale|deal|offer|discount)/i,
    /(?:shop|shopping)\s+(?:at\s+)?([A-Z][a-zA-Z\s]+?)(?:[.,!]|\s+for)/,
  ];

  for (const pattern of patterns) {
    const match = text.match(pattern);
    if (match && match[1]) {
      const potentialStore = match[1].trim();
      // Verify it looks like a store name (not too long, capitalized properly)
      if (potentialStore.length <= 30 && /^[A-Z]/.test(potentialStore)) {
        return potentialStore;
      }
    }
  }

  return undefined;
}

/**
 * Extracts email domain from "From" header
 * @param fromHeader Full "From" email header value
 * @returns Domain part of the email address
 */
export function extractDomainFromEmailHeader(fromHeader: string): string | undefined {
  // Match email in format: "Name <email@domain.com>" or just "email@domain.com"
  const emailMatch = fromHeader.match(/<([^>]+)>|([a-zA-Z0-9._%+-]+@[a-zA-Z0-9.-]+\.[a-zA-Z]{2,})/);

  if (emailMatch) {
    const email = emailMatch[1] || emailMatch[2];
    const domainMatch = email.match(/@(.+)$/);
    return domainMatch?.[1];
  }

  return undefined;
}

/**
 * Checks if a domain belongs to a known retailer
 */
export function isKnownRetailerDomain(domain: string): boolean {
  const domainLower = domain.toLowerCase();
  return Object.keys(DOMAIN_TO_STORE).some(
    knownDomain => domainLower.includes(knownDomain)
  );
}

/**
 * Gets store name from a known domain
 */
export function getStoreFromDomain(domain: string): string | undefined {
  const domainLower = domain.toLowerCase();
  for (const [knownDomain, storeName] of Object.entries(DOMAIN_TO_STORE)) {
    if (domainLower.includes(knownDomain)) {
      return storeName;
    }
  }
  return undefined;
}

/**
 * Finds the best matching known store for a given name
 */
export function findBestMatchingStore(name: string): string | undefined {
  const normalized = normalizeStoreName(name);

  // Exact match
  for (const store of KNOWN_STORES) {
    if (normalizeStoreName(store) === normalized) {
      return store;
    }
  }

  // Partial match
  for (const store of KNOWN_STORES) {
    const storeNormalized = normalizeStoreName(store);
    if (normalized.includes(storeNormalized) || storeNormalized.includes(normalized)) {
      return store;
    }
  }

  return undefined;
}
