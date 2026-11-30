import React, { useMemo, useState } from 'react';
import {
  Bell,
  Clock,
  Edit2,
  ExternalLink,
  Lock,
  Pause,
  Play,
  Plus,
  Search,
  Square,
  Trash2,
  X,
} from 'lucide-react';
import { useLife } from '../context/LifeContext';
import { getTodayIsoDate } from '../lib/media';
import { CATEGORY_ACCENTS, PLATFORM_ACCENTS } from '../lib/theme';
import {
  LIFE_CATEGORIES,
  SOCIAL_PLATFORMS,
  type LearningStatus,
  type LearningTopic,
  type LifeCategory,
  type SocialConnection,
  type SocialPlatform,
  type Visibility,
} from '../types/models';
import { ThemeToggle } from './ThemeToggle';

interface ConnectionsViewProps {
  onOpenCommandPalette: () => void;
}

function formatDurationClock(totalSeconds: number): string {
  const hrs = Math.floor(totalSeconds / 3600);
  const mins = Math.floor((totalSeconds % 3600) / 60);
  const secs = totalSeconds % 60;
  if (hrs > 0) {
    return `${String(hrs).padStart(2, '0')}:${String(mins).padStart(2, '0')}:${String(
      secs
    ).padStart(2, '0')}`;
  }
  return `${String(mins).padStart(2, '0')}:${String(secs).padStart(2, '0')}`;
}

function isSafeHttpUrl(url?: string): boolean {
  if (!url) return false;
  return /^https?:\/\//i.test(url.trim());
}

export const ConnectionsView: React.FC<ConnectionsViewProps> = ({
  onOpenCommandPalette,
}) => {
  const {
    isOwner,
    socialConnections,
    learningTopics,
    activeScreentimeTopicId,
    screentimeElapsedSec,
    screentimeRunning,
    startTopicScreentime,
    pauseTopicScreentime,
    resumeTopicScreentime,
    stopAndSaveTopicScreentime,
    discardTopicScreentime,
    browserNotifyPermission,
    requestBrowserNotifyPermission,
    triggerTestLearningReminder,
    saveSocialConnection,
    deleteSocialConnection,
    saveLearningTopic,
    deleteLearningTopic,
    logTopicScreentime,
  } = useLife();

  const todayIso = getTodayIsoDate();

  const [platformFilter, setPlatformFilter] = useState<'All' | SocialPlatform>('All');
  const [statusFilter, setStatusFilter] = useState<'all' | LearningStatus>('all');
  const [selectedFocusTopicId, setSelectedFocusTopicId] = useState<string>('');

  // Connection Modal
  const [connModalOpen, setConnModalOpen] = useState(false);
  const [editingConn, setEditingConn] = useState<SocialConnection | null>(null);
  const [cPlatform, setCPlatform] = useState<SocialPlatform>('YouTube');
  const [cHandle, setCHandle] = useState('');
  const [cUrl, setCUrl] = useState('');
  const [cPurpose, setCPurpose] = useState('');
  const [cBudget, setCBudget] = useState(30);
  const [cVisibility, setCVisibility] = useState<Visibility>('public');

  // Learning Topic Modal
  const [topicModalOpen, setTopicModalOpen] = useState(false);
  const [editingTopic, setEditingTopic] = useState<LearningTopic | null>(null);
  const [tTitle, setTTitle] = useState('');
  const [tPlatform, setTPlatform] = useState<SocialPlatform>('YouTube');
  const [tConnectionId, setTConnectionId] = useState('');
  const [tSourceUrl, setTSourceUrl] = useState('');
  const [tCategory, setTCategory] = useState<LifeCategory>('Learning');
  const [tNotes, setTNotes] = useState('');
  const [tStatus, setTStatus] = useState<LearningStatus>('learning');
  const [tProgress, setTProgress] = useState(25);
  const [tReminderEnabled, setTReminderEnabled] = useState(true);
  const [tReminderMinutes, setTReminderMinutes] = useState(60);
  const [tReminderTime, setTReminderTime] = useState('');
  const [tDailyLimit, setTDailyLimit] = useState(30);
  const [tVisibility, setTVisibility] = useState<Visibility>('public');

  const getTodayMinutes = (topic: LearningTopic) =>
    topic.lastStudiedDate === todayIso ? topic.loggedMinutesToday : 0;

  const activeTimerTopic = useMemo(
    () =>
      learningTopics.find((t) => t.id === activeScreentimeTopicId) ||
      learningTopics.find((t) => t.id === selectedFocusTopicId) ||
      learningTopics[0] ||
      null,
    [activeScreentimeTopicId, learningTopics, selectedFocusTopicId]
  );

  const totalTodayScreentime = useMemo(
    () => learningTopics.reduce((sum, t) => sum + getTodayMinutes(t), 0),
    [learningTopics, todayIso]
  );

  const totalDailyBudget = useMemo(
    () => learningTopics.reduce((sum, t) => sum + t.dailyScreenLimitMinutes, 0),
    [learningTopics]
  );

  const platformScreentimeSummary = useMemo(() => {
    const map = new Map<SocialPlatform, { today: number; limit: number; topics: number }>();
    learningTopics.forEach((t) => {
      const cur = map.get(t.sourcePlatform) || { today: 0, limit: 0, topics: 0 };
      cur.today += getTodayMinutes(t);
      cur.limit += t.dailyScreenLimitMinutes;
      cur.topics += 1;
      map.set(t.sourcePlatform, cur);
    });
    return Array.from(map.entries()).sort((a, b) => b[1].today - a[1].today);
  }, [learningTopics, todayIso]);

  const filteredTopics = useMemo(() => {
    return learningTopics.filter((t) => {
      const platOk = platformFilter === 'All' || t.sourcePlatform === platformFilter;
      const statOk = statusFilter === 'all' || t.status === statusFilter;
      return platOk && statOk;
    });
  }, [learningTopics, platformFilter, statusFilter]);

  const openNewConnection = (presetPlatform?: SocialPlatform) => {
    setEditingConn(null);
    setCPlatform(presetPlatform || 'YouTube');
    setCHandle('');
    setCUrl('');
    setCPurpose('');
    setCBudget(30);
    setCVisibility(presetPlatform === 'WhatsApp' ? 'private' : 'public');
    setConnModalOpen(true);
  };

  const openEditConnection = (conn: SocialConnection) => {
    setEditingConn(conn);
    setCPlatform(conn.platform);
    setCHandle(conn.handle);
    setCUrl(conn.profileUrl || '');
    setCPurpose(conn.purpose || '');
    setCBudget(conn.dailyBudgetMinutes);
    setCVisibility(conn.visibility);
    setConnModalOpen(true);
  };

  const handleSaveConnection = async (e: React.FormEvent) => {
    e.preventDefault();
    await saveSocialConnection(
      {
        platform: cPlatform,
        handle: cHandle,
        profileUrl: cUrl,
        purpose: cPurpose,
        dailyBudgetMinutes: cBudget,
        visibility: cVisibility,
      },
      editingConn?.id
    );
    setConnModalOpen(false);
  };

  const openNewTopic = (fromConnection?: SocialConnection) => {
    setEditingTopic(null);
    setTTitle('');
    setTPlatform(fromConnection?.platform || 'YouTube');
    setTConnectionId(fromConnection?.id || '');
    setTSourceUrl(fromConnection?.profileUrl || '');
    setTCategory('Learning');
    setTNotes('');
    setTStatus('learning');
    setTProgress(15);
    setTReminderEnabled(true);
    setTReminderMinutes(60);
    setTReminderTime('');
    setTDailyLimit(fromConnection?.dailyBudgetMinutes || 30);
    setTVisibility(fromConnection?.visibility || 'public');
    setTopicModalOpen(true);
  };

  const openEditTopic = (topic: LearningTopic) => {
    setEditingTopic(topic);
    setTTitle(topic.title);
    setTPlatform(topic.sourcePlatform);
    setTConnectionId(topic.connectionId || '');
    setTSourceUrl(topic.sourceUrl || '');
    setTCategory(topic.category);
    setTNotes(topic.notes || '');
    setTStatus(topic.status);
    setTProgress(topic.progress);
    setTReminderEnabled(topic.reminderEnabled);
    setTReminderMinutes(topic.reminderMinutes);
    setTReminderTime(topic.reminderTime || '');
    setTDailyLimit(topic.dailyScreenLimitMinutes);
    setTVisibility(topic.visibility);
    setTopicModalOpen(true);
  };

  const handleSaveTopic = async (e: React.FormEvent) => {
    e.preventDefault();
    await saveLearningTopic(
      {
        title: tTitle,
        sourcePlatform: tPlatform,
        connectionId: tConnectionId,
        sourceUrl: tSourceUrl,
        category: tCategory,
        notes: tNotes,
        status: tProgress >= 100 ? 'mastered' : tStatus,
        progress: tStatus === 'mastered' ? 100 : tProgress,
        reminderEnabled: tReminderEnabled,
        reminderMinutes: tReminderMinutes,
        reminderTime: tReminderTime,
        dailyScreenLimitMinutes: tDailyLimit,
        loggedMinutesToday: editingTopic?.loggedMinutesToday ?? 0,
        totalMinutesSpent: editingTopic?.totalMinutesSpent ?? 0,
        lastStudiedDate: editingTopic?.lastStudiedDate || todayIso,
        visibility: tVisibility,
      },
      editingTopic?.id
    );
    setTopicModalOpen(false);
  };

  const quickToggleReminder = (topic: LearningTopic) => {
    saveLearningTopic(
      {
        ...topic,
        reminderEnabled: !topic.reminderEnabled,
      },
      topic.id
    );
  };

  const quickUpdateTopicProgress = (topic: LearningTopic, nextProgress: number) => {
    const clamped = Math.max(0, Math.min(100, nextProgress));
    const nextStatus: LearningStatus =
      clamped >= 100 ? 'mastered' : clamped > 0 ? 'learning' : 'queued';
    saveLearningTopic(
      {
        ...topic,
        progress: clamped,
        status: nextStatus,
      },
      topic.id
    );
  };

  return (
    <div className="max-w-7xl mx-auto px-6 py-10 space-y-10">
      {/* Page Header */}
      <div className="border-b border-[#E3DDD2] dark:border-[#262C3D] pb-6 space-y-5">
        <div className="flex flex-wrap items-end justify-between gap-4">
          <div>
            <p className="text-xs font-mono text-[#1D4ED8] dark:text-[#60A5FA] mb-1">
              Profiles, Learning Queue &amp; Topic Screentime
            </p>
            <h1 className="text-3xl font-semibold tracking-tight text-[#111318] dark:text-[#F4F0E8]">
              Online Connections &amp; Focused Learning
            </h1>
            <p className="text-sm text-[#5A554C] dark:text-[#A39E93] mt-1 max-w-2xl">
              Connect your YouTube, Instagram, Facebook, and WhatsApp profiles, pick the exact skills or ideas you want to learn from them, get timed study notifications, and track screentime per topic.
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2.5">
            <ThemeToggle />
            <button
              type="button"
              onClick={onOpenCommandPalette}
              className="inline-flex items-center gap-1.5 px-3 py-2 text-xs font-medium bg-[#FFFDF9] dark:bg-[#13161F] border border-[#DFD8CA] dark:border-[#262C3D] text-[#4C473E] dark:text-[#D6D1C7] rounded-lg hover:border-[#111318] dark:hover:border-[#60A5FA] cursor-pointer whitespace-nowrap shrink-0"
            >
              <Search className="w-3.5 h-3.5" />
              Search ⌘K
            </button>
            {isOwner ? (
              <>
                <button
                  type="button"
                  onClick={() => openNewConnection()}
                  className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-medium bg-[#FFFDF9] dark:bg-[#13161F] border border-[#DFD8CA] dark:border-[#262C3D] text-[#111318] dark:text-[#F4F0E8] rounded-lg hover:border-[#111318] dark:hover:border-[#60A5FA] cursor-pointer whitespace-nowrap shrink-0"
                >
                  <Plus className="w-3.5 h-3.5" />
                  Connect Profile
                </button>
                <button
                  type="button"
                  onClick={() => openNewTopic()}
                  className="inline-flex items-center gap-1.5 px-4 py-2 text-xs font-medium bg-[#1D4ED8] text-white rounded-lg hover:bg-[#1E40AF] cursor-pointer whitespace-nowrap shrink-0"
                >
                  <Plus className="w-3.5 h-3.5" />
                  Pick Learning Topic
                </button>
              </>
            ) : null}
          </div>
        </div>

        {/* Learning Notification Controls Strip */}
        <div className="bg-[#FFFDF9] dark:bg-[#13161F] border border-[#E3DDD2] dark:border-[#262C3D] rounded-2xl p-4 flex flex-wrap items-center justify-between gap-4">
          <div className="flex items-center gap-3">
            <div className="w-9 h-9 rounded-xl bg-[#1D4ED8]/10 dark:bg-[#3B82F6]/15 text-[#1D4ED8] dark:text-[#60A5FA] flex items-center justify-center shrink-0">
              <Bell className="w-4 h-4" />
            </div>
            <div>
              <p className="text-sm font-medium text-[#111318] dark:text-[#F4F0E8]">
                Time-to-Time Learning Notifications
              </p>
              <p className="text-xs text-[#6B665C] dark:text-[#A39E93]">
                {learningTopics.filter((t) => t.reminderEnabled && t.status !== 'mastered').length} active study reminders ·{' '}
                {browserNotifyPermission === 'granted'
                  ? 'Desktop alerts & in-app banners active'
                  : 'In-app study alerts active (enable browser notifications for background alerts)'}
              </p>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            {browserNotifyPermission !== 'granted' && browserNotifyPermission !== 'unsupported' ? (
              <button
                type="button"
                onClick={requestBrowserNotifyPermission}
                className="px-3.5 py-2 text-xs font-medium bg-[#13161F] dark:bg-[#2563EB] text-[#F7F4ED] rounded-lg hover:opacity-90 cursor-pointer whitespace-nowrap shrink-0"
              >
                Enable Browser Alerts
              </button>
            ) : null}
            <button
              type="button"
              onClick={() => triggerTestLearningReminder()}
              className="px-3.5 py-2 text-xs font-medium border border-[#DFD8CA] dark:border-[#262C3D] bg-[#F8F5EE] dark:bg-[#1B2030] text-[#111318] dark:text-[#F4F0E8] rounded-lg hover:border-[#111318] dark:hover:border-[#60A5FA] cursor-pointer whitespace-nowrap shrink-0"
            >
              Send Test Notification
            </button>
          </div>
        </div>
      </div>

      {/* SECTION 1: ONLINE PROFILES (YouTube, Instagram, Facebook, WhatsApp...) */}
      <section className="space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-4">
          <div>
            <p className="text-xs font-mono text-[#6B665C] dark:text-[#A39E93]">
              01. Connected Accounts
            </p>
            <h2 className="text-xl font-semibold tracking-tight text-[#111318] dark:text-[#F4F0E8]">
              Online Profiles &amp; Daily Budgets
            </h2>
          </div>
          <span className="text-xs font-mono tabular-nums text-[#6B665C] dark:text-[#A39E93]">
            {socialConnections.length} profile{socialConnections.length === 1 ? '' : 's'} linked
          </span>
        </div>

        {socialConnections.length === 0 ? (
          <div className="bg-[#FFFDF9] dark:bg-[#13161F] border border-[#E3DDD2] dark:border-[#262C3D] rounded-2xl p-10 text-center">
            <p className="text-sm text-[#5A554C] dark:text-[#A39E93] mb-4">
              Add your YouTube, Instagram, Facebook, WhatsApp, or learning channels to start picking topics.
            </p>
            {isOwner ? (
              <button
                type="button"
                onClick={() => openNewConnection('YouTube')}
                className="px-4 py-2 text-xs font-medium bg-[#1D4ED8] text-white rounded-lg cursor-pointer"
              >
                Connect First Profile
              </button>
            ) : null}
          </div>
        ) : (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
            {socialConnections.map((conn) => {
              const plat = PLATFORM_ACCENTS[conn.platform] || PLATFORM_ACCENTS.Website;
              const topicCount = learningTopics.filter(
                (t) => t.sourcePlatform === conn.platform || t.connectionId === conn.id
              ).length;
              return (
                <article
                  key={conn.id}
                  className="bg-[#FFFDF9] dark:bg-[#13161F] border border-[#E3DDD2] dark:border-[#262C3D] rounded-2xl p-5 flex flex-col justify-between gap-4"
                >
                  <div className="space-y-2.5">
                    <div className="flex items-center justify-between gap-2 text-xs">
                      <span className={`font-semibold ${plat.text}`}>{conn.platform}</span>
                      <div className="flex items-center gap-2 text-[#6B665C] dark:text-[#A39E93] font-mono tabular-nums">
                        {conn.visibility === 'private' ? (
                          <Lock className="w-3 h-3" aria-label="Private connection" />
                        ) : null}
                        <span>{conn.dailyBudgetMinutes}m/day</span>
                      </div>
                    </div>

                    <h3 className="text-base font-semibold text-[#111318] dark:text-[#F4F0E8] truncate">
                      {conn.handle}
                    </h3>

                    {conn.purpose ? (
                      <p className="text-xs text-[#5A554C] dark:text-[#A39E93] leading-relaxed line-clamp-3">
                        {conn.purpose}
                      </p>
                    ) : null}
                  </div>

                  <div className="pt-3 border-t border-[#EFEAE0] dark:border-[#22283A] space-y-3">
                    <div className="flex items-center justify-between text-xs text-[#6B665C] dark:text-[#A39E93]">
                      <span className="font-mono tabular-nums">
                        {topicCount} topic{topicCount === 1 ? '' : 's'} picked
                      </span>
                      {isSafeHttpUrl(conn.profileUrl) ? (
                        <a
                          href={conn.profileUrl}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="inline-flex items-center gap-1 font-medium text-[#1D4ED8] dark:text-[#60A5FA] hover:underline"
                        >
                          Open <ExternalLink className="w-3 h-3" />
                        </a>
                      ) : null}
                    </div>

                    {isOwner ? (
                      <div className="flex items-center justify-between gap-2">
                        <button
                          type="button"
                          onClick={() => openNewTopic(conn)}
                          className="text-xs font-medium text-[#111318] dark:text-[#F4F0E8] hover:text-[#1D4ED8] dark:hover:text-[#60A5FA] cursor-pointer"
                        >
                          + Pick topic
                        </button>
                        <div className="flex items-center gap-1">
                          <button
                            type="button"
                            onClick={() => openEditConnection(conn)}
                            aria-label={`Edit ${conn.platform}`}
                            className="p-1.5 text-[#5A554C] dark:text-[#A39E93] hover:text-[#111318] dark:hover:text-white border border-[#E3DDD2] dark:border-[#262C3D] rounded-lg cursor-pointer"
                          >
                            <Edit2 className="w-3.5 h-3.5" />
                          </button>
                          <button
                            type="button"
                            onClick={() => deleteSocialConnection(conn.id)}
                            aria-label={`Delete ${conn.platform}`}
                            className="p-1.5 text-[#5A554C] dark:text-[#A39E93] hover:text-[#BE123C] dark:hover:text-[#FB7185] border border-[#E3DDD2] dark:border-[#262C3D] rounded-lg cursor-pointer"
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                          </button>
                        </div>
                      </div>
                    ) : null}
                  </div>
                </article>
              );
            })}
          </div>
        )}
      </section>

      {/* SECTION 2: LIVE TOPIC SCREENTIME STUDIO + PLATFORM BREAKDOWN */}
      <section className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-stretch">
        {/* Focus Screentime Timer Console */}
        <div className="lg:col-span-7 bg-[#13161F] dark:bg-[#171C28] text-[#F7F4ED] border border-[#262B38] dark:border-[#2A3248] rounded-2xl p-6 sm:p-8 flex flex-col justify-between gap-6">
          <div className="flex flex-wrap items-start justify-between gap-4">
            <div>
              <p className="text-xs font-mono text-[#93C5FD] mb-1">
                02. Topic Screentime Tracker
              </p>
              <h2 className="text-xl font-semibold tracking-tight">
                Live Focused Screentime Session
              </h2>
            </div>
            <span className="text-xs font-mono tabular-nums text-[#D6D1C7]">
              Today total: {totalTodayScreentime} / {totalDailyBudget || 0} min
            </span>
          </div>

          {learningTopics.length > 0 && activeTimerTopic ? (
            <div className="space-y-5">
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 bg-[#1B2030] border border-[#2B3348] rounded-xl p-4">
                <div className="min-w-0 flex-1 space-y-1">
                  <label className="block text-[11px] font-mono text-[#9CA3AF]">
                    Selected Learning Topic
                  </label>
                  <select
                    value={activeTimerTopic.id}
                    disabled={Boolean(activeScreentimeTopicId)}
                    onChange={(e) => setSelectedFocusTopicId(e.target.value)}
                    aria-label="Select topic for screentime timer"
                    className="w-full bg-[#13161F] text-[#F7F4ED] border border-[#343E59] rounded-lg px-3 py-2 text-sm disabled:opacity-75"
                  >
                    {learningTopics.map((t) => (
                      <option key={t.id} value={t.id}>
                        [{t.sourcePlatform}] {t.title}
                      </option>
                    ))}
                  </select>
                </div>

                <div className="text-left sm:text-right shrink-0">
                  <p className="text-[11px] font-mono text-[#9CA3AF]">Session Clock</p>
                  <p className="text-3xl font-semibold font-mono tabular-nums text-[#FBBF24]">
                    {formatDurationClock(
                      activeScreentimeTopicId === activeTimerTopic.id ? screentimeElapsedSec : 0
                    )}
                  </p>
                </div>
              </div>

              <div className="space-y-2">
                <div className="flex items-center justify-between text-xs font-mono tabular-nums text-[#D6D1C7]">
                  <span>
                    Today on this topic: {getTodayMinutes(activeTimerTopic)} /{' '}
                    {activeTimerTopic.dailyScreenLimitMinutes} min limit
                  </span>
                  <span>{activeTimerTopic.totalMinutesSpent} min all-time</span>
                </div>
                <div className="h-2 bg-[#252B3D] rounded-full overflow-hidden">
                  <div
                    className={`h-full rounded-full transition-all ${
                      getTodayMinutes(activeTimerTopic) >= activeTimerTopic.dailyScreenLimitMinutes
                        ? 'bg-[#F43F5E]'
                        : 'bg-[#3B82F6]'
                    }`}
                    style={{
                      width: `${Math.min(
                        100,
                        Math.round(
                          (getTodayMinutes(activeTimerTopic) /
                            Math.max(1, activeTimerTopic.dailyScreenLimitMinutes)) *
                            100
                        )
                      )}%`,
                    }}
                  />
                </div>
              </div>

              <div className="flex flex-wrap items-center gap-2.5">
                {activeScreentimeTopicId !== activeTimerTopic.id ? (
                  <button
                    type="button"
                    onClick={() => startTopicScreentime(activeTimerTopic.id)}
                    className="inline-flex items-center gap-1.5 px-4 py-2 text-xs font-medium bg-[#2563EB] text-white rounded-lg hover:bg-[#1D4ED8] cursor-pointer whitespace-nowrap shrink-0"
                  >
                    <Play className="w-3.5 h-3.5" />
                    Start Topic Screentime
                  </button>
                ) : (
                  <>
                    {screentimeRunning ? (
                      <button
                        type="button"
                        onClick={pauseTopicScreentime}
                        className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-medium bg-[#273047] text-white rounded-lg hover:bg-[#323D59] cursor-pointer"
                      >
                        <Pause className="w-3.5 h-3.5" />
                        Pause
                      </button>
                    ) : (
                      <button
                        type="button"
                        onClick={resumeTopicScreentime}
                        className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-medium bg-[#2563EB] text-white rounded-lg hover:bg-[#1D4ED8] cursor-pointer"
                      >
                        <Play className="w-3.5 h-3.5" />
                        Resume
                      </button>
                    )}
                    <button
                      type="button"
                      onClick={stopAndSaveTopicScreentime}
                      className="inline-flex items-center gap-1.5 px-4 py-2 text-xs font-medium bg-[#059669] text-white rounded-lg hover:bg-[#047857] cursor-pointer"
                    >
                      <Square className="w-3.5 h-3.5" />
                      Stop &amp; Save Minutes
                    </button>
                    <button
                      type="button"
                      onClick={discardTopicScreentime}
                      className="px-3 py-2 text-xs text-[#A5A095] hover:text-white cursor-pointer"
                    >
                      Discard
                    </button>
                  </>
                )}

                <button
                  type="button"
                  onClick={() => logTopicScreentime(activeTimerTopic.id, 15)}
                  className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-medium border border-[#343E59] text-[#E5E0D5] rounded-lg hover:bg-[#22283A] cursor-pointer whitespace-nowrap shrink-0"
                >
                  <Clock className="w-3.5 h-3.5" />
                  +15m Quick Log
                </button>
              </div>
            </div>
          ) : (
            <p className="text-sm text-[#A5A095]">
              Pick a learning topic from your connected profiles to start tracking focused topic screentime.
            </p>
          )}
        </div>

        {/* Screentime Breakdown by Source Platform */}
        <div className="lg:col-span-5 bg-[#FFFDF9] dark:bg-[#13161F] border border-[#E3DDD2] dark:border-[#262C3D] rounded-2xl p-6 sm:p-8 flex flex-col justify-between gap-5">
          <div>
            <p className="text-xs font-mono text-[#6B665C] dark:text-[#A39E93] mb-1">
              Daily Focus Allocation
            </p>
            <h2 className="text-xl font-semibold tracking-tight text-[#111318] dark:text-[#F4F0E8] mb-5">
              Screentime by Platform
            </h2>

            {platformScreentimeSummary.length === 0 ? (
              <p className="text-sm text-[#6B665C] dark:text-[#A39E93]">
                No topic screentime logged yet today.
              </p>
            ) : (
              <div className="space-y-4">
                {platformScreentimeSummary.map(([platform, stats]) => {
                  const accent = PLATFORM_ACCENTS[platform];
                  const pct = Math.min(
                    100,
                    Math.round((stats.today / Math.max(1, stats.limit)) * 100)
                  );
                  return (
                    <div key={platform} className="space-y-1.5">
                      <div className="flex items-center justify-between text-xs">
                        <span className={`font-medium ${accent.text}`}>
                          {platform} · {stats.topics} topic{stats.topics === 1 ? '' : 's'}
                        </span>
                        <span className="font-mono tabular-nums text-[#111318] dark:text-[#F4F0E8]">
                          {stats.today} / {stats.limit} min
                        </span>
                      </div>
                      <div className="h-2 bg-[#EFEAE0] dark:bg-[#22283A] rounded-full overflow-hidden">
                        <div
                          className={`h-full rounded-full ${accent.bar}`}
                          style={{ width: `${pct}%` }}
                        />
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </div>

          <p className="text-xs text-[#6B665C] dark:text-[#A39E93] pt-4 border-t border-[#EFEAE0] dark:border-[#22283A]">
            Alerts notify you when your daily topic screentime limit is reached so scrolling stays intentional.
          </p>
        </div>
      </section>

      {/* SECTION 3: PICKED LEARNING TOPICS FROM ONLINE PROFILES */}
      <section className="space-y-5">
        <div className="flex flex-wrap items-center justify-between gap-4">
          <div className="flex flex-wrap items-center gap-1.5">
            <button
              type="button"
              onClick={() => setPlatformFilter('All')}
              className={`px-3 py-1.5 text-xs font-medium rounded-lg cursor-pointer transition-colors ${
                platformFilter === 'All'
                  ? 'bg-[#13161F] dark:bg-[#2563EB] text-[#F7F4ED]'
                  : 'bg-[#FFFDF9] dark:bg-[#13161F] border border-[#E3DDD2] dark:border-[#262C3D] text-[#5A554C] dark:text-[#A39E93] hover:text-[#111318] dark:hover:text-white'
              }`}
            >
              All Sources ({learningTopics.length})
            </button>
            {SOCIAL_PLATFORMS.filter(
              (p) =>
                p === 'YouTube' ||
                p === 'Instagram' ||
                p === 'Facebook' ||
                p === 'WhatsApp' ||
                learningTopics.some((t) => t.sourcePlatform === p)
            ).map((plat) => (
              <button
                key={plat}
                type="button"
                onClick={() => setPlatformFilter(plat)}
                className={`px-3 py-1.5 text-xs font-medium rounded-lg cursor-pointer transition-colors ${
                  platformFilter === plat
                    ? 'bg-[#13161F] dark:bg-[#2563EB] text-[#F7F4ED]'
                    : 'bg-[#FFFDF9] dark:bg-[#13161F] border border-[#E3DDD2] dark:border-[#262C3D] text-[#5A554C] dark:text-[#A39E93] hover:text-[#111318] dark:hover:text-white'
                }`}
              >
                {plat}
              </button>
            ))}
          </div>

          <div className="flex items-center gap-1.5">
            {(['all', 'queued', 'learning', 'mastered'] as const).map((st) => (
              <button
                key={st}
                type="button"
                onClick={() => setStatusFilter(st)}
                className={`px-2.5 py-1.5 text-xs font-medium rounded-lg capitalize cursor-pointer ${
                  statusFilter === st
                    ? 'bg-[#13161F] dark:bg-[#2563EB] text-[#F7F4ED]'
                    : 'bg-[#FFFDF9] dark:bg-[#13161F] border border-[#E3DDD2] dark:border-[#262C3D] text-[#5A554C] dark:text-[#A39E93]'
                }`}
              >
                {st}
              </button>
            ))}
          </div>
        </div>

        {filteredTopics.length === 0 ? (
          <div className="bg-[#FFFDF9] dark:bg-[#13161F] border border-[#E3DDD2] dark:border-[#262C3D] rounded-2xl p-12 text-center">
            <p className="text-sm text-[#5A554C] dark:text-[#A39E93] mb-4">
              No learning topics picked for this filter yet.
            </p>
            {isOwner ? (
              <button
                type="button"
                onClick={() => openNewTopic()}
                className="px-4 py-2 text-xs font-medium bg-[#1D4ED8] text-white rounded-lg cursor-pointer"
              >
                Pick Your First Topic to Learn
              </button>
            ) : null}
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            {filteredTopics.map((topic) => {
              const platAccent = PLATFORM_ACCENTS[topic.sourcePlatform];
              const catAccent = CATEGORY_ACCENTS[topic.category];
              const todayMin = getTodayMinutes(topic);
              const overLimit = todayMin >= topic.dailyScreenLimitMinutes;
              const isTiming = activeScreentimeTopicId === topic.id;

              return (
                <article
                  key={topic.id}
                  className="bg-[#FFFDF9] dark:bg-[#13161F] border border-[#E3DDD2] dark:border-[#262C3D] rounded-2xl p-6 flex flex-col justify-between gap-5"
                >
                  <div className="space-y-3">
                    <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
                      <div className="flex flex-wrap items-center gap-2 text-[#6B665C] dark:text-[#A39E93]">
                        <span className={`font-semibold ${platAccent.text}`}>
                          {topic.sourcePlatform}
                        </span>
                        <span aria-hidden="true">·</span>
                        <span className={catAccent.text}>{topic.category}</span>
                        <span aria-hidden="true">·</span>
                        <span className="capitalize">{topic.status}</span>
                        {topic.visibility === 'private' ? (
                          <>
                            <span aria-hidden="true">·</span>
                            <span className="inline-flex items-center gap-1">
                              <Lock className="w-3 h-3" /> Private
                            </span>
                          </>
                        ) : null}
                      </div>

                      {isSafeHttpUrl(topic.sourceUrl) ? (
                        <a
                          href={topic.sourceUrl}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="inline-flex items-center gap-1 text-xs font-medium text-[#1D4ED8] dark:text-[#60A5FA] hover:underline"
                        >
                          Source <ExternalLink className="w-3 h-3" />
                        </a>
                      ) : null}
                    </div>

                    <h3 className="text-lg font-semibold text-[#111318] dark:text-[#F4F0E8]">
                      {topic.title}
                    </h3>

                    {topic.notes ? (
                      <p className="text-sm text-[#5A554C] dark:text-[#B5B0A5] leading-relaxed">
                        {topic.notes}
                      </p>
                    ) : null}

                    {/* Progress & Topic Screentime Bars */}
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 pt-2">
                      <div className="space-y-1.5">
                        <div className="flex items-center justify-between text-xs">
                          <span className="text-[#6B665C] dark:text-[#A39E93]">
                            Learning Progress
                          </span>
                          <span className="font-mono tabular-nums font-medium text-[#111318] dark:text-[#F4F0E8]">
                            {topic.progress}%
                          </span>
                        </div>
                        <div className="h-1.5 bg-[#EFEAE0] dark:bg-[#22283A] rounded-full overflow-hidden">
                          <div
                            className={`h-full rounded-full ${catAccent.bar}`}
                            style={{ width: `${topic.progress}%` }}
                          />
                        </div>
                      </div>

                      <div className="space-y-1.5">
                        <div className="flex items-center justify-between text-xs">
                          <span className="text-[#6B665C] dark:text-[#A39E93]">
                            Topic Screentime Today
                          </span>
                          <span
                            className={`font-mono tabular-nums font-medium ${
                              overLimit
                                ? 'text-[#BE123C] dark:text-[#FB7185]'
                                : 'text-[#0F766E] dark:text-[#34D399]'
                            }`}
                          >
                            {todayMin} / {topic.dailyScreenLimitMinutes}m
                          </span>
                        </div>
                        <div className="h-1.5 bg-[#EFEAE0] dark:bg-[#22283A] rounded-full overflow-hidden">
                          <div
                            className={`h-full rounded-full ${
                              overLimit ? 'bg-[#BE123C]' : 'bg-[#0F766E] dark:bg-[#10B981]'
                            }`}
                            style={{
                              width: `${Math.min(
                                100,
                                Math.round(
                                  (todayMin / Math.max(1, topic.dailyScreenLimitMinutes)) * 100
                                )
                              )}%`,
                            }}
                          />
                        </div>
                      </div>
                    </div>

                    {isOwner ? (
                      <input
                        type="range"
                        min={0}
                        max={100}
                        step={5}
                        aria-label={`Learning progress for ${topic.title}`}
                        value={topic.progress}
                        onChange={(e) =>
                          quickUpdateTopicProgress(topic, Number(e.target.value))
                        }
                        className="w-full accent-[#1D4ED8] cursor-pointer"
                      />
                    ) : null}
                  </div>

                  {/* Card Action Footer */}
                  <div className="pt-4 border-t border-[#EFEAE0] dark:border-[#22283A] flex flex-wrap items-center justify-between gap-3">
                    <div className="flex flex-wrap items-center gap-2">
                      <button
                        type="button"
                        onClick={() =>
                          isTiming ? stopAndSaveTopicScreentime() : startTopicScreentime(topic.id)
                        }
                        className={`inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium rounded-lg cursor-pointer whitespace-nowrap shrink-0 ${
                          isTiming
                            ? 'bg-[#059669] text-white'
                            : 'bg-[#13161F] dark:bg-[#2563EB] text-[#F7F4ED] hover:opacity-90'
                        }`}
                      >
                        {isTiming ? (
                          <>
                            <Square className="w-3 h-3" />
                            Save ({formatDurationClock(screentimeElapsedSec)})
                          </>
                        ) : (
                          <>
                            <Play className="w-3 h-3" />
                            Start Screentime
                          </>
                        )}
                      </button>

                      <button
                        type="button"
                        onClick={() => triggerTestLearningReminder(topic.id)}
                        className="inline-flex items-center gap-1.5 px-2.5 py-1.5 text-xs font-medium border border-[#E3DDD2] dark:border-[#262C3D] text-[#4C473E] dark:text-[#D6D1C7] rounded-lg hover:bg-[#EFEAE0] dark:hover:bg-[#1E2433] cursor-pointer"
                      >
                        <Bell className="w-3 h-3" />
                        {topic.reminderEnabled
                          ? `Every ${topic.reminderMinutes}m${
                              topic.reminderTime ? ` · ${topic.reminderTime}` : ''
                            }`
                          : 'Alerts Paused'}
                      </button>
                    </div>

                    {isOwner ? (
                      <div className="flex items-center gap-1.5">
                        <button
                          type="button"
                          onClick={() => quickToggleReminder(topic)}
                          className="text-xs text-[#1D4ED8] dark:text-[#60A5FA] hover:underline px-1.5 cursor-pointer"
                        >
                          {topic.reminderEnabled ? 'Mute' : 'Enable'}
                        </button>
                        <button
                          type="button"
                          onClick={() => openEditTopic(topic)}
                          aria-label={`Edit ${topic.title}`}
                          className="p-1.5 text-[#5A554C] dark:text-[#A39E93] hover:text-[#111318] dark:hover:text-white border border-[#E3DDD2] dark:border-[#262C3D] rounded-lg cursor-pointer"
                        >
                          <Edit2 className="w-3.5 h-3.5" />
                        </button>
                        <button
                          type="button"
                          onClick={() => deleteLearningTopic(topic.id)}
                          aria-label={`Delete ${topic.title}`}
                          className="p-1.5 text-[#5A554C] dark:text-[#A39E93] hover:text-[#BE123C] dark:hover:text-[#FB7185] border border-[#E3DDD2] dark:border-[#262C3D] rounded-lg cursor-pointer"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      </div>
                    ) : null}
                  </div>
                </article>
              );
            })}
          </div>
        )}
      </section>

      {/* Connect Online Profile Modal */}
      {connModalOpen ? (
        <div
          className="fixed inset-0 z-50 bg-[#111318]/55 backdrop-blur-sm flex items-center justify-center p-4"
          role="dialog"
          aria-modal="true"
        >
          <div className="bg-[#FFFDF9] dark:bg-[#13161F] border border-[#E3DDD2] dark:border-[#262C3D] rounded-2xl max-w-md w-full p-6 space-y-5">
            <div className="flex items-center justify-between">
              <h3 className="text-lg font-semibold text-[#111318] dark:text-[#F4F0E8]">
                {editingConn ? `Edit ${editingConn.platform}` : 'Connect Online Profile'}
              </h3>
              <button
                type="button"
                onClick={() => setConnModalOpen(false)}
                className="p-1.5 text-[#6B665C] dark:text-[#A39E93] hover:text-[#111318] dark:hover:text-white rounded-lg cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <form onSubmit={handleSaveConnection} className="space-y-4">
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-medium text-[#4C473E] dark:text-[#D6D1C7] mb-1">
                    Platform
                  </label>
                  <select
                    value={cPlatform}
                    onChange={(e) => setCPlatform(e.target.value as SocialPlatform)}
                    className="w-full px-3 py-2 text-sm bg-white dark:bg-[#1B2030] border border-[#DFD8CA] dark:border-[#2A3248] text-[#111318] dark:text-[#F4F0E8] rounded-lg"
                  >
                    {SOCIAL_PLATFORMS.map((p) => (
                      <option key={p} value={p}>
                        {p}
                      </option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className="block text-xs font-medium text-[#4C473E] dark:text-[#D6D1C7] mb-1">
                    Daily Budget (min)
                  </label>
                  <input
                    type="number"
                    min={0}
                    max={1440}
                    required
                    value={cBudget}
                    onChange={(e) => setCBudget(Number(e.target.value))}
                    className="w-full px-3 py-2 text-sm bg-white dark:bg-[#1B2030] border border-[#DFD8CA] dark:border-[#2A3248] text-[#111318] dark:text-[#F4F0E8] rounded-lg"
                  />
                </div>
              </div>

              <div>
                <label className="block text-xs font-medium text-[#4C473E] dark:text-[#D6D1C7] mb-1">
                  Handle / Group / Channel Name
                </label>
                <input
                  type="text"
                  required
                  maxLength={100}
                  value={cHandle}
                  onChange={(e) => setCHandle(e.target.value)}
                  placeholder="@myrtle_studio or Study Group"
                  className="w-full px-3 py-2 text-sm bg-white dark:bg-[#1B2030] border border-[#DFD8CA] dark:border-[#2A3248] text-[#111318] dark:text-[#F4F0E8] rounded-lg"
                />
              </div>

              <div>
                <label className="block text-xs font-medium text-[#4C473E] dark:text-[#D6D1C7] mb-1">
                  Profile / Channel URL
                </label>
                <input
                  type="url"
                  maxLength={500}
                  value={cUrl}
                  onChange={(e) => setCUrl(e.target.value)}
                  placeholder="https://www.youtube.com/@..."
                  className="w-full px-3 py-2 text-sm bg-white dark:bg-[#1B2030] border border-[#DFD8CA] dark:border-[#2A3248] text-[#111318] dark:text-[#F4F0E8] rounded-lg"
                />
              </div>

              <div>
                <label className="block text-xs font-medium text-[#4C473E] dark:text-[#D6D1C7] mb-1">
                  What You Pick Up &amp; Learn Here
                </label>
                <textarea
                  rows={2}
                  maxLength={300}
                  value={cPurpose}
                  onChange={(e) => setCPurpose(e.target.value)}
                  placeholder="Saved tutorials, study playlists, creative references..."
                  className="w-full px-3 py-2 text-sm bg-white dark:bg-[#1B2030] border border-[#DFD8CA] dark:border-[#2A3248] text-[#111318] dark:text-[#F4F0E8] rounded-lg"
                />
              </div>

              <div className="flex items-center justify-between pt-2">
                <button
                  type="button"
                  onClick={() =>
                    setCVisibility(cVisibility === 'public' ? 'private' : 'public')
                  }
                  className="px-3 py-1.5 text-xs font-medium border border-[#DFD8CA] dark:border-[#2A3248] bg-white dark:bg-[#1B2030] text-[#111318] dark:text-[#F4F0E8] rounded-lg cursor-pointer"
                >
                  {cVisibility === 'public' ? 'Public Profile' : 'Private Only'}
                </button>
                <div className="flex gap-2">
                  <button
                    type="button"
                    onClick={() => setConnModalOpen(false)}
                    className="px-4 py-2 text-xs font-medium border border-[#DFD8CA] dark:border-[#2A3248] text-[#4C473E] dark:text-[#D6D1C7] rounded-lg cursor-pointer"
                  >
                    Cancel
                  </button>
                  <button
                    type="submit"
                    className="px-4 py-2 text-xs font-medium bg-[#1D4ED8] text-white rounded-lg cursor-pointer"
                  >
                    Save Connection
                  </button>
                </div>
              </div>
            </form>
          </div>
        </div>
      ) : null}

      {/* Add/Edit Learning Topic Modal */}
      {topicModalOpen ? (
        <div
          className="fixed inset-0 z-50 bg-[#111318]/55 backdrop-blur-sm flex items-center justify-center p-4 overflow-y-auto"
          role="dialog"
          aria-modal="true"
        >
          <div className="bg-[#FFFDF9] dark:bg-[#13161F] border border-[#E3DDD2] dark:border-[#262C3D] rounded-2xl max-w-lg w-full p-6 space-y-5 my-8">
            <div className="flex items-center justify-between">
              <h3 className="text-lg font-semibold text-[#111318] dark:text-[#F4F0E8]">
                {editingTopic ? 'Edit Learning Topic' : 'Pick a Topic to Learn'}
              </h3>
              <button
                type="button"
                onClick={() => setTopicModalOpen(false)}
                className="p-1.5 text-[#6B665C] dark:text-[#A39E93] hover:text-[#111318] dark:hover:text-white rounded-lg cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <form onSubmit={handleSaveTopic} className="space-y-4">
              <div>
                <label className="block text-xs font-medium text-[#4C473E] dark:text-[#D6D1C7] mb-1">
                  Topic You Want to Learn
                </label>
                <input
                  type="text"
                  required
                  maxLength={160}
                  value={tTitle}
                  onChange={(e) => setTTitle(e.target.value)}
                  placeholder="e.g., Gouache botanical lighting study"
                  className="w-full px-3 py-2 text-sm bg-white dark:bg-[#1B2030] border border-[#DFD8CA] dark:border-[#2A3248] text-[#111318] dark:text-[#F4F0E8] rounded-lg"
                />
              </div>

              <div className="grid grid-cols-2 sm:grid-cols-3 gap-3">
                <div>
                  <label className="block text-xs font-medium text-[#4C473E] dark:text-[#D6D1C7] mb-1">
                    Source App
                  </label>
                  <select
                    value={tPlatform}
                    onChange={(e) => setTPlatform(e.target.value as SocialPlatform)}
                    className="w-full px-2.5 py-2 text-sm bg-white dark:bg-[#1B2030] border border-[#DFD8CA] dark:border-[#2A3248] text-[#111318] dark:text-[#F4F0E8] rounded-lg"
                  >
                    {SOCIAL_PLATFORMS.map((p) => (
                      <option key={p} value={p}>
                        {p}
                      </option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className="block text-xs font-medium text-[#4C473E] dark:text-[#D6D1C7] mb-1">
                    Category
                  </label>
                  <select
                    value={tCategory}
                    onChange={(e) => setTCategory(e.target.value as LifeCategory)}
                    className="w-full px-2.5 py-2 text-sm bg-white dark:bg-[#1B2030] border border-[#DFD8CA] dark:border-[#2A3248] text-[#111318] dark:text-[#F4F0E8] rounded-lg"
                  >
                    {LIFE_CATEGORIES.map((c) => (
                      <option key={c} value={c}>
                        {c}
                      </option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className="block text-xs font-medium text-[#4C473E] dark:text-[#D6D1C7] mb-1">
                    Status
                  </label>
                  <select
                    value={tStatus}
                    onChange={(e) => setTStatus(e.target.value as LearningStatus)}
                    className="w-full px-2.5 py-2 text-sm bg-white dark:bg-[#1B2030] border border-[#DFD8CA] dark:border-[#2A3248] text-[#111318] dark:text-[#F4F0E8] rounded-lg"
                  >
                    <option value="queued">Queued</option>
                    <option value="learning">Learning</option>
                    <option value="mastered">Mastered</option>
                  </select>
                </div>
              </div>

              <div>
                <label className="block text-xs font-medium text-[#4C473E] dark:text-[#D6D1C7] mb-1">
                  Video / Post / Group Link
                </label>
                <input
                  type="url"
                  maxLength={500}
                  value={tSourceUrl}
                  onChange={(e) => setTSourceUrl(e.target.value)}
                  placeholder="https://youtube.com/watch?v=..."
                  className="w-full px-3 py-2 text-sm bg-white dark:bg-[#1B2030] border border-[#DFD8CA] dark:border-[#2A3248] text-[#111318] dark:text-[#F4F0E8] rounded-lg"
                />
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                <div>
                  <label className="block text-xs font-medium text-[#4C473E] dark:text-[#D6D1C7] mb-1">
                    Notify Every (min)
                  </label>
                  <select
                    value={tReminderMinutes}
                    onChange={(e) => setTReminderMinutes(Number(e.target.value))}
                    className="w-full px-2.5 py-2 text-sm bg-white dark:bg-[#1B2030] border border-[#DFD8CA] dark:border-[#2A3248] text-[#111318] dark:text-[#F4F0E8] rounded-lg"
                  >
                    <option value={15}>Every 15 min</option>
                    <option value={30}>Every 30 min</option>
                    <option value={45}>Every 45 min</option>
                    <option value={60}>Every 1 hour</option>
                    <option value={120}>Every 2 hours</option>
                    <option value={240}>Every 4 hours</option>
                    <option value={0}>Off</option>
                  </select>
                </div>
                <div>
                  <label className="block text-xs font-medium text-[#4C473E] dark:text-[#D6D1C7] mb-1">
                    Daily Alarm Time
                  </label>
                  <input
                    type="time"
                    value={tReminderTime}
                    onChange={(e) => setTReminderTime(e.target.value)}
                    className="w-full px-2.5 py-2 text-sm bg-white dark:bg-[#1B2030] border border-[#DFD8CA] dark:border-[#2A3248] text-[#111318] dark:text-[#F4F0E8] rounded-lg"
                  />
                </div>
                <div>
                  <label className="block text-xs font-medium text-[#4C473E] dark:text-[#D6D1C7] mb-1">
                    Daily Screentime Cap (m)
                  </label>
                  <input
                    type="number"
                    min={5}
                    max={720}
                    required
                    value={tDailyLimit}
                    onChange={(e) => setTDailyLimit(Number(e.target.value))}
                    className="w-full px-2.5 py-2 text-sm bg-white dark:bg-[#1B2030] border border-[#DFD8CA] dark:border-[#2A3248] text-[#111318] dark:text-[#F4F0E8] rounded-lg"
                  />
                </div>
              </div>

              <div>
                <label className="block text-xs font-medium text-[#4C473E] dark:text-[#D6D1C7] mb-1">
                  Progress ({tProgress}%)
                </label>
                <input
                  type="range"
                  min={0}
                  max={100}
                  step={5}
                  value={tProgress}
                  onChange={(e) => setTProgress(Number(e.target.value))}
                  className="w-full accent-[#1D4ED8]"
                />
              </div>

              <div>
                <label className="block text-xs font-medium text-[#4C473E] dark:text-[#D6D1C7] mb-1">
                  Study Notes / Takeaways
                </label>
                <textarea
                  rows={3}
                  maxLength={2000}
                  value={tNotes}
                  onChange={(e) => setTNotes(e.target.value)}
                  placeholder="What specifically do you want to master from this link?"
                  className="w-full px-3 py-2 text-sm bg-white dark:bg-[#1B2030] border border-[#DFD8CA] dark:border-[#2A3248] text-[#111318] dark:text-[#F4F0E8] rounded-lg"
                />
              </div>

              <div className="flex flex-wrap items-center justify-between gap-2 pt-2">
                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={() => setTReminderEnabled((prev) => !prev)}
                    className={`px-3 py-1.5 text-xs font-medium border rounded-lg cursor-pointer ${
                      tReminderEnabled
                        ? 'bg-[#13161F] dark:bg-[#2563EB] text-white border-transparent'
                        : 'bg-white dark:bg-[#1B2030] border-[#DFD8CA] dark:border-[#2A3248] text-[#4C473E] dark:text-[#D6D1C7]'
                    }`}
                  >
                    {tReminderEnabled ? 'Notifications On' : 'Notifications Off'}
                  </button>
                  <button
                    type="button"
                    onClick={() =>
                      setTVisibility(tVisibility === 'public' ? 'private' : 'public')
                    }
                    className="px-3 py-1.5 text-xs font-medium border border-[#DFD8CA] dark:border-[#2A3248] bg-white dark:bg-[#1B2030] text-[#111318] dark:text-[#F4F0E8] rounded-lg cursor-pointer"
                  >
                    {tVisibility === 'public' ? 'Public' : 'Private'}
                  </button>
                </div>

                <div className="flex gap-2">
                  <button
                    type="button"
                    onClick={() => setTopicModalOpen(false)}
                    className="px-4 py-2 text-xs font-medium border border-[#DFD8CA] dark:border-[#2A3248] text-[#4C473E] dark:text-[#D6D1C7] rounded-lg cursor-pointer"
                  >
                    Cancel
                  </button>
                  <button
                    type="submit"
                    className="px-4 py-2 text-xs font-medium bg-[#1D4ED8] text-white rounded-lg cursor-pointer"
                  >
                    Save Topic
                  </button>
                </div>
              </div>
            </form>
          </div>
        </div>
      ) : null}
    </div>
  );
};
