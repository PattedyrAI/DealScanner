import React, { useState, useCallback, useEffect } from 'react';
import { View, Text, StyleSheet, ScrollView, Alert } from 'react-native';
import { useAuthStore } from '../store/authStore';
import { useDealsStore } from '../store/dealsStore';
import { useStoresStore } from '../store/storesStore';
import { Button, LoadingSpinner } from '../components/common';
import { areApiKeysConfigured, getMissingApiKeys } from '../config/api';
import {
  listEmails,
  getEmail,
  getAttachment,
  processGmailMessage,
  buildDealSearchQuery,
  KNOWN_RETAIL_DOMAINS,
} from '../services/gmail/gmailService';
import { extractTextFromImage, extractTextFromImages } from '../services/ocr/visionService';
import { parseDealsFromText, convertToDealCreate, textContainsDeal } from '../services/parser/dealParser';
import { extractDomainFromEmailHeader } from '../services/parser/storeIdentifier';
import { stripHtml } from '../utils/textUtils';

interface SyncStats {
  emailsProcessed: number;
  dealsFound: number;
  errors: number;
}

export function SyncScreen() {
  const { tokens, isAuthenticated } = useAuthStore();
  const { addDeal, loadWeeklyDeals, loadAllDeals } = useDealsStore();
  const { findOrCreateStore, loadStoresWithDeals } = useStoresStore();

  const [isSyncing, setIsSyncing] = useState(false);
  const [lastSync, setLastSync] = useState<Date | null>(null);
  const [syncStats, setSyncStats] = useState<SyncStats | null>(null);
  const [progress, setProgress] = useState({ current: 0, total: 0 });

  const apiConfigured = areApiKeysConfigured();
  const missingKeys = getMissingApiKeys();

  const handleSync = useCallback(async () => {
    if (!tokens || !isAuthenticated) {
      Alert.alert('Not Authenticated', 'Please sign in to sync your emails.');
      return;
    }

    if (!apiConfigured) {
      Alert.alert(
        'API Keys Required',
        `Please configure the following API keys in src/config/api.ts:\n\n${missingKeys.join('\n')}`
      );
      return;
    }

    setIsSyncing(true);
    setSyncStats({ emailsProcessed: 0, dealsFound: 0, errors: 0 });

    try {
      // Build search query for deal-related emails
      const searchQuery = buildDealSearchQuery({
        fromDomains: KNOWN_RETAIL_DOMAINS,
        afterDate: new Date(Date.now() - 30 * 24 * 60 * 60 * 1000), // Last 30 days
      });

      // Fetch email list
      const emailList = await listEmails(tokens.accessToken, {
        query: searchQuery,
        maxResults: 50,
      });

      if (!emailList.messages?.length) {
        Alert.alert('No Emails Found', 'No deal-related emails found in your inbox.');
        setIsSyncing(false);
        return;
      }

      setProgress({ current: 0, total: emailList.messages.length });

      let dealsFound = 0;
      let errors = 0;

      // Process each email
      for (let i = 0; i < emailList.messages.length; i++) {
        const messageRef = emailList.messages[i];
        setProgress({ current: i + 1, total: emailList.messages.length });

        try {
          // Fetch full email content
          const message = await getEmail(tokens.accessToken, messageRef.id);
          const processedEmail = processGmailMessage(message);

          // Get text content
          let textContent = processedEmail.textContent || '';
          if (processedEmail.htmlContent) {
            textContent += ' ' + stripHtml(processedEmail.htmlContent);
          }

          // Check if content contains potential deals
          if (!textContainsDeal(textContent)) {
            continue;
          }

          // Process image attachments with OCR
          const imageTexts: string[] = [];
          for (const imageId of processedEmail.imageUrls) {
            try {
              const attachmentData = await getAttachment(
                tokens.accessToken,
                message.id,
                imageId
              );
              const ocrText = await extractTextFromImage(attachmentData);
              if (ocrText) {
                imageTexts.push(ocrText);
              }
            } catch (ocrError) {
              console.warn('OCR error for attachment:', ocrError);
            }
          }

          // Combine all text content
          const allText = [textContent, ...imageTexts].join('\n\n');

          // Extract sender domain for store identification
          const senderDomain = extractDomainFromEmailHeader(processedEmail.from);

          // Parse deals from text
          const parsedDeals = parseDealsFromText(allText, senderDomain);

          // Save each deal
          for (const parsedDeal of parsedDeals) {
            const storeName = parsedDeal.storeName || 'Unknown Store';
            const store = await findOrCreateStore(storeName);

            const dealCreate = convertToDealCreate(
              parsedDeal,
              store.id,
              store.name,
              processedEmail.id
            );

            await addDeal(dealCreate);
            dealsFound++;
          }
        } catch (emailError) {
          console.error('Error processing email:', emailError);
          errors++;
        }
      }

      setSyncStats({
        emailsProcessed: emailList.messages.length,
        dealsFound,
        errors,
      });

      setLastSync(new Date());

      // Refresh stores and deals
      await Promise.all([loadWeeklyDeals(), loadAllDeals(), loadStoresWithDeals()]);

      Alert.alert(
        'Sync Complete',
        `Processed ${emailList.messages.length} emails and found ${dealsFound} deals.`
      );
    } catch (error) {
      console.error('Sync error:', error);
      Alert.alert('Sync Error', 'Failed to sync emails. Please try again.');
    } finally {
      setIsSyncing(false);
      setProgress({ current: 0, total: 0 });
    }
  }, [tokens, isAuthenticated, apiConfigured, addDeal, findOrCreateStore]);

  return (
    <ScrollView style={styles.container}>
      <View style={styles.header}>
        <Text style={styles.title}>Email Sync</Text>
        <Text style={styles.subtitle}>
          Scan your emails for deals and promotions
        </Text>
      </View>

      {!apiConfigured && (
        <View style={styles.warningCard}>
          <Text style={styles.warningTitle}>Configuration Required</Text>
          <Text style={styles.warningText}>
            Please configure the following API keys in src/config/api.ts:
          </Text>
          {missingKeys.map((key, index) => (
            <Text key={index} style={styles.warningItem}>
              • {key}
            </Text>
          ))}
        </View>
      )}

      {!isAuthenticated && (
        <View style={styles.warningCard}>
          <Text style={styles.warningTitle}>Sign In Required</Text>
          <Text style={styles.warningText}>
            Please sign in with your Google account in Settings to sync emails.
          </Text>
        </View>
      )}

      <View style={styles.card}>
        <Text style={styles.cardTitle}>Sync Status</Text>

        {lastSync ? (
          <View style={styles.statusRow}>
            <Text style={styles.statusLabel}>Last Sync:</Text>
            <Text style={styles.statusValue}>
              {lastSync.toLocaleDateString()} {lastSync.toLocaleTimeString()}
            </Text>
          </View>
        ) : (
          <Text style={styles.noSync}>No sync performed yet</Text>
        )}

        {syncStats && (
          <View style={styles.statsContainer}>
            <View style={styles.statItem}>
              <Text style={styles.statValue}>{syncStats.emailsProcessed}</Text>
              <Text style={styles.statLabel}>Emails Processed</Text>
            </View>
            <View style={styles.statItem}>
              <Text style={styles.statValue}>{syncStats.dealsFound}</Text>
              <Text style={styles.statLabel}>Deals Found</Text>
            </View>
            <View style={styles.statItem}>
              <Text style={styles.statValue}>{syncStats.errors}</Text>
              <Text style={styles.statLabel}>Errors</Text>
            </View>
          </View>
        )}
      </View>

      <View style={styles.syncContainer}>
        {isSyncing ? (
          <View style={styles.syncingContainer}>
            <LoadingSpinner message="Syncing emails..." />
            {progress.total > 0 && (
              <Text style={styles.progressText}>
                Processing {progress.current} of {progress.total} emails
              </Text>
            )}
          </View>
        ) : (
          <Button
            title="Sync Now"
            onPress={handleSync}
            variant="primary"
            size="large"
            disabled={!isAuthenticated || !apiConfigured}
          />
        )}
      </View>

      <View style={styles.infoCard}>
        <Text style={styles.infoTitle}>How it works</Text>
        <Text style={styles.infoText}>
          1. We search your Gmail for emails from known retailers
        </Text>
        <Text style={styles.infoText}>
          2. OCR scans images in emails for deal information
        </Text>
        <Text style={styles.infoText}>
          3. AI extracts discount percentages, dates, and store names
        </Text>
        <Text style={styles.infoText}>
          4. Deals are organized by store and week for easy browsing
        </Text>
      </View>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#f5f5f5',
  },
  header: {
    padding: 24,
    backgroundColor: '#4CAF50',
  },
  title: {
    fontSize: 28,
    fontWeight: 'bold',
    color: '#fff',
  },
  subtitle: {
    fontSize: 16,
    color: 'rgba(255,255,255,0.9)',
    marginTop: 4,
  },
  warningCard: {
    margin: 16,
    padding: 16,
    backgroundColor: '#fff3cd',
    borderRadius: 8,
    borderLeftWidth: 4,
    borderLeftColor: '#ffc107',
  },
  warningTitle: {
    fontSize: 16,
    fontWeight: '600',
    color: '#856404',
    marginBottom: 8,
  },
  warningText: {
    fontSize: 14,
    color: '#856404',
  },
  warningItem: {
    fontSize: 14,
    color: '#856404',
    marginTop: 4,
  },
  card: {
    margin: 16,
    padding: 16,
    backgroundColor: '#fff',
    borderRadius: 12,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.1,
    shadowRadius: 4,
    elevation: 3,
  },
  cardTitle: {
    fontSize: 18,
    fontWeight: '600',
    color: '#333',
    marginBottom: 16,
  },
  statusRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  statusLabel: {
    fontSize: 14,
    color: '#666',
  },
  statusValue: {
    fontSize: 14,
    fontWeight: '500',
    color: '#333',
  },
  noSync: {
    fontSize: 14,
    color: '#999',
    fontStyle: 'italic',
  },
  statsContainer: {
    flexDirection: 'row',
    justifyContent: 'space-around',
    marginTop: 16,
    paddingTop: 16,
    borderTopWidth: 1,
    borderTopColor: '#f0f0f0',
  },
  statItem: {
    alignItems: 'center',
  },
  statValue: {
    fontSize: 24,
    fontWeight: 'bold',
    color: '#4CAF50',
  },
  statLabel: {
    fontSize: 12,
    color: '#666',
    marginTop: 4,
  },
  syncContainer: {
    padding: 16,
  },
  syncingContainer: {
    alignItems: 'center',
    padding: 20,
  },
  progressText: {
    marginTop: 12,
    fontSize: 14,
    color: '#666',
  },
  infoCard: {
    margin: 16,
    padding: 16,
    backgroundColor: '#e3f2fd',
    borderRadius: 12,
  },
  infoTitle: {
    fontSize: 16,
    fontWeight: '600',
    color: '#1565c0',
    marginBottom: 12,
  },
  infoText: {
    fontSize: 14,
    color: '#1565c0',
    marginBottom: 8,
  },
});
