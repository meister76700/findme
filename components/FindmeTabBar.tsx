import type { ComponentProps } from 'react';
import { Tabs } from 'expo-router';
import { Button, SizableText, XStack, YStack } from '@blinkdotnew/mobile-ui';
import { Map, Ticket, Trophy, UserRound } from '@blinkdotnew/mobile-ui';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { COLORS, hapticLight } from '@/lib/findme';

const tabs = [
  { route: 'play', label: 'JOUER', Icon: Map },
  { route: 'ranking', label: 'CLASSEMENT', Icon: Trophy },
  { route: 'pass', label: 'PASS', Icon: Ticket },
  { route: 'you', label: 'TOI', Icon: UserRound },
] as const;

type FindmeTabBarProps = Parameters<NonNullable<ComponentProps<typeof Tabs>['tabBar']>>[0];

export function FindmeTabBar({ state, navigation }: FindmeTabBarProps) {
  const insets = useSafeAreaInsets();

  return (
    <YStack backgroundColor="transparent" paddingHorizontal="$3" paddingTop="$2" paddingBottom={Math.max(insets.bottom, 8)}>
      <XStack
        backgroundColor="#110f10"
        borderRadius="$6"
        padding="$2"
        gap="$1"
        borderWidth={1}
        borderColor="#272222"
        elevation={8}
      >
        {tabs.map((tab) => {
          const routeIndex = state.routes.findIndex((route) => route.name === tab.route);
          if (routeIndex < 0) return null;
          const selected = state.index === routeIndex;
          const Icon = tab.Icon;
          const color = selected ? '#fb3030' : COLORS.muted;

          return (
            <Button
              key={tab.route}
              flex={1}
              height={62}
              paddingHorizontal="$1"
              paddingVertical="$1"
              borderRadius="$4"
              backgroundColor={selected ? '#2a1715' : 'transparent'}
              chromeless={!selected}
              accessibilityRole="tab"
              accessibilityLabel={tab.label}
              onPress={() => {
                if (!selected) {
                  void hapticLight();
                  navigation.navigate(tab.route);
                }
              }}
            >
              <YStack alignItems="center" justifyContent="center" gap="$1" width="100%">
                <Icon size={21} color={color} strokeWidth={2.2} />
                <SizableText
                  color={color}
                  fontSize={10}
                  fontWeight={selected ? '800' : '600'}
                  numberOfLines={1}
                  adjustsFontSizeToFit
                >
                  {tab.label}
                </SizableText>
              </YStack>
            </Button>
          );
        })}
      </XStack>
    </YStack>
  );
}
