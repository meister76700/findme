import { Tabs } from 'expo-router';
import { FindmeTabBar } from '@/components/FindmeTabBar';

export default function MainTabsLayout() {
  return (
    <Tabs
      initialRouteName="play"
      backBehavior="initialRoute"
      tabBar={(props) => <FindmeTabBar {...props} />}
      screenOptions={{
        headerShown: false,
        lazy: true,
      }}
    >
      <Tabs.Screen name="play" options={{ title: 'Jouer' }} />
      <Tabs.Screen name="ranking" options={{ title: 'Classement' }} />
      <Tabs.Screen name="pass" options={{ title: 'Pass' }} />
      <Tabs.Screen name="you" options={{ title: 'Toi' }} />
    </Tabs>
  );
}
