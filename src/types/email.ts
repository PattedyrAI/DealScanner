export interface GmailMessage {
  id: string;
  threadId: string;
  labelIds: string[];
  snippet: string;
  payload: GmailMessagePayload;
  internalDate: string;
}

export interface GmailMessagePayload {
  partId?: string;
  mimeType: string;
  filename?: string;
  headers: GmailHeader[];
  body: GmailMessageBody;
  parts?: GmailMessagePart[];
}

export interface GmailHeader {
  name: string;
  value: string;
}

export interface GmailMessageBody {
  attachmentId?: string;
  size: number;
  data?: string;
}

export interface GmailMessagePart {
  partId: string;
  mimeType: string;
  filename?: string;
  headers: GmailHeader[];
  body: GmailMessageBody;
  parts?: GmailMessagePart[];
}

export interface ProcessedEmail {
  id: string;
  gmailId: string;
  subject: string;
  from: string;
  receivedAt: Date;
  processedAt: Date;
  hasDeals: boolean;
  dealIds: string[];
  htmlContent?: string;
  textContent?: string;
  imageUrls: string[];
}

export interface EmailSyncStatus {
  lastSyncAt?: Date;
  emailsProcessed: number;
  dealsFound: number;
  issyncing: boolean;
  error?: string;
}
