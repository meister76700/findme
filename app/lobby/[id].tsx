import { useEffect, useMemo, useState } from 'react';
import { Share } from 'react-native';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { router, useLocalSearchParams } from 'expo-router';
import { Button, Card, H1, Paragraph, ScrollView, SizableText, Spinner, XStack, YStack } from '@blinkdotnew/mobile-ui';
import Animated, { FadeInDown } from 'react-native-reanimated';
import { Screen } from '@/components/Screen';
import { FindmeLogo } from '@/components/FindmeLogo';
import { blink } from '@/lib/blink';
import { COLORS, getErrorMessage, hapticLight, roomPlayersTable, roomsTable } from '@/lib/findme';

const AnimatedView = Animated.View;

export default function LobbyScreen() {
  const params = useLocalSearchParams<{ id: string | string[] }>();
  const roomId = Array.isArray(params.id) ? params.id[0] : params.id;
  const queryClient = useQueryClient();
  const [error, setError] = useState('');
  const userQuery = useQuery({ queryKey: ['me'], queryFn: () => blink.auth.me() });
  const roomQuery = useQuery({
    queryKey: ['room', roomId],
    enabled: Boolean(roomId),
    queryFn: () => roomsTable.get(roomId!),
    refetchInterval: 3500,
  });
  const playersQuery = useQuery({
    queryKey: ['room-players', roomId],
    enabled: Boolean(roomId),
    queryFn: () => roomPlayersTable.list({ where: { roomId: roomId! }, orderBy: { joinedAt: 'asc' }, limit: 50 }),
    refetchInterval: 2500,
  });

  const room = roomQuery.data;
  const user = userQuery.data;
  const players = playersQuery.data ?? [];
  const isHost = Boolean(room && user && room.hostId === user.id);
  const canStart = isHost && players.length >= 2;
  const playerSummary = useMemo(() => `${players.length}/${Number(room?.maxPlayers ?? 0)} joueurs`, [players.length, room?.maxPlayers]);

  useEffect(() => {
    if (room?.status === 'active' && roomId) {
      router.replace({ pathname: '/game/[id]', params: { id: roomId } });
    }
  }, [room?.status, roomId]);

  const startMutation = useMutation({
    mutationFn: async () => {
      if (!room || !user || room.hostId !== user.id) throw new Error('Seul l’hôte peut démarrer la partie.');
      if (players.length < 2) throw new Error('Il faut au moins deux joueurs pour démarrer.');
      await roomPlayersTable.update(players.find((player) => player.userId === user.id)!.id, { role: 'hidden', playerStatus: 'ready' });
      return roomsTable.update(room.id, { status: 'active', startedAt: new Date().toISOString() });
    },
    onSuccess: async () => {
      await hapticLight();
      await queryClient.invalidateQueries({ queryKey: ['room', roomId] });
      router.replace({ pathname: '/game/[id]', params: { id: roomId } });
    },
    onError: (mutationError) => setError(getErrorMessage(mutationError, 'Impossible de démarrer la partie.')),
  });

  const leaveMutation = useMutation({
    mutationFn: async () => {
      if (!room || !user) throw new Error('Session introuvable.');
      const ownPlayer = players.find((player) => player.userId === user.id);
      if (!ownPlayer) return;
      if (room.hostId === user.id) {
        if (players.length > 1) throw new Error('L’hôte doit d’abord terminer le salon ou attendre que les joueurs partent.');
        await roomPlayersTable.delete(ownPlayer.id);
        await roomsTable.delete(room.id);
      } else {
        await roomPlayersTable.delete(ownPlayer.id);
      }
    },
    onSuccess: () => router.replace('/'),
    onError: (mutationError) => setError(getErrorMessage(mutationError, 'Impossible de quitter le salon.')),
  });

  async function shareRoom() {
    if (!room) return;
    await Share.share({ message: `Rejoins ma partie FINDME « ${room.name} » avec le code ${room.code}.` });
  }

  if (roomQuery.isLoading || userQuery.isLoading) {
    return <Screen backgroundColor={COLORS.background} justifyContent="center" alignItems="center"><Spinner color={COLORS.orange} size="large" /></Screen>;
  }
  if (!room || !user) {
    return <Screen backgroundColor={COLORS.background} justifyContent="center" padding="$5"><SizableText color={COLORS.red}>Ce salon est introuvable ou ta session a expiré.</SizableText></Screen>;
  }

  return (
    <Screen backgroundColor={COLORS.background}>
      <ScrollView flex={1}>
        <YStack padding="$5" gap="$5">
          <XStack justifyContent="space-between" alignItems="center">
            <Button chromeless color={COLORS.muted} onPress={() => router.replace('/')}>Accueil</Button>
            <FindmeLogo compact />
            <YStack width={60} />
          </XStack>
          <AnimatedView entering={FadeInDown.duration(400)}>
            <YStack gap="$2">
              <SizableText color={COLORS.orange} size="$3" fontWeight="800" letterSpacing={1}>SALON D’ATTENTE</SizableText>
              <H1 color={COLORS.white} size="$9" fontWeight="800">{room.name}</H1>
              <Paragraph color={COLORS.muted}>Le salon se synchronise automatiquement. Partage le code puis démarre quand tout le monde est prêt.</Paragraph>
            </YStack>
          </AnimatedView>

          <Card backgroundColor={COLORS.orange} borderRadius="$5">
            <YStack padding="$4">
              <YStack gap="$2" alignItems="center">
                <SizableText color={COLORS.background} size="$2" fontWeight="800" letterSpacing={1}>CODE DE LA PARTIE</SizableText>
                <SizableText color={COLORS.background} size="$10" fontWeight="900" letterSpacing={4}>{room.code}</SizableText>
                <Button backgroundColor={COLORS.background} color={COLORS.white} onPress={shareRoom}>Inviter un ami</Button>
              </YStack>
            </YStack>
          </Card>

          <Card backgroundColor={COLORS.surface} borderColor={COLORS.line} bordered>
            <Card.Header padded>
              <XStack justifyContent="space-between" alignItems="center">
                <YStack gap="$1"><SizableText color={COLORS.white} size="$5" fontWeight="700">Joueurs</SizableText><SizableText color={COLORS.muted}>{playerSummary}</SizableText></YStack>
                <SizableText color={COLORS.orangeSoft}>Classique</SizableText>
              </XStack>
            </Card.Header>
            <YStack padding="$4">
              <YStack gap="$2">
                {players.map((player) => (
                  <XStack key={player.id} alignItems="center" justifyContent="space-between" backgroundColor={COLORS.background} borderRadius="$3" padding="$3">
                    <XStack alignItems="center" gap="$3">
                      <YStack width={38} height={38} borderRadius="$true" backgroundColor={player.userId === room.hostId ? COLORS.orange : COLORS.surfaceRaised} alignItems="center" justifyContent="center">
                        <SizableText color={player.userId === room.hostId ? COLORS.background : COLORS.white} fontWeight="800">{player.username.slice(0, 1).toUpperCase()}</SizableText>
                      </YStack>
                      <YStack gap="$1"><SizableText color={COLORS.white} fontWeight="700">{player.username}</SizableText><SizableText color={COLORS.muted} size="$2">{player.userId === room.hostId ? 'Hôte' : 'Chercheur'}</SizableText></YStack>
                    </XStack>
                    <SizableText color={COLORS.green} size="$2">En ligne</SizableText>
                  </XStack>
                ))}
              </YStack>
            </YStack>
          </Card>

          <Card backgroundColor={COLORS.surface} borderColor={COLORS.line} bordered>
            <YStack padding="$4">
              <YStack gap="$2">
                <XStack justifyContent="space-between"><SizableText color={COLORS.muted}>Durée</SizableText><SizableText color={COLORS.white}>{room.durationMinutes} min</SizableText></XStack>
                <XStack justifyContent="space-between"><SizableText color={COLORS.muted}>Rayon</SizableText><SizableText color={COLORS.white}>{room.radiusMeters} m</SizableText></XStack>
                <XStack justifyContent="space-between"><SizableText color={COLORS.muted}>Rôle de l’hôte</SizableText><SizableText color={COLORS.orangeSoft}>Joueur caché</SizableText></XStack>
              </YStack>
            </YStack>
          </Card>

          {error ? <SizableText color={COLORS.red}>{error}</SizableText> : null}
          {isHost ? (
            <Button width="100%" size="$5" backgroundColor={canStart ? COLORS.orange : COLORS.surfaceRaised} color={canStart ? COLORS.background : COLORS.muted} disabled={!canStart || startMutation.isPending} onPress={() => { setError(''); startMutation.mutate(); }}>
              {startMutation.isPending ? 'Démarrage…' : canStart ? 'Démarrer la partie' : 'En attente d’un deuxième joueur'}
            </Button>
          ) : (
            <YStack gap="$2" alignItems="center"><SizableText color={COLORS.orangeSoft} fontWeight="700">Tu es prêt.</SizableText><SizableText color={COLORS.muted}>L’hôte lancera la partie dès que le groupe sera complet.</SizableText></YStack>
          )}
          <Button chromeless color={COLORS.red} disabled={leaveMutation.isPending} onPress={() => { setError(''); leaveMutation.mutate(); }}>Quitter le salon</Button>
        </YStack>
      </ScrollView>
    </Screen>
  );
}
