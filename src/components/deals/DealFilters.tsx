import React, { useState } from 'react';
import { View, Text, StyleSheet, TouchableOpacity, ScrollView } from 'react-native';
import { DiscountType } from '../../types/deal';

interface DealFiltersProps {
  activeFilter: 'all' | 'active' | 'expired';
  discountTypeFilter?: DiscountType;
  onFilterChange: (filter: 'all' | 'active' | 'expired') => void;
  onDiscountTypeChange: (type: DiscountType | undefined) => void;
}

export function DealFilters({
  activeFilter,
  discountTypeFilter,
  onFilterChange,
  onDiscountTypeChange,
}: DealFiltersProps) {
  const statusFilters: Array<{ key: 'all' | 'active' | 'expired'; label: string }> = [
    { key: 'all', label: 'All' },
    { key: 'active', label: 'Active' },
    { key: 'expired', label: 'Expired' },
  ];

  const discountTypes: Array<{ key: DiscountType | undefined; label: string }> = [
    { key: undefined, label: 'Any Type' },
    { key: 'percentage', label: '% Off' },
    { key: 'fixed', label: '$ Off' },
    { key: 'bogo', label: 'BOGO' },
  ];

  return (
    <View style={styles.container}>
      <ScrollView horizontal showsHorizontalScrollIndicator={false}>
        <View style={styles.filterRow}>
          {statusFilters.map(filter => (
            <TouchableOpacity
              key={filter.key}
              style={[
                styles.filterChip,
                activeFilter === filter.key && styles.filterChipActive,
              ]}
              onPress={() => onFilterChange(filter.key)}
            >
              <Text
                style={[
                  styles.filterText,
                  activeFilter === filter.key && styles.filterTextActive,
                ]}
              >
                {filter.label}
              </Text>
            </TouchableOpacity>
          ))}

          <View style={styles.separator} />

          {discountTypes.map(type => (
            <TouchableOpacity
              key={type.key || 'any'}
              style={[
                styles.filterChip,
                discountTypeFilter === type.key && styles.filterChipActive,
              ]}
              onPress={() => onDiscountTypeChange(type.key)}
            >
              <Text
                style={[
                  styles.filterText,
                  discountTypeFilter === type.key && styles.filterTextActive,
                ]}
              >
                {type.label}
              </Text>
            </TouchableOpacity>
          ))}
        </View>
      </ScrollView>
    </View>
  );
}

interface WeekHeaderProps {
  weekRange: string;
  dealCount: number;
}

export function WeekHeader({ weekRange, dealCount }: WeekHeaderProps) {
  return (
    <View style={styles.weekHeader}>
      <Text style={styles.weekTitle}>This Week's Deals</Text>
      <Text style={styles.weekRange}>{weekRange}</Text>
      <Text style={styles.dealCount}>
        {dealCount} {dealCount === 1 ? 'deal' : 'deals'} available
      </Text>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    backgroundColor: '#fff',
    paddingVertical: 12,
    borderBottomWidth: 1,
    borderBottomColor: '#f0f0f0',
  },
  filterRow: {
    flexDirection: 'row',
    paddingHorizontal: 16,
    alignItems: 'center',
  },
  filterChip: {
    paddingHorizontal: 16,
    paddingVertical: 8,
    borderRadius: 20,
    backgroundColor: '#f5f5f5',
    marginRight: 8,
  },
  filterChipActive: {
    backgroundColor: '#4CAF50',
  },
  filterText: {
    fontSize: 14,
    color: '#666',
    fontWeight: '500',
  },
  filterTextActive: {
    color: '#fff',
  },
  separator: {
    width: 1,
    height: 24,
    backgroundColor: '#e0e0e0',
    marginHorizontal: 8,
  },
  weekHeader: {
    padding: 16,
    backgroundColor: '#f8f9fa',
    borderBottomWidth: 1,
    borderBottomColor: '#e0e0e0',
  },
  weekTitle: {
    fontSize: 24,
    fontWeight: 'bold',
    color: '#333',
  },
  weekRange: {
    fontSize: 14,
    color: '#666',
    marginTop: 4,
  },
  dealCount: {
    fontSize: 14,
    color: '#4CAF50',
    fontWeight: '500',
    marginTop: 8,
  },
});
