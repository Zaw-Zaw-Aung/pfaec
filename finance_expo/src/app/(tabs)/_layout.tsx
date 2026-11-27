import { Tabs } from 'expo-router';
import type { BottomTabBarProps } from 'expo-router/tabs';
import { MaterialCommunityIcons, Ionicons } from '@expo/vector-icons';
import { Pressable, View } from 'react-native';

import { AppText as Text } from '@/components/ui/app-text';
import { usePreferences } from '@/context/preferences-context';

function MoneyTrackerTabBar({ state, descriptors, navigateToTab, insets }: BottomTabBarProps) {
  const { triggerFeedback, accent, accentFill } = usePreferences();

  const activeColor = accent;
  const inactiveColor = '#71717A';

  return (
    <View
      style={{
        paddingBottom: Math.max(insets?.bottom ?? 0, 6),
      }}
      className="flex-row items-center justify-between border-t border-zinc-200 bg-[#F2F2F4] px-3 pt-1.5 dark:border-zinc-800 dark:bg-[#121212]">
      {state.routes.map((route, index) => {
        if (route.name === 'settings') return null;
        const isFocused = state.index === index;
        const { options } = descriptors[route.key];

        const onPress = () => {
          triggerFeedback('tap');
          navigateToTab(route.key);
        };

        // Center Action Button (+) for 'add' route
        if (route.name === 'add') {
          return (
            <View key={route.key} className="items-center justify-center">
              <Pressable
                onPress={onPress}
                accessibilityRole="button"
                accessibilityLabel="Add transaction"
                style={{ backgroundColor: accentFill }}
                className="-mt-5 h-14 w-14 items-center justify-center rounded-full shadow-lg shadow-black/50">
                <Ionicons name="add" size={32} color="#FFFFFF" />
              </Pressable>
            </View>
          );
        }

        let label = 'Home';
        let iconElement = null;

        if (route.name === 'index') {
          label = 'Home';
          iconElement = (
            <MaterialCommunityIcons
              name="card-text-outline"
              size={24}
              color={isFocused ? activeColor : inactiveColor}
            />
          );
        } else if (route.name === 'budgets') {
          label = 'Charts';
          iconElement = (
            <MaterialCommunityIcons
              name="chart-pie"
              size={24}
              color={isFocused ? activeColor : inactiveColor}
            />
          );
        } else if (route.name === 'transactions') {
          label = 'Reports';
          iconElement = (
            <MaterialCommunityIcons
              name="script-text-outline"
              size={24}
              color={isFocused ? activeColor : inactiveColor}
            />
          );
        } else if (route.name === 'profile') {
          label = 'Profile';
          iconElement = (
            <Ionicons
              name={isFocused ? 'person' : 'person-outline'}
              size={23}
              color={isFocused ? activeColor : inactiveColor}
            />
          );
        }

        return (
          <Pressable
            key={route.key}
            onPress={onPress}
            accessibilityRole="button"
            accessibilityState={isFocused ? { selected: true } : {}}
            accessibilityLabel={options.tabBarAccessibilityLabel || label}
            className="flex-1 items-center justify-center py-1">
            {iconElement}
            <Text
              style={{ color: isFocused ? activeColor : inactiveColor }}
              className="mt-0.5 text-[11px] font-medium tracking-tight">
              {label}
            </Text>
          </Pressable>
        );
      })}
    </View>
  );
}

export default function TabsLayout() {
  return (
    <Tabs
      tabBar={(props) => <MoneyTrackerTabBar {...props} />}
      screenOptions={{
        headerShown: false,
      }}>
      <Tabs.Screen name="index" options={{ title: 'Home' }} />
      <Tabs.Screen name="budgets" options={{ title: 'Charts' }} />
      <Tabs.Screen name="add" options={{ title: 'Add' }} />
      <Tabs.Screen name="transactions" options={{ title: 'Reports' }} />
      <Tabs.Screen name="profile" options={{ title: 'Profile' }} />
      <Tabs.Screen name="settings" options={{ title: 'Settings' }} />
    </Tabs>
  );
}
