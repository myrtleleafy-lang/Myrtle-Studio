import React, { useMemo, useState } from 'react';
import {
  ArrowRight,
  Bell,
  Check,
  Clock,
  Database,
  Edit3,
  LogOut,
  Search,
  X,
} from 'lucide-react';
import { useLife } from '../context/LifeContext';
import { formatDisplayDate, getTodayIsoDate } from '../lib/media';
import { CATEGORY_ACCENTS, PLATFORM_ACCENTS } from '../lib/theme';
import type {
  DiarySubPage,
  MilestoneSubPage,
  PrimarySection,
} from '../types/models';
import { ImageWithFallback } from './ImageWithFallback';
import { ThemeToggle } from './ThemeToggle';

interface DashboardViewProps {
  onNavigateSection: (section: PrimarySection) => void;
  onNavigateMilestonePage: (page: MilestoneSubPage) => void;
  onNavigateDiaryPage: (page: DiarySubPage, personId?: string) => void;
  onPreviewCard: (cardId: string) => void;
  onOpenCommandPalette: () => void;
}

export const DashboardView: React.FC<DashboardViewProps> = ({
  onNavigateSection,
  onNavigateMilestonePage,
  onNavigateDiaryPage,
  onPreviewCard,
  onOpenCommandPalette,
}) => {
  const {
    isOwner,
    isPreviewData,
    profile,
    milestones,
    habits,
    habitLogs,
    diaries,
    people,
    creativeItems,
    occasionCards,
    socialConnections,
    learningTopics,
    logoutOwner,
    importStarterToCloud,
    updateSiteProfile,
    toggleHabitLog,
  } = useLife();

  const [editingProfile, setEditingProfile] = useState(false);
  const [nameInput, setNameInput] = useState(profile.displayName);
  const [taglineInput, setTaglineInput] = useState(profile.tagline);
  const [bioInput, setBioInput] = useState(profile.bio);
  const [locationInput, setLocationInput] = useState(profile.location || '');
  const [seeding, setSeeding] = useState(false);

  const todayIso = getTodayIsoDate();

  const todayDoneHabitIds = useMemo(() => {
    const set = new Set<string>();
    habitLogs.forEach((l) => {
      if (l.date === todayIso && l.completed) set.add(l.habitId);
    });
    return set;
  }, [habitLogs, todayIso]);

  const achievedCount = milestones.filter((m) => m.status === 'achieved').length;
  const avgProgress =
    milestones.length > 0
      ? Math.round(
          milestones.reduce((acc, m) => acc + (m.progress || 0), 0) / milestones.length
        )
      : 0;
  const topStreak = habits.reduce((max, h) => Math.max(max, h.currentStreak), 0);
  const completedLogsCount = habitLogs.filter((l) => l.completed).length;

  const todayTopicScreentime = useMemo(
    () =>
      learningTopics.reduce(
        (sum, t) => sum + (t.lastStudiedDate === todayIso ? t.loggedMinutesToday : 0),
        0
      ),
    [learningTopics, todayIso]
  );

  const latestDiary = diaries[0];
  const featuredPerson = people[0];
  const featuredCard = occasionCards[0];
  const featuredCreative = creativeItems.slice(0, 3);

  const ringRadius = 24;
  const ringCircumference = 2 * Math.PI * ringRadius;
  const ringOffset = ringCircumference * (1 - avgProgress / 100);

  const handleOpenEditProfile = () => {
    setNameInput(profile.displayName);
    setTaglineInput(profile.tagline);
    setBioInput(profile.bio);
    setLocationInput(profile.location || '');
    setEditingProfile(true);
  };

  const handleSaveProfile = async (e: React.FormEvent) => {
    e.preventDefault();
    await updateSiteProfile({
      displayName: nameInput,
      tagline: taglineInput,
      bio: bioInput,
      location: locationInput,
    });
    setEditingProfile(false);
  };

  const handleImportStarter = async () => {
    setSeeding(true);
    try {
      await importStarterToCloud();
    } finally {
      setSeeding(false);
    }
  };

  return (
    <div className="max-w-7xl mx-auto px-6 py-10 space-y-14">
      {/* Owner Session Bar */}
      {isOwner ? (
        <div className="bg-[#13161F] dark:bg-[#171C28] text-[#F7F4ED] border border-[#262B38] dark:border-[#2A3248] rounded-2xl p-5 flex flex-wrap items-center justify-between gap-4">
          <div>
            <p className="text-xs font-mono text-[#93C5FD] mb-1">Owner Studio Unlocked</p>
            <p className="text-sm text-[#D6D1C7]">
              {isPreviewData
                ? 'Showing starter showcase examples. Save them to Cloud Firestore or create your first entry.'
                : 'Synced with Cloud Firestore. Both public and private entries are active.'}
            </p>
          </div>
          <div className="flex flex-wrap items-center gap-3">
            {isPreviewData ? (
              <button
                type="button"
                disabled={seeding}
                onClick={handleImportStarter}
                className="inline-flex items-center gap-2 px-4 py-2 text-xs font-medium bg-[#2563EB] text-white rounded-lg hover:bg-[#1D4ED8] transition-colors cursor-pointer disabled:opacity-60 whitespace-nowrap shrink-0"
              >
                <Database className="w-3.5 h-3.5" />
                {seeding ? 'Saving to Cloud...' : 'Save Starter Showcase to Cloud'}
              </button>
            ) : null}
            <button
              type="button"
              onClick={handleOpenEditProfile}
              className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-medium bg-[#222736] text-[#F7F4ED] rounded-lg hover:bg-[#2D3347] transition-colors cursor-pointer whitespace-nowrap shrink-0"
            >
              <Edit3 className="w-3.5 h-3.5" />
              Edit Intro
            </button>
            <button
              type="button"
              onClick={logoutOwner}
              className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-medium border border-[#343A4D] text-[#D6D1C7] rounded-lg hover:bg-[#1E2330] transition-colors cursor-pointer whitespace-nowrap shrink-0"
            >
              <LogOut className="w-3.5 h-3.5" />
              Sign Out
            </button>
          </div>
        </div>
      ) : null}

      {/* Hero Split */}
      <section className="grid grid-cols-1 lg:grid-cols-12 gap-10 items-stretch">
        <div className="lg:col-span-6 flex flex-col justify-between py-2">
          <div>
            <div className="flex flex-wrap items-center justify-between gap-3 mb-5">
              <div className="flex items-center gap-2 text-xs font-mono text-[#6B665C] dark:text-[#A39E93]">
                <span className="text-[#1D4ED8] dark:text-[#60A5FA] font-medium">
                  Personal Life Archive
                </span>
                {profile.location ? (
                  <>
                    <span aria-hidden="true">·</span>
                    <span>{profile.location}</span>
                  </>
                ) : null}
              </div>

              <div className="flex items-center gap-2">
                <ThemeToggle />
                <button
                  type="button"
                  onClick={onOpenCommandPalette}
                  className="inline-flex items-center gap-2 px-3 py-2 text-xs font-medium bg-[#FFFDF9] dark:bg-[#13161F] border border-[#E3DDD2] dark:border-[#262C3D] text-[#4C473E] dark:text-[#D6D1C7] rounded-lg hover:border-[#111318] dark:hover:border-[#60A5FA] hover:text-[#111318] dark:hover:text-white transition-colors cursor-pointer whitespace-nowrap shrink-0"
                >
                  <Search className="w-3.5 h-3.5" />
                  <span>Quick Search</span>
                  <span className="font-mono text-[10px] text-[#7D776C] dark:text-[#8E887B]">
                    ⌘K
                  </span>
                </button>
              </div>
            </div>

            <h1 className="text-4xl sm:text-5xl font-semibold tracking-tight text-[#111318] dark:text-[#F4F0E8] leading-[1.08] mb-6 [text-wrap:balance]">
              {profile.tagline}
            </h1>
            <p className="text-base text-[#4C473E] dark:text-[#B5B0A5] leading-relaxed max-w-xl mb-8">
              {profile.bio}
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-3.5">
            <button
              type="button"
              onClick={() => onNavigateMilestonePage('progress')}
              className="inline-flex items-center gap-2 px-5 py-3 text-sm font-medium bg-[#1D4ED8] text-white rounded-xl hover:bg-[#1E40AF] transition-colors cursor-pointer whitespace-nowrap shrink-0 shadow-sm"
            >
              Open Milestone Dashboard
              <ArrowRight className="w-4 h-4" />
            </button>
            <button
              type="button"
              onClick={() => onNavigateSection('connections')}
              className="inline-flex items-center gap-2 px-5 py-3 text-sm font-medium border border-[#D8D0C3] dark:border-[#2A3248] bg-[#FFFDF9] dark:bg-[#13161F] text-[#111318] dark:text-[#F4F0E8] rounded-xl hover:border-[#111318] dark:hover:border-[#60A5FA] transition-colors cursor-pointer whitespace-nowrap shrink-0"
            >
              Connections &amp; Topic Screentime
            </button>
          </div>
        </div>

        <div className="lg:col-span-6">
          <div className="relative h-full min-h-[320px] lg:min-h-[420px] rounded-2xl overflow-hidden border border-[#DFD8CA] dark:border-[#262C3D] bg-[#13161F]">
            <ImageWithFallback
              src={profile.heroImageUrl}
              alt="Personal creative workspace desk in natural daylight"
              className="w-full h-full object-cover"
              fallbackTitle={profile.displayName}
            />
            <div className="absolute inset-x-0 bottom-0 p-6 bg-gradient-to-t from-[#111318]/90 via-[#111318]/40 to-transparent text-[#F7F4ED] flex items-end justify-between gap-4">
              <div>
                <p className="text-[11px] font-mono text-[#D6D1C7]">Current Focus</p>
                <p className="text-sm font-medium">
                  {milestones.find((m) => m.status === 'in_progress')?.title ||
                    profile.displayName}
                </p>
              </div>
              <span className="text-xs font-mono tabular-nums text-[#93C5FD]">
                {achievedCount}/{milestones.length} achieved
              </span>
            </div>
          </div>
        </div>
      </section>

      {/* 4-Column Rich Atelier KPI Strip */}
      <section aria-label="Life Activity Summary">
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
          {/* Obsidian Focal KPI Card with Radial Ring */}
          <div className="bg-[#13161F] dark:bg-[#171C28] text-[#F7F4ED] border border-[#262B38] dark:border-[#2A3248] rounded-2xl p-6 flex items-center justify-between gap-4">
            <div>
              <p className="text-xs text-[#A5A095] mb-1.5">Milestone Mastery</p>
              <p className="text-3xl font-semibold tracking-tight font-mono tabular-nums">
                {avgProgress}%
              </p>
              <p className="text-xs text-[#93C5FD] mt-2 font-mono tabular-nums">
                {achievedCount} of {milestones.length} completed
              </p>
            </div>
            <svg width="64" height="64" className="shrink-0 -rotate-90" aria-hidden="true">
              <circle
                cx="32"
                cy="32"
                r={ringRadius}
                stroke="#262B38"
                strokeWidth="5"
                fill="none"
              />
              <circle
                cx="32"
                cy="32"
                r={ringRadius}
                stroke="#3B82F6"
                strokeWidth="5"
                strokeLinecap="round"
                fill="none"
                strokeDasharray={ringCircumference}
                strokeDashoffset={ringOffset}
              />
            </svg>
          </div>

          <div className="bg-[#FFFDF9] dark:bg-[#13161F] border border-[#E3DDD2] dark:border-[#262C3D] rounded-2xl p-6">
            <p className="text-xs text-[#6B665C] dark:text-[#A39E93] mb-1.5">Active Habit Streak</p>
            <p className="text-3xl font-semibold tracking-tight text-[#0F766E] dark:text-[#34D399] font-mono tabular-nums">
              {topStreak} days
            </p>
            <p className="text-xs text-[#6B665C] dark:text-[#A39E93] mt-2 font-mono tabular-nums">
              {completedLogsCount} total check-ins logged
            </p>
          </div>

          <div className="bg-[#FFFDF9] dark:bg-[#13161F] border border-[#E3DDD2] dark:border-[#262C3D] rounded-2xl p-6">
            <p className="text-xs text-[#6B665C] dark:text-[#A39E93] mb-1.5">Diaries &amp; People</p>
            <p className="text-3xl font-semibold tracking-tight text-[#9F1239] dark:text-[#FB7185] font-mono tabular-nums">
              {diaries.length} · {people.length}
            </p>
            <p className="text-xs text-[#6B665C] dark:text-[#A39E93] mt-2">
              Journal pages &amp; people remembered
            </p>
          </div>

          <div className="bg-[#FFFDF9] dark:bg-[#13161F] border border-[#E3DDD2] dark:border-[#262C3D] rounded-2xl p-6">
            <p className="text-xs text-[#6B665C] dark:text-[#A39E93] mb-1.5">
              Learning &amp; Screentime
            </p>
            <p className="text-3xl font-semibold tracking-tight text-[#B45309] dark:text-[#FBBF24] font-mono tabular-nums">
              {todayTopicScreentime} min
            </p>
            <p className="text-xs text-[#6B665C] dark:text-[#A39E93] mt-2 font-mono tabular-nums">
              {socialConnections.length} profiles · {learningTopics.length} topics
            </p>
          </div>
        </div>
      </section>

      {/* Interactive Today's Habits Quick-Check Bar */}
      <section className="bg-[#FFFDF9] dark:bg-[#13161F] border border-[#E3DDD2] dark:border-[#262C3D] rounded-2xl p-6 space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-4">
          <div>
            <p className="text-xs font-mono text-[#0F766E] dark:text-[#34D399] mb-0.5">
              Today’s Routines · {formatDisplayDate(todayIso)}
            </p>
            <h2 className="text-lg font-semibold text-[#111318] dark:text-[#F4F0E8]">
              Daily Check-In Strip
            </h2>
          </div>
          <button
            type="button"
            onClick={() => onNavigateMilestonePage('habits')}
            className="text-xs font-medium text-[#1D4ED8] dark:text-[#60A5FA] hover:underline cursor-pointer whitespace-nowrap shrink-0"
          >
            Open 365-Day Heatmap
          </button>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
          {habits.slice(0, 4).map((habit) => {
            const done = todayDoneHabitIds.has(habit.id);
            const catAccent = CATEGORY_ACCENTS[habit.category];
            return (
              <button
                key={habit.id}
                type="button"
                disabled={!isOwner}
                onClick={() => isOwner && toggleHabitLog(habit.id, todayIso)}
                className={`text-left p-4 rounded-xl border transition-all flex items-center justify-between gap-3 ${
                  done
                    ? 'bg-[#13161F] dark:bg-[#1B253A] text-[#F7F4ED] border-[#13161F] dark:border-[#3B82F6]/50'
                    : 'bg-[#F8F5EE] dark:bg-[#0F121A] text-[#111318] dark:text-[#F4F0E8] border-[#E3DDD2] dark:border-[#262C3D] hover:border-[#111318] dark:hover:border-[#60A5FA]'
                } ${isOwner ? 'cursor-pointer' : 'cursor-default'}`}
              >
                <div className="min-w-0">
                  <p
                    className={`text-[11px] font-mono mb-0.5 ${
                      done ? 'text-[#93C5FD]' : catAccent.text
                    }`}
                  >
                    {habit.category} · {habit.currentStreak}d streak
                  </p>
                  <p className="text-sm font-medium truncate">{habit.title}</p>
                </div>
                <span
                  className={`w-7 h-7 rounded-lg flex items-center justify-center shrink-0 ${
                    done
                      ? 'bg-[#0F766E] text-white'
                      : 'bg-white dark:bg-[#181D2B] border border-[#D8D0C3] dark:border-[#2A3248] text-transparent'
                  }`}
                >
                  <Check className="w-4 h-4" />
                </span>
              </button>
            );
          })}
        </div>
      </section>

      {/* Connected Online Profiles & Topic Learning Launcher */}
      <section className="bg-[#FFFDF9] dark:bg-[#13161F] border border-[#E3DDD2] dark:border-[#262C3D] rounded-2xl p-6 space-y-5">
        <div className="flex flex-wrap items-center justify-between gap-4">
          <div>
            <p className="text-xs font-mono text-[#1D4ED8] dark:text-[#60A5FA] mb-0.5">
              Connections &amp; Topic Learning
            </p>
            <h2 className="text-lg font-semibold text-[#111318] dark:text-[#F4F0E8]">
              Linked Profiles, Study Notifications &amp; Topic Screentime
            </h2>
          </div>
          <button
            type="button"
            onClick={() => onNavigateSection('connections')}
            className="inline-flex items-center gap-1.5 text-xs font-medium text-[#1D4ED8] dark:text-[#60A5FA] hover:underline cursor-pointer whitespace-nowrap shrink-0"
          >
            Open Connections &amp; Screentime <ArrowRight className="w-3.5 h-3.5" />
          </button>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-3">
          {learningTopics.slice(0, 4).map((topic) => {
            const plat = PLATFORM_ACCENTS[topic.sourcePlatform];
            const minsToday = topic.lastStudiedDate === todayIso ? topic.loggedMinutesToday : 0;
            return (
              <button
                key={topic.id}
                type="button"
                onClick={() => onNavigateSection('connections')}
                className="text-left p-4 rounded-xl border border-[#E3DDD2] dark:border-[#262C3D] bg-[#F8F5EE] dark:bg-[#0F121A] hover:border-[#111318] dark:hover:border-[#60A5FA] transition-colors cursor-pointer space-y-2"
              >
                <div className="flex items-center justify-between text-[11px] font-mono">
                  <span className={`font-semibold ${plat.text}`}>{topic.sourcePlatform}</span>
                  <span className="inline-flex items-center gap-1 text-[#6B665C] dark:text-[#A39E93] tabular-nums">
                    <Clock className="w-3 h-3" /> {minsToday}/{topic.dailyScreenLimitMinutes}m
                  </span>
                </div>
                <p className="text-sm font-medium text-[#111318] dark:text-[#F4F0E8] line-clamp-2">
                  {topic.title}
                </p>
                <p className="text-[11px] text-[#6B665C] dark:text-[#A39E93] inline-flex items-center gap-1">
                  <Bell className="w-3 h-3" />
                  {topic.reminderEnabled
                    ? `Alert every ${topic.reminderMinutes}m`
                    : 'Reminders paused'}
                </p>
              </button>
            );
          })}
        </div>
      </section>

      {/* Three Dedicated Milestone & Activity Pages Launchpad */}
      <section className="space-y-6">
        <div className="flex flex-wrap items-end justify-between gap-4 border-b border-[#E3DDD2] dark:border-[#262C3D] pb-4">
          <div>
            <p className="text-xs font-mono text-[#6B665C] dark:text-[#A39E93] mb-1">
              Personalized Tracking
            </p>
            <h2 className="text-2xl font-semibold tracking-tight text-[#111318] dark:text-[#F4F0E8]">
              Three Dedicated Activity &amp; Milestone Pages
            </h2>
          </div>
          <button
            type="button"
            onClick={() => onNavigateSection('milestones')}
            className="text-sm font-medium text-[#1D4ED8] dark:text-[#60A5FA] hover:underline cursor-pointer whitespace-nowrap shrink-0"
          >
            View all tracking pages
          </button>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
          <button
            type="button"
            onClick={() => onNavigateMilestonePage('progress')}
            className="text-left bg-[#FFFDF9] dark:bg-[#13161F] border border-[#E3DDD2] dark:border-[#262C3D] rounded-2xl p-6 hover:border-[#1D4ED8] dark:hover:border-[#60A5FA] hover:-translate-y-0.5 transition-all cursor-pointer flex flex-col justify-between gap-6"
          >
            <div>
              <p className="text-xs font-mono text-[#1D4ED8] dark:text-[#60A5FA] mb-2">
                01. Progress &amp; Streaks
              </p>
              <h3 className="text-lg font-semibold text-[#111318] dark:text-[#F4F0E8] mb-2">
                Life Categories &amp; Milestone Timeline
              </h3>
              <p className="text-sm text-[#5A554C] dark:text-[#A39E93] leading-relaxed">
                Track progress across Health, Craft, Travel, Learning, Career, and Personal pursuits.
              </p>
            </div>
            <div className="flex items-center justify-between text-xs text-[#6B665C] dark:text-[#A39E93] pt-4 border-t border-[#EFEAE0] dark:border-[#22283A]">
              <span className="font-mono tabular-nums">{avgProgress}% overall</span>
              <span className="inline-flex items-center gap-1 font-medium text-[#111318] dark:text-[#F4F0E8]">
                Open page <ArrowRight className="w-3.5 h-3.5" />
              </span>
            </div>
          </button>

          <button
            type="button"
            onClick={() => onNavigateMilestonePage('bucket-list')}
            className="text-left bg-[#FFFDF9] dark:bg-[#13161F] border border-[#E3DDD2] dark:border-[#262C3D] rounded-2xl p-6 hover:border-[#B45309] dark:hover:border-[#FBBF24] hover:-translate-y-0.5 transition-all cursor-pointer flex flex-col justify-between gap-6"
          >
            <div>
              <p className="text-xs font-mono text-[#B45309] dark:text-[#FBBF24] mb-2">
                02. Bucket List
              </p>
              <h3 className="text-lg font-semibold text-[#111318] dark:text-[#F4F0E8] mb-2">
                Visual Life Bucket List &amp; Target Dates
              </h3>
              <p className="text-sm text-[#5A554C] dark:text-[#A39E93] leading-relaxed">
                Curate lifelong adventures and creative dreams with target dates and reflections.
              </p>
            </div>
            <div className="flex items-center justify-between text-xs text-[#6B665C] dark:text-[#A39E93] pt-4 border-t border-[#EFEAE0] dark:border-[#22283A]">
              <span className="font-mono tabular-nums">
                {milestones.filter((m) => m.type === 'bucket_item').length} goals listed
              </span>
              <span className="inline-flex items-center gap-1 font-medium text-[#111318] dark:text-[#F4F0E8]">
                Open page <ArrowRight className="w-3.5 h-3.5" />
              </span>
            </div>
          </button>

          <button
            type="button"
            onClick={() => onNavigateMilestonePage('habits')}
            className="text-left bg-[#FFFDF9] dark:bg-[#13161F] border border-[#E3DDD2] dark:border-[#262C3D] rounded-2xl p-6 hover:border-[#0F766E] dark:hover:border-[#34D399] hover:-translate-y-0.5 transition-all cursor-pointer flex flex-col justify-between gap-6"
          >
            <div>
              <p className="text-xs font-mono text-[#0F766E] dark:text-[#34D399] mb-2">
                03. Daily Habits
              </p>
              <h3 className="text-lg font-semibold text-[#111318] dark:text-[#F4F0E8] mb-2">
                Daily Habit Grid &amp; Yearly Heatmap
              </h3>
              <p className="text-sm text-[#5A554C] dark:text-[#A39E93] leading-relaxed">
                Log daily routines with instant check-ins and inspect your 365-day activity map.
              </p>
            </div>
            <div className="flex items-center justify-between text-xs text-[#6B665C] dark:text-[#A39E93] pt-4 border-t border-[#EFEAE0] dark:border-[#22283A]">
              <span className="font-mono tabular-nums">{habits.length} active habits</span>
              <span className="inline-flex items-center gap-1 font-medium text-[#111318] dark:text-[#F4F0E8]">
                Open page <ArrowRight className="w-3.5 h-3.5" />
              </span>
            </div>
          </button>
        </div>
      </section>

      {/* Diaries + Obsidian Velvet People Tribute Spotlight */}
      <section className="grid grid-cols-1 lg:grid-cols-12 gap-8">
        <div className="lg:col-span-7 bg-[#FFFDF9] dark:bg-[#13161F] border border-[#E3DDD2] dark:border-[#262C3D] rounded-2xl p-8 flex flex-col justify-between">
          <div>
            <div className="flex items-center justify-between gap-4 mb-4">
              <p className="text-xs font-mono text-[#6B665C] dark:text-[#A39E93]">
                Latest Diary Entry
              </p>
              <button
                type="button"
                onClick={() => onNavigateDiaryPage('journal')}
                className="text-xs font-medium text-[#1D4ED8] dark:text-[#60A5FA] hover:underline cursor-pointer whitespace-nowrap shrink-0"
              >
                Open Diaries
              </button>
            </div>

            {latestDiary ? (
              <>
                <div className="flex items-center gap-2 text-xs text-[#6B665C] dark:text-[#A39E93] mb-3">
                  <span className="font-mono tabular-nums">
                    {formatDisplayDate(latestDiary.entryDate)}
                  </span>
                  <span aria-hidden="true">·</span>
                  <span className="text-[#4338CA] dark:text-[#A5B4FC] font-medium">
                    {latestDiary.mood}
                  </span>
                  <span aria-hidden="true">·</span>
                  <span className="capitalize">{latestDiary.visibility}</span>
                </div>
                <h3 className="text-2xl font-semibold tracking-tight text-[#111318] dark:text-[#F4F0E8] mb-4">
                  {latestDiary.title}
                </h3>
                <p className="font-serif text-base text-[#3A362E] dark:text-[#D6D1C7] leading-relaxed line-clamp-4">
                  {latestDiary.content}
                </p>
              </>
            ) : (
              <p className="text-sm text-[#6B665C] dark:text-[#A39E93]">
                No diary entries published yet.
              </p>
            )}
          </div>

          <div className="mt-6 pt-5 border-t border-[#EFEAE0] dark:border-[#22283A] flex items-center justify-between">
            <span className="text-xs text-[#6B665C] dark:text-[#A39E93] font-mono tabular-nums">
              {diaries.length} entries archived
            </span>
            <button
              type="button"
              onClick={() => onNavigateDiaryPage('journal')}
              className="inline-flex items-center gap-1.5 text-sm font-medium text-[#111318] dark:text-[#F4F0E8] hover:text-[#1D4ED8] dark:hover:text-[#60A5FA] cursor-pointer"
            >
              Read full journal <ArrowRight className="w-4 h-4" />
            </button>
          </div>
        </div>

        {/* Rich Obsidian People & Special Tribute Spotlight */}
        <div className="lg:col-span-5 bg-[#13161F] dark:bg-[#171C28] text-[#F7F4ED] border border-[#262B38] dark:border-[#2A3248] rounded-2xl p-8 flex flex-col justify-between">
          <div>
            <div className="flex items-center justify-between gap-4 mb-5">
              <p className="text-xs font-mono text-[#FBBF24]">
                Diary Addition · People &amp; Memories
              </p>
              <button
                type="button"
                onClick={() => onNavigateDiaryPage('people')}
                className="text-xs font-medium text-[#93C5FD] hover:underline cursor-pointer whitespace-nowrap shrink-0"
              >
                All People
              </button>
            </div>

            {featuredPerson ? (
              <div className="space-y-5">
                <div className="flex items-center gap-4">
                  <div className="w-16 h-16 rounded-xl overflow-hidden border border-[#2E3446] shrink-0">
                    <ImageWithFallback
                      src={featuredPerson.avatarUrl}
                      alt={featuredPerson.name}
                      className="w-full h-full object-cover"
                      fallbackTitle={featuredPerson.name}
                    />
                  </div>
                  <div className="min-w-0">
                    <h3 className="text-lg font-semibold text-[#F7F4ED] truncate">
                      {featuredPerson.name}
                    </h3>
                    <p className="text-xs text-[#A5A095] truncate">
                      {featuredPerson.relationship}
                      {featuredPerson.metWhere ? ` · Met at ${featuredPerson.metWhere}` : ''}
                    </p>
                  </div>
                </div>

                {featuredPerson.specialNote ? (
                  <p className="font-serif italic text-sm text-[#E5E0D5] leading-relaxed line-clamp-4">
                    “{featuredPerson.specialNote}”
                  </p>
                ) : null}
              </div>
            ) : (
              <p className="text-sm text-[#A5A095]">
                Record details of people you meet, write something special for them, and collect pictures together.
              </p>
            )}
          </div>

          <div className="mt-6 pt-5 border-t border-[#262B38] flex items-center justify-between">
            <span className="text-xs text-[#A5A095] font-mono tabular-nums">
              {people.length} people remembered
            </span>
            <button
              type="button"
              onClick={() => onNavigateDiaryPage('people', featuredPerson?.id)}
              className="inline-flex items-center gap-1.5 text-sm font-medium text-[#F7F4ED] hover:text-[#93C5FD] cursor-pointer"
            >
              Open tribute &amp; photos <ArrowRight className="w-4 h-4" />
            </button>
          </div>
        </div>
      </section>

      {/* Creative Section + Occasion Card Preview */}
      <section className="grid grid-cols-1 lg:grid-cols-12 gap-8">
        <div className="lg:col-span-7 space-y-4">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-xs font-mono text-[#6B665C] dark:text-[#A39E93]">Creative Studio</p>
              <h2 className="text-xl font-semibold tracking-tight text-[#111318] dark:text-[#F4F0E8]">
                Recent GIFs, Artworks &amp; Moodboards
              </h2>
            </div>
            <button
              type="button"
              onClick={() => onNavigateSection('creative')}
              className="text-xs font-medium text-[#1D4ED8] dark:text-[#60A5FA] hover:underline cursor-pointer whitespace-nowrap shrink-0"
            >
              Open Studio
            </button>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
            {featuredCreative.map((item) => (
              <button
                key={item.id}
                type="button"
                onClick={() => onNavigateSection('creative')}
                className="text-left bg-[#FFFDF9] dark:bg-[#13161F] border border-[#E3DDD2] dark:border-[#262C3D] rounded-2xl overflow-hidden hover:border-[#111318] dark:hover:border-[#60A5FA] hover:-translate-y-0.5 transition-all cursor-pointer flex flex-col"
              >
                <div className="aspect-[4/3] w-full bg-[#EFEAE0] dark:bg-[#1B2030] overflow-hidden">
                  {item.mediaUrl ? (
                    <ImageWithFallback
                      src={item.mediaUrl}
                      alt={item.title}
                      className="w-full h-full object-cover"
                      fallbackTitle={item.title}
                    />
                  ) : (
                    <div className="w-full h-full p-4 flex items-center justify-center bg-[#F8F5EE] dark:bg-[#171C28] text-xs font-serif text-[#4C473E] dark:text-[#D6D1C7] text-center">
                      {item.notes || item.title}
                    </div>
                  )}
                </div>
                <div className="p-3.5">
                  <p className="text-xs text-[#B45309] dark:text-[#FBBF24] capitalize font-medium mb-1">
                    {item.kind}
                  </p>
                  <p className="text-sm font-medium text-[#111318] dark:text-[#F4F0E8] truncate">
                    {item.title}
                  </p>
                </div>
              </button>
            ))}
          </div>
        </div>

        {/* Featured Occasion GIF Digital Card */}
        <div className="lg:col-span-5 bg-[#FFFDF9] dark:bg-[#13161F] border border-[#E3DDD2] dark:border-[#262C3D] rounded-2xl p-6 flex flex-col justify-between">
          <div>
            <div className="flex items-center justify-between mb-4">
              <p className="text-xs font-mono text-[#9F1239] dark:text-[#FB7185]">
                My GIF Digital Card Occasion
              </p>
              <button
                type="button"
                onClick={() => onNavigateSection('cards')}
                className="text-xs font-medium text-[#1D4ED8] dark:text-[#60A5FA] hover:underline cursor-pointer whitespace-nowrap shrink-0"
              >
                Card Studio
              </button>
            </div>

            {featuredCard ? (
              <div className="flex gap-4 items-center">
                <div className="w-28 aspect-[4/3] rounded-xl overflow-hidden border border-[#E3DDD2] dark:border-[#262C3D] shrink-0">
                  <ImageWithFallback
                    src={featuredCard.gifUrl}
                    alt={featuredCard.title}
                    className="w-full h-full object-cover"
                    fallbackTitle={featuredCard.occasion}
                  />
                </div>
                <div className="min-w-0">
                  <p className="text-xs text-[#6B665C] dark:text-[#A39E93] mb-1">
                    {featuredCard.occasion} · For {featuredCard.recipientName}
                  </p>
                  <h3 className="text-base font-semibold text-[#111318] dark:text-[#F4F0E8] truncate mb-1.5">
                    {featuredCard.title}
                  </h3>
                  <p className="text-xs text-[#4C473E] dark:text-[#B5B0A5] line-clamp-2 font-serif">
                    {featuredCard.message}
                  </p>
                </div>
              </div>
            ) : (
              <p className="text-sm text-[#6B665C] dark:text-[#A39E93]">
                Design animated GIF greeting cards to share for birthdays, anniversaries, and gratitude notes.
              </p>
            )}
          </div>

          <div className="mt-6 pt-4 border-t border-[#EFEAE0] dark:border-[#22283A] flex items-center justify-between gap-3">
            {featuredCard ? (
              <button
                type="button"
                onClick={() => onPreviewCard(featuredCard.id)}
                className="px-4 py-2 text-xs font-medium bg-[#13161F] dark:bg-[#2563EB] text-[#F7F4ED] rounded-lg hover:opacity-90 transition-colors cursor-pointer whitespace-nowrap shrink-0"
              >
                Open Gift Card Reveal
              </button>
            ) : null}
            <button
              type="button"
              onClick={() => onNavigateSection('cards')}
              className="text-xs font-medium text-[#4C473E] dark:text-[#D6D1C7] hover:text-[#111318] dark:hover:text-white cursor-pointer whitespace-nowrap shrink-0"
            >
              Browse all {occasionCards.length} cards
            </button>
          </div>
        </div>
      </section>

      {/* Edit Intro Modal */}
      {editingProfile ? (
        <div
          className="fixed inset-0 z-50 bg-[#111318]/55 backdrop-blur-sm flex items-center justify-center p-4"
          role="dialog"
          aria-modal="true"
          aria-label="Edit Site Introduction"
        >
          <div className="bg-[#FFFDF9] dark:bg-[#13161F] border border-[#E3DDD2] dark:border-[#262C3D] rounded-2xl max-w-lg w-full p-6 space-y-5">
            <div className="flex items-center justify-between">
              <h3 className="text-lg font-semibold text-[#111318] dark:text-[#F4F0E8]">
                Edit Site Introduction
              </h3>
              <button
                type="button"
                onClick={() => setEditingProfile(false)}
                className="p-1.5 text-[#6B665C] dark:text-[#A39E93] hover:text-[#111318] dark:hover:text-white rounded-lg cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <form onSubmit={handleSaveProfile} className="space-y-4">
              <div>
                <label className="block text-xs font-medium text-[#4C473E] dark:text-[#D6D1C7] mb-1.5">
                  Site Name
                </label>
                <input
                  type="text"
                  required
                  maxLength={80}
                  value={nameInput}
                  onChange={(e) => setNameInput(e.target.value)}
                  className="w-full px-3 py-2 text-sm bg-white dark:bg-[#1B2030] border border-[#DFD8CA] dark:border-[#2A3248] text-[#111318] dark:text-[#F4F0E8] rounded-lg focus:outline-none focus:border-[#1D4ED8]"
                />
              </div>

              <div>
                <label className="block text-xs font-medium text-[#4C473E] dark:text-[#D6D1C7] mb-1.5">
                  Hero Headline
                </label>
                <input
                  type="text"
                  required
                  maxLength={180}
                  value={taglineInput}
                  onChange={(e) => setTaglineInput(e.target.value)}
                  className="w-full px-3 py-2 text-sm bg-white dark:bg-[#1B2030] border border-[#DFD8CA] dark:border-[#2A3248] text-[#111318] dark:text-[#F4F0E8] rounded-lg focus:outline-none focus:border-[#1D4ED8]"
                />
              </div>

              <div>
                <label className="block text-xs font-medium text-[#4C473E] dark:text-[#D6D1C7] mb-1.5">
                  Location
                </label>
                <input
                  type="text"
                  maxLength={80}
                  value={locationInput}
                  onChange={(e) => setLocationInput(e.target.value)}
                  className="w-full px-3 py-2 text-sm bg-white dark:bg-[#1B2030] border border-[#DFD8CA] dark:border-[#2A3248] text-[#111318] dark:text-[#F4F0E8] rounded-lg focus:outline-none focus:border-[#1D4ED8]"
                />
              </div>

              <div>
                <label className="block text-xs font-medium text-[#4C473E] dark:text-[#D6D1C7] mb-1.5">
                  About Bio
                </label>
                <textarea
                  rows={4}
                  required
                  maxLength={1200}
                  value={bioInput}
                  onChange={(e) => setBioInput(e.target.value)}
                  className="w-full px-3 py-2 text-sm bg-white dark:bg-[#1B2030] border border-[#DFD8CA] dark:border-[#2A3248] text-[#111318] dark:text-[#F4F0E8] rounded-lg focus:outline-none focus:border-[#1D4ED8]"
                />
              </div>

              <div className="flex justify-end gap-3 pt-2">
                <button
                  type="button"
                  onClick={() => setEditingProfile(false)}
                  className="px-4 py-2 text-xs font-medium text-[#4C473E] dark:text-[#D6D1C7] border border-[#DFD8CA] dark:border-[#2A3248] rounded-lg hover:bg-[#EFEAE0] dark:hover:bg-[#1B2030] cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="inline-flex items-center gap-1.5 px-4 py-2 text-xs font-medium bg-[#1D4ED8] text-white rounded-lg hover:bg-[#1E40AF] cursor-pointer"
                >
                  <Check className="w-3.5 h-3.5" />
                  Save Changes
                </button>
              </div>
            </form>
          </div>
        </div>
      ) : null}
    </div>
  );
};
