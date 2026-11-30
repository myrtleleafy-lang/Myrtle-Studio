import React, { useMemo, useState } from 'react';
import {
  Check,
  Edit2,
  Lock,
  Plus,
  Search,
  Trash2,
  Upload,
  X,
} from 'lucide-react';
import { useLife } from '../context/LifeContext';
import { formatDisplayDate, getTodayIsoDate, processUploadedMedia } from '../lib/media';
import { CATEGORY_ACCENTS } from '../lib/theme';
import {
  LIFE_CATEGORIES,
  type Habit,
  type HabitFrequency,
  type LifeCategory,
  type Milestone,
  type MilestoneStatus,
  type MilestoneSubPage,
  type MilestoneType,
  type PriorityLevel,
  type Visibility,
} from '../types/models';
import { ImageWithFallback } from './ImageWithFallback';
import { ThemeToggle } from './ThemeToggle';

interface MilestonesViewProps {
  subPage: MilestoneSubPage;
  onChangeSubPage: (page: MilestoneSubPage) => void;
  onOpenCommandPalette: () => void;
}

const SUB_PAGES: Array<{ id: MilestoneSubPage; label: string; subtitle: string }> = [
  {
    id: 'progress',
    label: '01. Progress & Timeline',
    subtitle: 'Life category mastery, active streaks, and milestone timeline',
  },
  {
    id: 'bucket-list',
    label: '02. Visual Bucket List',
    subtitle: 'Long-term dreams with target dates, priorities, and reflections',
  },
  {
    id: 'habits',
    label: '03. Habit Grid & Heatmap',
    subtitle: 'Daily habit check-ins and interactive 365-day consistency map',
  },
];

export const MilestonesView: React.FC<MilestonesViewProps> = ({
  subPage,
  onChangeSubPage,
  onOpenCommandPalette,
}) => {
  const {
    isOwner,
    milestones,
    habits,
    habitLogs,
    notify,
    saveMilestone,
    deleteMilestone,
    saveHabit,
    deleteHabit,
    toggleHabitLog,
  } = useLife();

  // Filters & Sorting
  const [categoryFilter, setCategoryFilter] = useState<'All' | LifeCategory>('All');
  const [sortOrder, setSortOrder] = useState<'progress' | 'target' | 'achieved'>('progress');
  const [bucketStatusFilter, setBucketStatusFilter] = useState<'all' | MilestoneStatus>('all');
  const [priorityFilter, setPriorityFilter] = useState<'all' | PriorityLevel>('all');
  const [heatmapHabitFilter, setHeatmapHabitFilter] = useState<string>('all');
  const [hoveredCell, setHoveredCell] = useState<{ date: string; count: number } | null>(null);
  const [inspectedDate, setInspectedDate] = useState<string | null>(null);

  // Milestone / Bucket Item Modal State
  const [milestoneModalOpen, setMilestoneModalOpen] = useState(false);
  const [editingMilestone, setEditingMilestone] = useState<Milestone | null>(null);
  const [mTitle, setMTitle] = useState('');
  const [mDesc, setMDesc] = useState('');
  const [mCategory, setMCategory] = useState<LifeCategory>('Personal');
  const [mType, setMType] = useState<MilestoneType>('milestone');
  const [mStatus, setMStatus] = useState<MilestoneStatus>('in_progress');
  const [mProgress, setMProgress] = useState(25);
  const [mPriority, setMPriority] = useState<PriorityLevel>('medium');
  const [mTargetDate, setMTargetDate] = useState('');
  const [mAchievedDate, setMAchievedDate] = useState('');
  const [mReflection, setMReflection] = useState('');
  const [mImageUrl, setMImageUrl] = useState('');
  const [mVisibility, setMVisibility] = useState<Visibility>('public');

  // Habit Modal State
  const [habitModalOpen, setHabitModalOpen] = useState(false);
  const [editingHabit, setEditingHabit] = useState<Habit | null>(null);
  const [hTitle, setHTitle] = useState('');
  const [hCategory, setHCategory] = useState<LifeCategory>('Health');
  const [hFreq, setHFreq] = useState<HabitFrequency>('daily');
  const [hVisibility, setHVisibility] = useState<Visibility>('public');

  const openNewMilestone = (defaultType: MilestoneType) => {
    setEditingMilestone(null);
    setMTitle('');
    setMDesc('');
    setMCategory(categoryFilter === 'All' ? 'Personal' : categoryFilter);
    setMType(defaultType);
    setMStatus('in_progress');
    setMProgress(defaultType === 'bucket_item' ? 10 : 30);
    setMPriority('medium');
    setMTargetDate('');
    setMAchievedDate('');
    setMReflection('');
    setMImageUrl('');
    setMVisibility('public');
    setMilestoneModalOpen(true);
  };

  const openEditMilestone = (m: Milestone) => {
    setEditingMilestone(m);
    setMTitle(m.title);
    setMDesc(m.description || '');
    setMCategory(m.category);
    setMType(m.type);
    setMStatus(m.status);
    setMProgress(m.progress);
    setMPriority(m.priority || 'medium');
    setMTargetDate(m.targetDate || '');
    setMAchievedDate(m.achievedDate || '');
    setMReflection(m.reflection || '');
    setMImageUrl(m.imageUrl || '');
    setMVisibility(m.visibility);
    setMilestoneModalOpen(true);
  };

  const handleMilestoneImageUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    try {
      const res = await processUploadedMedia(file);
      setMImageUrl(res.dataUrl);
    } catch (err) {
      notify(err instanceof Error ? err.message : 'Upload failed', 'error');
    }
  };

  const handleSaveMilestone = async (e: React.FormEvent) => {
    e.preventDefault();
    const resolvedProgress = mStatus === 'achieved' ? 100 : mProgress;
    await saveMilestone(
      {
        title: mTitle,
        description: mDesc,
        category: mCategory,
        type: mType,
        status: mStatus,
        progress: resolvedProgress,
        priority: mPriority,
        targetDate: mTargetDate,
        achievedDate: mStatus === 'achieved' ? mAchievedDate || getTodayIsoDate() : mAchievedDate,
        reflection: mReflection,
        imageUrl: mImageUrl,
        visibility: mVisibility,
      },
      editingMilestone?.id
    );
    setMilestoneModalOpen(false);
  };

  const quickUpdateProgress = (m: Milestone, nextProgress: number) => {
    const clamped = Math.max(0, Math.min(100, nextProgress));
    const nextStatus: MilestoneStatus =
      clamped >= 100 ? 'achieved' : clamped > 0 ? 'in_progress' : 'planned';
    saveMilestone(
      {
        title: m.title,
        description: m.description,
        category: m.category,
        type: m.type,
        status: nextStatus,
        progress: clamped,
        priority: m.priority,
        targetDate: m.targetDate,
        achievedDate:
          nextStatus === 'achieved' ? m.achievedDate || getTodayIsoDate() : m.achievedDate,
        reflection: m.reflection,
        imageUrl: m.imageUrl,
        visibility: m.visibility,
      },
      m.id
    );
  };

  const openNewHabit = () => {
    setEditingHabit(null);
    setHTitle('');
    setHCategory('Health');
    setHFreq('daily');
    setHVisibility('public');
    setHabitModalOpen(true);
  };

  const openEditHabit = (h: Habit) => {
    setEditingHabit(h);
    setHTitle(h.title);
    setHCategory(h.category);
    setHFreq(h.targetFrequency);
    setHVisibility(h.visibility);
    setHabitModalOpen(true);
  };

  const handleSaveHabit = async (e: React.FormEvent) => {
    e.preventDefault();
    await saveHabit(
      {
        title: hTitle,
        category: hCategory,
        targetFrequency: hFreq,
        currentStreak: editingHabit?.currentStreak ?? 0,
        bestStreak: editingHabit?.bestStreak ?? 0,
        visibility: hVisibility,
      },
      editingHabit?.id
    );
    setHabitModalOpen(false);
  };

  const categoryStats = useMemo(() => {
    return LIFE_CATEGORIES.map((cat) => {
      const items = milestones.filter((m) => m.category === cat);
      const avg =
        items.length > 0
          ? Math.round(items.reduce((s, m) => s + m.progress, 0) / items.length)
          : 0;
      const done = items.filter((m) => m.status === 'achieved').length;
      return { category: cat, count: items.length, done, avg };
    });
  }, [milestones]);

  const filteredMilestones = useMemo(() => {
    return milestones
      .filter((m) => categoryFilter === 'All' || m.category === categoryFilter)
      .sort((a, b) => {
        if (sortOrder === 'target') {
          return (a.targetDate || '9999-12-31').localeCompare(b.targetDate || '9999-12-31');
        }
        if (sortOrder === 'achieved') {
          if (a.status === 'achieved' && b.status !== 'achieved') return -1;
          if (a.status !== 'achieved' && b.status === 'achieved') return 1;
        }
        return (b.progress || 0) - (a.progress || 0);
      });
  }, [milestones, categoryFilter, sortOrder]);

  const bucketItems = useMemo(() => {
    return milestones
      .filter((m) => m.type === 'bucket_item')
      .filter((m) => {
        const catOk = categoryFilter === 'All' || m.category === categoryFilter;
        const statusOk = bucketStatusFilter === 'all' || m.status === bucketStatusFilter;
        const prioOk = priorityFilter === 'all' || (m.priority || 'medium') === priorityFilter;
        return catOk && statusOk && prioOk;
      });
  }, [milestones, categoryFilter, bucketStatusFilter, priorityFilter]);

  const completedLogsMap = useMemo(() => {
    const map = new Map<string, Set<string>>();
    habitLogs.forEach((log) => {
      if (!log.completed) return;
      if (heatmapHabitFilter !== 'all' && log.habitId !== heatmapHabitFilter) return;
      if (!map.has(log.date)) map.set(log.date, new Set());
      map.get(log.date)!.add(log.habitId);
    });
    return map;
  }, [habitLogs, heatmapHabitFilter]);

  const allLogsByDate = useMemo(() => {
    const map = new Map<string, string[]>();
    habitLogs.forEach((log) => {
      if (!log.completed) return;
      if (!map.has(log.date)) map.set(log.date, []);
      map.get(log.date)!.push(log.habitId);
    });
    return map;
  }, [habitLogs]);

  const last7Days = useMemo(() => {
    const days: Array<{ iso: string; shortLabel: string; dayNum: string }> = [];
    const today = new Date();
    for (let i = 6; i >= 0; i -= 1) {
      const d = new Date(today);
      d.setDate(today.getDate() - i);
      const iso = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(
        d.getDate()
      ).padStart(2, '0')}`;
      days.push({
        iso,
        shortLabel: d.toLocaleDateString('en-US', { weekday: 'short' }),
        dayNum: String(d.getDate()),
      });
    }
    return days;
  }, []);

  const { heatmapWeeks, monthMarkers } = useMemo(() => {
    const weeks: Array<Array<{ date: string; count: number }>> = [];
    const markers: Array<{ weekIdx: number; label: string }> = [];
    const today = new Date();
    const start = new Date(today);
    start.setDate(today.getDate() - 51 * 7 - today.getDay());
    let lastMonth = -1;

    for (let w = 0; w < 52; w += 1) {
      const col: Array<{ date: string; count: number }> = [];
      const weekFirst = new Date(start);
      weekFirst.setDate(start.getDate() + w * 7);
      if (weekFirst.getMonth() !== lastMonth) {
        markers.push({
          weekIdx: w,
          label: weekFirst.toLocaleDateString('en-US', { month: 'short' }),
        });
        lastMonth = weekFirst.getMonth();
      }
      for (let d = 0; d < 7; d += 1) {
        const cur = new Date(start);
        cur.setDate(start.getDate() + w * 7 + d);
        if (cur > today) {
          col.push({ date: '', count: -1 });
        } else {
          const iso = `${cur.getFullYear()}-${String(cur.getMonth() + 1).padStart(
            2,
            '0'
          )}-${String(cur.getDate()).padStart(2, '0')}`;
          const count = completedLogsMap.get(iso)?.size || 0;
          col.push({ date: iso, count });
        }
      }
      weeks.push(col);
    }
    return { heatmapWeeks: weeks, monthMarkers: markers };
  }, [completedLogsMap]);

  const activeSubInfo = SUB_PAGES.find((p) => p.id === subPage) || SUB_PAGES[0];

  return (
    <div className="max-w-7xl mx-auto px-6 py-10 space-y-8">
      {/* Sub-Page Header & 3-Page Switcher */}
      <div className="border-b border-[#E3DDD2] dark:border-[#262C3D] pb-6 space-y-6">
        <div className="flex flex-wrap items-end justify-between gap-4">
          <div>
            <p className="text-xs font-mono text-[#1D4ED8] dark:text-[#93C5FD] mb-1">
              Life Activities &amp; Milestones
            </p>
            <h1 className="text-3xl font-semibold tracking-tight text-[#111318] dark:text-[#F4F0E8]">
              {activeSubInfo.label}
            </h1>
            <p className="text-sm text-[#5A554C] dark:text-[#A39E93] mt-1">{activeSubInfo.subtitle}</p>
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
              subPage === 'habits' ? (
                <button
                  type="button"
                  onClick={openNewHabit}
                  className="inline-flex items-center gap-1.5 px-4 py-2 text-xs font-medium bg-[#1D4ED8] dark:bg-[#2563EB] text-white rounded-lg hover:bg-[#1E40AF] dark:hover:bg-[#1D4ED8] transition-colors cursor-pointer whitespace-nowrap shrink-0"
                >
                  <Plus className="w-3.5 h-3.5" />
                  Add Habit
                </button>
              ) : (
                <button
                  type="button"
                  onClick={() =>
                    openNewMilestone(subPage === 'bucket-list' ? 'bucket_item' : 'milestone')
                  }
                  className="inline-flex items-center gap-1.5 px-4 py-2 text-xs font-medium bg-[#1D4ED8] dark:bg-[#2563EB] text-white rounded-lg hover:bg-[#1E40AF] dark:hover:bg-[#1D4ED8] transition-colors cursor-pointer whitespace-nowrap shrink-0"
                >
                  <Plus className="w-3.5 h-3.5" />
                  {subPage === 'bucket-list' ? 'Add Bucket Goal' : 'Add Milestone'}
                </button>
              )
            ) : null}
          </div>
        </div>

        {/* 3 Distinct Sub-Pages Tab Switcher */}
        <div className="flex flex-wrap items-center gap-1.5 p-1.5 bg-[#EAE4D8] dark:bg-[#181D2B] rounded-xl w-fit">
          {SUB_PAGES.map((page) => {
            const active = subPage === page.id;
            return (
              <button
                key={page.id}
                type="button"
                onClick={() => onChangeSubPage(page.id)}
                className={`px-4 py-2 text-xs font-medium rounded-lg transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                  active
                    ? 'bg-[#13161F] dark:bg-[#2563EB] text-[#F7F4ED] dark:text-white shadow-sm'
                    : 'text-[#5A554C] dark:text-[#A39E93] hover:text-[#111318] dark:hover:text-[#F4F0E8]'
                }`}
              >
                {page.label}
              </button>
            );
          })}
        </div>
      </div>

      {/* =================================================================== */}
      {/* PAGE 1: Category Progress, Streaks & Milestone Timeline             */}
      {/* =================================================================== */}
      {subPage === 'progress' ? (
        <div className="space-y-10">
          <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-6 gap-4">
            {categoryStats.map((stat) => {
              const selected = categoryFilter === stat.category;
              const accent = CATEGORY_ACCENTS[stat.category];
              const r = 16;
              const c = 2 * Math.PI * r;
              const offset = c * (1 - stat.avg / 100);
              return (
                <button
                  key={stat.category}
                  type="button"
                  onClick={() =>
                    setCategoryFilter(selected ? 'All' : stat.category)
                  }
                  className={`text-left p-4 rounded-2xl border transition-all cursor-pointer ${
                    selected
                      ? 'bg-[#13161F] dark:bg-[#171C28] text-[#F7F4ED] border-[#13161F] dark:border-[#60A5FA]'
                      : 'bg-[#FFFDF9] dark:bg-[#13161F] text-[#111318] dark:text-[#F4F0E8] border-[#E3DDD2] dark:border-[#262C3D] hover:border-[#111318] dark:hover:border-[#60A5FA]'
                  }`}
                >
                  <div className="flex items-center justify-between gap-2 mb-3">
                    <p
                      className={`text-xs font-medium ${
                        selected ? 'text-[#D6D1C7]' : accent.text
                      }`}
                    >
                      {stat.category}
                    </p>
                    <svg width="38" height="38" className="-rotate-90 shrink-0" aria-hidden="true">
                      <circle
                        cx="19"
                        cy="19"
                        r={r}
                        className={selected ? 'stroke-[#262B38]' : 'stroke-[#EFEAE0] dark:stroke-[#262C3D]'}
                        strokeWidth="3.5"
                        fill="none"
                      />
                      <circle
                        cx="19"
                        cy="19"
                        r={r}
                        stroke={accent.hex}
                        strokeWidth="3.5"
                        strokeLinecap="round"
                        fill="none"
                        strokeDasharray={c}
                        strokeDashoffset={offset}
                      />
                    </svg>
                  </div>
                  <p className="text-2xl font-semibold font-mono tabular-nums mb-1">
                    {stat.avg}%
                  </p>
                  <p
                    className={`text-[11px] font-mono tabular-nums ${
                      selected ? 'text-[#A5A095]' : 'text-[#6B665C] dark:text-[#A39E93]'
                    }`}
                  >
                    {stat.done}/{stat.count} achieved
                  </p>
                </button>
              );
            })}
          </div>

          <div className="flex flex-wrap items-center justify-between gap-4">
            <div className="flex flex-wrap items-center gap-2">
              <button
                type="button"
                onClick={() => setCategoryFilter('All')}
                className={`px-3 py-1.5 text-xs font-medium rounded-lg cursor-pointer transition-colors ${
                  categoryFilter === 'All'
                    ? 'bg-[#13161F] dark:bg-[#2563EB] text-[#F7F4ED] dark:text-white'
                    : 'bg-[#FFFDF9] dark:bg-[#13161F] border border-[#E3DDD2] dark:border-[#262C3D] text-[#5A554C] dark:text-[#A39E93] hover:text-[#111318] dark:hover:text-[#F4F0E8]'
                }`}
              >
                All Categories ({milestones.length})
              </button>
              {LIFE_CATEGORIES.map((cat) => (
                <button
                  key={cat}
                  type="button"
                  onClick={() => setCategoryFilter(cat)}
                  className={`px-3 py-1.5 text-xs font-medium rounded-lg cursor-pointer transition-colors ${
                    categoryFilter === cat
                      ? 'bg-[#13161F] dark:bg-[#2563EB] text-[#F7F4ED] dark:text-white'
                      : 'bg-[#FFFDF9] dark:bg-[#13161F] border border-[#E3DDD2] dark:border-[#262C3D] text-[#5A554C] dark:text-[#A39E93] hover:text-[#111318] dark:hover:text-[#F4F0E8]'
                  }`}
                >
                  {cat}
                </button>
              ))}
            </div>

            <div className="flex items-center gap-3">
              <select
                value={sortOrder}
                onChange={(e) => setSortOrder(e.target.value as 'progress' | 'target' | 'achieved')}
                aria-label="Sort milestones"
                className="px-3 py-1.5 text-xs font-medium bg-[#FFFDF9] dark:bg-[#13161F] border border-[#E3DDD2] dark:border-[#262C3D] rounded-lg text-[#111318] dark:text-[#F4F0E8]"
              >
                <option value="progress">Sort: Highest Progress</option>
                <option value="target">Sort: Soonest Target Date</option>
                <option value="achieved">Sort: Achieved First</option>
              </select>
              <p className="text-xs text-[#6B665C] dark:text-[#A39E93] font-mono tabular-nums">
                {filteredMilestones.length} items
              </p>
            </div>
          </div>

          {filteredMilestones.length === 0 ? (
            <div className="bg-[#FFFDF9] dark:bg-[#13161F] border border-[#E3DDD2] dark:border-[#262C3D] rounded-2xl p-12 text-center">
              <p className="text-sm text-[#5A554C] dark:text-[#A39E93] mb-4">
                No milestones in this category yet.
              </p>
              {isOwner ? (
                <button
                  type="button"
                  onClick={() => openNewMilestone('milestone')}
                  className="px-4 py-2 text-xs font-medium bg-[#1D4ED8] dark:bg-[#2563EB] text-white rounded-lg cursor-pointer"
                >
                  Log First Milestone
                </button>
              ) : null}
            </div>
          ) : (
            <div className="space-y-4">
              {filteredMilestones.map((m) => {
                const accent = CATEGORY_ACCENTS[m.category];
                return (
                  <div
                    key={m.id}
                    className="bg-[#FFFDF9] dark:bg-[#13161F] border border-[#E3DDD2] dark:border-[#262C3D] rounded-2xl p-6 flex flex-col lg:flex-row lg:items-center justify-between gap-6"
                  >
                    <div className="flex items-start gap-5 min-w-0 flex-1">
                      {m.imageUrl ? (
                        <div className="w-20 h-20 rounded-xl overflow-hidden border border-[#E3DDD2] dark:border-[#262C3D] shrink-0 hidden sm:block">
                          <ImageWithFallback
                            src={m.imageUrl}
                            alt={m.title}
                            className="w-full h-full object-cover"
                          />
                        </div>
                      ) : null}

                      <div className="min-w-0 flex-1 space-y-2">
                        <div className="flex flex-wrap items-center gap-2 text-xs text-[#6B665C] dark:text-[#A39E93]">
                          <span className={`font-medium ${accent.text}`}>{m.category}</span>
                          <span aria-hidden="true">·</span>
                          <span>{m.type === 'bucket_item' ? 'Bucket Goal' : 'Milestone'}</span>
                          <span aria-hidden="true">·</span>
                          <span
                            className={
                              m.status === 'achieved'
                                ? 'text-[#0F766E] dark:text-[#34D399] font-medium'
                                : m.status === 'in_progress'
                                ? 'text-[#1D4ED8] dark:text-[#93C5FD] font-medium'
                                : 'text-[#6B665C] dark:text-[#A39E93]'
                            }
                          >
                            {m.status === 'achieved'
                              ? 'Achieved'
                              : m.status === 'in_progress'
                              ? 'In Progress'
                              : 'Planned'}
                          </span>
                          {m.targetDate ? (
                            <>
                              <span aria-hidden="true">·</span>
                              <span className="font-mono tabular-nums">
                                Target {formatDisplayDate(m.targetDate)}
                              </span>
                            </>
                          ) : null}
                          {m.visibility === 'private' ? (
                            <>
                              <span aria-hidden="true">·</span>
                              <span className="inline-flex items-center gap-1 text-[#4C473E] dark:text-[#B5B0A5]">
                                <Lock className="w-3 h-3" /> Private
                              </span>
                            </>
                          ) : null}
                        </div>

                        <h3 className="text-lg font-semibold text-[#111318] dark:text-[#F4F0E8]">{m.title}</h3>
                        {m.description ? (
                          <p className="text-sm text-[#5A554C] dark:text-[#B5B0A5] leading-relaxed max-w-3xl">
                            {m.description}
                          </p>
                        ) : null}
                        {m.reflection ? (
                          <p className="font-serif italic text-sm text-[#3A362E] dark:text-[#D6D1C7] pt-1">
                            “{m.reflection}”
                          </p>
                        ) : null}
                      </div>
                    </div>

                    <div className="lg:w-72 shrink-0 space-y-3">
                      <div className="flex items-center justify-between text-xs">
                        <span className="text-[#6B665C] dark:text-[#A39E93]">Completion</span>
                        <span className="font-mono font-medium tabular-nums text-[#111318] dark:text-[#F4F0E8]">
                          {m.progress}%
                        </span>
                      </div>
                      <div className="h-2 bg-[#EFEAE0] dark:bg-[#1B2030] rounded-full overflow-hidden">
                        <div
                          className={`h-full rounded-full transition-all ${
                            m.status === 'achieved' ? 'bg-[#0F766E] dark:bg-[#10B981]' : accent.bar
                          }`}
                          style={{ width: `${m.progress}%` }}
                        />
                      </div>

                      {isOwner ? (
                        <div className="flex items-center justify-between gap-2 pt-1">
                          <input
                            type="range"
                            min={0}
                            max={100}
                            step={5}
                            aria-label={`Update progress for ${m.title}`}
                            value={m.progress}
                            onChange={(e) => quickUpdateProgress(m, Number(e.target.value))}
                            className="w-full accent-[#1D4ED8] dark:accent-[#60A5FA] cursor-pointer"
                          />
                          {m.progress < 100 ? (
                            <button
                              type="button"
                              onClick={() => quickUpdateProgress(m, m.progress + 10)}
                              className="px-2 py-1 text-[11px] font-mono font-medium bg-[#EFEAE0] dark:bg-[#1B2030] text-[#111318] dark:text-[#F4F0E8] rounded-md hover:bg-[#E3DDD2] dark:hover:bg-[#262C3D] cursor-pointer shrink-0"
                            >
                              +10%
                            </button>
                          ) : null}
                          <button
                            type="button"
                            onClick={() => openEditMilestone(m)}
                            aria-label={`Edit ${m.title}`}
                            className="p-1.5 text-[#5A554C] dark:text-[#A39E93] hover:text-[#111318] dark:hover:text-[#F4F0E8] rounded-lg border border-[#E3DDD2] dark:border-[#262C3D] cursor-pointer shrink-0"
                          >
                            <Edit2 className="w-3.5 h-3.5" />
                          </button>
                          <button
                            type="button"
                            onClick={() => deleteMilestone(m.id)}
                            aria-label={`Delete ${m.title}`}
                            className="p-1.5 text-[#5A554C] dark:text-[#A39E93] hover:text-[#BE123C] dark:hover:text-[#FDA4AF] rounded-lg border border-[#E3DDD2] dark:border-[#262C3D] cursor-pointer shrink-0"
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                          </button>
                        </div>
                      ) : null}
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>
      ) : null}

      {/* =================================================================== */}
      {/* PAGE 2: Visual Life Bucket List with Target Dates                   */}
      {/* =================================================================== */}
      {subPage === 'bucket-list' ? (
        <div className="space-y-8">
          <div className="flex flex-wrap items-center justify-between gap-4">
            <div className="flex flex-wrap items-center gap-2">
              {(['all', 'planned', 'in_progress', 'achieved'] as const).map((status) => (
                <button
                  key={status}
                  type="button"
                  onClick={() => setBucketStatusFilter(status)}
                  className={`px-3 py-1.5 text-xs font-medium rounded-lg cursor-pointer transition-colors ${
                    bucketStatusFilter === status
                      ? 'bg-[#13161F] dark:bg-[#2563EB] text-[#F7F4ED] dark:text-white'
                      : 'bg-[#FFFDF9] dark:bg-[#13161F] border border-[#E3DDD2] dark:border-[#262C3D] text-[#5A554C] dark:text-[#A39E93] hover:text-[#111318] dark:hover:text-[#F4F0E8]'
                  }`}
                >
                  {status === 'all'
                    ? 'All Goals'
                    : status === 'in_progress'
                    ? 'In Progress'
                    : status === 'achieved'
                    ? 'Achieved'
                    : 'Planned'}
                </button>
              ))}
            </div>

            <div className="flex flex-wrap items-center gap-2">
              <select
                value={priorityFilter}
                onChange={(e) => setPriorityFilter(e.target.value as 'all' | PriorityLevel)}
                aria-label="Filter by priority"
                className="px-3 py-1.5 text-xs font-medium bg-[#FFFDF9] dark:bg-[#13161F] border border-[#E3DDD2] dark:border-[#262C3D] rounded-lg text-[#111318] dark:text-[#F4F0E8]"
              >
                <option value="all">All Priorities</option>
                <option value="high">High Priority</option>
                <option value="medium">Medium Priority</option>
                <option value="low">Low Priority</option>
              </select>

              {LIFE_CATEGORIES.map((cat) => (
                <button
                  key={cat}
                  type="button"
                  onClick={() => setCategoryFilter(categoryFilter === cat ? 'All' : cat)}
                  className={`px-2.5 py-1 text-xs rounded-md cursor-pointer ${
                    categoryFilter === cat
                      ? 'bg-[#13161F] dark:bg-[#2563EB] text-[#F7F4ED] dark:text-white font-medium'
                      : 'text-[#5A554C] dark:text-[#A39E93] hover:text-[#111318] dark:hover:text-[#F4F0E8]'
                  }`}
                >
                  {cat}
                </button>
              ))}
            </div>
          </div>

          {bucketItems.length === 0 ? (
            <div className="bg-[#FFFDF9] dark:bg-[#13161F] border border-[#E3DDD2] dark:border-[#262C3D] rounded-2xl p-12 text-center">
              <p className="text-sm text-[#5A554C] dark:text-[#A39E93] mb-4">
                No bucket list goals match this filter yet.
              </p>
              {isOwner ? (
                <button
                  type="button"
                  onClick={() => openNewMilestone('bucket_item')}
                  className="px-4 py-2 text-xs font-medium bg-[#1D4ED8] dark:bg-[#2563EB] text-white rounded-lg cursor-pointer"
                >
                  Add First Bucket List Goal
                </button>
              ) : null}
            </div>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
              {bucketItems.map((item) => {
                const accent = CATEGORY_ACCENTS[item.category];
                return (
                  <article
                    key={item.id}
                    className="bg-[#FFFDF9] dark:bg-[#13161F] border border-[#E3DDD2] dark:border-[#262C3D] rounded-2xl overflow-hidden flex flex-col justify-between"
                  >
                    <div>
                      <div className="relative aspect-[4/3] w-full bg-[#EFEAE0] dark:bg-[#1B2030] overflow-hidden">
                        <ImageWithFallback
                          src={item.imageUrl}
                          alt={item.title}
                          className="w-full h-full object-cover"
                          fallbackTitle={item.title}
                        />
                        <div className="absolute inset-x-0 bottom-0 p-4 bg-gradient-to-t from-[#111318]/85 via-[#111318]/30 to-transparent text-[#F7F4ED] flex items-center justify-between text-xs">
                          <span className="font-medium">{item.category}</span>
                          {item.targetDate ? (
                            <span className="font-mono tabular-nums">
                              {formatDisplayDate(item.targetDate)}
                            </span>
                          ) : null}
                        </div>
                      </div>
                      <div className="p-6 space-y-3">
                        <div className="flex flex-wrap items-center gap-2 text-xs text-[#6B665C] dark:text-[#A39E93]">
                          <span
                            className={
                              item.status === 'achieved'
                                ? 'text-[#0F766E] dark:text-[#34D399] font-medium'
                                : item.status === 'in_progress'
                                ? accent.text + ' font-medium'
                                : 'text-[#5A554C] dark:text-[#A39E93]'
                            }
                          >
                            {item.status === 'achieved'
                              ? 'Achieved'
                              : item.status === 'in_progress'
                              ? 'In Progress'
                              : 'Planned'}
                          </span>
                          <span aria-hidden="true">·</span>
                          <span className="capitalize">{item.priority || 'medium'} priority</span>
                        </div>

                        <h3 className="text-lg font-semibold text-[#111318] dark:text-[#F4F0E8]">{item.title}</h3>
                        {item.description ? (
                          <p className="text-sm text-[#5A554C] dark:text-[#B5B0A5] leading-relaxed">
                            {item.description}
                          </p>
                        ) : null}
                        {item.reflection ? (
                          <p className="font-serif italic text-sm text-[#3A362E] dark:text-[#D6D1C7] pt-3 border-t border-[#EFEAE0] dark:border-[#262C3D]">
                            “{item.reflection}”
                          </p>
                        ) : null}
                      </div>
                    </div>

                    {isOwner ? (
                      <div className="px-6 py-4 border-t border-[#EFEAE0] dark:border-[#262C3D] flex items-center justify-between gap-2">
                        <button
                          type="button"
                          onClick={() => {
                            const nextStatus: MilestoneStatus =
                              item.status === 'planned'
                                ? 'in_progress'
                                : item.status === 'in_progress'
                                ? 'achieved'
                                : 'planned';
                            saveMilestone(
                              {
                                ...item,
                                status: nextStatus,
                                progress:
                                  nextStatus === 'achieved'
                                    ? 100
                                    : nextStatus === 'in_progress'
                                    ? Math.max(40, item.progress)
                                    : 0,
                                achievedDate:
                                  nextStatus === 'achieved'
                                    ? getTodayIsoDate()
                                    : item.achievedDate,
                              },
                              item.id
                            );
                          }}
                          className="text-xs font-medium text-[#1D4ED8] dark:text-[#93C5FD] hover:underline cursor-pointer"
                        >
                          {item.status === 'achieved'
                            ? 'Reopen goal'
                            : item.status === 'in_progress'
                            ? 'Mark achieved'
                            : 'Start goal'}
                        </button>

                        <div className="flex items-center gap-2">
                          <button
                            type="button"
                            onClick={() => openEditMilestone(item)}
                            aria-label={`Edit ${item.title}`}
                            className="p-1.5 text-[#5A554C] dark:text-[#A39E93] hover:text-[#111318] dark:hover:text-[#F4F0E8] rounded-lg border border-[#E3DDD2] dark:border-[#262C3D] cursor-pointer"
                          >
                            <Edit2 className="w-3.5 h-3.5" />
                          </button>
                          <button
                            type="button"
                            onClick={() => deleteMilestone(item.id)}
                            aria-label={`Delete ${item.title}`}
                            className="p-1.5 text-[#5A554C] dark:text-[#A39E93] hover:text-[#BE123C] dark:hover:text-[#FDA4AF] rounded-lg border border-[#E3DDD2] dark:border-[#262C3D] cursor-pointer"
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                          </button>
                        </div>
                      </div>
                    ) : null}
                  </article>
                );
              })}
            </div>
          )}
        </div>
      ) : null}

      {/* =================================================================== */}
      {/* PAGE 3: Daily Habit Grid & 365-Day Yearly Activity Heatmap          */}
      {/* =================================================================== */}
      {subPage === 'habits' ? (
        <div className="space-y-8">
          <section className="bg-[#FFFDF9] dark:bg-[#13161F] border border-[#E3DDD2] dark:border-[#262C3D] rounded-2xl p-6 space-y-5">
            <div className="flex flex-wrap items-center justify-between gap-4">
              <div>
                <h2 className="text-lg font-semibold text-[#111318] dark:text-[#F4F0E8]">
                  Yearly Activity Heatmap
                </h2>
                <p className="text-xs text-[#6B665C] dark:text-[#A39E93]">
                  {hoveredCell && hoveredCell.date
                    ? `${formatDisplayDate(hoveredCell.date)} · ${hoveredCell.count} habit check-in${
                        hoveredCell.count === 1 ? '' : 's'
                      }`
                    : 'Click any square to inspect completed habits on that date'}
                </p>
              </div>

              <div className="flex flex-wrap items-center gap-4">
                <select
                  value={heatmapHabitFilter}
                  onChange={(e) => setHeatmapHabitFilter(e.target.value)}
                  aria-label="Filter heatmap by habit"
                  className="px-3 py-1.5 text-xs font-medium bg-white dark:bg-[#1B2030] border border-[#E3DDD2] dark:border-[#2A3248] rounded-lg text-[#111318] dark:text-[#F4F0E8]"
                >
                  <option value="all">All Habits Combined</option>
                  {habits.map((h) => (
                    <option key={h.id} value={h.id}>
                      {h.title}
                    </option>
                  ))}
                </select>

                <div className="flex items-center gap-1.5 text-[11px] text-[#6B665C] dark:text-[#A39E93] font-mono">
                  <span>Less</span>
                  <span className="w-3 h-3 rounded-sm bg-[#EFEAE0] dark:bg-[#1B2030] border border-[#DFD8CA] dark:border-[#262C3D]" />
                  <span className="w-3 h-3 rounded-sm bg-[#A7F3D0] dark:bg-[#065F46]" />
                  <span className="w-3 h-3 rounded-sm bg-[#34D399] dark:bg-[#059669]" />
                  <span className="w-3 h-3 rounded-sm bg-[#059669] dark:bg-[#10B981]" />
                  <span className="w-3 h-3 rounded-sm bg-[#065F46] dark:bg-[#34D399]" />
                  <span>More</span>
                </div>
              </div>
            </div>

            <div className="overflow-x-auto pb-2">
              <div className="inline-block min-w-max">
                {/* Month Row */}
                <div className="flex pl-8 mb-1.5 text-[10px] font-mono text-[#6B665C] dark:text-[#A39E93] relative h-4">
                  {monthMarkers.map((m, idx) => (
                    <span
                      key={idx}
                      style={{ left: `${32 + m.weekIdx * 20}px` }}
                      className="absolute"
                    >
                      {m.label}
                    </span>
                  ))}
                </div>

                <div className="flex items-start gap-2">
                  {/* Weekday Labels */}
                  <div className="grid grid-rows-7 gap-1.5 text-[10px] font-mono text-[#6B665C] dark:text-[#A39E93] pt-0.5 w-6">
                    <span className="h-3.5 leading-[14px]" />
                    <span className="h-3.5 leading-[14px]">Mon</span>
                    <span className="h-3.5 leading-[14px]" />
                    <span className="h-3.5 leading-[14px]">Wed</span>
                    <span className="h-3.5 leading-[14px]" />
                    <span className="h-3.5 leading-[14px]">Fri</span>
                    <span className="h-3.5 leading-[14px]" />
                  </div>

                  {/* 52-Week Grid */}
                  <div className="inline-grid grid-flow-col gap-1.5">
                    {heatmapWeeks.map((week, wIdx) => (
                      <div key={wIdx} className="grid grid-rows-7 gap-1.5">
                        {week.map((day, dIdx) => {
                          if (day.count < 0) {
                            return <div key={dIdx} className="w-3.5 h-3.5" />;
                          }
                          const isSelected = inspectedDate === day.date;
                          const colorClass =
                            day.count === 0
                              ? 'bg-[#EFEAE0] dark:bg-[#1B2030] border border-[#E3DDD2] dark:border-[#262C3D]'
                              : day.count === 1
                              ? 'bg-[#A7F3D0] dark:bg-[#065F46]'
                              : day.count === 2
                              ? 'bg-[#34D399] dark:bg-[#059669]'
                              : day.count === 3
                              ? 'bg-[#059669] dark:bg-[#10B981]'
                              : 'bg-[#065F46] dark:bg-[#34D399]';
                          return (
                            <button
                              key={dIdx}
                              type="button"
                              onClick={() => setInspectedDate(day.date)}
                              onMouseEnter={() => setHoveredCell(day)}
                              onMouseLeave={() => setHoveredCell(null)}
                              aria-label={`${day.date}: ${day.count} check-ins`}
                              className={`w-3.5 h-3.5 rounded-[3px] transition-transform hover:scale-125 cursor-pointer ${colorClass} ${
                                isSelected ? 'ring-2 ring-[#111318] dark:ring-[#60A5FA]' : ''
                              }`}
                            />
                          );
                        })}
                      </div>
                    ))}
                  </div>
                </div>
              </div>
            </div>

            {inspectedDate ? (
              <div className="bg-[#13161F] dark:bg-[#171C28] text-[#F7F4ED] border border-transparent dark:border-[#262C3D] rounded-xl p-4 flex flex-wrap items-center justify-between gap-4">
                <div>
                  <p className="text-xs font-mono text-[#34D399]">
                    {formatDisplayDate(inspectedDate)}
                  </p>
                  <p className="text-sm mt-0.5">
                    {(allLogsByDate.get(inspectedDate) || []).length > 0
                      ? `Completed: ${(allLogsByDate.get(inspectedDate) || [])
                          .map((hid) => habits.find((h) => h.id === hid)?.title)
                          .filter(Boolean)
                          .join(' · ')}`
                      : 'No habit check-ins recorded on this date.'}
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => setInspectedDate(null)}
                  className="text-xs text-[#A5A095] hover:text-white cursor-pointer"
                >
                  Dismiss
                </button>
              </div>
            ) : null}
          </section>

          {/* 7-Day Daily Habit Check-In Grid */}
          <section className="bg-[#FFFDF9] dark:bg-[#13161F] border border-[#E3DDD2] dark:border-[#262C3D] rounded-2xl overflow-hidden">
            <div className="px-6 py-5 border-b border-[#E3DDD2] dark:border-[#262C3D] flex items-center justify-between">
              <div>
                <h2 className="text-lg font-semibold text-[#111318] dark:text-[#F4F0E8]">
                  Daily Habit Grid (Last 7 Days)
                </h2>
                <p className="text-xs text-[#6B665C] dark:text-[#A39E93]">
                  {isOwner
                    ? 'Click any day cell to log or undo completion.'
                    : 'Public consistency ledger across active life routines.'}
                </p>
              </div>
              <span className="text-xs font-mono tabular-nums text-[#6B665C] dark:text-[#A39E93]">
                {habits.length} habits tracked
              </span>
            </div>

            {habits.length === 0 ? (
              <div className="p-12 text-center">
                <p className="text-sm text-[#5A554C] dark:text-[#A39E93] mb-4">No habits added yet.</p>
                {isOwner ? (
                  <button
                    type="button"
                    onClick={openNewHabit}
                    className="px-4 py-2 text-xs font-medium bg-[#1D4ED8] dark:bg-[#2563EB] text-white rounded-lg cursor-pointer"
                  >
                    Create First Habit
                  </button>
                ) : null}
              </div>
            ) : (
              <div className="overflow-x-auto">
                <table className="w-full text-left border-collapse">
                  <thead>
                    <tr className="border-b border-[#E3DDD2] dark:border-[#262C3D] text-xs text-[#6B665C] dark:text-[#A39E93]">
                      <th className="py-3 px-6 font-medium">Habit &amp; Category</th>
                      <th className="py-3 px-4 font-medium text-right">Streak</th>
                      {last7Days.map((day) => (
                        <th key={day.iso} className="py-3 px-3 font-medium text-center">
                          <div className="text-[11px] text-[#8E887B] dark:text-[#A39E93]">{day.shortLabel}</div>
                          <div className="font-mono tabular-nums text-[#111318] dark:text-[#F4F0E8]">{day.dayNum}</div>
                        </th>
                      ))}
                      {isOwner ? <th className="py-3 px-4 text-right font-medium">Edit</th> : null}
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-[#EFEAE0] dark:divide-[#262C3D] text-sm">
                    {habits.map((habit) => {
                      const accent = CATEGORY_ACCENTS[habit.category];
                      return (
                        <tr key={habit.id} className="hover:bg-[#F8F5EE] dark:hover:bg-[#171C28] transition-colors">
                          <td className="py-4 px-6">
                            <p className="font-medium text-[#111318] dark:text-[#F4F0E8]">{habit.title}</p>
                            <p className="text-xs text-[#6B665C] dark:text-[#A39E93]">
                              <span className={accent.text}>{habit.category}</span> ·{' '}
                              {habit.targetFrequency}
                              {habit.visibility === 'private' ? ' · Private' : ''}
                            </p>
                          </td>
                          <td className="py-4 px-4 text-right font-mono tabular-nums whitespace-nowrap">
                            <span className="font-semibold text-[#0F766E] dark:text-[#34D399]">
                              {habit.currentStreak}d
                            </span>
                            <span className="text-xs text-[#8E887B] dark:text-[#A39E93] ml-1">
                              / best {habit.bestStreak}d
                            </span>
                          </td>
                          {last7Days.map((day) => {
                            const done =
                              allLogsByDate.get(day.iso)?.includes(habit.id) ?? false;
                            return (
                              <td key={day.iso} className="py-4 px-3 text-center">
                                <button
                                  type="button"
                                  disabled={!isOwner}
                                  onClick={() => isOwner && toggleHabitLog(habit.id, day.iso)}
                                  aria-label={`${habit.title} on ${day.iso}: ${
                                    done ? 'completed' : 'not completed'
                                  }`}
                                  className={`w-8 h-8 rounded-lg inline-flex items-center justify-center transition-colors ${
                                    done
                                      ? 'bg-[#0F766E] dark:bg-[#10B981] text-white'
                                      : 'bg-[#F5F2EB] dark:bg-[#1B2030] text-[#8E887B] dark:text-[#6B665C] border border-[#DFD8CA] dark:border-[#262C3D]'
                                  } ${
                                    isOwner
                                      ? 'cursor-pointer hover:opacity-90'
                                      : 'cursor-default'
                                  }`}
                                >
                                  {done ? <Check className="w-4 h-4" /> : null}
                                </button>
                              </td>
                            );
                          })}
                          {isOwner ? (
                            <td className="py-4 px-4 text-right whitespace-nowrap">
                              <div className="inline-flex items-center gap-1.5">
                                <button
                                  type="button"
                                  onClick={() => openEditHabit(habit)}
                                  className="p-1.5 text-[#5A554C] dark:text-[#A39E93] hover:text-[#111318] dark:hover:text-[#F4F0E8] rounded-lg border border-[#E3DDD2] dark:border-[#262C3D] cursor-pointer"
                                >
                                  <Edit2 className="w-3.5 h-3.5" />
                                </button>
                                <button
                                  type="button"
                                  onClick={() => deleteHabit(habit.id)}
                                  className="p-1.5 text-[#5A554C] dark:text-[#A39E93] hover:text-[#BE123C] dark:hover:text-[#FDA4AF] rounded-lg border border-[#E3DDD2] dark:border-[#262C3D] cursor-pointer"
                                >
                                  <Trash2 className="w-3.5 h-3.5" />
                                </button>
                              </div>
                            </td>
                          ) : null}
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>
            )}
          </section>
        </div>
      ) : null}

      {/* Milestone / Bucket Modal */}
      {milestoneModalOpen ? (
        <div
          className="fixed inset-0 z-50 bg-[#111318]/50 dark:bg-black/70 backdrop-blur-sm flex items-center justify-center p-4 overflow-y-auto"
          role="dialog"
          aria-modal="true"
        >
          <div className="bg-[#FFFDF9] dark:bg-[#13161F] border border-[#E3DDD2] dark:border-[#262C3D] rounded-2xl max-w-xl w-full p-6 space-y-5 my-8">
            <div className="flex items-center justify-between">
              <h3 className="text-lg font-semibold text-[#111318] dark:text-[#F4F0E8]">
                {editingMilestone ? 'Edit Activity Goal' : 'Add Activity / Milestone'}
              </h3>
              <button
                type="button"
                onClick={() => setMilestoneModalOpen(false)}
                className="p-1.5 text-[#6B665C] dark:text-[#A39E93] hover:text-[#111318] dark:hover:text-[#F4F0E8] rounded-lg cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <form onSubmit={handleSaveMilestone} className="space-y-4">
              <div>
                <label className="block text-xs font-medium text-[#4C473E] dark:text-[#B5B0A5] mb-1">Title</label>
                <input
                  type="text"
                  required
                  maxLength={120}
                  value={mTitle}
                  onChange={(e) => setMTitle(e.target.value)}
                  className="w-full px-3 py-2 text-sm bg-white dark:bg-[#1B2030] border border-[#DFD8CA] dark:border-[#2A3248] text-[#111318] dark:text-[#F4F0E8] rounded-lg focus:outline-none focus:border-[#1D4ED8] dark:focus:border-[#60A5FA]"
                />
              </div>

              <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
                <div>
                  <label className="block text-xs font-medium text-[#4C473E] dark:text-[#B5B0A5] mb-1">Type</label>
                  <select
                    value={mType}
                    onChange={(e) => setMType(e.target.value as MilestoneType)}
                    className="w-full px-2.5 py-2 text-sm border border-[#DFD8CA] dark:border-[#2A3248] rounded-lg bg-white dark:bg-[#1B2030] text-[#111318] dark:text-[#F4F0E8]"
                  >
                    <option value="milestone">Milestone</option>
                    <option value="bucket_item">Bucket Goal</option>
                  </select>
                </div>
                <div>
                  <label className="block text-xs font-medium text-[#4C473E] dark:text-[#B5B0A5] mb-1">Category</label>
                  <select
                    value={mCategory}
                    onChange={(e) => setMCategory(e.target.value as LifeCategory)}
                    className="w-full px-2.5 py-2 text-sm border border-[#DFD8CA] dark:border-[#2A3248] rounded-lg bg-white dark:bg-[#1B2030] text-[#111318] dark:text-[#F4F0E8]"
                  >
                    {LIFE_CATEGORIES.map((c) => (
                      <option key={c} value={c}>
                        {c}
                      </option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className="block text-xs font-medium text-[#4C473E] dark:text-[#B5B0A5] mb-1">Status</label>
                  <select
                    value={mStatus}
                    onChange={(e) => setMStatus(e.target.value as MilestoneStatus)}
                    className="w-full px-2.5 py-2 text-sm border border-[#DFD8CA] dark:border-[#2A3248] rounded-lg bg-white dark:bg-[#1B2030] text-[#111318] dark:text-[#F4F0E8]"
                  >
                    <option value="planned">Planned</option>
                    <option value="in_progress">In Progress</option>
                    <option value="achieved">Achieved</option>
                  </select>
                </div>
                <div>
                  <label className="block text-xs font-medium text-[#4C473E] dark:text-[#B5B0A5] mb-1">Priority</label>
                  <select
                    value={mPriority}
                    onChange={(e) => setMPriority(e.target.value as PriorityLevel)}
                    className="w-full px-2.5 py-2 text-sm border border-[#DFD8CA] dark:border-[#2A3248] rounded-lg bg-white dark:bg-[#1B2030] text-[#111318] dark:text-[#F4F0E8]"
                  >
                    <option value="low">Low</option>
                    <option value="medium">Medium</option>
                    <option value="high">High</option>
                  </select>
                </div>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-medium text-[#4C473E] dark:text-[#B5B0A5] mb-1">
                    Progress ({mProgress}%)
                  </label>
                  <input
                    type="range"
                    min={0}
                    max={100}
                    value={mProgress}
                    onChange={(e) => setMProgress(Number(e.target.value))}
                    className="w-full accent-[#1D4ED8] dark:accent-[#60A5FA]"
                  />
                </div>
                <div>
                  <label className="block text-xs font-medium text-[#4C473E] dark:text-[#B5B0A5] mb-1">
                    Target Date
                  </label>
                  <input
                    type="date"
                    value={mTargetDate}
                    onChange={(e) => setMTargetDate(e.target.value)}
                    className="w-full px-3 py-2 text-sm bg-white dark:bg-[#1B2030] border border-[#DFD8CA] dark:border-[#2A3248] text-[#111318] dark:text-[#F4F0E8] rounded-lg"
                  />
                </div>
              </div>

              <div>
                <label className="block text-xs font-medium text-[#4C473E] dark:text-[#B5B0A5] mb-1">
                  Description
                </label>
                <textarea
                  rows={3}
                  maxLength={1200}
                  value={mDesc}
                  onChange={(e) => setMDesc(e.target.value)}
                  className="w-full px-3 py-2 text-sm bg-white dark:bg-[#1B2030] border border-[#DFD8CA] dark:border-[#2A3248] text-[#111318] dark:text-[#F4F0E8] rounded-lg"
                />
              </div>

              <div>
                <label className="block text-xs font-medium text-[#4C473E] dark:text-[#B5B0A5] mb-1">
                  Reflection / Outcome Note
                </label>
                <textarea
                  rows={2}
                  maxLength={1000}
                  value={mReflection}
                  onChange={(e) => setMReflection(e.target.value)}
                  placeholder="Optional reflection when achieved..."
                  className="w-full px-3 py-2 text-sm bg-white dark:bg-[#1B2030] border border-[#DFD8CA] dark:border-[#2A3248] text-[#111318] dark:text-[#F4F0E8] rounded-lg"
                />
              </div>

              <div>
                <label className="block text-xs font-medium text-[#4C473E] dark:text-[#B5B0A5] mb-1">
                  Cover Image URL or Upload
                </label>
                <div className="flex gap-2">
                  <input
                    type="text"
                    value={mImageUrl}
                    onChange={(e) => setMImageUrl(e.target.value)}
                    placeholder="https://... or upload below"
                    className="flex-1 px-3 py-2 text-sm bg-white dark:bg-[#1B2030] border border-[#DFD8CA] dark:border-[#2A3248] text-[#111318] dark:text-[#F4F0E8] rounded-lg"
                  />
                  <label className="inline-flex items-center gap-1.5 px-3 py-2 text-xs font-medium border border-[#DFD8CA] dark:border-[#2A3248] bg-white dark:bg-[#1B2030] text-[#111318] dark:text-[#F4F0E8] rounded-lg hover:bg-[#EFEAE0] dark:hover:bg-[#262C3D] cursor-pointer shrink-0">
                    <Upload className="w-3.5 h-3.5" />
                    Upload
                    <input
                      type="file"
                      accept="image/*"
                      onChange={handleMilestoneImageUpload}
                      className="hidden"
                    />
                  </label>
                </div>
              </div>

              <div className="flex items-center justify-between pt-2">
                <button
                  type="button"
                  onClick={() =>
                    setMVisibility(mVisibility === 'public' ? 'private' : 'public')
                  }
                  className="px-3 py-1.5 border border-[#DFD8CA] dark:border-[#2A3248] bg-white dark:bg-[#1B2030] rounded-lg text-xs font-medium text-[#111318] dark:text-[#F4F0E8] cursor-pointer"
                >
                  {mVisibility === 'public' ? 'Public Showcase' : 'Private Only'}
                </button>

                <div className="flex gap-2">
                  <button
                    type="button"
                    onClick={() => setMilestoneModalOpen(false)}
                    className="px-4 py-2 text-xs font-medium border border-[#DFD8CA] dark:border-[#2A3248] text-[#4C473E] dark:text-[#D6D1C7] rounded-lg cursor-pointer"
                  >
                    Cancel
                  </button>
                  <button
                    type="submit"
                    className="px-4 py-2 text-xs font-medium bg-[#1D4ED8] dark:bg-[#2563EB] text-white rounded-lg cursor-pointer"
                  >
                    Save
                  </button>
                </div>
              </div>
            </form>
          </div>
        </div>
      ) : null}

      {/* Habit Modal */}
      {habitModalOpen ? (
        <div
          className="fixed inset-0 z-50 bg-[#111318]/50 dark:bg-black/70 backdrop-blur-sm flex items-center justify-center p-4"
          role="dialog"
          aria-modal="true"
        >
          <div className="bg-[#FFFDF9] dark:bg-[#13161F] border border-[#E3DDD2] dark:border-[#262C3D] rounded-2xl max-w-md w-full p-6 space-y-5">
            <div className="flex items-center justify-between">
              <h3 className="text-lg font-semibold text-[#111318] dark:text-[#F4F0E8]">
                {editingHabit ? 'Edit Habit' : 'New Daily Habit'}
              </h3>
              <button
                type="button"
                onClick={() => setHabitModalOpen(false)}
                className="p-1.5 text-[#6B665C] dark:text-[#A39E93] hover:text-[#111318] dark:hover:text-[#F4F0E8] rounded-lg cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <form onSubmit={handleSaveHabit} className="space-y-4">
              <div>
                <label className="block text-xs font-medium text-[#4C473E] dark:text-[#B5B0A5] mb-1">
                  Habit Name
                </label>
                <input
                  type="text"
                  required
                  maxLength={100}
                  value={hTitle}
                  onChange={(e) => setHTitle(e.target.value)}
                  className="w-full px-3 py-2 text-sm bg-white dark:bg-[#1B2030] border border-[#DFD8CA] dark:border-[#2A3248] text-[#111318] dark:text-[#F4F0E8] rounded-lg"
                />
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-medium text-[#4C473E] dark:text-[#B5B0A5] mb-1">Category</label>
                  <select
                    value={hCategory}
                    onChange={(e) => setHCategory(e.target.value as LifeCategory)}
                    className="w-full px-3 py-2 text-sm border border-[#DFD8CA] dark:border-[#2A3248] rounded-lg bg-white dark:bg-[#1B2030] text-[#111318] dark:text-[#F4F0E8]"
                  >
                    {LIFE_CATEGORIES.map((c) => (
                      <option key={c} value={c}>
                        {c}
                      </option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className="block text-xs font-medium text-[#4C473E] dark:text-[#B5B0A5] mb-1">Frequency</label>
                  <select
                    value={hFreq}
                    onChange={(e) => setHFreq(e.target.value as HabitFrequency)}
                    className="w-full px-3 py-2 text-sm border border-[#DFD8CA] dark:border-[#2A3248] rounded-lg bg-white dark:bg-[#1B2030] text-[#111318] dark:text-[#F4F0E8]"
                  >
                    <option value="daily">Daily</option>
                    <option value="weekdays">Weekdays</option>
                    <option value="weekly">Weekly</option>
                  </select>
                </div>
              </div>

              <div className="flex items-center justify-between pt-2">
                <button
                  type="button"
                  onClick={() =>
                    setHVisibility(hVisibility === 'public' ? 'private' : 'public')
                  }
                  className="px-3 py-1.5 text-xs border border-[#DFD8CA] dark:border-[#2A3248] bg-white dark:bg-[#1B2030] text-[#111318] dark:text-[#F4F0E8] rounded-lg font-medium cursor-pointer"
                >
                  {hVisibility === 'public' ? 'Public' : 'Private'}
                </button>
                <div className="flex gap-2">
                  <button
                    type="button"
                    onClick={() => setHabitModalOpen(false)}
                    className="px-4 py-2 text-xs font-medium border border-[#DFD8CA] dark:border-[#2A3248] text-[#4C473E] dark:text-[#D6D1C7] rounded-lg cursor-pointer"
                  >
                    Cancel
                  </button>
                  <button
                    type="submit"
                    className="px-4 py-2 text-xs font-medium bg-[#1D4ED8] dark:bg-[#2563EB] text-white rounded-lg cursor-pointer"
                  >
                    Save Habit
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
