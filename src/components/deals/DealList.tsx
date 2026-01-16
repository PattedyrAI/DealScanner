import React from 'react';
import { FlatList, StyleSheet, View, Text, RefreshControl } from 'react-native';
import { Deal } from '../../types/deal';
import { DealCard } from './DealCard';
import { LoadingSpinner } from '../common/LoadingSpinner';

interface DealListProps {
  deals: Deal[];
  onDealPress: (deal: Deal) => void;
  isLoading?: boolean;
  onRefresh?: () => void;
  refreshing?: boolean;
  showStore?: boolean;
  emptyMessage?: string;
  ListHeaderComponent?: React.ReactElement;
}

export function DealList({
  deals,
  onDealPress,
  isLoading = false,
  onRefresh,
  refreshing = false,
  showStore = true,
  emptyMessage = 'No deals found',
  ListHeaderComponent,
}: DealListProps) {
  if (isLoading && deals.length === 0) {
    return <LoadingSpinner fullScreen message="Loading deals..." />;
  }

  const renderItem = ({ item }: { item: Deal }) => (
    <DealCard deal={item} onPress={onDealPress} showStore={showStore} />
  );

  const renderEmpty = () => (
    <View style={styles.emptyContainer}>
      <Text style={styles.emptyText}>{emptyMessage}</Text>
    </View>
  );

  return (
    <FlatList
      data={deals}
      renderItem={renderItem}
      keyExtractor={item => item.id}
      contentContainerStyle={[
        styles.list,
        deals.length === 0 && styles.listEmpty,
      ]}
      ListEmptyComponent={renderEmpty}
      ListHeaderComponent={ListHeaderComponent}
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
});
