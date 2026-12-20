import { useMemo } from 'react';
import { Share } from 'react-native';
import { useQuery } from '@tanstack/react-query';
import { router, useLocalSearchParams } from 'expo-router';
import { Button, Card, H1, Paragraph, ScrollView, SizableText, Spinner, XStack, YStack } from '@blinkdotnew/mobile-ui';
import Animated, { FadeInDown } from 'react-native-reanimated';
import { Screen } from '@/components/Screen';
import { FindmeLogo } from '@/components/FindmeLogo';
import { blink } from '@/lib/blink';
import { COLORS, formatDuration, gameResultsTable, roomPlayersTable, roomsTable } from '@/lib/findme';

const AnimatedView = Animated.View;

export default function ResultsScreen() {
  const params = useLocalSearchParams<{ id: string | string[] }>();
  const roomId = Array.isArray(params.id) ? params.id[0] : params.id;
  const roomQuery = useQuery({ queryKey: ['room', roomId], enabled: Boolean(roomId), queryFn: () => roomsTable.get(roomId!) });
  const playersQuery = useQuery({ queryKey: ['room-players', roomId], enabled: Boolean(roomId), queryFn: () => roomPlayersTable.list({ where: { roomId: roomId! }, limit: 50 }) });
  const resultsQuery = useQuery({ queryKey: ['game-results', roomId], enabled: Boolean(roomId), queryFn: () => gameResultsTable.list({ where: { roomId: roomId! }, limit: 50 }) });
  const room = roomQuery.data;
  const players = playersQuery.data ?? [];
  const results = resultsQuery.data ?? [];
  const winner = results.find((result) => result.result === 'winner');
  const winnerName = players.find((player) => player.userId === winner?.userId)?.username ?? 'Un chercheur';
  const duration = useMemo(() => {
    if (!room?.startedAt || !room?.finishedAt) return 0;
    return Math.floor((new Date(room.finishedAt).getTime() - new Date(room.startedAt).getTime()) / 1000);
  }, [room?.finishedAt, room?.startedAt]);

  if (roomQuery.isLoading || playersQuery.isLoading || resultsQuery.isLoading) return <Screen backgroundColor={COLORS.background} justifyContent="center" alignItems="center"><Spinner color={COLORS.orange} size="large" /></Screen>;
  if (!room) return <Screen backgroundColor={COLORS.background} justifyContent="center" padding="$5"><SizableText color={COLORS.red}>Résultats indisponibles.</SizableText></Screen>;

  async function shareResults() {
    if (!room) return;
    await Share.share({ message: `Partie FINDME « ${room.name} » terminée. ${winnerName} a trouvé le joueur caché.` });
  }

  return (
    <Screen backgroundColor={COLORS.background}>
      <ScrollView flex={1}>
        <YStack padding="$5" gap="$5">
          <XStack justifyContent="space-between" alignItems="center"><FindmeLogo compact /><Button chromeless color={COLORS.muted} onPress={() => router.replace('/')}>Accueil</Button></XStack>
          <AnimatedView entering={FadeInDown.duration(450)}>
            <YStack gap="$2"><SizableText color={COLORS.orange} size="$3" fontWeight="800" letterSpacing={1}>FIN DE PARTIE</SizableText><H1 color={COLORS.white} size="$9" fontWeight="800">Bien joué.</H1><Paragraph color={COLORS.muted}>{room.name} est terminée. Voici le résultat du salon.</Paragraph></YStack>
          </AnimatedView>
          <Card backgroundColor={COLORS.orange} borderRadius="$6">
            <YStack padding="$4">
              <YStack alignItems="center" gap="$2" paddingVertical="$4"><SizableText color={COLORS.background} size="$2" fontWeight="800" letterSpacing={1}>JOUEUR GAGNANT</SizableText><H1 color={COLORS.background} size="$9" fontWeight="900">{winnerName}</H1><SizableText color={COLORS.background}>a trouvé la zone cachée</SizableText></YStack>
            </YStack>
          </Card>
          <Card backgroundColor={COLORS.surface} borderColor={COLORS.line} bordered>
            <YStack padding="$4">
              <YStack gap="$3"><XStack justifyContent="space-between"><SizableText color={COLORS.muted}>Durée réelle</SizableText><SizableText color={COLORS.white}>{formatDuration(duration)}</SizableText></XStack><XStack justifyContent="space-between"><SizableText color={COLORS.muted}>Joueurs</SizableText><SizableText color={COLORS.white}>{players.length}</SizableText></XStack><XStack justifyContent="space-between"><SizableText color={COLORS.muted}>Indices enregistrés</SizableText><SizableText color={COLORS.white}>{results.length}</SizableText></XStack></YStack>
            </YStack>
          </Card>
          <YStack gap="$3"><SizableText color={COLORS.white} size="$5" fontWeight="700">Le groupe</SizableText>{players.map((player) => <XStack key={player.id} justifyContent="space-between" backgroundColor={COLORS.surface} borderRadius="$3" padding="$3"><SizableText color={COLORS.white}>{player.username}</SizableText><SizableText color={player.playerStatus === 'found' ? COLORS.green : COLORS.muted}>{player.playerStatus === 'found' ? 'Découverte' : 'Partie terminée'}</SizableText></XStack>)}</YStack>
          <Button width="100%" size="$5" backgroundColor={COLORS.orange} color={COLORS.background} onPress={() => router.push('/create')}>Rejouer</Button>
          <Button width="100%" backgroundColor={COLORS.surfaceRaised} color={COLORS.white} size="$5" onPress={shareResults}>Partager le résultat</Button>
        </YStack>
      </ScrollView>
    </Screen>
  );
}
