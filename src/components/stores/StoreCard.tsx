import React from 'react';
import { View, Text, StyleSheet, TouchableOpacity } from 'react-native';
import { Store, StoreWithDeals } from '../../types/store';

interface StoreCardProps {
  store: Store | StoreWithDeals;
  onPress: (store: Store) => void;
}

export function StoreCard({ store, onPress }: StoreCardProps) {
  const hasActiveDeals = 'activeDeals' in store && store.activeDeals > 0;
  const activeDeals = 'activeDeals' in store ? store.activeDeals : store.dealCount;

  return (
    <TouchableOpacity
      style={styles.card}
      onPress={() => onPress(store)}
      activeOpacity={0.7}
    >
      <View style={styles.iconContainer}>
        <Text style={styles.iconText}>{store.name.charAt(0).toUpperCase()}</Text>
      </View>

      <View style={styles.content}>
        <Text style={styles.name} numberOfLines={1}>
          {store.name}
        </Text>
        {store.address && (
          <Text style={styles.address} numberOfLines={1}>
            {store.address}
          </Text>
        )}
      </View>

      <View style={styles.badgeContainer}>
        {activeDeals > 0 ? (
          <View style={[styles.badge, hasActiveDeals && styles.badgeActive]}>
            <Text style={styles.badgeText}>{activeDeals}</Text>
          </View>
        ) : (
          <Text style={styles.noDeals}>No active deals</Text>
        )}
      </View>
    </TouchableOpacity>
  );
}

interface StoreCardCompactProps {
  store: Store;
  dealCount: number;
  onPress: (store: Store) => void;
}

export function StoreCardCompact({ store, dealCount, onPress }: StoreCardCompactProps) {
  return (
    <TouchableOpacity
      style={styles.compactCard}
      onPress={() => onPress(store)}
      activeOpacity={0.7}
    >
      <View style={styles.compactIcon}>
        <Text style={styles.compactIconText}>{store.name.charAt(0)}</Text>
      </View>
      <Text style={styles.compactName} numberOfLines={1}>
        {store.name}
      </Text>
      {dealCount > 0 && (
        <View style={styles.compactBadge}>
          <Text style={styles.compactBadgeText}>{dealCount}</Text>
        </View>
      )}
    </TouchableOpacity>
  );
}

const styles = StyleSheet.create({
  card: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#fff',
    borderRadius: 12,
    padding: 16,
    marginHorizontal: 16,
    marginVertical: 6,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.1,
    shadowRadius: 2,
    elevation: 2,
  },
  iconContainer: {
    width: 48,
    height: 48,
    borderRadius: 24,
    backgroundColor: '#4CAF50',
    alignItems: 'center',
    justifyContent: 'center',
    marginRight: 12,
  },
  iconText: {
    fontSize: 20,
    fontWeight: 'bold',
    color: '#fff',
  },
  content: {
    flex: 1,
  },
  name: {
    fontSize: 16,
    fontWeight: '600',
    color: '#333',
  },
  address: {
    fontSize: 13,
    color: '#666',
    marginTop: 2,
  },
  badgeContainer: {
    alignItems: 'flex-end',
  },
  badge: {
    backgroundColor: '#e0e0e0',
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 16,
  },
  badgeActive: {
    backgroundColor: '#4CAF50',
  },
  badgeText: {
    color: '#fff',
    fontWeight: 'bold',
    fontSize: 14,
  },
  noDeals: {
    fontSize: 12,
    color: '#999',
  },
  // Compact styles
  compactCard: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#f5f5f5',
    borderRadius: 8,
    padding: 10,
    marginRight: 8,
  },
  compactIcon: {
    width: 28,
    height: 28,
    borderRadius: 14,
    backgroundColor: '#4CAF50',
    alignItems: 'center',
    justifyContent: 'center',
    marginRight: 8,
  },
  compactIconText: {
    fontSize: 14,
    fontWeight: 'bold',
    color: '#fff',
  },
  compactName: {
    fontSize: 14,
    fontWeight: '500',
    color: '#333',
    maxWidth: 100,
  },
  compactBadge: {
    backgroundColor: '#4CAF50',
    paddingHorizontal: 6,
    paddingVertical: 2,
    borderRadius: 10,
    marginLeft: 6,
  },
  compactBadgeText: {
    color: '#fff',
    fontWeight: 'bold',
    fontSize: 12,
  },
});
