import React, { useEffect, useCallback } from 'react';
import { View, Text, StyleSheet, ScrollView, Share } from 'react-native';
import { useRoute, RouteProp } from '@react-navigation/native';
import MapView, { Marker } from 'react-native-maps';
import { useDealsStore } from '../store/dealsStore';
import { Button, LoadingSpinner, ErrorMessage } from '../components/common';
import { RootStackParamList } from '../types/navigation';
import { formatDate, formatDaysRemaining, isDealCurrentlyActive } from '../utils/dateUtils';
import { openDirections } from '../services/maps/mapsService';

type DealDetailScreenRouteProp = RouteProp<RootStackParamList, 'DealDetail'>;

export function DealDetailScreen() {
  const route = useRoute<DealDetailScreenRouteProp>();
  const { dealId } = route.params;

  const { selectedDeal, isLoading, error, loadDealById, updateDeal, clearError } = useDealsStore();

  useEffect(() => {
    loadDealById(dealId);
  }, [dealId]);

  const handleNavigate = useCallback(async () => {
    if (!selectedDeal) return;

    if (selectedDeal.storeAddress) {
      await openDirections(selectedDeal.storeAddress);
    } else if (selectedDeal.storeLatitude && selectedDeal.storeLongitude) {
      await openDirections({
        latitude: selectedDeal.storeLatitude,
        longitude: selectedDeal.storeLongitude,
      });
    }
  }, [selectedDeal]);

  const handleShare = useCallback(async () => {
    if (!selectedDeal) return;

    try {
      await Share.share({
        message: `Check out this deal from ${selectedDeal.storeName}: ${selectedDeal.title}\n\nValid until ${formatDate(selectedDeal.endDate)}`,
        title: `Deal: ${selectedDeal.title}`,
      });
    } catch (error) {
      console.error('Error sharing deal:', error);
    }
  }, [selectedDeal]);

  const handleMarkUsed = useCallback(async () => {
    if (!selectedDeal) return;
    await updateDeal(selectedDeal.id, { isActive: !selectedDeal.isActive });
  }, [selectedDeal, updateDeal]);

  if (isLoading && !selectedDeal) {
    return <LoadingSpinner fullScreen message="Loading deal..." />;
  }

  if (error) {
    return (
      <ErrorMessage
        message={error}
        onRetry={() => {
          clearError();
          loadDealById(dealId);
        }}
      />
    );
  }

  if (!selectedDeal) {
    return <ErrorMessage message="Deal not found" />;
  }

  const isActive = isDealCurrentlyActive(selectedDeal.startDate, selectedDeal.endDate);
  const hasLocation = selectedDeal.storeLatitude && selectedDeal.storeLongitude;

  const getDiscountDisplay = () => {
    if (selectedDeal.discountType === 'percentage' && selectedDeal.discountValue) {
      return `${selectedDeal.discountValue}% OFF`;
    } else if (selectedDeal.discountType === 'fixed' && selectedDeal.discountValue) {
      return `$${selectedDeal.discountValue} OFF`;
    } else if (selectedDeal.discountType === 'bogo') {
      return 'BUY ONE GET ONE';
    }
    return 'SPECIAL DEAL';
  };

  return (
    <ScrollView style={styles.container}>
      <View style={styles.header}>
        <Text style={styles.storeName}>{selectedDeal.storeName}</Text>
        <View style={[styles.badge, !isActive && styles.badgeInactive]}>
          <Text style={styles.badgeText}>{getDiscountDisplay()}</Text>
        </View>
      </View>

      <View style={styles.content}>
        <Text style={styles.title}>{selectedDeal.title}</Text>

        {selectedDeal.description && (
          <Text style={styles.description}>{selectedDeal.description}</Text>
        )}

        <View style={styles.dateContainer}>
          <View style={styles.dateItem}>
            <Text style={styles.dateLabel}>Start Date</Text>
            <Text style={styles.dateValue}>{formatDate(selectedDeal.startDate)}</Text>
          </View>
          <View style={styles.dateItem}>
            <Text style={styles.dateLabel}>End Date</Text>
            <Text style={styles.dateValue}>{formatDate(selectedDeal.endDate)}</Text>
          </View>
        </View>

        <View style={styles.statusContainer}>
          <Text style={[styles.status, !isActive && styles.statusInactive]}>
            {formatDaysRemaining(selectedDeal.endDate)}
          </Text>
        </View>
      </View>

      {hasLocation && (
        <View style={styles.mapContainer}>
          <Text style={styles.sectionTitle}>Store Location</Text>
          <MapView
            style={styles.map}
            initialRegion={{
              latitude: selectedDeal.storeLatitude!,
              longitude: selectedDeal.storeLongitude!,
              latitudeDelta: 0.01,
              longitudeDelta: 0.01,
            }}
          >
            <Marker
              coordinate={{
                latitude: selectedDeal.storeLatitude!,
                longitude: selectedDeal.storeLongitude!,
              }}
              title={selectedDeal.storeName}
              description={selectedDeal.storeAddress}
            />
          </MapView>
          {selectedDeal.storeAddress && (
            <Text style={styles.address}>{selectedDeal.storeAddress}</Text>
          )}
        </View>
      )}

      <View style={styles.actions}>
        <Button
          title="Get Directions"
          onPress={handleNavigate}
          variant="primary"
          size="large"
          disabled={!hasLocation && !selectedDeal.storeAddress}
        />

        <View style={styles.actionRow}>
          <Button
            title={selectedDeal.isActive ? 'Mark as Used' : 'Mark as Active'}
            onPress={handleMarkUsed}
            variant="outline"
            size="medium"
            style={styles.actionButton}
          />
          <Button
            title="Share"
            onPress={handleShare}
            variant="secondary"
            size="medium"
            style={styles.actionButton}
          />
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
  header: {
    backgroundColor: '#4CAF50',
    padding: 24,
    alignItems: 'center',
  },
  storeName: {
    fontSize: 16,
    color: 'rgba(255,255,255,0.9)',
    marginBottom: 8,
  },
  badge: {
    backgroundColor: '#fff',
    paddingHorizontal: 20,
    paddingVertical: 10,
    borderRadius: 20,
  },
  badgeInactive: {
    backgroundColor: 'rgba(255,255,255,0.5)',
  },
  badgeText: {
    color: '#4CAF50',
    fontWeight: 'bold',
    fontSize: 18,
  },
  content: {
    backgroundColor: '#fff',
    padding: 20,
    marginBottom: 12,
  },
  title: {
    fontSize: 22,
    fontWeight: 'bold',
    color: '#333',
    marginBottom: 12,
  },
  description: {
    fontSize: 16,
    color: '#666',
    lineHeight: 24,
    marginBottom: 16,
  },
  dateContainer: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    paddingTop: 16,
    borderTopWidth: 1,
    borderTopColor: '#f0f0f0',
  },
  dateItem: {
    alignItems: 'center',
  },
  dateLabel: {
    fontSize: 12,
    color: '#999',
    marginBottom: 4,
  },
  dateValue: {
    fontSize: 14,
    fontWeight: '600',
    color: '#333',
  },
  statusContainer: {
    alignItems: 'center',
    marginTop: 16,
    paddingTop: 16,
    borderTopWidth: 1,
    borderTopColor: '#f0f0f0',
  },
  status: {
    fontSize: 16,
    fontWeight: '600',
    color: '#4CAF50',
  },
  statusInactive: {
    color: '#9e9e9e',
  },
  mapContainer: {
    backgroundColor: '#fff',
    padding: 16,
    marginBottom: 12,
  },
  sectionTitle: {
    fontSize: 16,
    fontWeight: '600',
    color: '#333',
    marginBottom: 12,
  },
  map: {
    height: 200,
    borderRadius: 8,
  },
  address: {
    fontSize: 14,
    color: '#666',
    marginTop: 12,
    textAlign: 'center',
  },
  actions: {
    padding: 16,
    backgroundColor: '#fff',
  },
  actionRow: {
    flexDirection: 'row',
    marginTop: 12,
    gap: 12,
  },
  actionButton: {
    flex: 1,
  },
});
