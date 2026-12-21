import { Ticket } from '@blinkdotnew/mobile-ui';
import Animated, { FadeIn, FadeInDown } from 'react-native-reanimated';
import { Screen } from '@/components/Screen';
import { COLORS } from '@/lib/findme';
import { SizableText, YStack } from '@blinkdotnew/mobile-ui';

const AnimatedView = Animated.View;

export default function PassScreen() {
  return (
    <Screen backgroundColor={COLORS.background}>
      <YStack flex={1} alignItems="center" justifyContent="center" padding="$5" gap="$5">
        <AnimatedView entering={FadeIn.duration(350)}>
          <YStack
            width={112}
            height={112}
            borderRadius="$true"
            backgroundColor={COLORS.surface}
            borderWidth={1}
            borderColor={COLORS.line}
            alignItems="center"
            justifyContent="center"
          >
            <Ticket size={48} color="#fb3030" strokeWidth={1.8} />
          </YStack>
        </AnimatedView>
        <AnimatedView entering={FadeInDown.delay(70).duration(350)}>
          <YStack alignItems="center" gap="$3">
            <SizableText color={COLORS.white} fontSize={36} fontWeight="900" letterSpacing={1.5} textAlign="center">
              COMING SOON
            </SizableText>
            <SizableText color="#fb3030" size="$5" fontWeight="800" letterSpacing={2}>
              PASS FINDME
            </SizableText>
          </YStack>
        </AnimatedView>
      </YStack>
    </Screen>
  );
}
