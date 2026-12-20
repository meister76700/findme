import { useState } from 'react';
import { useMutation } from '@tanstack/react-query';
import { router } from 'expo-router';
import { Button, Card, H1, Input, Paragraph, ScrollView, SizableText, YStack } from '@blinkdotnew/mobile-ui';
import { Screen } from '@/components/Screen';
import { FindmeLogo } from '@/components/FindmeLogo';
import { blink } from '@/lib/blink';
import { COLORS, ensureProfileForUser, getErrorMessage, hapticLight, roomPlayersTable, roomsTable } from '@/lib/findme';

export default function JoinRoomScreen() {
  const [code, setCode] = useState('');
  const [error, setError] = useState('');

  const mutation = useMutation({
    mutationFn: async () => {
      const user = await blink.auth.me();
      if (!user) throw new Error('Connecte-toi pour rejoindre une partie.');
      const normalizedCode = code.trim().toUpperCase();
      if (normalizedCode.length !== 6) throw new Error('Le code doit contenir 6 caractères.');
      const rooms = await roomsTable.list({ where: { code: normalizedCode }, limit: 1 });
      const room = rooms[0];
      if (!room) throw new Error('Ce salon n’existe pas ou son code a changé.');
      if (room.status !== 'waiting') throw new Error('Cette partie a déjà commencé ou est terminée.');
      const players = await roomPlayersTable.list({ where: { roomId: room.id }, limit: 50 });
      const alreadyJoined = players.find((player) => player.userId === user.id);
      if (alreadyJoined) return room;
      if (players.length >= Number(room.maxPlayers)) throw new Error('Le salon est complet.');
      const profile = await ensureProfileForUser(user);
      await roomPlayersTable.create({
        userId: user.id,
        roomId: room.id,
        username: profile.username,
        role: 'seeker',
        playerStatus: 'joined',
      });
      return room;
    },
    onSuccess: async (room) => {
      await hapticLight();
      router.replace({ pathname: '/lobby/[id]', params: { id: room.id } });
    },
    onError: (mutationError) => setError(getErrorMessage(mutationError, 'Impossible de rejoindre ce salon.')),
  });

  return (
    <Screen backgroundColor={COLORS.background}>
      <ScrollView flex={1}>
        <YStack padding="$5" gap="$6">
          <YStack gap="$4">
            <Button alignSelf="flex-start" chromeless color={COLORS.muted} onPress={() => router.back()}>Retour</Button>
            <FindmeLogo compact />
          </YStack>
          <YStack gap="$2">
            <SizableText color={COLORS.orange} size="$3" fontWeight="800" letterSpacing={1}>REJOINDRE UNE PARTIE</SizableText>
            <H1 color={COLORS.white} size="$9" fontWeight="800">Retrouve tes amis.</H1>
            <Paragraph color={COLORS.muted}>Entre le code partagé par l’hôte. Tu verras le salon se mettre à jour dès que tu es dedans.</Paragraph>
          </YStack>
          <Card backgroundColor={COLORS.surface} borderColor={COLORS.line} bordered>
            <Card.Header padded>
              <YStack gap="$4">
                <Input value={code} onChangeText={(value) => setCode(value.toUpperCase().replace(/[^A-Z0-9]/g, '').slice(0, 6))} placeholder="CODE DU SALON" autoCapitalize="characters" maxLength={6} letterSpacing={3} />
                {error ? <SizableText color={COLORS.red}>{error}</SizableText> : null}
                <YStack backgroundColor={COLORS.background} borderRadius="$4" padding="$4" gap="$2">
                  <SizableText color={COLORS.white} fontWeight="700">Partage sécurisé</SizableText>
                  <SizableText color={COLORS.muted}>Le code donne uniquement accès à ce salon. La localisation n’est demandée qu’une fois la partie démarrée.</SizableText>
                </YStack>
              </YStack>
            </Card.Header>
            <Card.Footer padded>
              <Button width="100%" backgroundColor={COLORS.orange} color={COLORS.background} size="$5" disabled={mutation.isPending} onPress={() => { setError(''); mutation.mutate(); }}>
                {mutation.isPending ? 'Vérification…' : 'Rejoindre le salon'}
              </Button>
            </Card.Footer>
          </Card>
        </YStack>
      </ScrollView>
    </Screen>
  );
}
