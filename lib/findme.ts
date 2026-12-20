import { Platform } from 'react-native';
import * as Haptics from 'expo-haptics';
import { blink } from '@/lib/blink';
import type {
  GameLocationsRow,
  GameResultsRow,
  ProfilesRow,
  RoomPlayersRow,
  RoomsRow,
} from '@/lib/db-types';

export const COLORS = {
  orange: '#FF6A00',
  orangeSoft: '#FF8A32',
  background: '#101010',
  surface: '#191919',
  surfaceRaised: '#242424',
  white: '#FFFFFF',
  muted: '#A0A0A0',
  green: '#22C55E',
  red: '#EF4444',
  line: '#2D2D2D',
};

export const roomsTable = blink.db.table<RoomsRow>('rooms');
export const roomPlayersTable = blink.db.table<RoomPlayersRow>('room_players');
export const profilesTable = blink.db.table<ProfilesRow>('profiles');
export const gameLocationsTable = blink.db.table<GameLocationsRow>('game_locations');
export const gameResultsTable = blink.db.table<GameResultsRow>('game_results');

export async function ensureProfileForUser(user: { id: string; displayName?: string | null; email?: string | null }) {
  const rows = await profilesTable.list({ where: { userId: user.id }, limit: 1 });
  if (rows[0]) return rows[0];

  const rawName = user.displayName?.trim() || user.email?.split('@')[0]?.trim() || `joueur_${user.id.slice(-4)}`;
  const baseName = rawName.slice(0, 24) || `joueur_${user.id.slice(-4)}`;
  try {
    return await profilesTable.create({
      id: user.id,
      userId: user.id,
      username: baseName,
      avatarUrl: null,
      gamesPlayed: 0,
      wins: 0,
    });
  } catch {
    return profilesTable.create({
      id: user.id,
      userId: user.id,
      username: `${baseName.slice(0, 18)}_${user.id.slice(-4)}`,
      avatarUrl: null,
      gamesPlayed: 0,
      wins: 0,
    });
  }
}

export function getErrorMessage(error: unknown, fallback = 'Une erreur est survenue.') {
  if (error instanceof Error && error.message) return error.message;
  if (typeof error === 'object' && error !== null && 'message' in error) {
    const message = (error as { message?: unknown }).message;
    if (typeof message === 'string' && message) return message;
  }
  return fallback;
}

export function makeRoomCode() {
  const alphabet = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
  return Array.from({ length: 6 }, () => alphabet[Math.floor(Math.random() * alphabet.length)]).join('');
}

export function formatCount(value: number | string | undefined) {
  return Number(value ?? 0).toLocaleString('fr-FR');
}

export function formatDuration(seconds: number | string | undefined) {
  const total = Math.max(0, Number(seconds ?? 0));
  const minutes = Math.floor(total / 60).toString().padStart(2, '0');
  const remaining = Math.floor(total % 60).toString().padStart(2, '0');
  return `${minutes}:${remaining}`;
}

export function distanceInMeters(
  first: { latitude: number; longitude: number },
  second: { latitude: number; longitude: number },
) {
  const earthRadius = 6371000;
  const latitudeDelta = ((second.latitude - first.latitude) * Math.PI) / 180;
  const longitudeDelta = ((second.longitude - first.longitude) * Math.PI) / 180;
  const latitudeOne = (first.latitude * Math.PI) / 180;
  const latitudeTwo = (second.latitude * Math.PI) / 180;
  const haversine =
    Math.sin(latitudeDelta / 2) ** 2 +
    Math.sin(longitudeDelta / 2) ** 2 * Math.cos(latitudeOne) * Math.cos(latitudeTwo);
  return 2 * earthRadius * Math.atan2(Math.sqrt(haversine), Math.sqrt(1 - haversine));
}

export function approximateCoordinate(value: number) {
  return Math.round(value * 1000) / 1000;
}

export function proximityForDistance(distance: number, radius: number) {
  const safeRadius = Math.max(100, radius);
  if (distance <= safeRadius * 0.12) return 'very_near' as const;
  if (distance <= safeRadius * 0.3) return 'near' as const;
  if (distance <= safeRadius * 0.6) return 'closer' as const;
  if (distance <= safeRadius * 1.2) return 'far' as const;
  return 'very_far' as const;
}

export const proximityCopy: Record<string, { label: string; detail: string; color: string }> = {
  unknown: { label: 'Localisation en attente', detail: 'Active ton GPS pour recevoir un indice.', color: COLORS.muted },
  very_far: { label: 'Très loin', detail: 'Le joueur caché est encore loin de ta zone.', color: COLORS.red },
  far: { label: 'Loin', detail: 'Tu es sur la bonne piste, continue d’avancer.', color: COLORS.orangeSoft },
  closer: { label: 'Tu te rapproches', detail: 'Le signal devient plus chaud.', color: COLORS.orange },
  near: { label: 'Proche', detail: 'Regarde bien autour de toi.', color: COLORS.orange },
  very_near: { label: 'Très proche', detail: 'Le joueur caché est tout près.', color: COLORS.green },
};

export async function hapticLight() {
  if (Platform.OS !== 'web') await Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
}

export async function hapticSuccess() {
  if (Platform.OS !== 'web') await Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
}
