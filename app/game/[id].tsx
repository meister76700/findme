import { useEffect, useMemo, useState } from 'react';
import { Platform } from 'react-native';
import * as Location from 'expo-location';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { router, useLocalSearchParams } from 'expo-router';
import { Button, Card, H1, Paragraph, ScrollView, SizableText, Spinner, XStack, YStack } from '@blinkdotnew/mobile-ui';
import Animated, { FadeIn, FadeInDown } from 'react-native-reanimated';
import { Screen } from '@/components/Screen';
import { FindmeLogo } from '@/components/FindmeLogo';
import { blink } from '@/lib/blink';
import { COLORS, approximateCoordinate, distanceInMeters, formatDuration, gameLocationsTable, gameResultsTable, getErrorMessage, hapticSuccess, proximityCopy, proximityForDistance, roomPlayersTable, roomsTable } from '@/lib/findme';

const AnimatedView = Animated.View;
type Position = { latitude: number; longitude: number };

export default function GameScreen() {
  const params = useLocalSearchParams<{ id: string | string[] }>();
  const roomId = Array.isArray(params.id) ? params.id[0] : params.id;
  const queryClient = useQueryClient();
  const [position, setPosition] = useState<Position | null>(null);
  const [permission, setPermission] = useState<'pending' | 'granted' | 'denied' | 'web'>('pending');
  const [locationMessage, setLocationMessage] = useState('');
  const [now, setNow] = useState(Date.now());
  const [actionMessage, setActionMessage] = useState('');

  const userQuery = useQuery({ queryKey: ['me'], queryFn: () => blink.auth.me() });
  const roomQuery = useQuery({ queryKey: ['room', roomId], enabled: Boolean(roomId), queryFn: () => roomsTable.get(roomId!), refetchInterval: 2500 });
  const playersQuery = useQuery({ queryKey: ['room-players', roomId], enabled: Boolean(roomId), queryFn: () => roomPlayersTable.list({ where: { roomId: roomId! }, limit: 50 }), refetchInterval: 3000 });
  const locationsQuery = useQuery({ queryKey: ['game-locations', roomId], enabled: Boolean(roomId), queryFn: () => gameLocationsTable.list({ where: { roomId: roomId! }, limit: 50 }), refetchInterval: 2200 });
  const resultsQuery = useQuery({ queryKey: ['game-results', roomId], enabled: Boolean(roomId), queryFn: () => gameResultsTable.list({ where: { roomId: roomId! }, limit: 50 }), refetchInterval: 2500 });

  const user = userQuery.data;
  const room = roomQuery.data;
  const players = playersQuery.data ?? [];
  const locations = locationsQuery.data ?? [];
  const results = resultsQuery.data ?? [];
  const ownPlayer = players.find((player) => player.userId === user?.id);
  const hiddenPlayer = players.find((player) => player.role === 'hidden') ?? players.find((player) => player.userId === room?.hostId);
  const isHidden = ownPlayer?.userId === hiddenPlayer?.userId;
  const hiddenLocation = locations.find((location) => location.userId === hiddenPlayer?.userId);
  const elapsedSeconds = room?.startedAt ? Math.floor((now - new Date(room.startedAt).getTime()) / 1000) : 0;
  const remainingSeconds = Math.max(0, Number(room?.durationMinutes ?? 0) * 60 - elapsedSeconds);
  const computedBand = useMemo(() => {
    if (isHidden || !position || !hiddenLocation) return 'unknown';
    const distance = distanceInMeters(position, { latitude: Number(hiddenLocation.latitudeApprox), longitude: Number(hiddenLocation.longitudeApprox) });
    return proximityForDistance(distance, Number(room?.radiusMeters ?? 500));
  }, [hiddenLocation, isHidden, position, room?.radiusMeters]);
  const proximity = proximityCopy[computedBand];

  useEffect(() => {
    const timer = setInterval(() => setNow(Date.now()), 1000);
    return () => clearInterval(timer);
  }, []);

  async function requestLocation() {
    setLocationMessage('');
    if (Platform.OS === 'web') {
      setPermission('web');
      setLocationMessage('Le GPS réel se teste sur Android avec Expo Go.');
      return;
    }
    const result = await Location.requestForegroundPermissionsAsync();
    if (result.status !== 'granted') {
      setPermission('denied');
      setLocationMessage('La localisation est nécessaire pendant la partie, mais elle reste limitée à cet écran.');
      return;
    }
    setPermission('granted');
    const current = await Location.getCurrentPositionAsync({ accuracy: Location.Accuracy.Balanced });
    setPosition({ latitude: current.coords.latitude, longitude: current.coords.longitude });
  }

  useEffect(() => {
    void requestLocation();
    const interval = Platform.OS === 'web' ? undefined : setInterval(async () => {
      try {
        const current = await Location.getCurrentPositionAsync({ accuracy: Location.Accuracy.Balanced });
        setPosition({ latitude: current.coords.latitude, longitude: current.coords.longitude });
      } catch {
        setLocationMessage('Signal GPS indisponible. Déplace-toi vers un espace plus dégagé.');
      }
    }, 12000);
    return () => { if (interval) clearInterval(interval); };
  }, []);

  const saveLocationMutation = useMutation({
    mutationFn: async (nextPosition: Position) => {
      if (!user || !roomId) throw new Error('Session introuvable.');
      const existing = await gameLocationsTable.list({ where: { AND: [{ roomId }, { userId: user.id }] }, limit: 1 });
      const payload = {
        roomId,
        userId: user.id,
        latitudeApprox: approximateCoordinate(nextPosition.latitude),
        longitudeApprox: approximateCoordinate(nextPosition.longitude),
        proximityBand: isHidden ? 'unknown' : computedBand,
        updatedAt: new Date().toISOString(),
      };
      if (existing[0]) return gameLocationsTable.update(existing[0].id, payload);
      return gameLocationsTable.create(payload);
    },
    onSuccess: () => queryClient.invalidateQueries({ queryKey: ['game-locations', roomId] }),
    onError: (error) => setLocationMessage(getErrorMessage(error, 'Impossible de mettre à jour la localisation.')),
  });

  useEffect(() => {
    if (position && room?.status === 'active' && !saveLocationMutation.isPending) saveLocationMutation.mutate(position);
  }, [position, room?.status]);

  const finishMutation = useMutation({
    mutationFn: async () => {
      if (!room || !user || room.hostId !== user.id) throw new Error('Seul l’hôte peut terminer la partie.');
      return roomsTable.update(room.id, { status: 'finished', finishedAt: new Date().toISOString() });
    },
    onSuccess: async () => {
      await hapticSuccess();
      router.replace({ pathname: '/results/[id]', params: { id: roomId } });
    },
    onError: (error) => setActionMessage(getErrorMessage(error, 'Impossible de terminer la partie.')),
  });

  const foundMutation = useMutation({
    mutationFn: async () => {
      if (!user || !roomId) throw new Error('Session introuvable.');
      const existing = await gameResultsTable.list({ where: { AND: [{ roomId }, { userId: user.id }] }, limit: 1 });
      const payload = { roomId, userId: user.id, result: 'winner', durationSeconds: elapsedSeconds };
      if (existing[0]) return gameResultsTable.update(existing[0].id, payload);
      return gameResultsTable.create(payload);
    },
    onSuccess: async () => {
      if (ownPlayer) await roomPlayersTable.update(ownPlayer.id, { playerStatus: 'found' });
      await hapticSuccess();
      setActionMessage('Signal reçu. L’hôte va valider la fin de la manche.');
      await queryClient.invalidateQueries({ queryKey: ['game-results', roomId] });
    },
    onError: (error) => setActionMessage(getErrorMessage(error, 'Impossible d’enregistrer la découverte.')),
  });

  useEffect(() => {
    if (room?.status === 'finished' && roomId) router.replace({ pathname: '/results/[id]', params: { id: roomId } });
  }, [room?.status, roomId]);

  useEffect(() => {
    if (room && room.hostId === user?.id && room.status === 'active' && results.some((result) => result.result === 'winner') && !finishMutation.isPending) finishMutation.mutate();
  }, [results, room, user?.id]);

  if (roomQuery.isLoading || userQuery.isLoading || playersQuery.isLoading) {
    return <Screen backgroundColor={COLORS.background} justifyContent="center" alignItems="center"><Spinner color={COLORS.orange} size="large" /></Screen>;
  }
  if (!room || !user || !ownPlayer) {
    return <Screen backgroundColor={COLORS.background} justifyContent="center" padding="$5"><SizableText color={COLORS.red}>Impossible de charger cette partie.</SizableText></Screen>;
  }

  const statusText = permission === 'granted' ? 'GPS actif' : permission === 'denied' ? 'GPS refusé' : permission === 'web' ? 'Aperçu web' : 'GPS en attente';
  return (
    <Screen backgroundColor={COLORS.background}>
      <ScrollView flex={1}>
        <YStack padding="$5" gap="$5">
          <XStack justifyContent="space-between" alignItems="center"><FindmeLogo compact /><YStack alignItems="flex-end" gap="$1"><SizableText color={COLORS.orange} size="$3" fontWeight="800">{formatDuration(remainingSeconds)}</SizableText><SizableText color={COLORS.muted} size="$2">restant</SizableText></YStack></XStack>
          <AnimatedView entering={FadeInDown.duration(400)}>
            <YStack gap="$2"><SizableText color={COLORS.orange} size="$3" fontWeight="800" letterSpacing={1}>{isHidden ? 'TU ES CACHÉ' : 'À LA RECHERCHE'}</SizableText><H1 color={COLORS.white} size="$9" fontWeight="800">{isHidden ? 'Reste invisible.' : 'Fais chauffer le signal.'}</H1><Paragraph color={COLORS.muted}>{isHidden ? 'Ton emplacement est partagé uniquement sous forme de zone approximative avec les membres du salon.' : 'Avance, observe l’indice et rapproche-toi de la zone du joueur caché.'}</Paragraph></YStack>
          </AnimatedView>

          <AnimatedView entering={FadeIn.duration(500)}>
            <Card backgroundColor={isHidden ? COLORS.orange : COLORS.surface} borderColor={isHidden ? COLORS.orange : COLORS.line} bordered borderRadius="$6">
              <YStack padding="$4">
                <YStack alignItems="center" gap="$3" paddingVertical="$4">
                  <YStack width={96} height={96} borderRadius="$true" backgroundColor={isHidden ? COLORS.background : proximity.color} alignItems="center" justifyContent="center">
                    <SizableText color={isHidden ? COLORS.orange : COLORS.background} size="$10" fontWeight="900">{isHidden ? '•' : proximity.label === 'Très proche' ? '!' : '◌'}</SizableText>
                  </YStack>
                  <SizableText color={isHidden ? COLORS.background : proximity.color} size="$6" fontWeight="800" textAlign="center">{isHidden ? 'Zone masquée' : proximity.label}</SizableText>
                  <SizableText color={isHidden ? COLORS.background : COLORS.muted} textAlign="center">{isHidden ? 'Les chercheurs reçoivent seulement un indice de proximité.' : proximity.detail}</SizableText>
                </YStack>
              </YStack>
            </Card>
          </AnimatedView>

          <Card backgroundColor={COLORS.surface} borderColor={COLORS.line} bordered>
            <YStack padding="$4">
              <XStack justifyContent="space-between" alignItems="center"><YStack gap="$1"><SizableText color={COLORS.muted} size="$2">LOCALISATION</SizableText><SizableText color={COLORS.white} fontWeight="700">{statusText}</SizableText></YStack><SizableText color={permission === 'granted' ? COLORS.green : COLORS.orangeSoft}>●</SizableText></XStack>
              {locationMessage ? <SizableText color={COLORS.red} size="$3" marginTop="$3">{locationMessage}</SizableText> : null}
              {permission !== 'granted' ? <Button marginTop="$3" backgroundColor={COLORS.surfaceRaised} color={COLORS.white} onPress={requestLocation}>Activer la localisation</Button> : null}
              <SizableText color={COLORS.muted} size="$2" marginTop="$3">Les positions sont arrondies avant synchronisation et supprimées avec la partie.</SizableText>
            </YStack>
          </Card>

          <Card backgroundColor={COLORS.surface} borderColor={COLORS.line} bordered>
            <YStack padding="$4">
              <XStack justifyContent="space-between"><SizableText color={COLORS.muted}>Joueurs</SizableText><SizableText color={COLORS.white}>{players.length}</SizableText></XStack>
              <XStack justifyContent="space-between" marginTop="$2"><SizableText color={COLORS.muted}>Rayon</SizableText><SizableText color={COLORS.white}>{room.radiusMeters} m</SizableText></XStack>
            </YStack>
          </Card>

          {actionMessage ? <SizableText color={COLORS.green}>{actionMessage}</SizableText> : null}
          {isHidden ? (
            <Button width="100%" size="$5" backgroundColor={COLORS.orange} color={COLORS.background} disabled={finishMutation.isPending} onPress={() => finishMutation.mutate()}>{finishMutation.isPending ? 'Clôture…' : 'Je suis découvert'}</Button>
          ) : (
            <Button width="100%" size="$5" backgroundColor={COLORS.orange} color={COLORS.background} disabled={foundMutation.isPending} onPress={() => foundMutation.mutate()}>{foundMutation.isPending ? 'Envoi…' : 'J’ai trouvé le joueur caché'}</Button>
          )}
          <Button chromeless color={COLORS.muted} onPress={() => router.replace('/')}>Quitter la partie</Button>
        </YStack>
      </ScrollView>
    </Screen>
  );
}
