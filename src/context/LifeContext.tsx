import React, {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useRef,
  useState,
} from 'react';
import { onAuthStateChanged, type User } from 'firebase/auth';
import {
  collection,
  deleteDoc,
  doc,
  getDocs,
  onSnapshot,
  query,
  serverTimestamp,
  setDoc,
  updateDoc,
  where,
  writeBatch,
} from 'firebase/firestore';
import {
  auth,
  db,
  handleFirestoreError,
  isVerifiedOwner,
  makeValidDocId,
  OperationType,
  OWNER_EMAIL,
  signInWithGoogle,
  signOutOwner,
  testConnection,
} from '../lib/firebase';
import { getTodayIsoDate } from '../lib/media';
import {
  buildStarterHabitLogs,
  buildStarterLearningTopics,
  STARTER_CARDS,
  STARTER_CONNECTIONS,
  STARTER_CREATIVE,
  STARTER_DIARIES,
  STARTER_HABITS,
  STARTER_MILESTONES,
  STARTER_PEOPLE,
  STARTER_PERSON_PHOTOS,
  STARTER_PROFILE,
} from '../data/starterShowcase';
import {
  BLUEPRINT_LIMITS,
  type CreativeItem,
  type DiaryEntry,
  type Habit,
  type HabitLog,
  type LearningTopic,
  type Milestone,
  type OccasionCard,
  type PersonPhoto,
  type PersonProfile,
  type SiteProfile,
  type SocialConnection,
  type SocialPlatform,
  type ThemeMode,
  type Visibility,
} from '../types/models';

export interface ToastMessage {
  id: string;
  text: string;
  tone: 'neutral' | 'success' | 'error';
}

export interface LearningReminderAlert {
  topicId: string;
  title: string;
  platform: SocialPlatform;
  sourceUrl?: string;
  reason: string;
}

interface LifeContextValue {
  theme: ThemeMode;
  setTheme: (mode: ThemeMode) => void;
  toggleTheme: () => void;
  authReady: boolean;
  loadingData: boolean;
  user: User | null;
  isOwner: boolean;
  isPreviewData: boolean;
  profile: SiteProfile;
  milestones: Milestone[];
  habits: Habit[];
  habitLogs: HabitLog[];
  diaries: DiaryEntry[];
  people: PersonProfile[];
  creativeItems: CreativeItem[];
  occasionCards: OccasionCard[];
  socialConnections: SocialConnection[];
  learningTopics: LearningTopic[];
  activeScreentimeTopicId: string | null;
  screentimeElapsedSec: number;
  screentimeRunning: boolean;
  startTopicScreentime: (topicId: string) => void;
  pauseTopicScreentime: () => void;
  resumeTopicScreentime: () => void;
  stopAndSaveTopicScreentime: () => Promise<void>;
  discardTopicScreentime: () => void;
  browserNotifyPermission: NotificationPermission | 'unsupported';
  requestBrowserNotifyPermission: () => Promise<void>;
  activeReminderBanner: LearningReminderAlert | null;
  dismissReminderBanner: () => void;
  snoozeTopicReminder: (topicId: string, minutes?: number) => void;
  triggerTestLearningReminder: (topicId?: string) => void;
  toasts: ToastMessage[];
  notify: (text: string, tone?: 'neutral' | 'success' | 'error') => void;
  dismissToast: (id: string) => void;
  loginOwner: () => Promise<void>;
  logoutOwner: () => Promise<void>;
  importStarterToCloud: () => Promise<void>;
  updateSiteProfile: (patch: Partial<SiteProfile>) => Promise<void>;
  saveMilestone: (data: Omit<Milestone, 'id' | 'ownerUid' | 'createdAt' | 'updatedAt'>, existingId?: string) => Promise<void>;
  deleteMilestone: (id: string) => Promise<void>;
  saveHabit: (data: Omit<Habit, 'id' | 'ownerUid' | 'createdAt' | 'updatedAt'>, existingId?: string) => Promise<void>;
  deleteHabit: (id: string) => Promise<void>;
  toggleHabitLog: (habitId: string, date: string) => Promise<void>;
  saveDiary: (data: Omit<DiaryEntry, 'id' | 'ownerUid' | 'createdAt' | 'updatedAt'>, existingId?: string) => Promise<void>;
  deleteDiary: (id: string) => Promise<void>;
  savePerson: (data: Omit<PersonProfile, 'id' | 'ownerUid' | 'createdAt' | 'updatedAt'>, existingId?: string) => Promise<string>;
  deletePerson: (id: string) => Promise<void>;
  subscribePersonPhotos: (personId: string, onUpdate: (photos: PersonPhoto[]) => void) => () => void;
  addPersonPhoto: (personId: string, photo: Omit<PersonPhoto, 'id' | 'ownerUid' | 'createdAt'>) => Promise<void>;
  deletePersonPhoto: (personId: string, photoId: string) => Promise<void>;
  saveCreativeItem: (data: Omit<CreativeItem, 'id' | 'ownerUid' | 'createdAt' | 'updatedAt'>, existingId?: string) => Promise<void>;
  deleteCreativeItem: (id: string) => Promise<void>;
  saveOccasionCard: (data: Omit<OccasionCard, 'id' | 'ownerUid' | 'createdAt' | 'updatedAt'>, existingId?: string) => Promise<string>;
  deleteOccasionCard: (id: string) => Promise<void>;
  saveSocialConnection: (data: Omit<SocialConnection, 'id' | 'ownerUid' | 'createdAt' | 'updatedAt'>, existingId?: string) => Promise<string>;
  deleteSocialConnection: (id: string) => Promise<void>;
  saveLearningTopic: (data: Omit<LearningTopic, 'id' | 'ownerUid' | 'createdAt' | 'updatedAt'>, existingId?: string) => Promise<string>;
  deleteLearningTopic: (id: string) => Promise<void>;
  logTopicScreentime: (topicId: string, minutesAdded: number) => Promise<void>;
}

const LifeContext = createContext<LifeContextValue | null>(null);

function clampStr(val: string | undefined, max: number): string {
  if (!val) return '';
  return val.trim().slice(0, max);
}

export const LifeProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [theme, setThemeState] = useState<ThemeMode>(() => {
    try {
      const saved = localStorage.getItem('myrtle_theme');
      if (saved === 'dark' || saved === 'light') return saved;
    } catch {
      // Ignore storage access errors
    }
    return 'light';
  });

  useEffect(() => {
    document.documentElement.classList.toggle('dark', theme === 'dark');
    try {
      localStorage.setItem('myrtle_theme', theme);
    } catch {
      // Ignore storage errors
    }
  }, [theme]);

  const setTheme = useCallback((mode: ThemeMode) => {
    setThemeState(mode);
  }, []);

  const toggleTheme = useCallback(() => {
    setThemeState((prev) => (prev === 'dark' ? 'light' : 'dark'));
  }, []);

  const [authReady, setAuthReady] = useState(false);
  const [user, setUser] = useState<User | null>(null);
  const [loadingData, setLoadingData] = useState(true);

  const [cloudProfile, setCloudProfile] = useState<SiteProfile | null>(null);
  const [cloudMilestones, setCloudMilestones] = useState<Milestone[]>([]);
  const [cloudHabits, setCloudHabits] = useState<Habit[]>([]);
  const [cloudHabitLogs, setCloudHabitLogs] = useState<HabitLog[]>([]);
  const [cloudDiaries, setCloudDiaries] = useState<DiaryEntry[]>([]);
  const [cloudPeople, setCloudPeople] = useState<PersonProfile[]>([]);
  const [cloudCreative, setCloudCreative] = useState<CreativeItem[]>([]);
  const [cloudCards, setCloudCards] = useState<OccasionCard[]>([]);
  const [cloudConnections, setCloudConnections] = useState<SocialConnection[]>([]);
  const [cloudLearningTopics, setCloudLearningTopics] = useState<LearningTopic[]>([]);

  const [toasts, setToasts] = useState<ToastMessage[]>([]);

  // Screentime Live Timer & Notifications State
  const [activeScreentimeTopicId, setActiveScreentimeTopicId] = useState<string | null>(null);
  const [screentimeElapsedSec, setScreentimeElapsedSec] = useState(0);
  const [screentimeRunning, setScreentimeRunning] = useState(false);
  const [localPreviewTopics, setLocalPreviewTopics] = useState<LearningTopic[] | null>(null);
  const [activeReminderBanner, setActiveReminderBanner] =
    useState<LearningReminderAlert | null>(null);
  const [browserNotifyPermission, setBrowserNotifyPermission] = useState<
    NotificationPermission | 'unsupported'
  >(() => {
    if (typeof window === 'undefined' || !('Notification' in window)) return 'unsupported';
    return Notification.permission;
  });

  const lastNotifiedAtRef = useRef<Record<string, number>>({});
  const snoozeUntilRef = useRef<Record<string, number>>({});
  const dailyTimeFiredRef = useRef<Record<string, string>>({});
  const limitWarnedRef = useRef<Record<string, string>>({});

  const notify = useCallback((text: string, tone: 'neutral' | 'success' | 'error' = 'neutral') => {
    const id = `${Date.now()}_${Math.random().toString(36).slice(2, 6)}`;
    setToasts((prev) => [...prev, { id, text, tone }]);
    setTimeout(() => {
      setToasts((prev) => prev.filter((t) => t.id !== id));
    }, 4500);
  }, []);

  const dismissToast = useCallback((id: string) => {
    setToasts((prev) => prev.filter((t) => t.id !== id));
  }, []);

  useEffect(() => {
    testConnection();
    const unsub = onAuthStateChanged(auth, (currentUser) => {
      setUser(currentUser);
      setAuthReady(true);
    });
    return () => unsub();
  }, []);

  const isOwner = useMemo(() => isVerifiedOwner(user), [user]);

  useEffect(() => {
    if (!authReady) return;
    setLoadingData(true);

    const makeQuery = (colName: string) => {
      const ref = collection(db, colName);
      return isOwner ? ref : query(ref, where('visibility', '==', 'public'));
    };

    let loadedCount = 0;
    const markLoaded = () => {
      loadedCount += 1;
      if (loadedCount >= 9) {
        setLoadingData(false);
      }
    };

    const unsubs: Array<() => void> = [];

    unsubs.push(
      onSnapshot(
        collection(db, 'siteProfile'),
        (snap) => {
          const mainDoc = snap.docs.find((d) => d.id === 'main') || snap.docs[0];
          setCloudProfile(mainDoc ? ({ id: mainDoc.id, ...mainDoc.data() } as SiteProfile) : null);
        },
        (error) => handleFirestoreError(error, OperationType.LIST, 'siteProfile')
      )
    );

    unsubs.push(
      onSnapshot(
        makeQuery('milestones'),
        (snap) => {
          setCloudMilestones(snap.docs.map((d) => ({ id: d.id, ...d.data() } as Milestone)));
          markLoaded();
        },
        (error) => handleFirestoreError(error, OperationType.LIST, 'milestones')
      )
    );

    unsubs.push(
      onSnapshot(
        makeQuery('habits'),
        (snap) => {
          setCloudHabits(snap.docs.map((d) => ({ id: d.id, ...d.data() } as Habit)));
          markLoaded();
        },
        (error) => handleFirestoreError(error, OperationType.LIST, 'habits')
      )
    );

    unsubs.push(
      onSnapshot(
        makeQuery('habitLogs'),
        (snap) => {
          setCloudHabitLogs(snap.docs.map((d) => ({ id: d.id, ...d.data() } as HabitLog)));
          markLoaded();
        },
        (error) => handleFirestoreError(error, OperationType.LIST, 'habitLogs')
      )
    );

    unsubs.push(
      onSnapshot(
        makeQuery('diaries'),
        (snap) => {
          const items = snap.docs.map((d) => ({ id: d.id, ...d.data() } as DiaryEntry));
          items.sort((a, b) => (b.entryDate || '').localeCompare(a.entryDate || ''));
          setCloudDiaries(items);
          markLoaded();
        },
        (error) => handleFirestoreError(error, OperationType.LIST, 'diaries')
      )
    );

    unsubs.push(
      onSnapshot(
        makeQuery('people'),
        (snap) => {
          const items = snap.docs.map((d) => ({ id: d.id, ...d.data() } as PersonProfile));
          items.sort((a, b) => a.name.localeCompare(b.name));
          setCloudPeople(items);
          markLoaded();
        },
        (error) => handleFirestoreError(error, OperationType.LIST, 'people')
      )
    );

    unsubs.push(
      onSnapshot(
        makeQuery('creativeItems'),
        (snap) => {
          setCloudCreative(snap.docs.map((d) => ({ id: d.id, ...d.data() } as CreativeItem)));
          markLoaded();
        },
        (error) => handleFirestoreError(error, OperationType.LIST, 'creativeItems')
      )
    );

    unsubs.push(
      onSnapshot(
        makeQuery('occasionCards'),
        (snap) => {
          setCloudCards(snap.docs.map((d) => ({ id: d.id, ...d.data() } as OccasionCard)));
          markLoaded();
        },
        (error) => handleFirestoreError(error, OperationType.LIST, 'occasionCards')
      )
    );

    unsubs.push(
      onSnapshot(
        makeQuery('socialConnections'),
        (snap) => {
          setCloudConnections(snap.docs.map((d) => ({ id: d.id, ...d.data() } as SocialConnection)));
          markLoaded();
        },
        (error) => handleFirestoreError(error, OperationType.LIST, 'socialConnections')
      )
    );

    unsubs.push(
      onSnapshot(
        makeQuery('learningTopics'),
        (snap) => {
          setCloudLearningTopics(snap.docs.map((d) => ({ id: d.id, ...d.data() } as LearningTopic)));
          markLoaded();
        },
        (error) => handleFirestoreError(error, OperationType.LIST, 'learningTopics')
      )
    );

    return () => {
      unsubs.forEach((u) => u());
    };
  }, [authReady, isOwner]);

  const hasCloudData = useMemo(
    () =>
      Boolean(cloudProfile) ||
      cloudMilestones.length > 0 ||
      cloudHabits.length > 0 ||
      cloudDiaries.length > 0 ||
      cloudPeople.length > 0 ||
      cloudCreative.length > 0 ||
      cloudCards.length > 0 ||
      cloudConnections.length > 0 ||
      cloudLearningTopics.length > 0,
    [
      cloudProfile,
      cloudMilestones.length,
      cloudHabits.length,
      cloudDiaries.length,
      cloudPeople.length,
      cloudCreative.length,
      cloudCards.length,
      cloudConnections.length,
      cloudLearningTopics.length,
    ]
  );

  const isPreviewData = !loadingData && !hasCloudData;

  const starterLogs = useMemo(() => buildStarterHabitLogs(), []);
  const starterLearningTopics = useMemo(() => buildStarterLearningTopics(), []);

  const profile = cloudProfile || STARTER_PROFILE;
  const milestones = hasCloudData ? cloudMilestones : STARTER_MILESTONES;
  const habits = hasCloudData ? cloudHabits : STARTER_HABITS;
  const habitLogs = hasCloudData ? cloudHabitLogs : starterLogs;
  const diaries = hasCloudData ? cloudDiaries : STARTER_DIARIES;
  const people = hasCloudData ? cloudPeople : STARTER_PEOPLE;
  const creativeItems = hasCloudData ? cloudCreative : STARTER_CREATIVE;
  const occasionCards = hasCloudData ? cloudCards : STARTER_CARDS;
  const socialConnections = useMemo(() => {
    if (hasCloudData) return cloudConnections;
    return isOwner
      ? STARTER_CONNECTIONS
      : STARTER_CONNECTIONS.filter((c) => c.visibility === 'public');
  }, [cloudConnections, hasCloudData, isOwner]);

  const learningTopics = useMemo(() => {
    if (hasCloudData) return cloudLearningTopics;
    const base = localPreviewTopics || starterLearningTopics;
    return isOwner ? base : base.filter((t) => t.visibility === 'public');
  }, [cloudLearningTopics, hasCloudData, isOwner, localPreviewTopics, starterLearningTopics]);

  const loginOwner = useCallback(async () => {
    try {
      const signedUser = await signInWithGoogle();
      if (!isVerifiedOwner(signedUser)) {
        await signOutOwner();
        notify(
          `Signed out automatically: editor access is reserved for ${OWNER_EMAIL}.`,
          'error'
        );
        return;
      }
      notify('Owner studio unlocked.', 'success');
    } catch (err) {
      const msg = err instanceof Error ? err.message : 'Sign-in cancelled.';
      notify(msg, 'error');
    }
  }, [notify]);

  const logoutOwner = useCallback(async () => {
    await signOutOwner();
    notify('Switched to public showcase view.', 'neutral');
  }, [notify]);

  const requireOwnerUid = useCallback((): string => {
    if (!user || !isVerifiedOwner(user)) {
      throw new Error('Owner authentication is required to save changes.');
    }
    return user.uid;
  }, [user]);

  const importStarterToCloud = useCallback(async () => {
    const uid = requireOwnerUid();
    try {
      const batch = writeBatch(db);
      const { id: _pid, updatedAt: _pUpdated, ...profileFields } = STARTER_PROFILE;
      batch.set(doc(db, 'siteProfile', 'main'), {
        ...profileFields,
        ownerUid: uid,
        updatedAt: serverTimestamp(),
      });

      for (const m of STARTER_MILESTONES) {
        const { id, createdAt: _c, updatedAt: _u, ...fields } = m;
        batch.set(doc(db, 'milestones', id), {
          ...fields,
          ownerUid: uid,
          createdAt: serverTimestamp(),
          updatedAt: serverTimestamp(),
        });
      }

      for (const h of STARTER_HABITS) {
        const { id, createdAt: _c, updatedAt: _u, ...fields } = h;
        batch.set(doc(db, 'habits', id), {
          ...fields,
          ownerUid: uid,
          createdAt: serverTimestamp(),
          updatedAt: serverTimestamp(),
        });
      }

      for (const p of STARTER_PEOPLE) {
        const { id, createdAt: _c, updatedAt: _u, ...fields } = p;
        batch.set(doc(db, 'people', id), {
          ...fields,
          ownerUid: uid,
          createdAt: serverTimestamp(),
          updatedAt: serverTimestamp(),
        });
        const photos = STARTER_PERSON_PHOTOS[id] || [];
        for (const ph of photos) {
          const { id: phId, createdAt: _phc, ...phFields } = ph;
          batch.set(doc(db, 'people', id, 'photos', phId), {
            ...phFields,
            ownerUid: uid,
            createdAt: serverTimestamp(),
          });
        }
      }

      for (const d of STARTER_DIARIES) {
        const { id, createdAt: _c, updatedAt: _u, ...fields } = d;
        batch.set(doc(db, 'diaries', id), {
          ...fields,
          ownerUid: uid,
          createdAt: serverTimestamp(),
          updatedAt: serverTimestamp(),
        });
      }

      for (const c of STARTER_CREATIVE) {
        const { id, createdAt: _c, updatedAt: _u, ...fields } = c;
        batch.set(doc(db, 'creativeItems', id), {
          ...fields,
          ownerUid: uid,
          createdAt: serverTimestamp(),
          updatedAt: serverTimestamp(),
        });
      }

      for (const card of STARTER_CARDS) {
        const { id, createdAt: _c, updatedAt: _u, ...fields } = card;
        batch.set(doc(db, 'occasionCards', id), {
          ...fields,
          ownerUid: uid,
          createdAt: serverTimestamp(),
          updatedAt: serverTimestamp(),
        });
      }

      for (const conn of STARTER_CONNECTIONS) {
        const { id, createdAt: _c, updatedAt: _u, ...fields } = conn;
        batch.set(doc(db, 'socialConnections', id), {
          ...fields,
          ownerUid: uid,
          createdAt: serverTimestamp(),
          updatedAt: serverTimestamp(),
        });
      }

      for (const topic of starterLearningTopics) {
        const { id, createdAt: _c, updatedAt: _u, ...fields } = topic;
        batch.set(doc(db, 'learningTopics', id), {
          ...fields,
          ownerUid: uid,
          createdAt: serverTimestamp(),
          updatedAt: serverTimestamp(),
        });
      }

      await batch.commit();

      const logBatch = writeBatch(db);
      for (const log of starterLogs.slice(0, 120)) {
        const { id, createdAt: _c, updatedAt: _u, ...fields } = log;
        logBatch.set(doc(db, 'habitLogs', id), {
          ...fields,
          ownerUid: uid,
          createdAt: serverTimestamp(),
          updatedAt: serverTimestamp(),
        });
      }
      await logBatch.commit();

      notify('Starter showcase saved to your Cloud Firestore database.', 'success');
    } catch (error) {
      handleFirestoreError(error, OperationType.WRITE, 'batch_seed');
    }
  }, [notify, requireOwnerUid, starterLearningTopics, starterLogs]);

  const updateSiteProfile = useCallback(
    async (patch: Partial<SiteProfile>) => {
      const uid = requireOwnerUid();
      const merged = {
        displayName: clampStr(patch.displayName ?? profile.displayName, BLUEPRINT_LIMITS.PROFILE_NAME) || 'Myrtle Studio',
        tagline: clampStr(patch.tagline ?? profile.tagline, BLUEPRINT_LIMITS.PROFILE_TAGLINE) || 'Personal Life Archive',
        bio: clampStr(patch.bio ?? profile.bio, BLUEPRINT_LIMITS.PROFILE_BIO) || 'Life archive',
        ...(patch.location !== undefined || profile.location
          ? { location: clampStr(patch.location ?? profile.location, 80) }
          : {}),
        ...(patch.heroImageUrl !== undefined || profile.heroImageUrl
          ? { heroImageUrl: clampStr(patch.heroImageUrl ?? profile.heroImageUrl, BLUEPRINT_LIMITS.MEDIA_URL_MAX) }
          : {}),
        ownerUid: uid,
        updatedAt: serverTimestamp(),
      };
      try {
        await setDoc(doc(db, 'siteProfile', 'main'), merged, { merge: false });
        notify('Profile updated.', 'success');
      } catch (error) {
        handleFirestoreError(error, OperationType.WRITE, 'siteProfile/main');
      }
    },
    [notify, profile, requireOwnerUid]
  );

  const saveMilestone = useCallback(
    async (
      data: Omit<Milestone, 'id' | 'ownerUid' | 'createdAt' | 'updatedAt'>,
      existingId?: string
    ) => {
      const uid = requireOwnerUid();
      const id = existingId || makeValidDocId('ms');
      const payload: Record<string, unknown> = {
        title: clampStr(data.title, BLUEPRINT_LIMITS.MILESTONE_TITLE),
        category: data.category,
        type: data.type,
        status: data.status,
        progress: Math.max(0, Math.min(100, Math.round(data.progress))),
        visibility: data.visibility,
        updatedAt: serverTimestamp(),
      };
      if (data.description) payload.description = clampStr(data.description, BLUEPRINT_LIMITS.MILESTONE_DESC);
      if (data.priority) payload.priority = data.priority;
      if (data.targetDate) payload.targetDate = clampStr(data.targetDate, 20);
      if (data.achievedDate) payload.achievedDate = clampStr(data.achievedDate, 20);
      if (data.reflection) payload.reflection = clampStr(data.reflection, BLUEPRINT_LIMITS.MILESTONE_REFLECTION);
      if (data.imageUrl) payload.imageUrl = clampStr(data.imageUrl, BLUEPRINT_LIMITS.MEDIA_URL_MAX);

      try {
        if (existingId && cloudMilestones.some((m) => m.id === existingId)) {
          await updateDoc(doc(db, 'milestones', id), payload);
          notify('Milestone updated.', 'success');
        } else {
          await setDoc(doc(db, 'milestones', id), {
            ...payload,
            ownerUid: uid,
            createdAt: serverTimestamp(),
          });
          notify('Milestone saved.', 'success');
        }
      } catch (error) {
        handleFirestoreError(error, OperationType.WRITE, `milestones/${id}`);
      }
    },
    [cloudMilestones, notify, requireOwnerUid]
  );

  const deleteMilestone = useCallback(
    async (id: string) => {
      requireOwnerUid();
      try {
        await deleteDoc(doc(db, 'milestones', id));
        notify('Milestone removed.', 'neutral');
      } catch (error) {
        handleFirestoreError(error, OperationType.DELETE, `milestones/${id}`);
      }
    },
    [notify, requireOwnerUid]
  );

  const saveHabit = useCallback(
    async (
      data: Omit<Habit, 'id' | 'ownerUid' | 'createdAt' | 'updatedAt'>,
      existingId?: string
    ) => {
      const uid = requireOwnerUid();
      const id = existingId || makeValidDocId('hab');
      const payload = {
        title: clampStr(data.title, BLUEPRINT_LIMITS.HABIT_TITLE),
        category: data.category,
        targetFrequency: data.targetFrequency,
        currentStreak: Math.max(0, Math.min(5000, Math.round(data.currentStreak))),
        bestStreak: Math.max(0, Math.min(5000, Math.round(data.bestStreak))),
        visibility: data.visibility,
        updatedAt: serverTimestamp(),
      };
      try {
        if (existingId && cloudHabits.some((h) => h.id === existingId)) {
          await updateDoc(doc(db, 'habits', id), payload);
          notify('Habit updated.', 'success');
        } else {
          await setDoc(doc(db, 'habits', id), {
            ...payload,
            ownerUid: uid,
            createdAt: serverTimestamp(),
          });
          notify('Habit added.', 'success');
        }
      } catch (error) {
        handleFirestoreError(error, OperationType.WRITE, `habits/${id}`);
      }
    },
    [cloudHabits, notify, requireOwnerUid]
  );

  const deleteHabit = useCallback(
    async (id: string) => {
      requireOwnerUid();
      try {
        await deleteDoc(doc(db, 'habits', id));
        notify('Habit deleted.', 'neutral');
      } catch (error) {
        handleFirestoreError(error, OperationType.DELETE, `habits/${id}`);
      }
    },
    [notify, requireOwnerUid]
  );

  const toggleHabitLog = useCallback(
    async (habitId: string, date: string) => {
      const uid = requireOwnerUid();
      const habit = habits.find((h) => h.id === habitId);
      if (!habit) return;
      const logId = `${date}_${habitId}`.replace(/[^a-zA-Z0-9_-]/g, '');
      const existingCloudLog = cloudHabitLogs.find((l) => l.id === logId);

      try {
        if (!cloudHabits.some((h) => h.id === habitId)) {
          await setDoc(doc(db, 'habits', habitId), {
            title: clampStr(habit.title, BLUEPRINT_LIMITS.HABIT_TITLE),
            category: habit.category,
            targetFrequency: habit.targetFrequency,
            currentStreak: habit.currentStreak,
            bestStreak: habit.bestStreak,
            visibility: habit.visibility,
            ownerUid: uid,
            createdAt: serverTimestamp(),
            updatedAt: serverTimestamp(),
          });
        }

        const nextCompleted = existingCloudLog ? !existingCloudLog.completed : true;
        if (existingCloudLog) {
          await updateDoc(doc(db, 'habitLogs', logId), {
            completed: nextCompleted,
            visibility: habit.visibility,
            updatedAt: serverTimestamp(),
          });
        } else {
          await setDoc(doc(db, 'habitLogs', logId), {
            habitId,
            date,
            completed: true,
            visibility: habit.visibility,
            ownerUid: uid,
            createdAt: serverTimestamp(),
            updatedAt: serverTimestamp(),
          });
        }

        const nextStreak = nextCompleted
          ? habit.currentStreak + 1
          : Math.max(0, habit.currentStreak - 1);
        await updateDoc(doc(db, 'habits', habitId), {
          currentStreak: nextStreak,
          bestStreak: Math.max(habit.bestStreak, nextStreak),
          updatedAt: serverTimestamp(),
        });
      } catch (error) {
        handleFirestoreError(error, OperationType.WRITE, `habitLogs/${logId}`);
      }
    },
    [cloudHabitLogs, cloudHabits, habits, requireOwnerUid]
  );

  const saveDiary = useCallback(
    async (
      data: Omit<DiaryEntry, 'id' | 'ownerUid' | 'createdAt' | 'updatedAt'>,
      existingId?: string
    ) => {
      const uid = requireOwnerUid();
      const id = existingId || makeValidDocId('diary');
      const payload: Record<string, unknown> = {
        title: clampStr(data.title, BLUEPRINT_LIMITS.DIARY_TITLE),
        content: clampStr(data.content, BLUEPRINT_LIMITS.DIARY_CONTENT),
        mood: data.mood,
        entryDate: clampStr(data.entryDate, 20),
        tags: (data.tags || []).slice(0, 8).map((t) => clampStr(t, 40)).filter(Boolean),
        taggedPersonIds: (data.taggedPersonIds || []).slice(0, 10).map((p) => clampStr(p, 128)).filter(Boolean),
        visibility: data.visibility,
        updatedAt: serverTimestamp(),
      };
      try {
        if (existingId && cloudDiaries.some((d) => d.id === existingId)) {
          await updateDoc(doc(db, 'diaries', id), payload);
          notify('Diary entry updated.', 'success');
        } else {
          await setDoc(doc(db, 'diaries', id), {
            ...payload,
            ownerUid: uid,
            createdAt: serverTimestamp(),
          });
          notify('Diary entry saved.', 'success');
        }
      } catch (error) {
        handleFirestoreError(error, OperationType.WRITE, `diaries/${id}`);
      }
    },
    [cloudDiaries, notify, requireOwnerUid]
  );

  const deleteDiary = useCallback(
    async (id: string) => {
      requireOwnerUid();
      try {
        await deleteDoc(doc(db, 'diaries', id));
        notify('Diary entry deleted.', 'neutral');
      } catch (error) {
        handleFirestoreError(error, OperationType.DELETE, `diaries/${id}`);
      }
    },
    [notify, requireOwnerUid]
  );

  const savePerson = useCallback(
    async (
      data: Omit<PersonProfile, 'id' | 'ownerUid' | 'createdAt' | 'updatedAt'>,
      existingId?: string
    ): Promise<string> => {
      const uid = requireOwnerUid();
      const id = existingId || makeValidDocId('person');
      const payload: Record<string, unknown> = {
        name: clampStr(data.name, BLUEPRINT_LIMITS.PERSON_NAME),
        relationship: data.relationship,
        interests: (data.interests || []).slice(0, 10).map((s) => clampStr(s, 60)).filter(Boolean),
        sharedMoments: (data.sharedMoments || []).slice(0, 12).map((s) => clampStr(s, 200)).filter(Boolean),
        visibility: data.visibility,
        updatedAt: serverTimestamp(),
      };
      if (data.avatarUrl) payload.avatarUrl = clampStr(data.avatarUrl, BLUEPRINT_LIMITS.MEDIA_URL_MAX);
      if (data.metWhere) payload.metWhere = clampStr(data.metWhere, BLUEPRINT_LIMITS.PERSON_MET_WHERE);
      if (data.metWhen) payload.metWhen = clampStr(data.metWhen, 40);
      if (data.birthday) payload.birthday = clampStr(data.birthday, 30);
      if (data.specialNote !== undefined) {
        payload.specialNote = clampStr(data.specialNote, BLUEPRINT_LIMITS.PERSON_SPECIAL_NOTE);
      }

      try {
        if (existingId && cloudPeople.some((p) => p.id === existingId)) {
          await updateDoc(doc(db, 'people', id), payload);
          const photosRef = collection(db, 'people', id, 'photos');
          const photoSnap = await getDocs(photosRef);
          if (!photoSnap.empty) {
            const batch = writeBatch(db);
            photoSnap.docs.forEach((phDoc) => {
              batch.update(phDoc.ref, { visibility: data.visibility });
            });
            await batch.commit();
          }
          notify(`Updated ${data.name}'s profile.`, 'success');
        } else {
          await setDoc(doc(db, 'people', id), {
            ...payload,
            ownerUid: uid,
            createdAt: serverTimestamp(),
          });
          notify(`Added ${data.name} to People & Memories.`, 'success');
        }
        return id;
      } catch (error) {
        handleFirestoreError(error, OperationType.WRITE, `people/${id}`);
      }
    },
    [cloudPeople, notify, requireOwnerUid]
  );

  const deletePerson = useCallback(
    async (id: string) => {
      requireOwnerUid();
      try {
        const photoSnap = await getDocs(collection(db, 'people', id, 'photos'));
        const batch = writeBatch(db);
        photoSnap.docs.forEach((d) => batch.delete(d.ref));
        batch.delete(doc(db, 'people', id));
        await batch.commit();
        notify('Person profile removed.', 'neutral');
      } catch (error) {
        handleFirestoreError(error, OperationType.DELETE, `people/${id}`);
      }
    },
    [notify, requireOwnerUid]
  );

  const subscribePersonPhotos = useCallback(
    (personId: string, onUpdate: (photos: PersonPhoto[]) => void) => {
      if (!hasCloudData) {
        onUpdate(STARTER_PERSON_PHOTOS[personId] || []);
        return () => {};
      }
      const ref = collection(db, 'people', personId, 'photos');
      const q = isOwner ? ref : query(ref, where('visibility', '==', 'public'));
      return onSnapshot(
        q,
        (snap) => {
          const items = snap.docs.map((d) => ({ id: d.id, ...d.data() } as PersonPhoto));
          onUpdate(items);
        },
        (error) => handleFirestoreError(error, OperationType.LIST, `people/${personId}/photos`)
      );
    },
    [hasCloudData, isOwner]
  );

  const addPersonPhoto = useCallback(
    async (
      personId: string,
      photo: Omit<PersonPhoto, 'id' | 'ownerUid' | 'createdAt'>
    ) => {
      const uid = requireOwnerUid();
      const photoId = makeValidDocId('photo');
      const parentPerson = people.find((p) => p.id === personId);
      const effectiveVisibility: Visibility =
        parentPerson?.visibility === 'private' ? 'private' : photo.visibility;

      try {
        if (parentPerson && !cloudPeople.some((p) => p.id === personId)) {
          const { id: _pid, createdAt: _c, updatedAt: _u, ...pFields } = parentPerson;
          await setDoc(doc(db, 'people', personId), {
            ...pFields,
            ownerUid: uid,
            createdAt: serverTimestamp(),
            updatedAt: serverTimestamp(),
          });
        }

        const payload: Record<string, unknown> = {
          url: clampStr(photo.url, BLUEPRINT_LIMITS.MEDIA_URL_MAX),
          visibility: effectiveVisibility,
          ownerUid: uid,
          createdAt: serverTimestamp(),
        };
        if (photo.caption) payload.caption = clampStr(photo.caption, BLUEPRINT_LIMITS.PHOTO_CAPTION);
        if (photo.takenDate) payload.takenDate = clampStr(photo.takenDate, 30);

        await setDoc(doc(db, 'people', personId, 'photos', photoId), payload);
        notify('Picture added to your shared gallery.', 'success');
      } catch (error) {
        handleFirestoreError(error, OperationType.CREATE, `people/${personId}/photos/${photoId}`);
      }
    },
    [cloudPeople, notify, people, requireOwnerUid]
  );

  const deletePersonPhoto = useCallback(
    async (personId: string, photoId: string) => {
      requireOwnerUid();
      try {
        await deleteDoc(doc(db, 'people', personId, 'photos', photoId));
        notify('Photo removed.', 'neutral');
      } catch (error) {
        handleFirestoreError(error, OperationType.DELETE, `people/${personId}/photos/${photoId}`);
      }
    },
    [notify, requireOwnerUid]
  );

  const saveCreativeItem = useCallback(
    async (
      data: Omit<CreativeItem, 'id' | 'ownerUid' | 'createdAt' | 'updatedAt'>,
      existingId?: string
    ) => {
      const uid = requireOwnerUid();
      const id = existingId || makeValidDocId('cr');
      const payload: Record<string, unknown> = {
        title: clampStr(data.title, BLUEPRINT_LIMITS.CREATIVE_TITLE),
        kind: data.kind,
        aspectRatio: data.aspectRatio,
        visibility: data.visibility,
        updatedAt: serverTimestamp(),
      };
      if (data.mediaUrl) payload.mediaUrl = clampStr(data.mediaUrl, BLUEPRINT_LIMITS.MEDIA_URL_MAX);
      if (data.notes) payload.notes = clampStr(data.notes, BLUEPRINT_LIMITS.CREATIVE_NOTES);
      if (data.boardName) payload.boardName = clampStr(data.boardName, 80);

      try {
        if (existingId && cloudCreative.some((c) => c.id === existingId)) {
          await updateDoc(doc(db, 'creativeItems', id), payload);
          notify('Creative piece updated.', 'success');
        } else {
          await setDoc(doc(db, 'creativeItems', id), {
            ...payload,
            ownerUid: uid,
            createdAt: serverTimestamp(),
          });
          notify('Saved to Creative Studio.', 'success');
        }
      } catch (error) {
        handleFirestoreError(error, OperationType.WRITE, `creativeItems/${id}`);
      }
    },
    [cloudCreative, notify, requireOwnerUid]
  );

  const deleteCreativeItem = useCallback(
    async (id: string) => {
      requireOwnerUid();
      try {
        await deleteDoc(doc(db, 'creativeItems', id));
        notify('Creative piece removed.', 'neutral');
      } catch (error) {
        handleFirestoreError(error, OperationType.DELETE, `creativeItems/${id}`);
      }
    },
    [notify, requireOwnerUid]
  );

  const saveOccasionCard = useCallback(
    async (
      data: Omit<OccasionCard, 'id' | 'ownerUid' | 'createdAt' | 'updatedAt'>,
      existingId?: string
    ): Promise<string> => {
      const uid = requireOwnerUid();
      const id = existingId || makeValidDocId('card');
      const payload: Record<string, unknown> = {
        title: clampStr(data.title, BLUEPRINT_LIMITS.CARD_TITLE),
        occasion: data.occasion,
        recipientName: clampStr(data.recipientName, 100),
        senderName: clampStr(data.senderName, 100),
        message: clampStr(data.message, BLUEPRINT_LIMITS.CARD_MESSAGE),
        animationStyle: data.animationStyle,
        accentTone: data.accentTone,
        visibility: data.visibility,
        updatedAt: serverTimestamp(),
      };
      if (data.gifUrl) payload.gifUrl = clampStr(data.gifUrl, BLUEPRINT_LIMITS.MEDIA_URL_MAX);

      try {
        if (existingId && cloudCards.some((c) => c.id === existingId)) {
          await updateDoc(doc(db, 'occasionCards', id), payload);
          notify('Occasion card updated.', 'success');
        } else {
          await setDoc(doc(db, 'occasionCards', id), {
            ...payload,
            ownerUid: uid,
            createdAt: serverTimestamp(),
          });
          notify('Occasion card created.', 'success');
        }
        return id;
      } catch (error) {
        handleFirestoreError(error, OperationType.WRITE, `occasionCards/${id}`);
      }
    },
    [cloudCards, notify, requireOwnerUid]
  );

  const deleteOccasionCard = useCallback(
    async (id: string) => {
      requireOwnerUid();
      try {
        await deleteDoc(doc(db, 'occasionCards', id));
        notify('Occasion card deleted.', 'neutral');
      } catch (error) {
        handleFirestoreError(error, OperationType.DELETE, `occasionCards/${id}`);
      }
    },
    [notify, requireOwnerUid]
  );

  const saveSocialConnection = useCallback(
    async (
      data: Omit<SocialConnection, 'id' | 'ownerUid' | 'createdAt' | 'updatedAt'>,
      existingId?: string
    ): Promise<string> => {
      const uid = requireOwnerUid();
      const id = existingId || makeValidDocId('conn');
      const payload: Record<string, unknown> = {
        platform: data.platform,
        handle: clampStr(data.handle, BLUEPRINT_LIMITS.CONNECTION_HANDLE),
        dailyBudgetMinutes: Math.max(0, Math.min(1440, Math.round(data.dailyBudgetMinutes))),
        visibility: data.visibility,
        updatedAt: serverTimestamp(),
      };
      if (data.profileUrl) payload.profileUrl = clampStr(data.profileUrl, BLUEPRINT_LIMITS.CONNECTION_URL);
      if (data.purpose) payload.purpose = clampStr(data.purpose, BLUEPRINT_LIMITS.CONNECTION_PURPOSE);

      try {
        if (existingId && cloudConnections.some((c) => c.id === existingId)) {
          await updateDoc(doc(db, 'socialConnections', id), payload);
          notify(`${data.platform} connection updated.`, 'success');
        } else {
          await setDoc(doc(db, 'socialConnections', id), {
            ...payload,
            ownerUid: uid,
            createdAt: serverTimestamp(),
          });
          notify(`${data.platform} profile connected.`, 'success');
        }
        return id;
      } catch (error) {
        handleFirestoreError(error, OperationType.WRITE, `socialConnections/${id}`);
      }
    },
    [cloudConnections, notify, requireOwnerUid]
  );

  const deleteSocialConnection = useCallback(
    async (id: string) => {
      requireOwnerUid();
      try {
        await deleteDoc(doc(db, 'socialConnections', id));
        notify('Connection removed.', 'neutral');
      } catch (error) {
        handleFirestoreError(error, OperationType.DELETE, `socialConnections/${id}`);
      }
    },
    [notify, requireOwnerUid]
  );

  const saveLearningTopic = useCallback(
    async (
      data: Omit<LearningTopic, 'id' | 'ownerUid' | 'createdAt' | 'updatedAt'>,
      existingId?: string
    ): Promise<string> => {
      const uid = requireOwnerUid();
      const id = existingId || makeValidDocId('topic');
      const payload: Record<string, unknown> = {
        title: clampStr(data.title, BLUEPRINT_LIMITS.TOPIC_TITLE),
        sourcePlatform: data.sourcePlatform,
        category: data.category,
        status: data.status,
        progress: Math.max(0, Math.min(100, Math.round(data.progress))),
        reminderEnabled: Boolean(data.reminderEnabled),
        reminderMinutes: Math.max(0, Math.min(1440, Math.round(data.reminderMinutes))),
        dailyScreenLimitMinutes: Math.max(5, Math.min(720, Math.round(data.dailyScreenLimitMinutes))),
        loggedMinutesToday: Math.max(0, Math.min(1440, Math.round(data.loggedMinutesToday))),
        totalMinutesSpent: Math.max(0, Math.min(1000000, Math.round(data.totalMinutesSpent))),
        visibility: data.visibility,
        updatedAt: serverTimestamp(),
      };
      if (data.connectionId) payload.connectionId = clampStr(data.connectionId, 128);
      if (data.sourceUrl) payload.sourceUrl = clampStr(data.sourceUrl, BLUEPRINT_LIMITS.CONNECTION_URL);
      if (data.notes) payload.notes = clampStr(data.notes, BLUEPRINT_LIMITS.TOPIC_NOTES);
      if (data.reminderTime) payload.reminderTime = clampStr(data.reminderTime, 10);
      if (data.lastStudiedDate) payload.lastStudiedDate = clampStr(data.lastStudiedDate, 20);

      try {
        if (existingId && cloudLearningTopics.some((t) => t.id === existingId)) {
          await updateDoc(doc(db, 'learningTopics', id), payload);
          notify('Learning topic updated.', 'success');
        } else {
          await setDoc(doc(db, 'learningTopics', id), {
            ...payload,
            ownerUid: uid,
            createdAt: serverTimestamp(),
          });
          notify('Topic added to your learning queue.', 'success');
        }
        return id;
      } catch (error) {
        handleFirestoreError(error, OperationType.WRITE, `learningTopics/${id}`);
      }
    },
    [cloudLearningTopics, notify, requireOwnerUid]
  );

  const deleteLearningTopic = useCallback(
    async (id: string) => {
      requireOwnerUid();
      try {
        await deleteDoc(doc(db, 'learningTopics', id));
        notify('Learning topic removed.', 'neutral');
      } catch (error) {
        handleFirestoreError(error, OperationType.DELETE, `learningTopics/${id}`);
      }
    },
    [notify, requireOwnerUid]
  );

  const logTopicScreentime = useCallback(
    async (topicId: string, minutesAdded: number) => {
      const mins = Math.max(1, Math.round(minutesAdded));
      const todayIso = getTodayIsoDate();
      const target = learningTopics.find((t) => t.id === topicId);
      if (!target) return;

      const prevToday = target.lastStudiedDate === todayIso ? target.loggedMinutesToday : 0;
      const nextToday = Math.min(1440, prevToday + mins);
      const nextTotal = Math.min(1000000, target.totalMinutesSpent + mins);
      const nextStatus = target.status === 'queued' ? 'learning' : target.status;

      if (!isOwner) {
        // Local preview session update so visitors can experience topic screentime live
        setLocalPreviewTopics((prev) => {
          const base = prev || starterLearningTopics;
          return base.map((t) =>
            t.id === topicId
              ? {
                  ...t,
                  loggedMinutesToday: nextToday,
                  totalMinutesSpent: nextTotal,
                  lastStudiedDate: todayIso,
                  status: nextStatus,
                }
              : t
          );
        });
        notify(`Logged +${mins}m screentime on "${target.title}" (preview mode).`, 'success');
        return;
      }

      const uid = requireOwnerUid();
      try {
        if (cloudLearningTopics.some((t) => t.id === topicId)) {
          await updateDoc(doc(db, 'learningTopics', topicId), {
            loggedMinutesToday: nextToday,
            totalMinutesSpent: nextTotal,
            lastStudiedDate: todayIso,
            status: nextStatus,
            updatedAt: serverTimestamp(),
          });
        } else {
          const { id: _tid, createdAt: _c, updatedAt: _u, ...fields } = target;
          await setDoc(doc(db, 'learningTopics', topicId), {
            ...fields,
            loggedMinutesToday: nextToday,
            totalMinutesSpent: nextTotal,
            lastStudiedDate: todayIso,
            status: nextStatus,
            ownerUid: uid,
            createdAt: serverTimestamp(),
            updatedAt: serverTimestamp(),
          });
        }
        notify(`Saved +${mins} min screentime on "${target.title}".`, 'success');
      } catch (error) {
        handleFirestoreError(error, OperationType.WRITE, `learningTopics/${topicId}`);
      }
    },
    [cloudLearningTopics, isOwner, learningTopics, notify, requireOwnerUid, starterLearningTopics]
  );

  // Browser notification helpers
  const requestBrowserNotifyPermission = useCallback(async () => {
    if (typeof window === 'undefined' || !('Notification' in window)) {
      notify('Browser desktop notifications are not supported in this view.', 'neutral');
      return;
    }
    try {
      const result = await Notification.requestPermission();
      setBrowserNotifyPermission(result);
      if (result === 'granted') {
        notify('Learning reminder alerts enabled.', 'success');
      } else {
        notify('In-app learning reminders remain active even without browser alerts.', 'neutral');
      }
    } catch {
      notify('Using in-app learning reminder notifications.', 'neutral');
    }
  }, [notify]);

  const fireTopicNotification = useCallback(
    (topic: LearningTopic, reason: string) => {
      setActiveReminderBanner({
        topicId: topic.id,
        title: topic.title,
        platform: topic.sourcePlatform,
        sourceUrl: topic.sourceUrl,
        reason,
      });
      notify(`Time to learn (${topic.sourcePlatform}): ${topic.title}`, 'neutral');

      if (
        typeof window !== 'undefined' &&
        'Notification' in window &&
        Notification.permission === 'granted'
      ) {
        try {
          new Notification(`Learn: ${topic.title}`, {
            body: `${topic.sourcePlatform} · ${reason}`,
          });
        } catch {
          // Ignore Notification constructor errors in restricted iframes
        }
      }
    },
    [notify]
  );

  const triggerTestLearningReminder = useCallback(
    (topicId?: string) => {
      const candidate =
        (topicId ? learningTopics.find((t) => t.id === topicId) : null) ||
        learningTopics.find((t) => t.reminderEnabled && t.status !== 'mastered') ||
        learningTopics[0];
      if (!candidate) {
        notify('Add a learning topic first to test reminders.', 'neutral');
        return;
      }
      lastNotifiedAtRef.current[candidate.id] = Date.now();
      fireTopicNotification(
        candidate,
        `Scheduled check-in (${candidate.reminderMinutes || 60}m cadence)`
      );
    },
    [fireTopicNotification, learningTopics, notify]
  );

  const dismissReminderBanner = useCallback(() => {
    setActiveReminderBanner(null);
  }, []);

  const snoozeTopicReminder = useCallback(
    (topicId: string, minutes = 15) => {
      snoozeUntilRef.current[topicId] = Date.now() + minutes * 60_000;
      setActiveReminderBanner(null);
      notify(`Snoozed reminder for ${minutes} minutes.`, 'neutral');
    },
    [notify]
  );

  // Background interval for scheduled learning reminders (checks every 15s)
  useEffect(() => {
    const tick = () => {
      const now = Date.now();
      const dt = new Date();
      const hhmm = `${String(dt.getHours()).padStart(2, '0')}:${String(
        dt.getMinutes()
      ).padStart(2, '0')}`;
      const todayIso = getTodayIsoDate();

      for (const topic of learningTopics) {
        if (!topic.reminderEnabled || topic.status === 'mastered') continue;
        const snoozeUntil = snoozeUntilRef.current[topic.id] || 0;
        if (now < snoozeUntil) continue;

        // 1. Check daily clock time reminder (HH:MM)
        if (
          topic.reminderTime &&
          topic.reminderTime === hhmm &&
          dailyTimeFiredRef.current[topic.id] !== todayIso
        ) {
          dailyTimeFiredRef.current[topic.id] = todayIso;
          lastNotifiedAtRef.current[topic.id] = now;
          fireTopicNotification(topic, `Daily learning alarm (${topic.reminderTime})`);
          break;
        }

        // 2. Check repeating minute interval
        if (topic.reminderMinutes > 0) {
          const last = lastNotifiedAtRef.current[topic.id];
          if (!last) {
            // Initialize baseline on mount without firing immediately at page load
            lastNotifiedAtRef.current[topic.id] = now;
          } else if (now - last >= topic.reminderMinutes * 60_000) {
            lastNotifiedAtRef.current[topic.id] = now;
            fireTopicNotification(topic, `Every ${topic.reminderMinutes} min study reminder`);
            break;
          }
        }
      }
    };

    tick();
    const timer = window.setInterval(tick, 15000);
    return () => window.clearInterval(timer);
  }, [fireTopicNotification, learningTopics]);

  // Live Topic Screentime Stopwatch (1s tick)
  useEffect(() => {
    if (!screentimeRunning || !activeScreentimeTopicId) return;
    const interval = window.setInterval(() => {
      setScreentimeElapsedSec((prev) => prev + 1);
    }, 1000);
    return () => window.clearInterval(interval);
  }, [screentimeRunning, activeScreentimeTopicId]);

  // Check if active screentime crosses daily topic limit
  useEffect(() => {
    if (!activeScreentimeTopicId || !screentimeRunning) return;
    const topic = learningTopics.find((t) => t.id === activeScreentimeTopicId);
    if (!topic) return;
    const todayIso = getTodayIsoDate();
    const prevToday = topic.lastStudiedDate === todayIso ? topic.loggedMinutesToday : 0;
    const elapsedMin = Math.floor(screentimeElapsedSec / 60);
    if (
      prevToday + elapsedMin >= topic.dailyScreenLimitMinutes &&
      limitWarnedRef.current[topic.id] !== todayIso
    ) {
      limitWarnedRef.current[topic.id] = todayIso;
      fireTopicNotification(
        topic,
        `Daily ${topic.dailyScreenLimitMinutes}m topic screentime limit reached — wrap up mindfully`
      );
    }
  }, [
    activeScreentimeTopicId,
    fireTopicNotification,
    learningTopics,
    screentimeElapsedSec,
    screentimeRunning,
  ]);

  const startTopicScreentime = useCallback(
    (topicId: string) => {
      setActiveScreentimeTopicId(topicId);
      setScreentimeElapsedSec(0);
      setScreentimeRunning(true);
      setActiveReminderBanner(null);
      const topic = learningTopics.find((t) => t.id === topicId);
      if (topic) {
        notify(`Started topic screentime for "${topic.title}".`, 'success');
      }
    },
    [learningTopics, notify]
  );

  const pauseTopicScreentime = useCallback(() => setScreentimeRunning(false), []);
  const resumeTopicScreentime = useCallback(() => setScreentimeRunning(true), []);

  const stopAndSaveTopicScreentime = useCallback(async () => {
    if (!activeScreentimeTopicId) return;
    const mins = Math.max(1, Math.round(screentimeElapsedSec / 60));
    const topicId = activeScreentimeTopicId;
    setScreentimeRunning(false);
    setActiveScreentimeTopicId(null);
    setScreentimeElapsedSec(0);
    await logTopicScreentime(topicId, mins);
  }, [activeScreentimeTopicId, logTopicScreentime, screentimeElapsedSec]);

  const discardTopicScreentime = useCallback(() => {
    setScreentimeRunning(false);
    setActiveScreentimeTopicId(null);
    setScreentimeElapsedSec(0);
  }, []);

  return (
    <LifeContext.Provider
      value={{
        theme,
        setTheme,
        toggleTheme,
        authReady,
        loadingData,
        user,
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
        activeReminderBanner,
        dismissReminderBanner,
        snoozeTopicReminder,
        triggerTestLearningReminder,
        toasts,
        notify,
        dismissToast,
        loginOwner,
        logoutOwner,
        importStarterToCloud,
        updateSiteProfile,
        saveMilestone,
        deleteMilestone,
        saveHabit,
        deleteHabit,
        toggleHabitLog,
        saveDiary,
        deleteDiary,
        savePerson,
        deletePerson,
        subscribePersonPhotos,
        addPersonPhoto,
        deletePersonPhoto,
        saveCreativeItem,
        deleteCreativeItem,
        saveOccasionCard,
        deleteOccasionCard,
        saveSocialConnection,
        deleteSocialConnection,
        saveLearningTopic,
        deleteLearningTopic,
        logTopicScreentime,
      }}
    >
      {children}
    </LifeContext.Provider>
  );
};

export function useLife(): LifeContextValue {
  const ctx = useContext(LifeContext);
  if (!ctx) throw new Error('useLife must be used inside LifeProvider');
  return ctx;
}
