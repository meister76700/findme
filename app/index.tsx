import { useEffect, useMemo, useState } from 'react';
import { KeyboardAvoidingView, Platform } from 'react-native';
import { useQuery } from '@tanstack/react-query';
import { router } from 'expo-router';
import { Button, Card, H1, Input, Paragraph, ScrollView, SizableText, Spinner, XStack, YStack } from '@blinkdotnew/mobile-ui';
import Animated, { FadeIn, FadeInDown } from 'react-native-reanimated';
import { Screen } from '@/components/Screen';
import { FindmeLogo } from '@/components/FindmeLogo';
import { blink } from '@/lib/blink';
import { COLORS, getErrorMessage, hapticLight, profilesTable, roomsTable } from '@/lib/findme';

const AnimatedView = Animated.View;

type Mode = 'login' | 'signup';
type AuthUser = Awaited<ReturnType<typeof blink.auth.me>> | null;

export default function HomeScreen() {
  const [user, setUser] = useState<AuthUser>(null);
  const [authLoading, setAuthLoading] = useState(true);
  const [mode, setMode] = useState<Mode>('login');
  const [username, setUsername] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [confirmation, setConfirmation] = useState('');
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState('');
  const [messageTone, setMessageTone] = useState<'error' | 'success'>('error');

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

  const recentRoomsQuery = useQuery({
    queryKey: ['recent-rooms', user?.id],
    enabled: Boolean(user),
    queryFn: async () => roomsTable.list({ where: { hostId: user!.id }, orderBy: { createdAt: 'desc' }, limit: 3 }),
  });

  const displayName = useMemo(
    () => profileQuery.data?.username ?? user?.displayName ?? user?.email?.split('@')[0] ?? 'joueur',
    [profileQuery.data?.username, user?.displayName, user?.email],
  );

  async function submitAuth() {
    setMessage('');
    const normalizedEmail = email.trim().toLowerCase();
    const normalizedUsername = username.trim();
    if (!normalizedEmail || !normalizedEmail.includes('@')) {
      setMessage('Entre une adresse e-mail valide.');
      return;
    }
    if (password.length < 8) {
      setMessage('Le mot de passe doit contenir au moins 8 caractères.');
      return;
    }
    if (mode === 'signup' && !normalizedUsername) {
      setMessage('Choisis un pseudonyme pour jouer.');
      return;
    }
    if (mode === 'signup' && password !== confirmation) {
      setMessage('Les deux mots de passe ne correspondent pas.');
      return;
    }

    setBusy(true);
    try {
      if (mode === 'signup') {
        await blink.auth.signUp({
          email: normalizedEmail,
          password,
          metadata: { displayName: normalizedUsername },
        });
        const signedUser = await blink.auth.me();
        if (!signedUser) throw new Error('Compte créé. Vérifie ton e-mail avant de te connecter.');
        await profilesTable.create({
          id: signedUser.id,
          userId: signedUser.id,
          username: normalizedUsername,
          avatarUrl: null,
          gamesPlayed: 0,
          wins: 0,
        });
        setMessageTone('success');
        setMessage('Compte créé. Bienvenue dans FINDME.');
      } else {
        await blink.auth.signInWithEmail(normalizedEmail, password);
      }
      await hapticLight();
    } catch (error) {
      setMessageTone('error');
      setMessage(getErrorMessage(error, 'Impossible de terminer la connexion.'));
    } finally {
      setBusy(false);
    }
  }

  async function resetPassword() {
    if (!email.trim()) {
      setMessage('Entre ton e-mail pour recevoir le lien de réinitialisation.');
      return;
    }
    setBusy(true);
    try {
      await blink.auth.sendPasswordResetEmail(email.trim().toLowerCase());
      setMessageTone('success');
      setMessage('Si ce compte existe, un lien de réinitialisation a été envoyé.');
    } catch (error) {
      setMessageTone('error');
      setMessage(getErrorMessage(error, 'Impossible d’envoyer le lien.'));
    } finally {
      setBusy(false);
    }
  }

  async function signOut() {
    await blink.auth.signOut();
    setMessage('');
  }

  if (authLoading) {
    return (
      <Screen backgroundColor={COLORS.background} justifyContent="center" alignItems="center">
        <AnimatedView entering={FadeIn.duration(500)}>
          <YStack alignItems="center" gap="$4">
            <FindmeLogo showTagline />
            <Spinner color={COLORS.orange} size="large" />
          </YStack>
        </AnimatedView>
      </Screen>
    );
  }

  if (!user) {
    return (
      <Screen backgroundColor={COLORS.background}>
        <KeyboardAvoidingView behavior={Platform.OS === 'ios' ? 'padding' : undefined} style={{ flex: 1 }}>
          <ScrollView flex={1} keyboardShouldPersistTaps="handled">
            <YStack padding="$5" gap="$6" minHeight="100%">
              <AnimatedView entering={FadeInDown.duration(450)}>
                <YStack gap="$6" paddingTop="$5">
                  <FindmeLogo showTagline />
                  <YStack gap="$2">
                    <SizableText color={COLORS.orange} size="$3" fontWeight="700" letterSpacing={1.2}>
                      CACHE-TOI. ILS ARRIVENT.
                    </SizableText>
                    <H1 color={COLORS.white} fontWeight="800" size="$10">
                      Le jeu commence quand tu disparais.
                    </H1>
                    <Paragraph color={COLORS.muted} size="$4">
                      Crée un salon, invite tes amis et suis les indices de proximité sans jamais révéler une position exacte.
                    </Paragraph>
                  </YStack>
                </YStack>
              </AnimatedView>

              <Card backgroundColor={COLORS.surface} borderColor={COLORS.line} bordered>
                <Card.Header padded>
                  <YStack gap="$4">
                    <XStack backgroundColor={COLORS.background} borderRadius="$4" padding="$1" gap="$1">
                      <Button flex={1} size="$4" chromeless={!false} backgroundColor={mode === 'login' ? COLORS.orange : 'transparent'} onPress={() => { setMode('login'); setMessage(''); }}>
                        Connexion
                      </Button>
                      <Button flex={1} size="$4" chromeless={!false} backgroundColor={mode === 'signup' ? COLORS.orange : 'transparent'} onPress={() => { setMode('signup'); setMessage(''); }}>
                        Inscription
                      </Button>
                    </XStack>
                    {mode === 'signup' ? <Input value={username} onChangeText={setUsername} placeholder="Pseudonyme" autoCapitalize="none" /> : null}
                    <Input value={email} onChangeText={setEmail} placeholder="Adresse e-mail" keyboardType="email-address" autoCapitalize="none" />
                    <Input value={password} onChangeText={setPassword} placeholder="Mot de passe" secureTextEntry autoCapitalize="none" />
                    {mode === 'signup' ? <Input value={confirmation} onChangeText={setConfirmation} placeholder="Confirmer le mot de passe" secureTextEntry autoCapitalize="none" /> : null}
                    {message ? <SizableText color={messageTone === 'error' ? COLORS.red : COLORS.green} size="$3">{message}</SizableText> : null}
                    <Button theme="active" backgroundColor={COLORS.orange} color={COLORS.white} size="$5" disabled={busy} onPress={submitAuth}>
                      {busy ? 'Patiente…' : mode === 'login' ? 'Entrer dans la partie' : 'Créer mon compte'}
                    </Button>
                    {mode === 'login' ? (
                      <Button chromeless color={COLORS.muted} onPress={resetPassword} disabled={busy}>
                        Mot de passe oublié ?
                      </Button>
                    ) : null}
                  </YStack>
                </Card.Header>
              </Card>
            </YStack>
          </ScrollView>
        </KeyboardAvoidingView>
      </Screen>
    );
  }

  return (
    <Screen backgroundColor={COLORS.background}>
      <ScrollView flex={1}>
        <YStack padding="$5" gap="$5">
          <AnimatedView entering={FadeInDown.duration(400)}>
            <XStack justifyContent="space-between" alignItems="center">
              <FindmeLogo compact />
              <Button chromeless color={COLORS.muted} onPress={signOut}>Déconnexion</Button>
            </XStack>
          </AnimatedView>

          <AnimatedView entering={FadeInDown.delay(80).duration(400)}>
            <YStack gap="$1">
              <SizableText color={COLORS.muted} size="$3">Prêt à disparaître ?</SizableText>
              <H1 color={COLORS.white} size="$9" fontWeight="800">Salut {displayName}.</H1>
            </YStack>
          </AnimatedView>

          <AnimatedView entering={FadeInDown.delay(140).duration(400)}>
            <Card backgroundColor={COLORS.orange} borderRadius="$5">
              <Card.Header padded>
                <YStack gap="$2">
                  <SizableText color={COLORS.background} size="$3" fontWeight="800" letterSpacing={1}>NOUVELLE PARTIE</SizableText>
                  <H1 color={COLORS.background} size="$8" fontWeight="800">À toi de lancer la chasse.</H1>
                  <Paragraph color={COLORS.background} opacity={0.8}>Un salon privé, un code simple, et des indices qui chauffent.</Paragraph>
                </YStack>
              </Card.Header>
              <Card.Footer padded>
                <Button width="100%" backgroundColor={COLORS.background} color={COLORS.white} size="$5" onPress={() => router.push('/create')}>
                  Créer une partie
                </Button>
              </Card.Footer>
            </Card>
          </AnimatedView>

          <AnimatedView entering={FadeInDown.delay(200).duration(400)}>
            <Card backgroundColor={COLORS.surface} borderColor={COLORS.line} bordered>
              <Card.Header padded>
                <YStack gap="$2">
                  <SizableText color={COLORS.orangeSoft} size="$3" fontWeight="700">REJOINDRE TES AMIS</SizableText>
                  <H1 color={COLORS.white} size="$7" fontWeight="800">Tu as reçu un code ?</H1>
                  <Paragraph color={COLORS.muted}>Entre le code du salon et rejoins la partie en quelques secondes.</Paragraph>
                </YStack>
              </Card.Header>
              <Card.Footer padded>
                <Button width="100%" backgroundColor={COLORS.surfaceRaised} color={COLORS.white} size="$5" onPress={() => router.push('/join')}>
                  Rejoindre une partie
                </Button>
              </Card.Footer>
            </Card>
          </AnimatedView>

          <YStack gap="$3">
            <XStack justifyContent="space-between" alignItems="center">
              <SizableText color={COLORS.white} size="$5" fontWeight="700">Tes salons récents</SizableText>
              <SizableText color={COLORS.muted} size="$2">Classique</SizableText>
            </XStack>
            {recentRoomsQuery.isLoading ? <Spinner color={COLORS.orange} /> : null}
            {!recentRoomsQuery.isLoading && !recentRoomsQuery.data?.length ? (
              <Card backgroundColor={COLORS.surface} borderColor={COLORS.line} bordered>
                <YStack padding="$4">
                  <SizableText color={COLORS.muted} size="$3">Ton premier salon apparaîtra ici après ta partie.</SizableText>
                </YStack>
              </Card>
            ) : null}
            {recentRoomsQuery.data?.map((room) => (
              <Button key={room.id} justifyContent="space-between" backgroundColor={COLORS.surface} borderColor={COLORS.line} bordered onPress={() => router.push({ pathname: '/lobby/[id]', params: { id: room.id } })}>
                <XStack flex={1} justifyContent="space-between">
                  <SizableText color={COLORS.white} fontWeight="700">{room.name}</SizableText>
                  <SizableText color={COLORS.orangeSoft}>{room.code}</SizableText>
                </XStack>
              </Button>
            ))}
          </YStack>

          <Card backgroundColor={COLORS.surface} borderColor={COLORS.line} bordered>
            <YStack padding="$4">
              <XStack justifyContent="space-between" alignItems="center">
                <YStack gap="$1">
                  <SizableText color={COLORS.muted} size="$2">TON PROFIL</SizableText>
                  <SizableText color={COLORS.white} size="$5" fontWeight="700">{displayName}</SizableText>
                </YStack>
                <YStack alignItems="flex-end" gap="$1">
                  <SizableText color={COLORS.orange} size="$6" fontWeight="800">{Number(profileQuery.data?.wins ?? 0)}</SizableText>
                  <SizableText color={COLORS.muted} size="$2">victoires</SizableText>
                </YStack>
              </XStack>
            </YStack>
          </Card>
        </YStack>
      </ScrollView>
    </Screen>
  );
}
