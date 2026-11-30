import type { DiaryMood, LifeCategory, SocialPlatform } from '../types/models';

export const CATEGORY_ACCENTS: Record<
  LifeCategory,
  {
    hex: string;
    text: string;
    bar: string;
    softBg: string;
    border: string;
  }
> = {
  Health: {
    hex: '#0F766E',
    text: 'text-[#0F766E] dark:text-[#34D399]',
    bar: 'bg-[#0F766E] dark:bg-[#10B981]',
    softBg: 'bg-[#0F766E]/8 dark:bg-[#10B981]/12',
    border: 'border-[#0F766E]/25 dark:border-[#10B981]/30',
  },
  Craft: {
    hex: '#B45309',
    text: 'text-[#B45309] dark:text-[#FBBF24]',
    bar: 'bg-[#B45309] dark:bg-[#F59E0B]',
    softBg: 'bg-[#B45309]/8 dark:bg-[#F59E0B]/12',
    border: 'border-[#B45309]/25 dark:border-[#F59E0B]/30',
  },
  Travel: {
    hex: '#0369A1',
    text: 'text-[#0369A1] dark:text-[#38BDF8]',
    bar: 'bg-[#0369A1] dark:bg-[#0EA5E9]',
    softBg: 'bg-[#0369A1]/8 dark:bg-[#0EA5E9]/12',
    border: 'border-[#0369A1]/25 dark:border-[#0EA5E9]/30',
  },
  Learning: {
    hex: '#4338CA',
    text: 'text-[#4338CA] dark:text-[#A5B4FC]',
    bar: 'bg-[#4338CA] dark:bg-[#6366F1]',
    softBg: 'bg-[#4338CA]/8 dark:bg-[#6366F1]/12',
    border: 'border-[#4338CA]/25 dark:border-[#6366F1]/30',
  },
  Career: {
    hex: '#1D4ED8',
    text: 'text-[#1D4ED8] dark:text-[#60A5FA]',
    bar: 'bg-[#1D4ED8] dark:bg-[#3B82F6]',
    softBg: 'bg-[#1D4ED8]/8 dark:bg-[#3B82F6]/12',
    border: 'border-[#1D4ED8]/25 dark:border-[#3B82F6]/30',
  },
  Personal: {
    hex: '#9F1239',
    text: 'text-[#9F1239] dark:text-[#FB7185]',
    bar: 'bg-[#9F1239] dark:bg-[#F43F5E]',
    softBg: 'bg-[#9F1239]/8 dark:bg-[#F43F5E]/12',
    border: 'border-[#9F1239]/25 dark:border-[#F43F5E]/30',
  },
};

export const MOOD_ACCENTS: Record<DiaryMood, { text: string; bg: string }> = {
  Reflective: {
    text: 'text-[#4338CA] dark:text-[#A5B4FC]',
    bg: 'bg-[#4338CA]/6 dark:bg-[#6366F1]/15',
  },
  Grateful: {
    text: 'text-[#0F766E] dark:text-[#34D399]',
    bg: 'bg-[#0F766E]/6 dark:bg-[#10B981]/15',
  },
  Joyful: {
    text: 'text-[#B45309] dark:text-[#FBBF24]',
    bg: 'bg-[#B45309]/6 dark:bg-[#F59E0B]/15',
  },
  Focused: {
    text: 'text-[#1D4ED8] dark:text-[#60A5FA]',
    bg: 'bg-[#1D4ED8]/6 dark:bg-[#3B82F6]/15',
  },
  Nostalgic: {
    text: 'text-[#9F1239] dark:text-[#FB7185]',
    bg: 'bg-[#9F1239]/6 dark:bg-[#F43F5E]/15',
  },
  Calm: {
    text: 'text-[#0369A1] dark:text-[#38BDF8]',
    bg: 'bg-[#0369A1]/6 dark:bg-[#0EA5E9]/15',
  },
};

export const PLATFORM_ACCENTS: Record<
  SocialPlatform,
  {
    text: string;
    bar: string;
    hex: string;
  }
> = {
  YouTube: {
    text: 'text-[#B91C1C] dark:text-[#F87171]',
    bar: 'bg-[#DC2626]',
    hex: '#DC2626',
  },
  Instagram: {
    text: 'text-[#BE185D] dark:text-[#F472B6]',
    bar: 'bg-[#DB2777]',
    hex: '#DB2777',
  },
  Facebook: {
    text: 'text-[#1D4ED8] dark:text-[#60A5FA]',
    bar: 'bg-[#2563EB]',
    hex: '#2563EB',
  },
  WhatsApp: {
    text: 'text-[#047857] dark:text-[#34D399]',
    bar: 'bg-[#059669]',
    hex: '#059669',
  },
  LinkedIn: {
    text: 'text-[#0369A1] dark:text-[#38BDF8]',
    bar: 'bg-[#0284C7]',
    hex: '#0284C7',
  },
  GitHub: {
    text: 'text-[#111318] dark:text-[#E2E8F0]',
    bar: 'bg-[#475569]',
    hex: '#475569',
  },
  X: {
    text: 'text-[#111318] dark:text-[#CBD5E1]',
    bar: 'bg-[#334155]',
    hex: '#334155',
  },
  Website: {
    text: 'text-[#B45309] dark:text-[#FBBF24]',
    bar: 'bg-[#D97706]',
    hex: '#D97706',
  },
};
