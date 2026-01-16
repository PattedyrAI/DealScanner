import React, { useEffect, useCallback, useState } from 'react';
import { View, StyleSheet, ScrollView } from 'react-native';
import { useRoute, useNavigation, RouteProp } from '@react-navigation/native';
import { NativeStackNavigationProp } from '@react-navigation/native-stack';
import { useStoresStore } from '../store/storesStore';
import { useDealsStore } from '../store/dealsStore';
import { StoreHeader } from '../components/stores';
import { DealList, DealFilters } from '../components/deals';
import { Button } from '../components/common';
import { LoadingSpinner } from '../components/common';
import { Deal } from '../types/deal';
import { RootStackParamList } from '../types/navigation';
import { openDirections, searchNearbyStore } from '../services/maps/mapsService';

type StoreDetailScreenRouteProp = RouteProp<RootStackParamList, 'StoreDetail'>;
type StoreDetailScreenNavigationProp = NativeStackNavigationProp<RootStackParamList, 'StoreDetail'>;

export function StoreDetailScreen() {
  const route = useRoute<StoreDetailScreenRouteProp>();
  const navigation = useNavigation<StoreDetailScreenNavigationProp>();
  const { storeId, storeName } = route.params;

  const { selectedStore, loadStoreById, isLoading: storeLoading } = useStoresStore();
  const { deals, isLoading: dealsLoading, loadDealsByStore } = useDealsStore();

  const [activeFilter, setActiveFilter] = useState<'all' | 'active' | 'expired'>('active');

  useEffect(() => {
    loadStoreById(storeId);
    loadDealsByStore(storeId);
  }, [storeId]);

  useEffect(() => {
    navigation.setOptions({ title: storeName });
  }, [navigation, storeName]);

  const handleDealPress = useCallback(
    (deal: Deal) => {
      navigation.navigate('DealDetail', { dealId: deal.id });
    },
    [navigation]
  );

  const handleNavigate = useCallback(async () => {
    if (selectedStore?.address) {
      await openDirections(selectedStore.address);
    } else if (selectedStore?.latitude && selectedStore?.longitude) {
      await openDirections({
        latitude: selectedStore.latitude,
        longitude: selectedStore.longitude,
      });
    } else {
      // Search for the store nearby
      await searchNearbyStore(storeName);
    }
  }, [selectedStore, storeName]);

  const handleFilterChange = useCallback((filter: 'all' | 'active' | 'expired') => {
    setActiveFilter(filter);
  }, []);

  if (storeLoading && !selectedStore) {
    return <LoadingSpinner fullScreen message="Loading store..." />;
  }

  const now = new Date();
  const filteredDeals = deals.filter(deal => {
    if (activeFilter === 'all') return true;
    const isActive = deal.startDate <= now && deal.endDate >= now && deal.isActive;
    return activeFilter === 'active' ? isActive : !isActive;
  });

  const activeDealsCount = deals.filter(
    d => d.startDate <= now && d.endDate >= now && d.isActive
  ).length;

  return (
    <View style={styles.container}>
      <ScrollView>
        <StoreHeader
          storeName={storeName}
          storeAddress={selectedStore?.address}
          activeDeals={activeDealsCount}
          totalDeals={deals.length}
        />

        <View style={styles.navigateContainer}>
          <Button
            title="Navigate to Store"
            onPress={handleNavigate}
            variant="primary"
            size="large"
          />
        </View>

        <DealFilters
          activeFilter={activeFilter}
          onFilterChange={handleFilterChange}
          onDiscountTypeChange={() => {}}
        />

        <DealList
          deals={filteredDeals}
          onDealPress={handleDealPress}
          isLoading={dealsLoading}
          showStore={false}
          emptyMessage={
            activeFilter === 'active'
              ? 'No active deals from this store'
              : 'No deals from this store'
          }
        />
      </ScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#f5f5f5',
  },
  navigateContainer: {
    padding: 16,
    backgroundColor: '#fff',
    borderBottomWidth: 1,
    borderBottomColor: '#e0e0e0',
  },
});
