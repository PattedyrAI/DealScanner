/**
 * API Configuration
 *
 * IMPORTANT: Replace these placeholder values with your actual API keys
 * before running the app. You can obtain these from:
 *
 * - Google Cloud Console (https://console.cloud.google.com/)
 *   - Enable Gmail API, Cloud Vision API, Maps JavaScript API, and Geocoding API
 *   - Create OAuth 2.0 credentials for mobile app
 *
 * For security, consider using environment variables or a secrets manager
 * in production.
 */

export const API_CONFIG = {
  // Google OAuth Client ID for mobile app
  // Get from: Google Cloud Console > APIs & Services > Credentials > OAuth 2.0 Client IDs
  GOOGLE_CLIENT_ID: 'YOUR_GOOGLE_CLIENT_ID.apps.googleusercontent.com',

  // Google Cloud Vision API Key
  // Get from: Google Cloud Console > APIs & Services > Credentials > API Keys
  GOOGLE_CLOUD_VISION_API_KEY: 'YOUR_GOOGLE_CLOUD_VISION_API_KEY',

  // Google Maps API Key (also used for Geocoding)
  // Get from: Google Cloud Console > APIs & Services > Credentials > API Keys
  GOOGLE_MAPS_API_KEY: 'YOUR_GOOGLE_MAPS_API_KEY',

  // Expo Auth redirect URI (automatically handled by Expo)
  REDIRECT_URI: 'https://auth.expo.io/@your-username/dealscanner',
};

// Gmail API Scopes - read-only access to emails
export const GMAIL_SCOPES = [
  'https://www.googleapis.com/auth/gmail.readonly',
];

// Google Cloud Vision API Endpoint
export const VISION_API_ENDPOINT = 'https://vision.googleapis.com/v1/images:annotate';

// Google Geocoding API Endpoint
export const GEOCODING_API_ENDPOINT = 'https://maps.googleapis.com/maps/api/geocode/json';

// Gmail API Base URL
export const GMAIL_API_BASE = 'https://gmail.googleapis.com/gmail/v1';

/**
 * Check if all required API keys are configured
 */
export function areApiKeysConfigured(): boolean {
  return (
    !API_CONFIG.GOOGLE_CLIENT_ID.includes('YOUR_') &&
    !API_CONFIG.GOOGLE_CLOUD_VISION_API_KEY.includes('YOUR_') &&
    !API_CONFIG.GOOGLE_MAPS_API_KEY.includes('YOUR_')
  );
}

/**
 * Get missing API keys for user feedback
 */
export function getMissingApiKeys(): string[] {
  const missing: string[] = [];

  if (API_CONFIG.GOOGLE_CLIENT_ID.includes('YOUR_')) {
    missing.push('Google OAuth Client ID');
  }
  if (API_CONFIG.GOOGLE_CLOUD_VISION_API_KEY.includes('YOUR_')) {
    missing.push('Google Cloud Vision API Key');
  }
  if (API_CONFIG.GOOGLE_MAPS_API_KEY.includes('YOUR_')) {
    missing.push('Google Maps API Key');
  }

  return missing;
}
