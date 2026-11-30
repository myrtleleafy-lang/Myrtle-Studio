import React, { useEffect, useMemo, useState } from 'react';
import { ArrowRight, Search, X } from 'lucide-react';
import { useLife } from '../context/LifeContext';
import type {
  CreativeSubPage,
  DiarySubPage,
  MilestoneSubPage,
  PrimarySection,
} from '../types/models';

interface CommandResult {
  id: string;
  group: string;
  title: string;
  meta: string;
  onSelect: () => void;
}

interface CommandPaletteProps {
  open: boolean;
  onClose: () => void;
  onNavigateSection: (section: PrimarySection) => void;
  onNavigateMilestonePage: (page: MilestoneSubPage) => void;
  onNavigateDiaryPage: (page: DiarySubPage, id?: string) => void;
  onNavigateCreativePage: (page: CreativeSubPage) => void;
  onPreviewCard: (cardId: string) => void;
}

export const CommandPalette: React.FC<CommandPaletteProps> = ({
  open,
  onClose,
  onNavigateSection,
  onNavigateMilestonePage,
  onNavigateDiaryPage,
  onNavigateCreativePage,
  onPreviewCard,
}) => {
  const {
    theme,
    toggleTheme,
    milestones,
    habits,
    diaries,
    people,
    creativeItems,
    occasionCards,
    socialConnections,
    learningTopics,
  } = useLife();
  const [query, setQuery] = useState('');
  const [selectedIndex, setSelectedIndex] = useState(0);

  useEffect(() => {
    if (open) {
      setQuery('');
      setSelectedIndex(0);
    }
  }, [open]);

  const allResults = useMemo<CommandResult[]>(() => {
    const items: CommandResult[] = [
      {
        id: 'action_theme',
        group: 'Appearance',
        title: theme === 'dark' ? 'Switch to Light Theme' : 'Switch to Dark Theme',
        meta: `Currently ${theme === 'dark' ? 'Dark' : 'Light'} Mode`,
        onSelect: () => toggleTheme(),
      },
      {
        id: 'nav_dash',
        group: 'Navigation',
        title: 'Dashboard Overview',
        meta: 'Personalized KPI & life summary',
        onSelect: () => onNavigateSection('dashboard'),
      },
      {
        id: 'nav_connections',
        group: 'Navigation',
        title: 'Online Connections & Topic Screentime',
        meta: 'YouTube, Instagram, Facebook, WhatsApp & study reminders',
        onSelect: () => onNavigateSection('connections'),
      },
      {
        id: 'nav_ms_1',
        group: 'Navigation',
        title: '01. Category Progress & Milestone Timeline',
        meta: 'Milestones Page 1',
        onSelect: () => onNavigateMilestonePage('progress'),
      },
      {
        id: 'nav_ms_2',
        group: 'Navigation',
        title: '02. Visual Life Bucket List',
        meta: 'Milestones Page 2',
        onSelect: () => onNavigateMilestonePage('bucket-list'),
      },
      {
        id: 'nav_ms_3',
        group: 'Navigation',
        title: '03. Daily Habit Grid & Yearly Heatmap',
        meta: 'Milestones Page 3',
        onSelect: () => onNavigateMilestonePage('habits'),
      },
      {
        id: 'nav_sketch',
        group: 'Navigation',
        title: 'Studio Canvas Sketchpad',
        meta: 'Creative Studio',
        onSelect: () => onNavigateCreativePage('sketchpad'),
      },
    ];

    socialConnections.forEach((c) => {
      items.push({
        id: `conn_${c.id}`,
        group: 'Connections',
        title: `${c.platform} (${c.handle})`,
        meta: `${c.dailyBudgetMinutes}m/day budget`,
        onSelect: () => onNavigateSection('connections'),
      });
    });

    learningTopics.forEach((t) => {
      items.push({
        id: `topic_${t.id}`,
        group: 'Learning Topic',
        title: t.title,
        meta: `${t.sourcePlatform} · ${t.loggedMinutesToday}/${t.dailyScreenLimitMinutes}m today`,
        onSelect: () => onNavigateSection('connections'),
      });
    });

    people.forEach((p) => {
      items.push({
        id: `person_${p.id}`,
        group: 'People & Memories',
        title: p.name,
        meta: `${p.relationship}${p.metWhere ? ` · ${p.metWhere}` : ''}`,
        onSelect: () => onNavigateDiaryPage('people', p.id),
      });
    });

    diaries.forEach((d) => {
      items.push({
        id: `diary_${d.id}`,
        group: 'Diary Entries',
        title: d.title,
        meta: `${d.entryDate} · ${d.mood}`,
        onSelect: () => onNavigateDiaryPage('journal', d.id),
      });
    });

    milestones.forEach((m) => {
      items.push({
        id: `ms_${m.id}`,
        group: m.type === 'bucket_item' ? 'Bucket List' : 'Milestones',
        title: m.title,
        meta: `${m.category} · ${m.progress}%`,
        onSelect: () =>
          onNavigateMilestonePage(m.type === 'bucket_item' ? 'bucket-list' : 'progress'),
      });
    });

    habits.forEach((h) => {
      items.push({
        id: `hab_${h.id}`,
        group: 'Habits',
        title: h.title,
        meta: `${h.category} · ${h.currentStreak}d streak`,
        onSelect: () => onNavigateMilestonePage('habits'),
      });
    });

    creativeItems.forEach((c) => {
      items.push({
        id: `cr_${c.id}`,
        group: 'Creative Works',
        title: c.title,
        meta: `${c.kind}${c.boardName ? ` · ${c.boardName}` : ''}`,
        onSelect: () =>
          onNavigateCreativePage(
            c.kind === 'moodboard' || c.kind === 'note' ? 'moodboards' : 'gallery'
          ),
      });
    });

    occasionCards.forEach((card) => {
      items.push({
        id: `card_${card.id}`,
        group: 'Occasion GIF Cards',
        title: card.title,
        meta: `${card.occasion} · For ${card.recipientName}`,
        onSelect: () => onPreviewCard(card.id),
      });
    });

    const q = query.trim().toLowerCase();
    if (!q) return items.slice(0, 12);
    return items
      .filter(
        (item) =>
          item.title.toLowerCase().includes(q) ||
          item.meta.toLowerCase().includes(q) ||
          item.group.toLowerCase().includes(q)
      )
      .slice(0, 14);
  }, [
    creativeItems,
    diaries,
    habits,
    learningTopics,
    milestones,
    occasionCards,
    onNavigateCreativePage,
    onNavigateDiaryPage,
    onNavigateMilestonePage,
    onNavigateSection,
    onPreviewCard,
    people,
    query,
    socialConnections,
    theme,
    toggleTheme,
  ]);

  useEffect(() => {
    setSelectedIndex(0);
  }, [query]);

  useEffect(() => {
    if (!open) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        onClose();
      } else if (e.key === 'ArrowDown') {
        e.preventDefault();
        setSelectedIndex((prev) =>
          allResults.length > 0 ? (prev + 1) % allResults.length : 0
        );
      } else if (e.key === 'ArrowUp') {
        e.preventDefault();
        setSelectedIndex((prev) =>
          allResults.length > 0
            ? (prev - 1 + allResults.length) % allResults.length
            : 0
        );
      } else if (e.key === 'Enter' && allResults[selectedIndex]) {
        e.preventDefault();
        allResults[selectedIndex].onSelect();
        onClose();
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [allResults, onClose, open, selectedIndex]);

  if (!open) return null;

  return (
    <div
      className="fixed inset-0 z-50 bg-[#111318]/60 dark:bg-black/75 backdrop-blur-sm flex items-start justify-center pt-[12vh] px-4"
      role="dialog"
      aria-modal="true"
      aria-label="Global Studio Search"
      onClick={onClose}
    >
      <div
        className="w-full max-w-xl bg-[#FFFDF9] dark:bg-[#13161F] border border-[#DFD8CA] dark:border-[#262C3D] rounded-2xl shadow-2xl overflow-hidden"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-center gap-3 px-4 py-3.5 border-b border-[#EAE4D8] dark:border-[#22283A]">
          <Search className="w-4 h-4 text-[#6B665C] dark:text-[#A39E93] shrink-0" />
          <input
            type="text"
            autoFocus
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Jump to any milestone, diary, person, profile, topic, or theme..."
            className="w-full bg-transparent text-sm text-[#111318] dark:text-[#F4F0E8] placeholder:text-[#8E887B] focus:outline-none"
          />
          <button
            type="button"
            onClick={onClose}
            aria-label="Close search"
            className="p-1 text-[#6B665C] dark:text-[#A39E93] hover:text-[#111318] dark:hover:text-white cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <div className="max-h-[56vh] overflow-y-auto p-2 space-y-1">
          {allResults.length === 0 ? (
            <div className="py-10 text-center text-sm text-[#6B665C] dark:text-[#A39E93]">
              No matching records found for “{query}”.
            </div>
          ) : (
            allResults.map((item, idx) => {
              const active = idx === selectedIndex;
              return (
                <button
                  key={item.id}
                  type="button"
                  onMouseEnter={() => setSelectedIndex(idx)}
                  onClick={() => {
                    item.onSelect();
                    onClose();
                  }}
                  className={`w-full text-left px-3.5 py-2.5 rounded-xl flex items-center justify-between gap-4 transition-colors cursor-pointer ${
                    active
                      ? 'bg-[#13161F] dark:bg-[#2563EB] text-[#F7F4ED]'
                      : 'hover:bg-[#EFEAE0] dark:hover:bg-[#1B2030] text-[#111318] dark:text-[#F4F0E8]'
                  }`}
                >
                  <div className="min-w-0">
                    <p
                      className={`text-[11px] font-mono mb-0.5 ${
                        active ? 'text-[#93C5FD] dark:text-[#DBEAFE]' : 'text-[#6B665C] dark:text-[#A39E93]'
                      }`}
                    >
                      {item.group} · {item.meta}
                    </p>
                    <p className="text-sm font-medium truncate">{item.title}</p>
                  </div>
                  <ArrowRight
                    className={`w-4 h-4 shrink-0 ${
                      active ? 'text-[#F7F4ED]' : 'text-[#9C9588]'
                    }`}
                  />
                </button>
              );
            })
          )}
        </div>

        <div className="px-4 py-2.5 border-t border-[#EAE4D8] dark:border-[#22283A] bg-[#F7F4EC] dark:bg-[#0F121A] flex items-center justify-between text-[11px] font-mono text-[#6B665C] dark:text-[#A39E93]">
          <span>Use ↑ ↓ to navigate · Enter to open</span>
          <span>ESC to close</span>
        </div>
      </div>
    </div>
  );
};
