import { GMAIL_API_BASE } from '../../config/api';
import { GmailMessage, GmailMessagePart, ProcessedEmail } from '../../types/email';
import { decodeBase64, stripHtml, extractEmailDomain } from '../../utils/textUtils';

interface GmailListResponse {
  messages?: Array<{ id: string; threadId: string }>;
  nextPageToken?: string;
  resultSizeEstimate?: number;
}

/**
 * Fetches a list of email message IDs matching the query
 */
export async function listEmails(
  accessToken: string,
  options: {
    query?: string;
    maxResults?: number;
    pageToken?: string;
    labelIds?: string[];
  } = {}
): Promise<GmailListResponse> {
  const params = new URLSearchParams();

  if (options.query) params.append('q', options.query);
  if (options.maxResults) params.append('maxResults', options.maxResults.toString());
  if (options.pageToken) params.append('pageToken', options.pageToken);
  if (options.labelIds) {
    options.labelIds.forEach(label => params.append('labelIds', label));
  }

  const url = `${GMAIL_API_BASE}/users/me/messages?${params.toString()}`;

  const response = await fetch(url, {
    headers: {
      Authorization: `Bearer ${accessToken}`,
    },
  });

  if (!response.ok) {
    throw new Error(`Gmail API error: ${response.status} ${response.statusText}`);
  }

  return response.json();
}

/**
 * Fetches a single email by ID with full content
 */
export async function getEmail(
  accessToken: string,
  messageId: string
): Promise<GmailMessage> {
  const url = `${GMAIL_API_BASE}/users/me/messages/${messageId}?format=full`;

  const response = await fetch(url, {
    headers: {
      Authorization: `Bearer ${accessToken}`,
    },
  });

  if (!response.ok) {
    throw new Error(`Gmail API error: ${response.status} ${response.statusText}`);
  }

  return response.json();
}

/**
 * Fetches an attachment by ID
 */
export async function getAttachment(
  accessToken: string,
  messageId: string,
  attachmentId: string
): Promise<string> {
  const url = `${GMAIL_API_BASE}/users/me/messages/${messageId}/attachments/${attachmentId}`;

  const response = await fetch(url, {
    headers: {
      Authorization: `Bearer ${accessToken}`,
    },
  });

  if (!response.ok) {
    throw new Error(`Gmail API error: ${response.status} ${response.statusText}`);
  }

  const data = await response.json();
  return data.data; // Base64 encoded attachment data
}

/**
 * Extracts the email body content from a Gmail message
 */
export function extractEmailContent(message: GmailMessage): {
  html: string;
  text: string;
  imageAttachments: Array<{ id: string; filename: string; mimeType: string }>;
} {
  let html = '';
  let text = '';
  const imageAttachments: Array<{ id: string; filename: string; mimeType: string }> = [];

  function processPart(part: GmailMessagePart) {
    if (part.mimeType === 'text/html' && part.body.data) {
      html = decodeBase64(part.body.data);
    } else if (part.mimeType === 'text/plain' && part.body.data) {
      text = decodeBase64(part.body.data);
    } else if (part.mimeType.startsWith('image/') && part.body.attachmentId) {
      imageAttachments.push({
        id: part.body.attachmentId,
        filename: part.filename || 'image',
        mimeType: part.mimeType,
      });
    }

    if (part.parts) {
      part.parts.forEach(processPart);
    }
  }

  // Process the main payload
  if (message.payload.body.data) {
    if (message.payload.mimeType === 'text/html') {
      html = decodeBase64(message.payload.body.data);
    } else if (message.payload.mimeType === 'text/plain') {
      text = decodeBase64(message.payload.body.data);
    }
  }

  // Process multipart messages
  if (message.payload.parts) {
    message.payload.parts.forEach(processPart);
  }

  return { html, text, imageAttachments };
}

/**
 * Extracts header value by name
 */
export function getHeader(message: GmailMessage, headerName: string): string {
  const header = message.payload.headers.find(
    h => h.name.toLowerCase() === headerName.toLowerCase()
  );
  return header?.value || '';
}

/**
 * Processes a Gmail message into our internal format
 */
export function processGmailMessage(message: GmailMessage): ProcessedEmail {
  const content = extractEmailContent(message);
  const subject = getHeader(message, 'Subject');
  const from = getHeader(message, 'From');
  const date = getHeader(message, 'Date');

  return {
    id: `email-${message.id}`,
    gmailId: message.id,
    subject,
    from,
    receivedAt: new Date(parseInt(message.internalDate)),
    processedAt: new Date(),
    hasDeals: false, // Will be set after processing
    dealIds: [],
    htmlContent: content.html,
    textContent: content.text || stripHtml(content.html),
    imageUrls: content.imageAttachments.map(a => a.id),
  };
}

/**
 * Builds a Gmail search query for deal-related emails
 */
export function buildDealSearchQuery(options: {
  fromDomains?: string[];
  afterDate?: Date;
  keywords?: string[];
} = {}): string {
  const queryParts: string[] = [];

  // Filter by sender domains (known retailers)
  if (options.fromDomains?.length) {
    const fromQuery = options.fromDomains.map(d => `from:${d}`).join(' OR ');
    queryParts.push(`(${fromQuery})`);
  }

  // Filter by date
  if (options.afterDate) {
    const dateStr = options.afterDate.toISOString().split('T')[0].replace(/-/g, '/');
    queryParts.push(`after:${dateStr}`);
  }

  // Filter by keywords
  const defaultKeywords = ['deal', 'sale', 'discount', 'off', 'save', 'coupon', 'promo'];
  const keywords = options.keywords || defaultKeywords;
  const keywordQuery = keywords.map(k => `"${k}"`).join(' OR ');
  queryParts.push(`(${keywordQuery})`);

  // Exclude certain types of emails
  queryParts.push('-is:spam');
  queryParts.push('-is:draft');

  return queryParts.join(' ');
}

/**
 * List of known retail email domains to search
 */
export const KNOWN_RETAIL_DOMAINS = [
  'walmart.com',
  'target.com',
  'bestbuy.com',
  'amazon.com',
  'costco.com',
  'homedepot.com',
  'lowes.com',
  'kroger.com',
  'walgreens.com',
  'cvs.com',
  'kohls.com',
  'macys.com',
  'nordstrom.com',
  'jcpenney.com',
  'bedbathandbeyond.com',
  'michaels.com',
  'officedepot.com',
  'staples.com',
  'petsmart.com',
  'petco.com',
  'safeway.com',
  'wholefoodsmarket.com',
  'traderjoes.com',
  'aldi.us',
  'publix.com',
];
