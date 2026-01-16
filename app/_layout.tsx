import React, { useEffect } from 'react';
import { StatusBar } from 'expo-status-bar';
import { NavigationContainer } from '@react-navigation/native';
import { createNativeStackNavigator } from '@react-navigation/native-stack';
import { createBottomTabNavigator } from '@react-navigation/bottom-tabs';
import { View, Text, StyleSheet } from 'react-native';
import {
  HomeScreen,
  StoresScreen,
  StoreDetailScreen,
  DealDetailScreen,
  SyncScreen,
  SettingsScreen,
} from '../src/screens';
import { ErrorBoundary } from '../src/components/common';
import { RootStackParamList, TabParamList } from '../src/types/navigation';
import { getDatabase } from '../src/database/schema';

const Stack = createNativeStackNavigator<RootStackParamList>();
const Tab = createBottomTabNavigator<TabParamList>();

// Simple icon component (replace with actual icons in production)
function TabIcon({ name, focused }: { name: string; focused: boolean }) {
  const icons: Record<string, string> = {
    HomeTab: '🏠',
    StoresTab: '🏪',
    SyncTab: '🔄',
    SettingsTab: '⚙️',
  };

  return (
    <Text style={[styles.tabIcon, focused && styles.tabIconFocused]}>
      {icons[name] || '•'}
    </Text>
  );
}

function HomeTabs() {
  return (
    <Tab.Navigator
      screenOptions={({ route }) => ({
        tabBarIcon: ({ focused }) => <TabIcon name={route.name} focused={focused} />,
        tabBarActiveTintColor: '#4CAF50',
        tabBarInactiveTintColor: '#999',
        tabBarStyle: styles.tabBar,
        tabBarLabelStyle: styles.tabLabel,
        headerStyle: styles.header,
        headerTintColor: '#fff',
        headerTitleStyle: styles.headerTitle,
      })}
    >
      <Tab.Screen
        name="HomeTab"
        component={HomeScreen}
        options={{
          title: 'This Week',
          headerTitle: 'DealScanner',
          headerStyle: { backgroundColor: '#4CAF50' },
        }}
      />
      <Tab.Screen
        name="StoresTab"
        component={StoresScreen}
        options={{
          title: 'Stores',
          headerTitle: 'Browse Stores',
          headerStyle: { backgroundColor: '#4CAF50' },
        }}
      />
      <Tab.Screen
        name="SyncTab"
        component={SyncScreen}
        options={{
          title: 'Sync',
          headerTitle: 'Sync Emails',
          headerStyle: { backgroundColor: '#4CAF50' },
        }}
      />
      <Tab.Screen
        name="SettingsTab"
        component={SettingsScreen}
        options={{
          title: 'Settings',
          headerTitle: 'Settings',
          headerStyle: { backgroundColor: '#4CAF50' },
        }}
      />
    </Tab.Navigator>
  );
}

export default function RootLayout() {
  useEffect(() => {
    // Initialize database on app start
    getDatabase().catch(console.error);
  }, []);

  return (
    <ErrorBoundary>
      <NavigationContainer independent={true}>
        <StatusBar style="light" />
        <Stack.Navigator
          screenOptions={{
            headerStyle: { backgroundColor: '#4CAF50' },
            headerTintColor: '#fff',
            headerTitleStyle: { fontWeight: '600' },
          }}
        >
          <Stack.Screen
            name="Home"
            component={HomeTabs}
            options={{ headerShown: false }}
          />
          <Stack.Screen
            name="StoreDetail"
            component={StoreDetailScreen}
            options={({ route }) => ({
              title: route.params?.storeName || 'Store',
            })}
          />
          <Stack.Screen
            name="DealDetail"
            component={DealDetailScreen}
            options={{ title: 'Deal Details' }}
          />
        </Stack.Navigator>
      </NavigationContainer>
    </ErrorBoundary>
  );
}

const styles = StyleSheet.create({
  tabBar: {
    backgroundColor: '#fff',
    borderTopWidth: 1,
    borderTopColor: '#e0e0e0',
    height: 60,
    paddingBottom: 8,
    paddingTop: 8,
  },
  tabLabel: {
    fontSize: 12,
    fontWeight: '500',
  },
  tabIcon: {
    fontSize: 20,
  },
  tabIconFocused: {
    transform: [{ scale: 1.1 }],
  },
  header: {
    backgroundColor: '#4CAF50',
  },
  headerTitle: {
    fontWeight: '600',
    color: '#fff',
  },
});
