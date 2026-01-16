import React from 'react';
import { View, Text, StyleSheet, TouchableOpacity } from 'react-native';
import { Deal } from '../../types/deal';
import { formatDaysRemaining, isDealCurrentlyActive } from '../../utils/dateUtils';

interface DealCardProps {
  deal: Deal;
  onPress: (deal: Deal) => void;
  showStore?: boolean;
}

export function DealCard({ deal, onPress, showStore = true }: DealCardProps) {
  const isActive = isDealCurrentlyActive(deal.startDate, deal.endDate);
  const daysRemaining = formatDaysRemaining(deal.endDate);

  const getDiscountBadge = () => {
    if (deal.discountType === 'percentage' && deal.discountValue) {
      return `${deal.discountValue}% OFF`;
    } else if (deal.discountType === 'fixed' && deal.discountValue) {
      return `$${deal.discountValue} OFF`;
    } else if (deal.discountType === 'bogo') {
      return 'BOGO';
    }
    return 'DEAL';
  };

  const getBadgeColor = () => {
    if (!isActive) return '#9e9e9e';
    if (deal.discountType === 'percentage' && deal.discountValue) {
      if (deal.discountValue >= 50) return '#e91e63';
      if (deal.discountValue >= 30) return '#ff5722';
      return '#4CAF50';
    }
    return '#4CAF50';
  };

  return (
    <TouchableOpacity
      style={[styles.card, !isActive && styles.cardInactive]}
      onPress={() => onPress(deal)}
      activeOpacity={0.7}
    >
      <View style={styles.header}>
        {showStore && (
          <Text style={styles.storeName} numberOfLines={1}>
            {deal.storeName}
          </Text>
        )}
        <View style={[styles.badge, { backgroundColor: getBadgeColor() }]}>
          <Text style={styles.badgeText}>{getDiscountBadge()}</Text>
        </View>
      </View>

      <Text style={styles.title} numberOfLines={2}>
        {deal.title}
      </Text>

      {deal.description && (
        <Text style={styles.description} numberOfLines={2}>
          {deal.description}
        </Text>
      )}

      <View style={styles.footer}>
        <Text style={[styles.status, !isActive && styles.statusExpired]}>
          {daysRemaining}
        </Text>
      </View>
    </TouchableOpacity>
  );
}

const styles = StyleSheet.create({
  card: {
    backgroundColor: '#fff',
    borderRadius: 12,
    padding: 16,
    marginHorizontal: 16,
    marginVertical: 8,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.1,
    shadowRadius: 4,
    elevation: 3,
  },
  cardInactive: {
    opacity: 0.6,
  },
  header: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 8,
  },
  storeName: {
    fontSize: 14,
    fontWeight: '600',
    color: '#4CAF50',
    flex: 1,
    marginRight: 8,
  },
  badge: {
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: 12,
  },
  badgeText: {
    color: '#fff',
    fontWeight: 'bold',
    fontSize: 12,
  },
  title: {
    fontSize: 16,
    fontWeight: '600',
    color: '#333',
    marginBottom: 4,
  },
  description: {
    fontSize: 14,
    color: '#666',
    marginBottom: 8,
  },
  footer: {
    flexDirection: 'row',
    justifyContent: 'flex-end',
    alignItems: 'center',
    marginTop: 8,
    paddingTop: 8,
    borderTopWidth: 1,
    borderTopColor: '#f0f0f0',
  },
  status: {
    fontSize: 12,
    color: '#4CAF50',
    fontWeight: '500',
  },
  statusExpired: {
    color: '#9e9e9e',
  },
});
