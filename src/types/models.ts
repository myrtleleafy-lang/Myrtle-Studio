export type Visibility = 'public' | 'private';

export type LifeCategory =
  | 'Health'
  | 'Craft'
  | 'Travel'
  | 'Learning'
  | 'Career'
  | 'Personal';

export const LIFE_CATEGORIES: LifeCategory[] = [
  'Health',
  'Craft',
  'Travel',
  'Learning',
  'Career',
  'Personal',
];

export type MilestoneType = 'milestone' | 'bucket_item';
export type MilestoneStatus = 'planned' | 'in_progress' | 'achieved';
export type PriorityLevel = 'low' | 'medium' | 'high';

export type HabitFrequency = 'daily' | 'weekdays' | 'weekly';

export type DiaryMood =
  | 'Reflective'
  | 'Grateful'
  | 'Joyful'
  | 'Focused'
  | 'Nostalgic'
  | 'Calm';

export const DIARY_MOODS: DiaryMood[] = [
  'Reflective',
  'Grateful',
  'Joyful',
  'Focused',
  'Nostalgic',
  'Calm',
];

export type RelationshipType =
  | 'Friend'
  | 'Mentor'
  | 'Family'
  | 'Colleague'
  | 'Travel Companion'
  | 'Acquaintance';

export const RELATIONSHIP_TYPES: RelationshipType[] = [
  'Friend',
  'Mentor',
  'Family',
  'Colleague',
  'Travel Companion',
  'Acquaintance',
];

export type CreativeKind = 'gif' | 'artwork' | 'moodboard' | 'sketch' | 'note';
export type AspectRatioType = 'square' | 'landscape' | 'portrait';

export type OccasionType =
  | 'Birthday'
  | 'Anniversary'
  | 'Graduation'
  | 'Thank You'
  | 'Celebration'
  | 'Holiday'
  | 'Custom';

export const OCCASION_TYPES: OccasionType[] = [
  'Birthday',
  'Anniversary',
  'Graduation',
  'Thank You',
  'Celebration',
  'Holiday',
  'Custom',
];

export type CardAnimationStyle = 'envelope' | 'confetti' | 'kinetic' | 'minimal';
export type CardAccentTone = 'cobalt' | 'rose' | 'sage' | 'amber' | 'ink';

export interface SiteProfile {
  id: string;
  displayName: string;
  tagline: string;
  bio: string;
  location?: string;
  heroImageUrl?: string;
  ownerUid: string;
  updatedAt?: unknown;
}

export interface Milestone {
  id: string;
  title: string;
  description?: string;
  category: LifeCategory;
  type: MilestoneType;
  status: MilestoneStatus;
  progress: number;
  priority?: PriorityLevel;
  targetDate?: string;
  achievedDate?: string;
  reflection?: string;
  imageUrl?: string;
  visibility: Visibility;
  ownerUid: string;
  createdAt?: unknown;
  updatedAt?: unknown;
}

export interface Habit {
  id: string;
  title: string;
  category: LifeCategory;
  targetFrequency: HabitFrequency;
  currentStreak: number;
  bestStreak: number;
  visibility: Visibility;
  ownerUid: string;
  createdAt?: unknown;
  updatedAt?: unknown;
}

export interface HabitLog {
  id: string;
  habitId: string;
  date: string;
  completed: boolean;
  note?: string;
  visibility: Visibility;
  ownerUid: string;
  createdAt?: unknown;
  updatedAt?: unknown;
}

export interface DiaryEntry {
  id: string;
  title: string;
  content: string;
  mood: DiaryMood;
  entryDate: string;
  tags?: string[];
  taggedPersonIds?: string[];
  visibility: Visibility;
  ownerUid: string;
  createdAt?: unknown;
  updatedAt?: unknown;
}

export interface PersonProfile {
  id: string;
  name: string;
  relationship: RelationshipType;
  avatarUrl?: string;
  metWhere?: string;
  metWhen?: string;
  birthday?: string;
  interests?: string[];
  sharedMoments?: string[];
  specialNote?: string;
  visibility: Visibility;
  ownerUid: string;
  createdAt?: unknown;
  updatedAt?: unknown;
}

export interface PersonPhoto {
  id: string;
  url: string;
  caption?: string;
  takenDate?: string;
  visibility: Visibility;
  ownerUid: string;
  createdAt?: unknown;
}

export interface CreativeItem {
  id: string;
  title: string;
  kind: CreativeKind;
  mediaUrl?: string;
  notes?: string;
  boardName?: string;
  aspectRatio: AspectRatioType;
  visibility: Visibility;
  ownerUid: string;
  createdAt?: unknown;
  updatedAt?: unknown;
}

export interface OccasionCard {
  id: string;
  title: string;
  occasion: OccasionType;
  recipientName: string;
  senderName: string;
  message: string;
  gifUrl?: string;
  animationStyle: CardAnimationStyle;
  accentTone: CardAccentTone;
  visibility: Visibility;
  ownerUid: string;
  createdAt?: unknown;
  updatedAt?: unknown;
}

export type SocialPlatform =
  | 'YouTube'
  | 'Instagram'
  | 'Facebook'
  | 'WhatsApp'
  | 'LinkedIn'
  | 'GitHub'
  | 'X'
  | 'Website';

export const SOCIAL_PLATFORMS: SocialPlatform[] = [
  'YouTube',
  'Instagram',
  'Facebook',
  'WhatsApp',
  'LinkedIn',
  'GitHub',
  'X',
  'Website',
];

export type LearningStatus = 'queued' | 'learning' | 'mastered';

export interface SocialConnection {
  id: string;
  platform: SocialPlatform;
  handle: string;
  profileUrl?: string;
  purpose?: string;
  dailyBudgetMinutes: number;
  visibility: Visibility;
  ownerUid: string;
  createdAt?: unknown;
  updatedAt?: unknown;
}

export interface LearningTopic {
  id: string;
  title: string;
  sourcePlatform: SocialPlatform;
  connectionId?: string;
  sourceUrl?: string;
  category: LifeCategory;
  notes?: string;
  status: LearningStatus;
  progress: number;
  reminderEnabled: boolean;
  reminderMinutes: number;
  reminderTime?: string;
  dailyScreenLimitMinutes: number;
  loggedMinutesToday: number;
  totalMinutesSpent: number;
  lastStudiedDate?: string;
  visibility: Visibility;
  ownerUid: string;
  createdAt?: unknown;
  updatedAt?: unknown;
}

export type PrimarySection =
  | 'dashboard'
  | 'milestones'
  | 'diaries'
  | 'creative'
  | 'cards'
  | 'connections';

export type MilestoneSubPage = 'progress' | 'bucket-list' | 'habits';
export type DiarySubPage = 'journal' | 'people';
export type CreativeSubPage = 'gallery' | 'moodboards' | 'sketchpad';
export type ThemeMode = 'light' | 'dark';

export const BLUEPRINT_LIMITS = {
  PROFILE_NAME: 80,
  PROFILE_TAGLINE: 180,
  PROFILE_BIO: 1200,
  MILESTONE_TITLE: 120,
  MILESTONE_DESC: 1200,
  MILESTONE_REFLECTION: 1000,
  HABIT_TITLE: 100,
  DIARY_TITLE: 160,
  DIARY_CONTENT: 15000,
  PERSON_NAME: 100,
  PERSON_MET_WHERE: 160,
  PERSON_SPECIAL_NOTE: 10000,
  PHOTO_CAPTION: 300,
  CREATIVE_TITLE: 140,
  CREATIVE_NOTES: 3000,
  CARD_TITLE: 140,
  CARD_MESSAGE: 3000,
  CONNECTION_HANDLE: 100,
  CONNECTION_URL: 500,
  CONNECTION_PURPOSE: 300,
  TOPIC_TITLE: 160,
  TOPIC_NOTES: 2000,
  MEDIA_URL_MAX: 480000,
};
