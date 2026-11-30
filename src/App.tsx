import React, { useEffect, useState } from 'react';
import { doc, getDoc } from 'firebase/firestore';
import { motion, AnimatePresence } from 'motion/react';
import { Bell, Clock, ExternalLink, Play, Search, Square, X } from 'lucide-react';
import { CardsView, OccasionCardReveal } from './components/CardsView';
import { CommandPalette } from './components/CommandPalette';
import { ConnectionsView } from './components/ConnectionsView';
import { CreativeView } from './components/CreativeView';
import { DashboardView } from './components/DashboardView';
import { DiariesView } from './components/DiariesView';
import { ErrorBoundary } from './components/ErrorBoundary';
import { MilestonesView } from './components/MilestonesView';
import { ThemeToggle } from './components/ThemeToggle';
import { TopBar } from './components/TopBar';
import { LifeProvider, useLife } from './context/LifeContext';
import { db } from './lib/firebase';
import type {
  CreativeSubPage,
  DiarySubPage,
  MilestoneSubPage,
  OccasionCard,
  PrimarySection,
} from './types/models';

const MainShell: React.FC = () => {
  const {
    profile,
    occasionCards,
    learningTopics,
    activeScreentimeTopicId,
    screentimeElapsedSec,
    startTopicScreentime,
    stopAndSaveTopicScreentime,
    activeReminderBanner,
    dismissReminderBanner,
    snoozeTopicReminder,
    toasts,
    dismissToast,
    loadingData,
  } = useLife();

  const [activeSection, setActiveSection] = useState<PrimarySection>('dashboard');
  const [milestonePage, setMilestonePage] = useState<MilestoneSubPage>('progress');
  const [diaryPage, setDiaryPage] = useState<DiarySubPage>('journal');
  const [selectedPersonId, setSelectedPersonId] = useState<string | undefined>(undefined);
  const [creativePage, setCreativePage] = useState<CreativeSubPage>('gallery');

  const [prefillCardRecipient, setPrefillCardRecipient] = useState<string | undefined>(
    undefined
  );
  const [previewCardId, setPreviewCardId] = useState<string | null>(null);
  const [sharedCardId, setSharedCardId] = useState<string | null>(() => {
    const params = new URLSearchParams(window.location.search);
    return params.get('card');
  });
  const [directSharedCard, setDirectSharedCard] = useState<OccasionCard | null>(null);
  const [quickCreateOpen, setQuickCreateOpen] = useState(false);
  const [quickOpenNewDiary, setQuickOpenNewDiary] = useState(false);
  const [commandOpen, setCommandOpen] = useState(false);

  // Global Cmd+K / Ctrl+K shortcut for Command Palette
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === 'k') {
        e.preventDefault();
        setCommandOpen((prev) => !prev);
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, []);

  useEffect(() => {
    if (!sharedCardId) {
      setDirectSharedCard(null);
      return;
    }
    const localMatch = occasionCards.find((c) => c.id === sharedCardId);
    if (localMatch) {
      setDirectSharedCard(localMatch);
      return;
    }
    let cancelled = false;
    getDoc(doc(db, 'occasionCards', sharedCardId))
      .then((snap) => {
        if (!cancelled && snap.exists()) {
          setDirectSharedCard({ id: snap.id, ...snap.data() } as OccasionCard);
        }
      })
      .catch(() => {
        // Ignore direct lookup permission failure when card is private
      });
    return () => {
      cancelled = true;
    };
  }, [sharedCardId, occasionCards]);

  const navigateSection = (section: PrimarySection) => {
    setActiveSection(section);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const navigateMilestonePage = (page: MilestoneSubPage) => {
    setMilestonePage(page);
    setActiveSection('milestones');
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const navigateDiaryPage = (page: DiarySubPage, personId?: string) => {
    setDiaryPage(page);
    setSelectedPersonId(personId);
    setActiveSection('diaries');
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const navigateCreativePage = (page: CreativeSubPage) => {
    setCreativePage(page);
    setActiveSection('creative');
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const handleSendCardToPerson = (recipientName: string) => {
    setPrefillCardRecipient(recipientName);
    setActiveSection('cards');
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const exitSharedCardMode = () => {
    setSharedCardId(null);
    const url = new URL(window.location.href);
    url.searchParams.delete('card');
    window.history.replaceState({}, '', url.toString());
  };

  if (sharedCardId) {
    if (directSharedCard) {
      return (
        <OccasionCardReveal
          card={directSharedCard}
          isStandaloneShare
          onClose={exitSharedCardMode}
        />
      );
    }

    return (
      <div className="min-h-screen bg-[#F5F2EB] dark:bg-[#0B0D12] flex items-center justify-center p-6">
        <div className="max-w-md w-full bg-[#FFFDF9] dark:bg-[#13161F] border border-[#E3DDD2] dark:border-[#262C3D] rounded-2xl p-8 text-center space-y-4">
          <p className="text-xs font-mono text-[#6B665C] dark:text-[#A39E93]">Occasion Card</p>
          <h1 className="text-xl font-semibold text-[#111318] dark:text-[#F4F0E8]">
            {loadingData ? 'Opening digital keepsake...' : 'Card unavailable or private'}
          </h1>
          <p className="text-sm text-[#5A554C] dark:text-[#A39E93]">
            {loadingData
              ? 'Loading your animated greeting card.'
              : 'This card link may have been set to private or removed by the creator.'}
          </p>
          {!loadingData ? (
            <button
              type="button"
              onClick={exitSharedCardMode}
              className="px-4 py-2 text-xs font-medium bg-[#13161F] dark:bg-[#2563EB] text-[#F7F4ED] rounded-lg cursor-pointer"
            >
              Visit {profile.displayName}
            </button>
          ) : null}
        </div>
      </div>
    );
  }

  const previewCard = previewCardId
    ? occasionCards.find((c) => c.id === previewCardId) || null
    : null;

  const activeTimerTopic = activeScreentimeTopicId
    ? learningTopics.find((t) => t.id === activeScreentimeTopicId) || null
    : null;

  const timerMMSS = `${String(Math.floor(screentimeElapsedSec / 60)).padStart(2, '0')}:${String(
    screentimeElapsedSec % 60
  ).padStart(2, '0')}`;

  return (
    <div className="min-h-screen flex flex-col bg-[#F5F2EB] dark:bg-[#0B0D12] text-[#111318] dark:text-[#F4F0E8]">
      <TopBar
        activeSection={activeSection}
        onNavigate={navigateSection}
        onOpenQuickCreate={() => setQuickCreateOpen(true)}
      />

      {/* Actionable Time-to-Time Learning Notification Alert */}
      {activeReminderBanner ? (
        <div className="max-w-7xl w-full mx-auto px-6 pt-5">
          <div className="bg-[#13161F] dark:bg-[#1B2030] text-[#F7F4ED] border border-[#2B3348] rounded-2xl p-4 flex flex-wrap items-center justify-between gap-4 shadow-lg">
            <div className="flex items-center gap-3 min-w-0">
              <div className="w-9 h-9 rounded-xl bg-[#2563EB]/20 text-[#93C5FD] flex items-center justify-center shrink-0">
                <Bell className="w-4 h-4" />
              </div>
              <div className="min-w-0">
                <p className="text-[11px] font-mono text-[#93C5FD]">
                  Time to Learn · {activeReminderBanner.platform} · {activeReminderBanner.reason}
                </p>
                <p className="text-sm font-medium truncate">{activeReminderBanner.title}</p>
              </div>
            </div>

            <div className="flex flex-wrap items-center gap-2 shrink-0">
              <button
                type="button"
                onClick={() => startTopicScreentime(activeReminderBanner.topicId)}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium bg-[#2563EB] text-white rounded-lg hover:bg-[#1D4ED8] cursor-pointer"
              >
                <Play className="w-3 h-3" />
                Start Screentime
              </button>
              {activeReminderBanner.sourceUrl ? (
                <a
                  href={activeReminderBanner.sourceUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center gap-1 px-3 py-1.5 text-xs font-medium border border-[#343E59] text-[#E5E0D5] rounded-lg hover:bg-[#242B3E]"
                >
                  Open Source <ExternalLink className="w-3 h-3" />
                </a>
              ) : null}
              <button
                type="button"
                onClick={() => snoozeTopicReminder(activeReminderBanner.topicId, 15)}
                className="px-3 py-1.5 text-xs text-[#D6D1C7] hover:text-white cursor-pointer"
              >
                Snooze 15m
              </button>
              <button
                type="button"
                onClick={dismissReminderBanner}
                aria-label="Dismiss learning reminder"
                className="p-1 text-[#A5A095] hover:text-white cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
          </div>
        </div>
      ) : null}

      <main className="flex-1">
        <AnimatePresence mode="wait">
          <motion.div
            key={activeSection}
            initial={{ opacity: 0, y: 6 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.16, ease: [0.16, 1, 0.3, 1] }}
          >
            {activeSection === 'dashboard' ? (
              <DashboardView
                onNavigateSection={navigateSection}
                onNavigateMilestonePage={navigateMilestonePage}
                onNavigateDiaryPage={navigateDiaryPage}
                onPreviewCard={(id) => setPreviewCardId(id)}
                onOpenCommandPalette={() => setCommandOpen(true)}
              />
            ) : null}

            {activeSection === 'milestones' ? (
              <MilestonesView
                subPage={milestonePage}
                onChangeSubPage={(page) => setMilestonePage(page)}
                onOpenCommandPalette={() => setCommandOpen(true)}
              />
            ) : null}

            {activeSection === 'diaries' ? (
              <DiariesView
                subPage={diaryPage}
                selectedPersonId={selectedPersonId}
                openNewDiaryOnMount={quickOpenNewDiary}
                onConsumeNewDiary={() => setQuickOpenNewDiary(false)}
                onChangeSubPage={(page, pid) => {
                  setDiaryPage(page);
                  setSelectedPersonId(pid);
                }}
                onSendCardToPerson={handleSendCardToPerson}
                onOpenCommandPalette={() => setCommandOpen(true)}
              />
            ) : null}

            {activeSection === 'creative' ? (
              <CreativeView
                subPage={creativePage}
                onChangeSubPage={(page) => setCreativePage(page)}
                onOpenCommandPalette={() => setCommandOpen(true)}
              />
            ) : null}

            {activeSection === 'cards' ? (
              <CardsView
                prefillRecipient={prefillCardRecipient}
                onClearPrefill={() => setPrefillCardRecipient(undefined)}
                onOpenGiftCard={(id) => setPreviewCardId(id)}
                onOpenCommandPalette={() => setCommandOpen(true)}
              />
            ) : null}

            {activeSection === 'connections' ? (
              <ConnectionsView onOpenCommandPalette={() => setCommandOpen(true)} />
            ) : null}
          </motion.div>
        </AnimatePresence>
      </main>

      {/* Rich Obsidian Minimalist Footer */}
      <footer className="bg-[#13161F] text-[#D6D1C7] border-t border-[#262B38] mt-16">
        <div className="max-w-7xl mx-auto px-6 py-8 flex flex-wrap items-center justify-between gap-4 text-xs">
          <p className="font-medium text-[#F7F4ED]">
            {profile.displayName} · Personal Life Archive
          </p>
          <div className="flex flex-wrap items-center gap-5">
            <ThemeToggle />
            <button
              type="button"
              onClick={() => setCommandOpen(true)}
              className="inline-flex items-center gap-1.5 text-[#93C5FD] hover:underline cursor-pointer"
            >
              <Search className="w-3.5 h-3.5" />
              Quick Search (⌘K)
            </button>
            <button
              type="button"
              onClick={() => navigateMilestonePage('progress')}
              className="hover:text-white cursor-pointer"
            >
              Milestones
            </button>
            <button
              type="button"
              onClick={() => navigateMilestonePage('bucket-list')}
              className="hover:text-white cursor-pointer"
            >
              Bucket List
            </button>
            <button
              type="button"
              onClick={() => navigateDiaryPage('people')}
              className="hover:text-white cursor-pointer"
            >
              People &amp; Memories
            </button>
            <button
              type="button"
              onClick={() => navigateSection('cards')}
              className="hover:text-white cursor-pointer"
            >
              Occasion Cards
            </button>
            <button
              type="button"
              onClick={() => navigateSection('connections')}
              className="hover:text-white cursor-pointer"
            >
              Connections &amp; Learning
            </button>
          </div>
        </div>
      </footer>

      {/* Global Command Palette */}
      <CommandPalette
        open={commandOpen}
        onClose={() => setCommandOpen(false)}
        onNavigateSection={navigateSection}
        onNavigateMilestonePage={navigateMilestonePage}
        onNavigateDiaryPage={navigateDiaryPage}
        onNavigateCreativePage={navigateCreativePage}
        onPreviewCard={(id) => setPreviewCardId(id)}
      />

      {/* Gift Card Reveal Modal */}
      {previewCard ? (
        <OccasionCardReveal
          card={previewCard}
          onClose={() => setPreviewCardId(null)}
        />
      ) : null}

      {/* Owner Quick Create Navigation Drawer */}
      {quickCreateOpen ? (
        <div
          className="fixed inset-0 z-50 bg-[#111318]/55 backdrop-blur-sm flex items-center justify-center p-4"
          role="dialog"
          aria-modal="true"
          onClick={() => setQuickCreateOpen(false)}
        >
          <div
            className="bg-[#FFFDF9] dark:bg-[#13161F] border border-[#E3DDD2] dark:border-[#262C3D] rounded-2xl max-w-md w-full p-6 space-y-5"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center justify-between">
              <div>
                <h3 className="text-lg font-semibold text-[#111318] dark:text-[#F4F0E8]">
                  Create New Entry
                </h3>
                <p className="text-xs text-[#6B665C] dark:text-[#A39E93]">
                  Jump straight to any section of your studio.
                </p>
              </div>
              <button
                type="button"
                onClick={() => setQuickCreateOpen(false)}
                className="p-1.5 text-[#6B665C] dark:text-[#A39E93] hover:text-[#111318] dark:hover:text-white rounded-lg cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="grid grid-cols-1 gap-2">
              {[
                {
                  title: 'Milestone or Bucket List Goal',
                  desc: 'Track progress or add a life goal',
                  action: () => navigateMilestonePage('bucket-list'),
                },
                {
                  title: 'Daily Habit Check-In',
                  desc: 'Add or log daily life routines',
                  action: () => navigateMilestonePage('habits'),
                },
                {
                  title: 'Diary Journal Entry',
                  desc: 'Write for everyone or keep private to only you',
                  action: () => {
                    navigateDiaryPage('journal');
                    setQuickOpenNewDiary(true);
                  },
                },
                {
                  title: 'Person You Met, Special Letter & Photos',
                  desc: 'Record someone new with a tribute and pictures together',
                  action: () => navigateDiaryPage('people'),
                },
                {
                  title: 'Creative GIF, Moodboard or Sketch',
                  desc: 'Upload media or draw on the studio canvas',
                  action: () => navigateCreativePage('gallery'),
                },
                {
                  title: 'Animated GIF Occasion Card',
                  desc: 'Design and share a digital greeting card',
                  action: () => navigateSection('cards'),
                },
                {
                  title: 'Online Profile, Topic Learning & Screentime',
                  desc: 'Link YouTube/Instagram/Facebook/WhatsApp and study timers',
                  action: () => navigateSection('connections'),
                },
              ].map((opt) => (
                <button
                  key={opt.title}
                  type="button"
                  onClick={() => {
                    setQuickCreateOpen(false);
                    opt.action();
                  }}
                  className="text-left p-3.5 rounded-xl border border-[#E3DDD2] dark:border-[#262C3D] hover:border-[#111318] dark:hover:border-[#60A5FA] hover:bg-[#F8F5EE] dark:hover:bg-[#1B2030] transition-colors cursor-pointer"
                >
                  <p className="text-sm font-medium text-[#111318] dark:text-[#F4F0E8]">
                    {opt.title}
                  </p>
                  <p className="text-xs text-[#6B665C] dark:text-[#A39E93]">{opt.desc}</p>
                </button>
              ))}
            </div>
          </div>
        </div>
      ) : null}

      {/* Floating Active Topic Screentime Indicator when navigating across tabs */}
      {activeTimerTopic && activeSection !== 'connections' ? (
        <div className="fixed bottom-5 left-5 z-40 bg-[#13161F] text-[#F7F4ED] border border-[#2B3348] rounded-xl px-4 py-2.5 shadow-lg flex items-center gap-3 text-xs">
          <Clock className="w-3.5 h-3.5 text-[#FBBF24] shrink-0" />
          <button
            type="button"
            onClick={() => navigateSection('connections')}
            className="text-left hover:underline cursor-pointer max-w-[200px] truncate"
          >
            {activeTimerTopic.title}
          </button>
          <span className="font-mono tabular-nums text-[#FBBF24] font-semibold">
            {timerMMSS}
          </span>
          <button
            type="button"
            onClick={stopAndSaveTopicScreentime}
            className="inline-flex items-center gap-1 px-2.5 py-1 bg-[#059669] text-white rounded-md cursor-pointer"
          >
            <Square className="w-3 h-3" /> Save
          </button>
        </div>
      ) : null}

      {/* Toast Stack */}
      {toasts.length > 0 ? (
        <div
          aria-live="polite"
          className="fixed bottom-5 right-5 z-50 flex flex-col gap-2 max-w-sm"
        >
          {toasts.map((t) => (
            <div
              key={t.id}
              className={`px-4 py-3 rounded-xl border text-xs font-medium shadow-md flex items-center justify-between gap-3 ${
                t.tone === 'error'
                  ? 'bg-[#FFF1F2] dark:bg-[#3B0A1A] border-[#FECDD3] dark:border-[#881337] text-[#9F1239] dark:text-[#FDA4AF]'
                  : t.tone === 'success'
                  ? 'bg-[#13161F] dark:bg-[#1E293B] border-[#262B38] dark:border-[#334155] text-[#F7F4ED]'
                  : 'bg-[#FFFDF9] dark:bg-[#13161F] border-[#E3DDD2] dark:border-[#262C3D] text-[#111318] dark:text-[#F4F0E8]'
              }`}
            >
              <span>{t.text}</span>
              <button
                type="button"
                onClick={() => dismissToast(t.id)}
                className="opacity-70 hover:opacity-100 cursor-pointer"
              >
                <X className="w-3.5 h-3.5" />
              </button>
            </div>
          ))}
        </div>
      ) : null}
    </div>
  );
};

export default function App() {
  return (
    <ErrorBoundary>
      <LifeProvider>
        <MainShell />
      </LifeProvider>
    </ErrorBoundary>
  );
}
