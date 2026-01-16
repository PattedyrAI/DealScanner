import React, { useCallback, useEffect } from 'react';
import { View, Text, StyleSheet, ScrollView, Alert, Linking } from 'react-native';
import * as AuthSession from 'expo-auth-session';
import { useAuthStore } from '../store/authStore';
import { Button } from '../components/common';
import { areApiKeysConfigured, getMissingApiKeys, API_CONFIG } from '../config/api';
import { useGoogleAuth, exchangeCodeForTokens, revokeToken } from '../services/gmail/gmailAuth';

export function SettingsScreen() {
  const {
    tokens,
    isAuthenticated,
    isLoading,
    setTokens,
    clearTokens,
    loadStoredTokens,
  } = useAuthStore();

  const { request, response, promptAsync, redirectUri } = useGoogleAuth();

  const apiConfigured = areApiKeysConfigured();
  const missingKeys = getMissingApiKeys();

  useEffect(() => {
    loadStoredTokens();
  }, []);

  useEffect(() => {
    if (response?.type === 'success' && response.params.code && request?.codeVerifier) {
      handleAuthResponse(response.params.code, request.codeVerifier);
    }
  }, [response]);

  const handleAuthResponse = async (code: string, codeVerifier: string) => {
    try {
      const tokens = await exchangeCodeForTokens(code, codeVerifier, redirectUri);
      await setTokens(tokens);
      Alert.alert('Success', 'Successfully signed in with Google!');
    } catch (error) {
      console.error('Token exchange error:', error);
      Alert.alert('Error', 'Failed to complete sign in. Please try again.');
    }
  };

  const handleSignIn = useCallback(async () => {
    if (!apiConfigured) {
      Alert.alert(
        'Configuration Required',
        'Please configure your Google Client ID in src/config/api.ts before signing in.'
      );
      return;
    }

    try {
      await promptAsync();
    } catch (error) {
      console.error('Sign in error:', error);
      Alert.alert('Error', 'Failed to start sign in. Please try again.');
    }
  }, [promptAsync, apiConfigured]);

  const handleSignOut = useCallback(async () => {
    Alert.alert(
      'Sign Out',
      'Are you sure you want to sign out?',
      [
        { text: 'Cancel', style: 'cancel' },
        {
          text: 'Sign Out',
          style: 'destructive',
          onPress: async () => {
            try {
              if (tokens?.accessToken) {
                await revokeToken(tokens.accessToken);
              }
            } catch (error) {
              console.warn('Token revocation error:', error);
            }
            await clearTokens();
          },
        },
      ]
    );
  }, [tokens, clearTokens]);

  const openGoogleCloudConsole = useCallback(() => {
    Linking.openURL('https://console.cloud.google.com/');
  }, []);

  return (
    <ScrollView style={styles.container}>
      <View style={styles.section}>
        <Text style={styles.sectionTitle}>Account</Text>

        <View style={styles.card}>
          {isAuthenticated ? (
            <>
              <View style={styles.accountInfo}>
                <View style={styles.avatar}>
                  <Text style={styles.avatarText}>G</Text>
                </View>
                <View style={styles.accountDetails}>
                  <Text style={styles.accountLabel}>Google Account</Text>
                  <Text style={styles.accountStatus}>Connected</Text>
                </View>
              </View>
              <Button
                title="Sign Out"
                onPress={handleSignOut}
                variant="outline"
                size="medium"
              />
            </>
          ) : (
            <>
              <Text style={styles.notConnected}>
                Sign in with Google to sync your deal emails
              </Text>
              <Button
                title="Sign in with Google"
                onPress={handleSignIn}
                variant="primary"
                size="large"
                disabled={!apiConfigured}
                loading={isLoading}
              />
            </>
          )}
        </View>
      </View>

      <View style={styles.section}>
        <Text style={styles.sectionTitle}>API Configuration</Text>

        <View style={styles.card}>
          <View style={styles.configItem}>
            <Text style={styles.configLabel}>Google Client ID</Text>
            <Text
              style={[
                styles.configStatus,
                !API_CONFIG.GOOGLE_CLIENT_ID.includes('YOUR_') && styles.configStatusOk,
              ]}
            >
              {API_CONFIG.GOOGLE_CLIENT_ID.includes('YOUR_') ? 'Not configured' : 'Configured'}
            </Text>
          </View>

          <View style={styles.configItem}>
            <Text style={styles.configLabel}>Cloud Vision API Key</Text>
            <Text
              style={[
                styles.configStatus,
                !API_CONFIG.GOOGLE_CLOUD_VISION_API_KEY.includes('YOUR_') && styles.configStatusOk,
              ]}
            >
              {API_CONFIG.GOOGLE_CLOUD_VISION_API_KEY.includes('YOUR_') ? 'Not configured' : 'Configured'}
            </Text>
          </View>

          <View style={styles.configItem}>
            <Text style={styles.configLabel}>Google Maps API Key</Text>
            <Text
              style={[
                styles.configStatus,
                !API_CONFIG.GOOGLE_MAPS_API_KEY.includes('YOUR_') && styles.configStatusOk,
              ]}
            >
              {API_CONFIG.GOOGLE_MAPS_API_KEY.includes('YOUR_') ? 'Not configured' : 'Configured'}
            </Text>
          </View>

          {!apiConfigured && (
            <View style={styles.configHelp}>
              <Text style={styles.configHelpText}>
                Configure your API keys in:
              </Text>
              <Text style={styles.configPath}>src/config/api.ts</Text>
              <Button
                title="Open Google Cloud Console"
                onPress={openGoogleCloudConsole}
                variant="secondary"
                size="small"
                style={styles.configButton}
              />
            </View>
          )}
        </View>
      </View>

      <View style={styles.section}>
        <Text style={styles.sectionTitle}>About</Text>

        <View style={styles.card}>
          <View style={styles.aboutItem}>
            <Text style={styles.aboutLabel}>App Version</Text>
            <Text style={styles.aboutValue}>1.0.0</Text>
          </View>

          <View style={styles.aboutItem}>
            <Text style={styles.aboutLabel}>Build</Text>
            <Text style={styles.aboutValue}>React Native + Expo</Text>
          </View>

          <Text style={styles.aboutDescription}>
            DealScanner helps you find and track deals from your email promotions.
            We use OCR to scan images and AI to extract deal information.
          </Text>
        </View>
      </View>

      <View style={styles.section}>
        <Text style={styles.sectionTitle}>Setup Guide</Text>

        <View style={styles.card}>
          <Text style={styles.guideStep}>1. Create a Google Cloud project</Text>
          <Text style={styles.guideStep}>2. Enable Gmail API, Cloud Vision API, and Maps APIs</Text>
          <Text style={styles.guideStep}>3. Create OAuth 2.0 credentials (select iOS/Android)</Text>
          <Text style={styles.guideStep}>4. Create API keys for Vision and Maps</Text>
          <Text style={styles.guideStep}>5. Add credentials to src/config/api.ts</Text>
          <Text style={styles.guideStep}>6. Sign in with your Google account</Text>
          <Text style={styles.guideStep}>7. Start syncing your deal emails!</Text>
        </View>
      </View>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#f5f5f5',
  },
  section: {
    marginBottom: 8,
  },
  sectionTitle: {
    fontSize: 14,
    fontWeight: '600',
    color: '#666',
    marginHorizontal: 16,
    marginTop: 24,
    marginBottom: 8,
    textTransform: 'uppercase',
    letterSpacing: 0.5,
  },
  card: {
    backgroundColor: '#fff',
    marginHorizontal: 16,
    borderRadius: 12,
    padding: 16,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.1,
    shadowRadius: 2,
    elevation: 2,
  },
  accountInfo: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 16,
  },
  avatar: {
    width: 48,
    height: 48,
    borderRadius: 24,
    backgroundColor: '#4285F4',
    alignItems: 'center',
    justifyContent: 'center',
    marginRight: 12,
  },
  avatarText: {
    fontSize: 20,
    fontWeight: 'bold',
    color: '#fff',
  },
  accountDetails: {
    flex: 1,
  },
  accountLabel: {
    fontSize: 16,
    fontWeight: '600',
    color: '#333',
  },
  accountStatus: {
    fontSize: 14,
    color: '#4CAF50',
    marginTop: 2,
  },
  notConnected: {
    fontSize: 14,
    color: '#666',
    marginBottom: 16,
    textAlign: 'center',
  },
  configItem: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingVertical: 12,
    borderBottomWidth: 1,
    borderBottomColor: '#f0f0f0',
  },
  configLabel: {
    fontSize: 14,
    color: '#333',
  },
  configStatus: {
    fontSize: 14,
    color: '#f44336',
  },
  configStatusOk: {
    color: '#4CAF50',
  },
  configHelp: {
    marginTop: 16,
    padding: 12,
    backgroundColor: '#f5f5f5',
    borderRadius: 8,
  },
  configHelpText: {
    fontSize: 13,
    color: '#666',
  },
  configPath: {
    fontSize: 13,
    fontFamily: 'monospace',
    color: '#333',
    marginTop: 4,
    marginBottom: 12,
  },
  configButton: {
    marginTop: 8,
  },
  aboutItem: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    paddingVertical: 8,
  },
  aboutLabel: {
    fontSize: 14,
    color: '#666',
  },
  aboutValue: {
    fontSize: 14,
    fontWeight: '500',
    color: '#333',
  },
  aboutDescription: {
    fontSize: 13,
    color: '#666',
    marginTop: 12,
    lineHeight: 20,
  },
  guideStep: {
    fontSize: 14,
    color: '#333',
    paddingVertical: 8,
    borderBottomWidth: 1,
    borderBottomColor: '#f0f0f0',
  },
});
