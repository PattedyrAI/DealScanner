import React, { useEffect, useCallback, useState } from 'react';
import { View, StyleSheet } from 'react-native';
import { useNavigation } from '@react-navigation/native';
import { NativeStackNavigationProp } from '@react-navigation/native-stack';
import { useDealsStore } from '../store/dealsStore';
import { DealList, WeekHeader } from '../components/deals';
import { Deal } from '../types/deal';
import { RootStackParamList } from '../types/navigation';
import { getCurrentWeekRange } from '../utils/dateUtils';

type HomeScreenNavigationProp = NativeStackNavigationProp<RootStackParamList, 'Home'>;

export function HomeScreen() {
  const navigation = useNavigation<HomeScreenNavigationProp>();
  const { weeklyDeals, isLoading, loadWeeklyDeals, deactivateExpired } = useDealsStore();
  const [refreshing, setRefreshing] = useState(false);

  useEffect(() => {
    loadWeeklyDeals();
    deactivateExpired();
  }, []);

  const handleRefresh = useCallback(async () => {
    setRefreshing(true);
    await deactivateExpired();
    await loadWeeklyDeals();
    setRefreshing(false);
  }, [loadWeeklyDeals, deactivateExpired]);

  const handleDealPress = useCallback(
    (deal: Deal) => {
      navigation.navigate('DealDetail', { dealId: deal.id });
    },
    [navigation]
  );

  const weekRange = getCurrentWeekRange();

  const headerComponent = (
    <WeekHeader weekRange={weekRange} dealCount={weeklyDeals.length} />
  );

  return (
    <View style={styles.container}>
      <DealList
        deals={weeklyDeals}
        onDealPress={handleDealPress}
        isLoading={isLoading}
        onRefresh={handleRefresh}
        refreshing={refreshing}
        showStore={true}
        emptyMessage="No deals this week. Sync your emails to find deals!"
        ListHeaderComponent={headerComponent}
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
