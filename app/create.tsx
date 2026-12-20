import { useState } from 'react';
import { useMutation } from '@tanstack/react-query';
import { router } from 'expo-router';
import { Button, Card, H1, Input, Paragraph, ScrollView, SizableText, XStack, YStack } from '@blinkdotnew/mobile-ui';
import { Screen } from '@/components/Screen';
import { FindmeLogo } from '@/components/FindmeLogo';
import { blink } from '@/lib/blink';
import { COLORS, ensureProfileForUser, getErrorMessage, hapticLight, makeRoomCode, roomPlayersTable, roomsTable } from '@/lib/findme';

function Stepper({ label, value, onDecrease, onIncrease, min, max }: { label: string; value: number; onDecrease: () => void; onIncrease: () => void; min: number; max: number }) {
  return (
    <XStack alignItems="center" justifyContent="space-between" backgroundColor={COLORS.surfaceRaised} borderRadius="$4" padding="$3">
      <YStack gap="$1">
        <SizableText color={COLORS.muted} size="$2">{label}</SizableText>
        <SizableText color={COLORS.white} size="$5" fontWeight="700">{value}</SizableText>
      </YStack>
      <XStack gap="$2">
        <Button size="$4" circular backgroundColor={COLORS.surface} color={COLORS.white} disabled={value <= min} onPress={onDecrease}>−</Button>
        <Button size="$4" circular backgroundColor={COLORS.orange} color={COLORS.background} disabled={value >= max} onPress={onIncrease}>+</Button>
      </XStack>
    </XStack>
  );
}

export default function CreateRoomScreen() {
  const [name, setName] = useState('La cache de samedi');
  const [maxPlayers, setMaxPlayers] = useState(8);
  const [duration, setDuration] = useState(15);
  const [radius, setRadius] = useState(500);
  const [error, setError] = useState('');

  const mutation = useMutation({
    mutationFn: async () => {
      const user = await blink.auth.me();
      if (!user) throw new Error('Connecte-toi pour créer une partie.');
      const profile = await ensureProfileForUser(user);
      if (name.trim().length < 3) throw new Error('Donne un nom de 3 caractères minimum à ta partie.');

      let room;
      for (let attempt = 0; attempt < 3; attempt += 1) {
        try {
          room = await roomsTable.create({
            userId: user.id,
            code: makeRoomCode(),
            name: name.trim(),
            hostId: user.id,
            status: 'waiting',
            gameMode: 'classic',
            maxPlayers,
            durationMinutes: duration,
            radiusMeters: radius,
            hiddenCount: 1,
            startedAt: null,
            finishedAt: null,
          });
          break;
        } catch (attemptError) {
          if (attempt === 2) throw attemptError;
        }
      }
      if (!room) throw new Error('Impossible de générer un code de salon.');
      await roomPlayersTable.create({
        userId: user.id,
        roomId: room.id,
        username: profile.username,
        role: 'host',
        playerStatus: 'joined',
      });
      return room;
    },
    onSuccess: async (room) => {
      await hapticLight();
      router.replace({ pathname: '/lobby/[id]', params: { id: room.id } });
    },
    onError: (mutationError) => setError(getErrorMessage(mutationError, 'Impossible de créer le salon.')),
  });

  return (
    <Screen backgroundColor={COLORS.background}>
      <ScrollView flex={1}>
        <YStack padding="$5" gap="$5">
          <XStack alignItems="center" justifyContent="space-between">
            <Button chromeless color={COLORS.muted} onPress={() => router.back()}>Retour</Button>
            <FindmeLogo compact />
            <YStack width={58} />
          </XStack>
          <YStack gap="$2">
            <SizableText color={COLORS.orange} size="$3" fontWeight="800" letterSpacing={1}>CRÉER UNE PARTIE</SizableText>
            <H1 color={COLORS.white} size="$9" fontWeight="800">Lance ton propre cache-cache.</H1>
            <Paragraph color={COLORS.muted}>Configure une partie simple et prête à jouer. Le mode classique est actif pour cette première version.</Paragraph>
          </YStack>
          <Card backgroundColor={COLORS.surface} borderColor={COLORS.line} bordered>
            <Card.Header padded>
              <YStack gap="$4">
                <Input value={name} onChangeText={setName} placeholder="Nom de la partie" />
                <Stepper label="Joueurs maximum" value={maxPlayers} min={2} max={20} onDecrease={() => setMaxPlayers((current) => current - 1)} onIncrease={() => setMaxPlayers((current) => current + 1)} />
                <Stepper label="Durée (minutes)" value={duration} min={5} max={60} onDecrease={() => setDuration((current) => current - 5)} onIncrease={() => setDuration((current) => current + 5)} />
                <Stepper label="Rayon de jeu (mètres)" value={radius} min={100} max={2000} onDecrease={() => setRadius((current) => Math.max(100, current - 100))} onIncrease={() => setRadius((current) => Math.min(2000, current + 100))} />
                <YStack backgroundColor={COLORS.background} borderRadius="$4" padding="$3" gap="$2">
                  <XStack justifyContent="space-between"><SizableText color={COLORS.muted}>Mode</SizableText><SizableText color={COLORS.orangeSoft} fontWeight="700">Classique</SizableText></XStack>
                  <XStack justifyContent="space-between"><SizableText color={COLORS.muted}>Joueur caché</SizableText><SizableText color={COLORS.white}>L’hôte</SizableText></XStack>
                  <XStack justifyContent="space-between"><SizableText color={COLORS.muted}>Position</SizableText><SizableText color={COLORS.green}>Zone approximative</SizableText></XStack>
                </YStack>
                {error ? <SizableText color={COLORS.red}>{error}</SizableText> : null}
              </YStack>
            </Card.Header>
            <Card.Footer padded>
              <Button width="100%" backgroundColor={COLORS.orange} color={COLORS.background} size="$5" disabled={mutation.isPending} onPress={() => { setError(''); mutation.mutate(); }}>
                {mutation.isPending ? 'Création…' : 'Créer le salon'}
              </Button>
            </Card.Footer>
          </Card>
        </YStack>
      </ScrollView>
    </Screen>
  );
}
