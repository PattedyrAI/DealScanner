import React, { useEffect, useCallback, useState } from 'react';
import { View, StyleSheet } from 'react-native';
import { useNavigation } from '@react-navigation/native';
import { NativeStackNavigationProp } from '@react-navigation/native-stack';
import { useStoresStore } from '../store/storesStore';
import { StoreList } from '../components/stores';
import { Store } from '../types/store';
import { RootStackParamList } from '../types/navigation';

type StoresScreenNavigationProp = NativeStackNavigationProp<RootStackParamList, 'Stores'>;

export function StoresScreen() {
  const navigation = useNavigation<StoresScreenNavigationProp>();
  const {
    storesWithDeals,
    isLoading,
    loadStoresWithDeals,
    searchQuery,
    searchResults,
    searchStores,
    clearSearch,
  } = useStoresStore();

  const [refreshing, setRefreshing] = useState(false);

  useEffect(() => {
    loadStoresWithDeals();
    return () => clearSearch();
  }, []);

  const handleRefresh = useCallback(async () => {
    setRefreshing(true);
    await loadStoresWithDeals();
    setRefreshing(false);
  }, [loadStoresWithDeals]);

  const handleStorePress = useCallback(
    (store: Store) => {
      navigation.navigate('StoreDetail', {
        storeId: store.id,
        storeName: store.name,
      });
    },
    [navigation]
  );

  const handleSearchChange = useCallback(
    (query: string) => {
      searchStores(query);
    },
    [searchStores]
  );

  const displayStores = searchQuery.trim() ? searchResults : storesWithDeals;

  return (
    <View style={styles.container}>
      <StoreList
        stores={displayStores}
        onStorePress={handleStorePress}
        isLoading={isLoading}
        onRefresh={handleRefresh}
        refreshing={refreshing}
        searchQuery={searchQuery}
        onSearchChange={handleSearchChange}
        showSearch={true}
        emptyMessage={
          searchQuery.trim()
            ? 'No stores match your search'
            : 'No stores with deals yet. Sync your emails to find deals!'
        }
      />
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#f5f5f5',
  },
});
