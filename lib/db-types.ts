// Auto-generated from your database schema — do not edit by hand.
// Regenerates automatically whenever a table is created or altered.

export type GameLocationsRow = {
  id: string
  userId: string
  roomId: string
  latitudeApprox: number | string
  longitudeApprox: number | string
  proximityBand: string
  updatedAt: string
}

export type GameResultsRow = {
  id: string
  userId: string
  roomId: string
  result: string
  durationSeconds: number | string
  createdAt: string
}

export type ProfilesRow = {
  id: string
  userId: string
  username: string
  avatarUrl: string | null
  gamesPlayed: number | string
  wins: number | string
  createdAt: string
}

export type RoomPlayersRow = {
  id: string
  userId: string
  roomId: string
  username: string
  role: string
  playerStatus: string
  joinedAt: string
}

export type RoomsRow = {
  id: string
  userId: string
  code: string
  name: string
  hostId: string
  status: string
  gameMode: string
  maxPlayers: number | string
  durationMinutes: number | string
  radiusMeters: number | string
  hiddenCount: number | string
  createdAt: string
  startedAt: string | null
  finishedAt: string | null
}
