import { Trophy } from '@blinkdotnew/mobile-ui';
import { Button, Card, H1, Paragraph, SizableText, YStack } from '@blinkdotnew/mobile-ui';
import { router } from 'expo-router';
import Animated, { FadeInDown } from 'react-native-reanimated';
import { Screen } from '@/components/Screen';
import { COLORS } from '@/lib/findme';

const AnimatedView = Animated.View;

export default function RankingScreen() {
  return (
    <Screen backgroundColor={COLORS.background}>
      <YStack flex={1} padding="$5" gap="$5">
        <YStack gap="$2" paddingTop="$3">
          <SizableText color="#fb3030" size="$3" fontWeight="800" letterSpacing={1.2}>SAISON EN COURS</SizableText>
          <H1 color={COLORS.white} size="$9" fontWeight="800">Classement</H1>
          <Paragraph color={COLORS.muted}>Le classement officiel FINDME apparaîtra ici lorsqu’il sera disponible.</Paragraph>
        </YStack>
        <AnimatedView entering={FadeInDown.duration(400)}>
          <Card backgroundColor={COLORS.surface} borderColor={COLORS.line} bordered>
            <YStack alignItems="center" padding="$5" gap="$4">
              <YStack width={72} height={72} borderRadius="$true" backgroundColor="#2a1715" alignItems="center" justifyContent="center">
                <Trophy size={32} color="#fb3030" strokeWidth={1.8} />
              </YStack>
              <YStack alignItems="center" gap="$2">
                <SizableText color={COLORS.white} size="$6" fontWeight="800" textAlign="center">Données indisponibles</SizableText>
                <SizableText color={COLORS.muted} textAlign="center">
                  Cette version ne contient pas encore de saison ni de points de classement enregistrés. Aucun rang fictif n’est affiché.
                </SizableText>
              </YStack>
            </YStack>
          </Card>
        </AnimatedView>
        <Button alignSelf="flex-start" backgroundColor={COLORS.surfaceRaised} color={COLORS.white} onPress={() => router.navigate('/(tabs)/play')}>
          Retourner jouer
        </Button>
      </YStack>
    </Screen>
  );
}
