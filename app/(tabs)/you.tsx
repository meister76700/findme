import { useEffect, useState } from 'react';
import { router } from 'expo-router';
import { useQuery } from '@tanstack/react-query';
import { Image } from 'expo-image';
import { Button, Card, H1, Paragraph, SizableText, Spinner, XStack, YStack } from '@blinkdotnew/mobile-ui';
import Animated, { FadeInDown } from 'react-native-reanimated';
import { Screen } from '@/components/Screen';
import { blink } from '@/lib/blink';
import { COLORS, getErrorMessage, profilesTable, roomPlayersTable } from '@/lib/findme';

const AnimatedView = Animated.View;
type AuthUser = Awaited<ReturnType<typeof blink.auth.me>> | null;

export default function YouScreen() {
  const [user, setUser] = useState<AuthUser>(null);
  const [authLoading, setAuthLoading] = useState(true);
  const [error, setError] = useState('');

  useEffect(() => {
    const unsubscribe = blink.auth.onAuthStateChanged((state) => {
      setUser(state.user);
      if (!state.isLoading) setAuthLoading(false);
    });
    return unsubscribe;
  }, []);

  const profileQuery = useQuery({
    queryKey: ['profile', user?.id],
    enabled: Boolean(user),
    queryFn: async () => {
      const rows = await profilesTable.list({ where: { userId: user!.id }, limit: 1 });
      return rows[0] ?? null;
    },
  });
  const playerRowsQuery = useQuery({
    queryKey: ['my-room-roles', user?.id],
    enabled: Boolean(user),
    queryFn: () => roomPlayersTable.list({ where: { userId: user!.id }, limit: 100 }),
  });

  async function signOut() {
    setError('');
    try {
      await blink.auth.signOut();
      router.navigate('/(tabs)/play');
    } catch (signOutError) {
      setError(getErrorMessage(signOutError, 'Impossible de te déconnecter. Réessaie.'));
    }
  }

  if (authLoading || (user && (profileQuery.isLoading || playerRowsQuery.isLoading))) {
    return <Screen backgroundColor={COLORS.background} justifyContent="center" alignItems="center"><Spinner color={COLORS.orange} size="large" /></Screen>;
  }

  if (!user) {
    return (
      <Screen backgroundColor={COLORS.background}>
        <YStack flex={1} alignItems="center" justifyContent="center" padding="$5" gap="$4">
          <YStack alignItems="center" gap="$2">
            <H1 color={COLORS.white} size="$8" fontWeight="800">Ton espace joueur</H1>
            <Paragraph color={COLORS.muted} textAlign="center">Connecte-toi pour retrouver ton profil FINDME.</Paragraph>
          </YStack>
          <Button backgroundColor={COLORS.orange} color={COLORS.background} size="$5" onPress={() => router.navigate('/(tabs)/play')}>Se connecter</Button>
        </YStack>
      </Screen>
    );
  }

  const profile = profileQuery.data;
  const displayName = profile?.username ?? user.displayName ?? user.email?.split('@')[0] ?? 'joueur';
  const joinedGames = playerRowsQuery.data?.length ?? 0;
  const wins = Number(profile?.wins ?? 0);

  return (
    <Screen backgroundColor={COLORS.background}>
      <YStack flex={1} padding="$5" gap="$5">
        <YStack gap="$2" paddingTop="$3">
          <SizableText color={COLORS.orange} size="$3" fontWeight="800" letterSpacing={1.2}>TON ESPACE</SizableText>
          <H1 color={COLORS.white} size="$9" fontWeight="800">Profil</H1>
        </YStack>
        <AnimatedView entering={FadeInDown.duration(400)}>
          <Card backgroundColor={COLORS.surface} borderColor={COLORS.line} bordered>
            <YStack padding="$4" gap="$4">
              <XStack alignItems="center" gap="$3">
                <YStack width={60} height={60} borderRadius="$true" backgroundColor={COLORS.orange} alignItems="center" justifyContent="center">
                  {profile?.avatarUrl ? (
                    <Image source={{ uri: profile.avatarUrl }} style={{ width: 60, height: 60, borderRadius: 30 }} contentFit="cover" />
                  ) : (
                    <SizableText color={COLORS.background} size="$7" fontWeight="900">{displayName.slice(0, 1).toUpperCase()}</SizableText>
                  )}
                </YStack>
                <YStack flex={1} gap="$1">
                  <SizableText color={COLORS.white} size="$6" fontWeight="800">{displayName}</SizableText>
                  <SizableText color={COLORS.muted} size="$3">{user.email ?? 'Compte FINDME'}</SizableText>
                </YStack>
              </XStack>
              {error ? <SizableText color={COLORS.red}>{error}</SizableText> : null}
            </YStack>
          </Card>
        </AnimatedView>
        {profileQuery.isError || playerRowsQuery.isError ? (
          <Card backgroundColor={COLORS.surface} borderColor={COLORS.line} bordered>
            <YStack padding="$4" gap="$3">
              <SizableText color={COLORS.red}>Les statistiques ne sont pas disponibles pour le moment.</SizableText>
              <Button alignSelf="flex-start" backgroundColor={COLORS.surfaceRaised} color={COLORS.white} onPress={() => { void profileQuery.refetch(); void playerRowsQuery.refetch(); }}>Réessayer</Button>
            </YStack>
          </Card>
        ) : (
          <XStack gap="$3">
            <Card flex={1} backgroundColor={COLORS.surface} borderColor={COLORS.line} bordered>
              <YStack padding="$4" gap="$2"><SizableText color={COLORS.muted} size="$2">PARTIES REJOINTES</SizableText><SizableText color={COLORS.white} size="$8" fontWeight="800">{joinedGames}</SizableText></YStack>
            </Card>
            <Card flex={1} backgroundColor={COLORS.surface} borderColor={COLORS.line} bordered>
              <YStack padding="$4" gap="$2"><SizableText color={COLORS.muted} size="$2">VICTOIRES ENREGISTRÉES</SizableText><SizableText color={COLORS.orange} size="$8" fontWeight="800">{wins}</SizableText></YStack>
            </Card>
          </XStack>
        )}
        <Card backgroundColor={COLORS.surface} borderColor={COLORS.line} bordered>
          <YStack padding="$4" gap="$2">
            <SizableText color={COLORS.white} fontWeight="700">Classement saisonnier</SizableText>
            <SizableText color={COLORS.muted}>Aucun point ou rang de saison n’est enregistré dans le projet pour l’instant.</SizableText>
          </YStack>
        </Card>
        <Button alignSelf="flex-start" backgroundColor={COLORS.surfaceRaised} color={COLORS.white} onPress={signOut}>Se déconnecter</Button>
      </YStack>
    </Screen>
  );
}
