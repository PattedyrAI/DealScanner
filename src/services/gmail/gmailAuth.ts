import * as AuthSession from 'expo-auth-session';
import * as WebBrowser from 'expo-web-browser';
import { API_CONFIG, GMAIL_SCOPES } from '../../config/api';
import { GmailAuthTokens } from '../../types/api';

// Required for AuthSession to work properly
WebBrowser.maybeCompleteAuthSession();

// Discovery document for Google OAuth
const discovery = {
  authorizationEndpoint: 'https://accounts.google.com/o/oauth2/v2/auth',
  tokenEndpoint: 'https://oauth2.googleapis.com/token',
  revocationEndpoint: 'https://oauth2.googleapis.com/revoke',
};

/**
 * Creates the auth request configuration
 */
export function useGoogleAuth() {
  const redirectUri = AuthSession.makeRedirectUri({
    scheme: 'dealscanner',
  });

  const [request, response, promptAsync] = AuthSession.useAuthRequest(
    {
      clientId: API_CONFIG.GOOGLE_CLIENT_ID,
      scopes: GMAIL_SCOPES,
      redirectUri,
      responseType: AuthSession.ResponseType.Code,
      usePKCE: true,
      extraParams: {
        access_type: 'offline',
        prompt: 'consent',
      },
    },
    discovery
  );

  return { request, response, promptAsync, redirectUri };
}

/**
 * Exchanges authorization code for access tokens
 */
export async function exchangeCodeForTokens(
  code: string,
  codeVerifier: string,
  redirectUri: string
): Promise<GmailAuthTokens> {
  const tokenResponse = await AuthSession.exchangeCodeAsync(
    {
      clientId: API_CONFIG.GOOGLE_CLIENT_ID,
      code,
      redirectUri,
      extraParams: {
        code_verifier: codeVerifier,
      },
    },
    discovery
  );

  return {
    accessToken: tokenResponse.accessToken,
    refreshToken: tokenResponse.refreshToken,
    expiresAt: tokenResponse.issuedAt + (tokenResponse.expiresIn || 3600) * 1000,
  };
}

/**
 * Refreshes the access token using refresh token
 */
export async function refreshAccessToken(refreshToken: string): Promise<GmailAuthTokens> {
  const tokenResponse = await AuthSession.refreshAsync(
    {
      clientId: API_CONFIG.GOOGLE_CLIENT_ID,
      refreshToken,
    },
    discovery
  );

  return {
    accessToken: tokenResponse.accessToken,
    refreshToken: tokenResponse.refreshToken || refreshToken,
    expiresAt: tokenResponse.issuedAt + (tokenResponse.expiresIn || 3600) * 1000,
  };
}

/**
 * Revokes the access token
 */
export async function revokeToken(token: string): Promise<void> {
  await AuthSession.revokeAsync(
    { token },
    discovery
  );
}
