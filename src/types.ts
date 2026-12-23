export const CLUB_NAME = 'Kamikaze FC';
export const CLUB_CODE = 'KKFC 2026';
export const CLUB_LOGO_PATH = '/assets/aistudio/Gemini_Generated_Image_u5vxmiu5vxmiu5vx_ea7f630d.png';
export const STADIUM_HERO_PATH = '/src/assets/images/kkfc_stadium_hero_1797694749962.jpg';

export type PositionGroup = 'GK' | 'DEF' | 'MID' | 'FWD';
export type UserRole = 'manager' | 'player';
export type ApprovalStatus = 'approved' | 'pending' | 'rejected';
export type RsvpStatus = 'going' | 'maybe' | 'out';
export type ChatTag = 'Problem' | 'Plan' | 'Fitness' | 'General';
export type TrainingCategory = 'Tactics' | 'Fitness' | 'Finishing' | 'Defense' | 'Goalkeeping';
export type NavTab =
  | 'overview'
  | 'matches'
  | 'group-chat'
  | 'direct-chat'
  | 'tactics'
  | 'training'
  | 'player-stats'
  | 'fines'
  | 'squad'
  | 'rules'
  | 'chat';

export interface MemberProfile {
  id: string;
  email: string;
  role: UserRole;
  status: ApprovalStatus;
  name: string;
  age: number;
  jerseyNumber: number;
  position: string;
  positionGroup: PositionGroup;
  phone?: string;
  photoDataUrl?: string;
  joinedAt: string;
  rulesAcknowledged?: boolean;
}

export interface ClubRule {
  id: string;
  number: string;
  title: string;
  description: string;
  updatedAt: string;
}

export interface PitchSlot {
  id: string;
  label: string;
  group: PositionGroup;
  x: number; // percentage 0-100 across pitch width
  y: number; // percentage 0-100 down pitch height (top = attack, bottom = GK)
  playerId: string | null;
}

export type FormationKey = '2-2-1' | '1-3-1' | '4-3-3' | '4-4-2' | '4-2-3-1' | '3-5-2';

export interface FormationState {
  activeFormation: FormationKey;
  slots: PitchSlot[];
  tacticalNotes: string;
  updatedAt: string;
}

export interface TrainingVideo {
  id: string;
  title: string;
  url: string;
  category: TrainingCategory;
  duration: string;
  coachNote: string;
  addedAt: string;
}

export interface MatchRsvp {
  status: RsvpStatus;
  note?: string;
  updatedAt: string;
}

export interface MatchCallUp {
  id: string;
  opponent: string;
  dateTime: string; // ISO string
  venue: string;
  competition: string;
  kitColor: string;
  callUpNote: string;
  rsvps: Record<string, MatchRsvp>; // memberId -> RSVP
  createdAt: string;
}

export interface ChatMessage {
  id: string;
  playerId: string; // conversation owner (player id)
  senderId: string;
  senderRole: UserRole;
  tag: ChatTag;
  text: string;
  createdAt: string;
  readByManager: boolean;
  readByPlayer: boolean;
}

export interface GroupChatMessage {
  id: string;
  senderId: string;
  senderName: string;
  senderRole: UserRole;
  senderJersey: number;
  senderPhoto?: string;
  tag: ChatTag;
  text: string;
  createdAt: string;
}

export interface DirectMessage {
  id: string;
  threadId: string;
  senderId: string;
  recipientId: string;
  senderName: string;
  senderRole: UserRole;
  senderJersey: number;
  text: string;
  createdAt: string;
  readByRecipient: boolean;
}

export type AppNotificationType =
  | 'group-chat'
  | 'direct-chat'
  | 'manager-chat'
  | 'match'
  | 'news'
  | 'rule'
  | 'pending-player';

export interface AppNotification {
  id: string;
  type: AppNotificationType;
  title: string;
  body: string;
  tab: NavTab;
  targetId?: string | null;
  createdAt: string;
  read: boolean;
}

export interface ClubNewsItem {
  id: string;
  title: string;
  summary: string;
  imageUrl: string;
  createdAt: string;
}

export interface PlayerStatRecord {
  playerId: string;
  goals: number;
  assists: number;
  motm: number;
  rating: number;
  imageUrl?: string;
  updatedAt: string;
}

export type TrainingAttendanceStatus = 'in' | 'out';

export interface TrainingRsvp {
  userId: string;
  status: TrainingAttendanceStatus;
  updatedAt: string;
}

export interface TrainingSession {
  id: string;
  dateTime: string;
  venue: string;
  focus: string;
  rsvps: Record<string, TrainingRsvp>;
  createdAt: string;
}

export type FineStatus = 'pending' | 'paid';

export interface FineRecord {
  id: string;
  playerId: string;
  playerName: string;
  amount: number;
  reason: string;
  status: FineStatus;
  createdAt: string;
}

export interface ClubState {
  members: MemberProfile[];
  rules: ClubRule[];
  formation: FormationState;
  trainingVideos: TrainingVideo[];
  matches: MatchCallUp[];
  messages: ChatMessage[];
}
