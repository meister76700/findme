import { Circle, SizableText, XStack, YStack } from '@blinkdotnew/mobile-ui';
import { COLORS } from '@/lib/findme';

type FindmeLogoProps = {
  compact?: boolean;
  showTagline?: boolean;
};

export function FindmeLogo({ compact = false, showTagline = false }: FindmeLogoProps) {
  return (
    <XStack alignItems="center" gap={compact ? '$2' : '$3'}>
      <YStack
        width={compact ? 36 : 52}
        height={compact ? 36 : 52}
        backgroundColor={COLORS.orange}
        borderRadius={compact ? '$3' : '$4'}
        alignItems="center"
        justifyContent="center"
      >
        <Circle size={compact ? 9 : 12} backgroundColor={COLORS.background} marginBottom={compact ? '$1' : '$2'} />
        <YStack width={compact ? 5 : 7} height={compact ? 12 : 16} backgroundColor={COLORS.background} borderRadius="$2" />
      </YStack>
      <YStack gap="$1">
        <SizableText color={COLORS.white} size={compact ? '$5' : '$7'} fontWeight="800" letterSpacing={1.5}>
          FINDME
        </SizableText>
        {showTagline ? (
          <SizableText color={COLORS.muted} size="$2">
            Le jeu commence quand tu disparais.
          </SizableText>
        ) : null}
      </YStack>
    </XStack>
  );
}
