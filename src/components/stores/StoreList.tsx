import React from 'react';
import {
  FlatList,
  StyleSheet,
  View,
  Text,
  RefreshControl,
  TextInput,
} from 'react-native';
import { Store, StoreWithDeals } from '../../types/store';
import { StoreCard } from './StoreCard';
import { LoadingSpinner } from '../common/LoadingSpinner';

interface StoreListProps {
  stores: (Store | StoreWithDeals)[];
  onStorePress: (store: Store) => void;
  isLoading?: boolean;
  onRefresh?: () => void;
  refreshing?: boolean;
  searchQuery?: string;
  onSearchChange?: (query: string) => void;
  showSearch?: boolean;
  emptyMessage?: string;
}

export function StoreList({
  stores,
  onStorePress,
  isLoading = false,
  onRefresh,
  refreshing = false,
  searchQuery = '',
  onSearchChange,
  showSearch = true,
  emptyMessage = 'No stores found',
}: StoreListProps) {
  if (isLoading && stores.length === 0) {
    return <LoadingSpinner fullScreen message="Loading stores..." />;
  }

  const renderItem = ({ item }: { item: Store | StoreWithDeals }) => (
    <StoreCard store={item} onPress={onStorePress} />
  );

  const renderEmpty = () => (
    <View style={styles.emptyContainer}>
      <Text style={styles.emptyText}>{emptyMessage}</Text>
    </View>
  );

  const renderHeader = () => {
    if (!showSearch || !onSearchChange) return null;

    return (
      <View style={styles.searchContainer}>
        <TextInput
          style={styles.searchInput}
          placeholder="Search stores..."
          value={searchQuery}
          onChangeText={onSearchChange}
          placeholderTextColor="#999"
          autoCapitalize="none"
          autoCorrect={false}
        />
      </View>
    );
  };

  return (
    <FlatList
      data={stores}
      renderItem={renderItem}
      keyExtractor={item => item.id}
      contentContainerStyle={[
        styles.list,
        stores.length === 0 && styles.listEmpty,
      ]}
      ListEmptyComponent={renderEmpty}
      ListHeaderComponent={renderHeader}
      refreshControl={
        onRefresh ? (
          <RefreshControl
            refreshing={refreshing}
            onRefresh={onRefresh}
            colors={['#4CAF50']}
            tintColor="#4CAF50"
          />
        ) : undefined
      }
      showsVerticalScrollIndicator={false}
    />
  );
}

interface StoreHeaderProps {
  storeName: string;
  storeAddress?: string;
  activeDeals: number;
  totalDeals: number;
}

export function StoreHeader({
  storeName,
  storeAddress,
  activeDeals,
  totalDeals,
}: StoreHeaderProps) {
  return (
    <View style={styles.storeHeader}>
      <View style={styles.storeIconLarge}>
        <Text style={styles.storeIconTextLarge}>
          {storeName.charAt(0).toUpperCase()}
        </Text>
      </View>
      <Text style={styles.storeNameLarge}>{storeName}</Text>
      {storeAddress && (
        <Text style={styles.storeAddressLarge}>{storeAddress}</Text>
      )}
      <View style={styles.statsRow}>
        <View style={styles.stat}>
          <Text style={styles.statValue}>{activeDeals}</Text>
          <Text style={styles.statLabel}>Active</Text>
        </View>
        <View style={styles.statDivider} />
        <View style={styles.stat}>
          <Text style={styles.statValue}>{totalDeals}</Text>
          <Text style={styles.statLabel}>Total</Text>
        </View>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  list: {
    paddingVertical: 8,
  },
  listEmpty: {
    flex: 1,
  },
  emptyContainer: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    padding: 40,
  },
  emptyText: {
    fontSize: 16,
    color: '#666',
    textAlign: 'center',
  },
  searchContainer: {
    paddingHorizontal: 16,
    paddingVertical: 12,
    backgroundColor: '#fff',
    borderBottomWidth: 1,
    borderBottomColor: '#f0f0f0',
  },
  searchInput: {
    backgroundColor: '#f5f5f5',
    borderRadius: 8,
    paddingHorizontal: 16,
    paddingVertical: 12,
    fontSize: 16,
    color: '#333',
  },
  storeHeader: {
    alignItems: 'center',
    padding: 24,
    backgroundColor: '#fff',
    borderBottomWidth: 1,
    borderBottomColor: '#e0e0e0',
  },
  storeIconLarge: {
    width: 80,
    height: 80,
    borderRadius: 40,
    backgroundColor: '#4CAF50',
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 16,
  },
  storeIconTextLarge: {
    fontSize: 36,
    fontWeight: 'bold',
    color: '#fff',
  },
  storeNameLarge: {
    fontSize: 24,
    fontWeight: 'bold',
    color: '#333',
    textAlign: 'center',
  },
  storeAddressLarge: {
    fontSize: 14,
    color: '#666',
    marginTop: 4,
    textAlign: 'center',
  },
  statsRow: {
    flexDirection: 'row',
    alignItems: 'center',
    marginTop: 16,
  },
  stat: {
    alignItems: 'center',
    paddingHorizontal: 24,
  },
  statValue: {
    fontSize: 24,
    fontWeight: 'bold',
    color: '#4CAF50',
  },
  statLabel: {
    fontSize: 12,
    color: '#666',
    marginTop: 2,
  },
  statDivider: {
    width: 1,
    height: 40,
    backgroundColor: '#e0e0e0',
  },
});
