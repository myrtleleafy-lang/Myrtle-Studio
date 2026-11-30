import React, { useEffect, useMemo, useState } from 'react';
import {
  Camera,
  Check,
  ChevronLeft,
  ChevronRight,
  Edit2,
  Gift,
  Globe,
  Heart,
  Lock,
  Maximize2,
  Minimize2,
  Plus,
  Search,
  Trash2,
  Upload,
  X,
} from 'lucide-react';
import { useLife } from '../context/LifeContext';
import { formatDisplayDate, getTodayIsoDate, processUploadedMedia } from '../lib/media';
import { MOOD_ACCENTS } from '../lib/theme';
import {
  DIARY_MOODS,
  RELATIONSHIP_TYPES,
  type DiaryEntry,
  type DiaryMood,
  type DiarySubPage,
  type PersonPhoto,
  type PersonProfile,
  type RelationshipType,
  type Visibility,
} from '../types/models';
import { ImageWithFallback } from './ImageWithFallback';
import { ThemeToggle } from './ThemeToggle';

interface DiariesViewProps {
  subPage: DiarySubPage;
  selectedPersonId?: string;
  openNewDiaryOnMount?: boolean;
  onConsumeNewDiary?: () => void;
  onChangeSubPage: (page: DiarySubPage, personId?: string) => void;
  onSendCardToPerson: (recipientName: string) => void;
  onOpenCommandPalette: () => void;
}

interface PrivacySelectorProps {
  value: Visibility;
  onChange: (next: Visibility) => void;
  publicDesc?: string;
  privateDesc?: string;
}

const PrivacySelector: React.FC<PrivacySelectorProps> = ({
  value,
  onChange,
  publicDesc = 'Anyone visiting your website can read this.',
  privateDesc = 'Hidden from everyone else—only visible to you.',
}) => {
  return (
    <div className="space-y-2">
      <label className="block text-xs font-medium text-[#4C473E] dark:text-[#B5B0A5]">
        Privacy · Who can see this?
      </label>
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
        <button
          type="button"
          onClick={() => onChange('public')}
          aria-pressed={value === 'public'}
          className={`text-left p-3 rounded-xl border transition-colors cursor-pointer flex items-start gap-3 ${
            value === 'public'
              ? 'border-[#059669] dark:border-[#34D399] bg-[#ECFDF5] dark:bg-[#059669]/15 text-[#064E3B] dark:text-[#ECFDF5]'
              : 'border-[#DFD8CA] dark:border-[#2A3248] bg-white dark:bg-[#1B2030] text-[#4C473E] dark:text-[#D6D1C7] hover:border-[#111318] dark:hover:border-[#60A5FA]'
          }`}
        >
          <Globe
            className={`w-4 h-4 mt-0.5 shrink-0 ${
              value === 'public'
                ? 'text-[#059669] dark:text-[#34D399]'
                : 'text-[#6B665C] dark:text-[#A39E93]'
            }`}
          />
          <div className="min-w-0 flex-1">
            <div className="flex items-center justify-between gap-2">
              <span className="text-xs font-semibold">Show Everyone (Public)</span>
              {value === 'public' ? (
                <Check className="w-3.5 h-3.5 text-[#059669] dark:text-[#34D399] shrink-0" />
              ) : null}
            </div>
            <p className="text-[11px] opacity-85 mt-0.5 leading-snug">{publicDesc}</p>
          </div>
        </button>

        <button
          type="button"
          onClick={() => onChange('private')}
          aria-pressed={value === 'private'}
          className={`text-left p-3 rounded-xl border transition-colors cursor-pointer flex items-start gap-3 ${
            value === 'private'
              ? 'border-[#1D4ED8] dark:border-[#60A5FA] bg-[#EFF6FF] dark:bg-[#2563EB]/15 text-[#1E3A8A] dark:text-[#EFF6FF]'
              : 'border-[#DFD8CA] dark:border-[#2A3248] bg-white dark:bg-[#1B2030] text-[#4C473E] dark:text-[#D6D1C7] hover:border-[#111318] dark:hover:border-[#60A5FA]'
          }`}
        >
          <Lock
            className={`w-4 h-4 mt-0.5 shrink-0 ${
              value === 'private'
                ? 'text-[#1D4ED8] dark:text-[#60A5FA]'
                : 'text-[#6B665C] dark:text-[#A39E93]'
            }`}
          />
          <div className="min-w-0 flex-1">
            <div className="flex items-center justify-between gap-2">
              <span className="text-xs font-semibold">Only Me (Private)</span>
              {value === 'private' ? (
                <Check className="w-3.5 h-3.5 text-[#1D4ED8] dark:text-[#60A5FA] shrink-0" />
              ) : null}
            </div>
            <p className="text-[11px] opacity-85 mt-0.5 leading-snug">{privateDesc}</p>
          </div>
        </button>
      </div>
    </div>
  );
};

function getBirthdayDaysAway(birthday?: string): string | null {
  if (!birthday) return null;
  const parsed = new Date(`${birthday} ${new Date().getFullYear()}`);
  if (Number.isNaN(parsed.getTime())) return null;
  const now = new Date();
  now.setHours(0, 0, 0, 0);
  parsed.setHours(0, 0, 0, 0);
  if (parsed < now) parsed.setFullYear(now.getFullYear() + 1);
  const diff = Math.round((parsed.getTime() - now.getTime()) / (1000 * 60 * 60 * 24));
  if (diff === 0) return 'Today!';
  if (diff === 1) return 'Tomorrow';
  return `in ${diff} days`;
}

export const DiariesView: React.FC<DiariesViewProps> = ({
  subPage,
  selectedPersonId,
  openNewDiaryOnMount = false,
  onConsumeNewDiary,
  onChangeSubPage,
  onSendCardToPerson,
  onOpenCommandPalette,
}) => {
  const {
    isOwner,
    diaries,
    people,
    notify,
    saveDiary,
    deleteDiary,
    savePerson,
    deletePerson,
    subscribePersonPhotos,
    addPersonPhoto,
    deletePersonPhoto,
  } = useLife();

  // Journal state
  const [diarySearch, setDiarySearch] = useState('');
  const [moodFilter, setMoodFilter] = useState<'All' | DiaryMood>('All');
  const [diaryVisFilter, setDiaryVisFilter] = useState<'all' | Visibility>('all');
  const [focusReader, setFocusReader] = useState(false);
  const [activeDiaryId, setActiveDiaryId] = useState<string | null>(null);
  const [diaryModalOpen, setDiaryModalOpen] = useState(false);
  const [editingDiary, setEditingDiary] = useState<DiaryEntry | null>(null);

  const [dTitle, setDTitle] = useState('');
  const [dContent, setDContent] = useState('');
  const [dMood, setDMood] = useState<DiaryMood>('Reflective');
  const [dDate, setDDate] = useState(getTodayIsoDate());
  const [dTagsText, setDTagsText] = useState('');
  const [dTaggedPeople, setDTaggedPeople] = useState<string[]>([]);
  const [dVisibility, setDVisibility] = useState<Visibility>('private');

  // People state
  const [personSearch, setPersonSearch] = useState('');
  const [relationshipFilter, setRelationshipFilter] = useState<'All' | RelationshipType>('All');
  const [activePersonId, setActivePersonId] = useState<string | null>(
    selectedPersonId || null
  );
  const [personPhotos, setPersonPhotos] = useState<PersonPhoto[]>([]);
  const [lightboxIdx, setLightboxIdx] = useState<number | null>(null);

  // Inline Special Letter Editor
  const [editingLetterInline, setEditingLetterInline] = useState(false);
  const [inlineLetterDraft, setInlineLetterDraft] = useState('');

  // Person Form Modal
  const [personModalOpen, setPersonModalOpen] = useState(false);
  const [editingPerson, setEditingPerson] = useState<PersonProfile | null>(null);
  const [pName, setPName] = useState('');
  const [pRel, setPRel] = useState<RelationshipType>('Friend');
  const [pAvatar, setPAvatar] = useState('');
  const [pMetWhere, setPMetWhere] = useState('');
  const [pMetWhen, setPMetWhen] = useState('');
  const [pBirthday, setPBirthday] = useState('');
  const [pInterestsText, setPInterestsText] = useState('');
  const [pMomentsText, setPMomentsText] = useState('');
  const [pSpecialNote, setPSpecialNote] = useState('');
  const [pVisibility, setPVisibility] = useState<Visibility>('private');

  // Add Photo Together Modal
  const [photoModalOpen, setPhotoModalOpen] = useState(false);
  const [phUrl, setPhUrl] = useState('');
  const [phCaption, setPhCaption] = useState('');
  const [phDate, setPhDate] = useState(getTodayIsoDate());
  const [phVisibility, setPhVisibility] = useState<Visibility>('public');

  useEffect(() => {
    if (selectedPersonId) {
      setActivePersonId(selectedPersonId);
      setEditingLetterInline(false);
    }
  }, [selectedPersonId]);

  useEffect(() => {
    if (openNewDiaryOnMount && isOwner) {
      setEditingDiary(null);
      setDTitle('');
      setDContent('');
      setDMood('Reflective');
      setDDate(getTodayIsoDate());
      setDTagsText('');
      setDTaggedPeople([]);
      setDVisibility('private');
      setDiaryModalOpen(true);
      onConsumeNewDiary?.();
    }
  }, [openNewDiaryOnMount, isOwner, onConsumeNewDiary]);

  const filteredDiaries = useMemo(() => {
    return diaries.filter((d) => {
      const moodOk = moodFilter === 'All' || d.mood === moodFilter;
      const visOk = diaryVisFilter === 'all' || d.visibility === diaryVisFilter;
      const q = diarySearch.trim().toLowerCase();
      const searchOk =
        !q ||
        d.title.toLowerCase().includes(q) ||
        d.content.toLowerCase().includes(q) ||
        (d.tags || []).some((t) => t.toLowerCase().includes(q));
      return moodOk && visOk && searchOk;
    });
  }, [diaries, moodFilter, diaryVisFilter, diarySearch]);

  const currentDiary = useMemo(() => {
    if (filteredDiaries.length === 0) return null;
    return (
      filteredDiaries.find((d) => d.id === activeDiaryId) || filteredDiaries[0]
    );
  }, [filteredDiaries, activeDiaryId]);

  const filteredPeople = useMemo(() => {
    return people.filter((p) => {
      const relOk = relationshipFilter === 'All' || p.relationship === relationshipFilter;
      const q = personSearch.trim().toLowerCase();
      const searchOk =
        !q ||
        p.name.toLowerCase().includes(q) ||
        (p.metWhere || '').toLowerCase().includes(q) ||
        (p.specialNote || '').toLowerCase().includes(q);
      return relOk && searchOk;
    });
  }, [people, relationshipFilter, personSearch]);

  const currentPerson = useMemo(() => {
    if (filteredPeople.length === 0) return null;
    return (
      filteredPeople.find((p) => p.id === activePersonId) || filteredPeople[0]
    );
  }, [filteredPeople, activePersonId]);

  useEffect(() => {
    setEditingLetterInline(false);
    setLightboxIdx(null);
    if (!currentPerson) {
      setPersonPhotos([]);
      return;
    }
    const unsub = subscribePersonPhotos(currentPerson.id, (photos) => {
      setPersonPhotos(photos);
    });
    return () => unsub();
  }, [currentPerson, subscribePersonPhotos]);

  useEffect(() => {
    if (lightboxIdx === null) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        setLightboxIdx(null);
      } else if (e.key === 'ArrowRight' && personPhotos.length > 0) {
        setLightboxIdx((prev) => (prev === null ? 0 : (prev + 1) % personPhotos.length));
      } else if (e.key === 'ArrowLeft' && personPhotos.length > 0) {
        setLightboxIdx((prev) =>
          prev === null ? 0 : (prev - 1 + personPhotos.length) % personPhotos.length
        );
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [lightboxIdx, personPhotos.length]);

  const linkedDiariesForPerson = useMemo(() => {
    if (!currentPerson) return [];
    return diaries.filter((d) => (d.taggedPersonIds || []).includes(currentPerson.id));
  }, [diaries, currentPerson]);

  const openNewDiary = () => {
    setEditingDiary(null);
    setDTitle('');
    setDContent('');
    setDMood('Reflective');
    setDDate(getTodayIsoDate());
    setDTagsText('');
    setDTaggedPeople([]);
    setDVisibility('private');
    setDiaryModalOpen(true);
  };

  const openEditDiary = (d: DiaryEntry) => {
    setEditingDiary(d);
    setDTitle(d.title);
    setDContent(d.content);
    setDMood(d.mood);
    setDDate(d.entryDate);
    setDTagsText((d.tags || []).join(', '));
    setDTaggedPeople(d.taggedPersonIds || []);
    setDVisibility(d.visibility);
    setDiaryModalOpen(true);
  };

  const handleSaveDiary = async (e: React.FormEvent) => {
    e.preventDefault();
    const tags = dTagsText
      .split(',')
      .map((s) => s.trim())
      .filter(Boolean)
      .slice(0, 8);
    await saveDiary(
      {
        title: dTitle,
        content: dContent,
        mood: dMood,
        entryDate: dDate,
        tags,
        taggedPersonIds: dTaggedPeople,
        visibility: dVisibility,
      },
      editingDiary?.id
    );
    setDiaryModalOpen(false);
  };

  const handleSetDiaryVisibility = async (
    entry: DiaryEntry,
    nextVisibility: Visibility
  ) => {
    if (entry.visibility === nextVisibility) return;
    await saveDiary(
      {
        title: entry.title,
        content: entry.content,
        mood: entry.mood,
        entryDate: entry.entryDate,
        tags: entry.tags || [],
        taggedPersonIds: entry.taggedPersonIds || [],
        visibility: nextVisibility,
      },
      entry.id
    );
  };

  const handleSetPersonVisibility = async (
    person: PersonProfile,
    nextVisibility: Visibility
  ) => {
    if (person.visibility === nextVisibility) return;
    await savePerson(
      {
        name: person.name,
        relationship: person.relationship,
        avatarUrl: person.avatarUrl,
        metWhere: person.metWhere,
        metWhen: person.metWhen,
        birthday: person.birthday,
        interests: person.interests || [],
        sharedMoments: person.sharedMoments || [],
        specialNote: person.specialNote,
        visibility: nextVisibility,
      },
      person.id
    );
  };

  const openNewPerson = () => {
    setEditingPerson(null);
    setPName('');
    setPRel('Friend');
    setPAvatar('');
    setPMetWhere('');
    setPMetWhen('');
    setPBirthday('');
    setPInterestsText('');
    setPMomentsText('');
    setPSpecialNote('');
    setPVisibility('private');
    setPersonModalOpen(true);
  };

  const openEditPerson = (p: PersonProfile) => {
    setEditingPerson(p);
    setPName(p.name);
    setPRel(p.relationship);
    setPAvatar(p.avatarUrl || '');
    setPMetWhere(p.metWhere || '');
    setPMetWhen(p.metWhen || '');
    setPBirthday(p.birthday || '');
    setPInterestsText((p.interests || []).join(', '));
    setPMomentsText((p.sharedMoments || []).join('\n'));
    setPSpecialNote(p.specialNote || '');
    setPVisibility(p.visibility);
    setPersonModalOpen(true);
  };

  const handlePersonAvatarUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    try {
      const res = await processUploadedMedia(file);
      setPAvatar(res.dataUrl);
    } catch (err) {
      notify(err instanceof Error ? err.message : 'Upload failed', 'error');
    }
  };

  const handleSavePerson = async (e: React.FormEvent) => {
    e.preventDefault();
    const interests = pInterestsText
      .split(',')
      .map((s) => s.trim())
      .filter(Boolean)
      .slice(0, 10);
    const sharedMoments = pMomentsText
      .split('\n')
      .map((s) => s.trim())
      .filter(Boolean)
      .slice(0, 12);

    const savedId = await savePerson(
      {
        name: pName,
        relationship: pRel,
        avatarUrl: pAvatar,
        metWhere: pMetWhere,
        metWhen: pMetWhen,
        birthday: pBirthday,
        interests,
        sharedMoments,
        specialNote: pSpecialNote,
        visibility: pVisibility,
      },
      editingPerson?.id
    );
    setActivePersonId(savedId);
    setPersonModalOpen(false);
  };

  const handleSaveInlineLetter = async () => {
    if (!currentPerson) return;
    await savePerson(
      {
        name: currentPerson.name,
        relationship: currentPerson.relationship,
        avatarUrl: currentPerson.avatarUrl,
        metWhere: currentPerson.metWhere,
        metWhen: currentPerson.metWhen,
        birthday: currentPerson.birthday,
        interests: currentPerson.interests,
        sharedMoments: currentPerson.sharedMoments,
        specialNote: inlineLetterDraft,
        visibility: currentPerson.visibility,
      },
      currentPerson.id
    );
    setEditingLetterInline(false);
  };

  const openAddPhotoModal = () => {
    if (!currentPerson) return;
    setPhUrl('');
    setPhCaption('');
    setPhDate(getTodayIsoDate());
    setPhVisibility(currentPerson.visibility);
    setPhotoModalOpen(true);
  };

  const handlePhotoFileUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    try {
      const res = await processUploadedMedia(file);
      setPhUrl(res.dataUrl);
    } catch (err) {
      notify(err instanceof Error ? err.message : 'Upload failed', 'error');
    }
  };

  const handleSavePhoto = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!currentPerson || !phUrl.trim()) return;
    await addPersonPhoto(currentPerson.id, {
      url: phUrl.trim(),
      caption: phCaption.trim(),
      takenDate: phDate,
      visibility: currentPerson.visibility === 'private' ? 'private' : phVisibility,
    });
    setPhotoModalOpen(false);
  };

  const currentDiaryWords = currentDiary
    ? currentDiary.content.trim().split(/\s+/).filter(Boolean).length
    : 0;
  const currentDiaryReadMin = Math.max(1, Math.ceil(currentDiaryWords / 200));

  const lightboxPhoto =
    lightboxIdx !== null && personPhotos[lightboxIdx] ? personPhotos[lightboxIdx] : null;
  const birthdayCountdown = getBirthdayDaysAway(currentPerson?.birthday);

  return (
    <div className="max-w-7xl mx-auto px-6 py-10 space-y-8">
      {/* Header */}
      <div className="border-b border-[#E3DDD2] dark:border-[#262C3D] pb-6 space-y-6">
        <div className="flex flex-wrap items-end justify-between gap-4">
          <div>
            <p className="text-xs font-mono text-[#9F1239] dark:text-[#FDA4AF] mb-1">
              Diaries &amp; Personal Memories
            </p>
            <h1 className="text-3xl font-semibold tracking-tight text-[#111318] dark:text-[#F4F0E8]">
              {subPage === 'journal'
                ? 'Journal Entries'
                : 'People I Meet, Special Letters & Pictures Together'}
            </h1>
            <p className="text-sm text-[#5A554C] dark:text-[#A39E93] mt-1">
              {subPage === 'journal'
                ? 'Reflections, essays, and private daily pages linked to the people in your life.'
                : 'Every meaningful person you meet—how you met, something special written for them, and your photos together.'}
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
              subPage === 'journal' ? (
                <button
                  type="button"
                  onClick={openNewDiary}
                  className="inline-flex items-center gap-1.5 px-4 py-2 text-xs font-medium bg-[#1D4ED8] dark:bg-[#2563EB] text-white rounded-lg hover:bg-[#1E40AF] dark:hover:bg-[#1D4ED8] cursor-pointer whitespace-nowrap shrink-0"
                >
                  <Plus className="w-3.5 h-3.5" />
                  Write Diary Entry
                </button>
              ) : (
                <button
                  type="button"
                  onClick={openNewPerson}
                  className="inline-flex items-center gap-1.5 px-4 py-2 text-xs font-medium bg-[#1D4ED8] dark:bg-[#2563EB] text-white rounded-lg hover:bg-[#1E40AF] dark:hover:bg-[#1D4ED8] cursor-pointer whitespace-nowrap shrink-0"
                >
                  <Plus className="w-3.5 h-3.5" />
                  Add Person
                </button>
              )
            ) : null}
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-1.5 p-1.5 bg-[#EAE4D8] dark:bg-[#181D2B] rounded-xl w-fit">
          <button
            type="button"
            onClick={() => onChangeSubPage('journal')}
            className={`px-4 py-2 text-xs font-medium rounded-lg transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
              subPage === 'journal'
                ? 'bg-[#13161F] dark:bg-[#2563EB] text-[#F7F4ED] dark:text-white shadow-sm'
                : 'text-[#5A554C] dark:text-[#A39E93] hover:text-[#111318] dark:hover:text-[#F4F0E8]'
            }`}
          >
            Journal Entries ({diaries.length})
          </button>
          <button
            type="button"
            onClick={() => onChangeSubPage('people')}
            className={`px-4 py-2 text-xs font-medium rounded-lg transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
              subPage === 'people'
                ? 'bg-[#13161F] dark:bg-[#2563EB] text-[#F7F4ED] dark:text-white shadow-sm'
                : 'text-[#5A554C] dark:text-[#A39E93] hover:text-[#111318] dark:hover:text-[#F4F0E8]'
            }`}
          >
            People &amp; Special Notes ({people.length})
          </button>
        </div>
      </div>

      {/* =================================================================== */}
      {/* TAB 1: JOURNAL ENTRIES                                              */}
      {/* =================================================================== */}
      {subPage === 'journal' ? (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
          {!focusReader ? (
            <aside className="lg:col-span-4 space-y-4">
              <div className="relative">
                <Search className="w-4 h-4 text-[#8E887B] dark:text-[#A39E93] absolute left-3 top-1/2 -translate-y-1/2" />
                <input
                  type="text"
                  value={diarySearch}
                  onChange={(e) => setDiarySearch(e.target.value)}
                  placeholder="Search diary entries..."
                  className="w-full pl-9 pr-3 py-2 text-sm bg-[#FFFDF9] dark:bg-[#13161F] border border-[#DFD8CA] dark:border-[#262C3D] text-[#111318] dark:text-[#F4F0E8] placeholder:text-[#8E887B] dark:placeholder:text-[#6B665C] rounded-xl focus:outline-none focus:border-[#1D4ED8] dark:focus:border-[#60A5FA]"
                />
              </div>

              {isOwner ? (
                <div className="flex items-center gap-1.5">
                  {(
                    [
                      { id: 'all', label: 'All' },
                      { id: 'public', label: 'Everyone' },
                      { id: 'private', label: 'Only Me' },
                    ] as const
                  ).map((v) => (
                    <button
                      key={v.id}
                      type="button"
                      onClick={() => setDiaryVisFilter(v.id)}
                      className={`px-2.5 py-1 text-xs rounded-md cursor-pointer ${
                        diaryVisFilter === v.id
                          ? 'bg-[#13161F] dark:bg-[#2563EB] text-[#F7F4ED] dark:text-white'
                          : 'bg-[#FFFDF9] dark:bg-[#13161F] border border-[#E3DDD2] dark:border-[#262C3D] text-[#5A554C] dark:text-[#A39E93]'
                      }`}
                    >
                      {v.label}
                    </button>
                  ))}
                </div>
              ) : null}

              <div className="flex flex-wrap gap-1.5">
                <button
                  type="button"
                  onClick={() => setMoodFilter('All')}
                  className={`px-2.5 py-1 text-xs rounded-md cursor-pointer ${
                    moodFilter === 'All'
                      ? 'bg-[#13161F] dark:bg-[#2563EB] text-[#F7F4ED] dark:text-white'
                      : 'bg-[#FFFDF9] dark:bg-[#13161F] border border-[#E3DDD2] dark:border-[#262C3D] text-[#5A554C] dark:text-[#A39E93]'
                  }`}
                >
                  All Moods
                </button>
                {DIARY_MOODS.map((m) => (
                  <button
                    key={m}
                    type="button"
                    onClick={() => setMoodFilter(m)}
                    className={`px-2.5 py-1 text-xs rounded-md cursor-pointer ${
                      moodFilter === m
                        ? 'bg-[#13161F] dark:bg-[#2563EB] text-[#F7F4ED] dark:text-white'
                        : 'bg-[#FFFDF9] dark:bg-[#13161F] border border-[#E3DDD2] dark:border-[#262C3D] text-[#5A554C] dark:text-[#A39E93]'
                    }`}
                  >
                    {m}
                  </button>
                ))}
              </div>

              <div className="space-y-2">
                {filteredDiaries.length === 0 ? (
                  <div className="bg-[#FFFDF9] dark:bg-[#13161F] border border-[#E3DDD2] dark:border-[#262C3D] rounded-2xl p-6 text-center text-sm text-[#6B665C] dark:text-[#A39E93]">
                    No matching diary entries.
                  </div>
                ) : (
                  filteredDiaries.map((entry) => {
                    const selected = currentDiary?.id === entry.id;
                    return (
                      <button
                        key={entry.id}
                        type="button"
                        onClick={() => setActiveDiaryId(entry.id)}
                        className={`w-full text-left p-4 rounded-xl border transition-colors cursor-pointer ${
                          selected
                            ? 'bg-[#13161F] dark:bg-[#171C28] text-[#F7F4ED] border-[#13161F] dark:border-[#60A5FA]'
                            : 'bg-[#FFFDF9] dark:bg-[#13161F] text-[#111318] dark:text-[#F4F0E8] border-[#E3DDD2] dark:border-[#262C3D] hover:border-[#111318] dark:hover:border-[#60A5FA]'
                        }`}
                      >
                        <div
                          className={`flex items-center gap-2 text-[11px] mb-1.5 ${
                            selected ? 'text-[#A5A095]' : 'text-[#6B665C] dark:text-[#A39E93]'
                          }`}
                        >
                          <span className="font-mono tabular-nums">
                            {formatDisplayDate(entry.entryDate)}
                          </span>
                          <span aria-hidden="true">·</span>
                          <span className={selected ? 'text-[#93C5FD]' : MOOD_ACCENTS[entry.mood].text}>
                            {entry.mood}
                          </span>
                          {entry.visibility === 'private' ? (
                            <>
                              <span aria-hidden="true">·</span>
                              <span className="inline-flex items-center gap-1">
                                <Lock className="w-3 h-3" /> Only Me
                              </span>
                            </>
                          ) : isOwner ? (
                            <>
                              <span aria-hidden="true">·</span>
                              <span className="inline-flex items-center gap-1">
                                <Globe className="w-3 h-3" /> Everyone
                              </span>
                            </>
                          ) : null}
                        </div>
                        <p className="text-sm font-semibold line-clamp-2">{entry.title}</p>
                      </button>
                    );
                  })
                )}
              </div>
            </aside>
          ) : null}

          <main className={focusReader ? 'lg:col-span-12 max-w-4xl mx-auto w-full' : 'lg:col-span-8'}>
            {currentDiary ? (
              <article className="bg-[#FFFDF9] dark:bg-[#13161F] border border-[#E3DDD2] dark:border-[#262C3D] rounded-2xl p-8 sm:p-10 space-y-6">
                <div className="flex flex-wrap items-start justify-between gap-4 border-b border-[#EFEAE0] dark:border-[#262C3D] pb-6">
                  <div className="space-y-2">
                    <div className="flex flex-wrap items-center gap-2 text-xs text-[#6B665C] dark:text-[#A39E93]">
                      <span className="font-mono tabular-nums">
                        {formatDisplayDate(currentDiary.entryDate)}
                      </span>
                      <span aria-hidden="true">·</span>
                      <span className={`font-medium ${MOOD_ACCENTS[currentDiary.mood].text}`}>
                        {currentDiary.mood}
                      </span>
                      <span aria-hidden="true">·</span>
                      <span className="font-mono tabular-nums">
                        {currentDiaryWords} words ({currentDiaryReadMin} min read)
                      </span>
                      <span aria-hidden="true">·</span>
                      <span>
                        {currentDiary.visibility === 'public'
                          ? 'Visible to Everyone'
                          : 'Private (Only Me)'}
                      </span>
                      {(currentDiary.tags || []).length > 0 ? (
                        <>
                          <span aria-hidden="true">·</span>
                          <span>{(currentDiary.tags || []).join(' / ')}</span>
                        </>
                      ) : null}
                    </div>
                    <h2 className="text-2xl sm:text-3xl font-semibold tracking-tight text-[#111318] dark:text-[#F4F0E8]">
                      {currentDiary.title}
                    </h2>
                  </div>

                  <div className="flex flex-wrap items-center gap-2 shrink-0">
                    {isOwner ? (
                      <div
                        role="group"
                        aria-label="Journal entry privacy"
                        className="inline-flex items-center p-0.5 bg-[#EAE4D8] dark:bg-[#1B2030] border border-[#E3DDD2] dark:border-[#262C3D] rounded-lg"
                      >
                        <button
                          type="button"
                          onClick={() => handleSetDiaryVisibility(currentDiary, 'public')}
                          aria-pressed={currentDiary.visibility === 'public'}
                          className={`inline-flex items-center gap-1 px-2.5 py-1 text-xs font-medium rounded-md transition-colors cursor-pointer whitespace-nowrap shrink-0 ${
                            currentDiary.visibility === 'public'
                              ? 'bg-[#059669] text-white shadow-xs'
                              : 'text-[#5A554C] dark:text-[#A39E93] hover:text-[#111318] dark:hover:text-white'
                          }`}
                        >
                          <Globe className="w-3 h-3" />
                          Everyone
                        </button>
                        <button
                          type="button"
                          onClick={() => handleSetDiaryVisibility(currentDiary, 'private')}
                          aria-pressed={currentDiary.visibility === 'private'}
                          className={`inline-flex items-center gap-1 px-2.5 py-1 text-xs font-medium rounded-md transition-colors cursor-pointer whitespace-nowrap shrink-0 ${
                            currentDiary.visibility === 'private'
                              ? 'bg-[#13161F] dark:bg-[#2563EB] text-white shadow-xs'
                              : 'text-[#5A554C] dark:text-[#A39E93] hover:text-[#111318] dark:hover:text-white'
                          }`}
                        >
                          <Lock className="w-3 h-3" />
                          Only Me
                        </button>
                      </div>
                    ) : null}
                    <button
                      type="button"
                      onClick={() => setFocusReader((prev) => !prev)}
                      aria-label={focusReader ? 'Exit focus reader' : 'Enter focus reader'}
                      className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium border border-[#E3DDD2] dark:border-[#262C3D] text-[#111318] dark:text-[#F4F0E8] rounded-lg hover:bg-[#EFEAE0] dark:hover:bg-[#1B2030] cursor-pointer whitespace-nowrap shrink-0"
                    >
                      {focusReader ? (
                        <>
                          <Minimize2 className="w-3.5 h-3.5" /> Show List
                        </>
                      ) : (
                        <>
                          <Maximize2 className="w-3.5 h-3.5" /> Focus Read
                        </>
                      )}
                    </button>
                    {isOwner ? (
                      <>
                        <button
                          type="button"
                          onClick={() => openEditDiary(currentDiary)}
                          className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium border border-[#E3DDD2] dark:border-[#262C3D] text-[#111318] dark:text-[#F4F0E8] rounded-lg hover:bg-[#EFEAE0] dark:hover:bg-[#1B2030] cursor-pointer whitespace-nowrap shrink-0"
                        >
                          <Edit2 className="w-3.5 h-3.5" />
                          Edit
                        </button>
                        <button
                          type="button"
                          onClick={() => deleteDiary(currentDiary.id)}
                          className="p-1.5 text-[#6B665C] dark:text-[#A39E93] hover:text-[#BE123C] dark:hover:text-[#FDA4AF] border border-[#E3DDD2] dark:border-[#262C3D] rounded-lg cursor-pointer"
                          aria-label="Delete diary entry"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      </>
                    ) : null}
                  </div>
                </div>

                <div className="font-serif text-[17.5px] leading-[1.85] text-[#22201C] dark:text-[#E5E0D5] whitespace-pre-line">
                  {currentDiary.content}
                </div>

                {(currentDiary.taggedPersonIds || []).length > 0 ? (
                  <div className="pt-6 border-t border-[#EFEAE0] dark:border-[#262C3D] space-y-3">
                    <p className="text-xs font-mono text-[#6B665C] dark:text-[#A39E93]">People Mentioned</p>
                    <div className="flex flex-wrap gap-3">
                      {(currentDiary.taggedPersonIds || []).map((pid) => {
                        const person = people.find((p) => p.id === pid);
                        if (!person) return null;
                        return (
                          <button
                            key={pid}
                            type="button"
                            onClick={() => onChangeSubPage('people', person.id)}
                            className="inline-flex items-center gap-2.5 px-3 py-2 bg-[#F8F5EE] dark:bg-[#171C28] border border-[#E3DDD2] dark:border-[#262C3D] rounded-xl hover:border-[#111318] dark:hover:border-[#60A5FA] transition-colors cursor-pointer"
                          >
                            <div className="w-7 h-7 rounded-lg overflow-hidden shrink-0">
                              <ImageWithFallback
                                src={person.avatarUrl}
                                alt={person.name}
                                className="w-full h-full object-cover"
                              />
                            </div>
                            <span className="text-xs font-medium text-[#111318] dark:text-[#F4F0E8]">
                              {person.name}
                            </span>
                          </button>
                        );
                      })}
                    </div>
                  </div>
                ) : null}
              </article>
            ) : (
              <div className="bg-[#FFFDF9] dark:bg-[#13161F] border border-[#E3DDD2] dark:border-[#262C3D] rounded-2xl p-12 text-center">
                <p className="text-sm text-[#5A554C] dark:text-[#A39E93] mb-4">
                  Select an entry or write your first diary page.
                </p>
                {isOwner ? (
                  <button
                    type="button"
                    onClick={openNewDiary}
                    className="px-4 py-2 text-xs font-medium bg-[#1D4ED8] dark:bg-[#2563EB] text-white rounded-lg cursor-pointer"
                  >
                    Write First Entry
                  </button>
                ) : null}
              </div>
            )}
          </main>
        </div>
      ) : null}

      {/* =================================================================== */}
      {/* TAB 2: PEOPLE I MEET, SOMETHING SPECIAL & PICTURES TOGETHER         */}
      {/* =================================================================== */}
      {subPage === 'people' ? (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
          {/* Left Directory */}
          <aside className="lg:col-span-4 space-y-4">
            <div className="relative">
              <Search className="w-4 h-4 text-[#8E887B] dark:text-[#A39E93] absolute left-3 top-1/2 -translate-y-1/2" />
              <input
                type="text"
                value={personSearch}
                onChange={(e) => setPersonSearch(e.target.value)}
                placeholder="Search people or where we met..."
                className="w-full pl-9 pr-3 py-2 text-sm bg-[#FFFDF9] dark:bg-[#13161F] border border-[#DFD8CA] dark:border-[#262C3D] text-[#111318] dark:text-[#F4F0E8] placeholder:text-[#8E887B] dark:placeholder:text-[#6B665C] rounded-xl focus:outline-none focus:border-[#1D4ED8] dark:focus:border-[#60A5FA]"
              />
            </div>

            <div className="flex flex-wrap gap-1.5">
              <button
                type="button"
                onClick={() => setRelationshipFilter('All')}
                className={`px-2.5 py-1 text-xs rounded-md cursor-pointer ${
                  relationshipFilter === 'All'
                    ? 'bg-[#13161F] dark:bg-[#2563EB] text-[#F7F4ED] dark:text-white'
                    : 'bg-[#FFFDF9] dark:bg-[#13161F] border border-[#E3DDD2] dark:border-[#262C3D] text-[#5A554C] dark:text-[#A39E93]'
                }`}
              >
                All
              </button>
              {RELATIONSHIP_TYPES.map((rel) => (
                <button
                  key={rel}
                  type="button"
                  onClick={() => setRelationshipFilter(rel)}
                  className={`px-2.5 py-1 text-xs rounded-md cursor-pointer ${
                    relationshipFilter === rel
                      ? 'bg-[#13161F] dark:bg-[#2563EB] text-[#F7F4ED] dark:text-white'
                      : 'bg-[#FFFDF9] dark:bg-[#13161F] border border-[#E3DDD2] dark:border-[#262C3D] text-[#5A554C] dark:text-[#A39E93]'
                  }`}
                >
                  {rel}
                </button>
              ))}
            </div>

            <div className="space-y-2.5">
              {filteredPeople.length === 0 ? (
                <div className="bg-[#FFFDF9] dark:bg-[#13161F] border border-[#E3DDD2] dark:border-[#262C3D] rounded-2xl p-6 text-center text-sm text-[#6B665C] dark:text-[#A39E93]">
                  No people match this search yet.
                </div>
              ) : (
                filteredPeople.map((person) => {
                  const selected = currentPerson?.id === person.id;
                  return (
                    <button
                      key={person.id}
                      type="button"
                      onClick={() => setActivePersonId(person.id)}
                      className={`w-full text-left p-3.5 rounded-xl border transition-colors cursor-pointer flex items-center gap-3.5 ${
                        selected
                          ? 'bg-[#13161F] dark:bg-[#171C28] text-[#F7F4ED] border-[#13161F] dark:border-[#60A5FA]'
                          : 'bg-[#FFFDF9] dark:bg-[#13161F] text-[#111318] dark:text-[#F4F0E8] border-[#E3DDD2] dark:border-[#262C3D] hover:border-[#111318] dark:hover:border-[#60A5FA]'
                      }`}
                    >
                      <div className="w-12 h-12 rounded-xl overflow-hidden shrink-0 border border-[#DFD8CA]/40 dark:border-[#262C3D]">
                        <ImageWithFallback
                          src={person.avatarUrl}
                          alt={person.name}
                          className="w-full h-full object-cover"
                          fallbackTitle={person.name}
                        />
                      </div>
                      <div className="min-w-0 flex-1">
                        <div className="flex items-center justify-between gap-2">
                          <p className="text-sm font-semibold truncate">{person.name}</p>
                          {person.visibility === 'private' ? (
                            <Lock
                              className={`w-3.5 h-3.5 shrink-0 ${
                                selected ? 'text-[#A5A095]' : 'text-[#8E887B] dark:text-[#A39E93]'
                              }`}
                            />
                          ) : null}
                        </div>
                        <p
                          className={`text-xs truncate ${
                            selected ? 'text-[#A5A095]' : 'text-[#6B665C] dark:text-[#A39E93]'
                          }`}
                        >
                          {person.relationship}
                          {person.metWhen ? ` · ${person.metWhen}` : ''}
                        </p>
                      </div>
                    </button>
                  );
                })
              )}
            </div>
          </aside>

          {/* Right Two-Section Profile */}
          <main className="lg:col-span-8 space-y-8">
            {currentPerson ? (
              <>
                {/* SECTION 1: Person Details & How We Met */}
                <section className="bg-[#FFFDF9] dark:bg-[#13161F] border border-[#E3DDD2] dark:border-[#262C3D] rounded-2xl p-8 space-y-6">
                  <div className="flex flex-wrap items-start justify-between gap-6 border-b border-[#EFEAE0] dark:border-[#262C3D] pb-6">
                    <div className="flex items-center gap-5">
                      <div className="w-24 h-24 rounded-2xl overflow-hidden border border-[#E3DDD2] dark:border-[#262C3D] shrink-0">
                        <ImageWithFallback
                          src={currentPerson.avatarUrl}
                          alt={currentPerson.name}
                          className="w-full h-full object-cover"
                          fallbackTitle={currentPerson.name}
                        />
                      </div>
                      <div className="space-y-1.5">
                        <div className="flex flex-wrap items-center gap-2 text-xs text-[#6B665C] dark:text-[#A39E93]">
                          <span className="font-medium text-[#9F1239] dark:text-[#FDA4AF]">
                            {currentPerson.relationship}
                          </span>
                          <span aria-hidden="true">·</span>
                          <span>
                            {currentPerson.visibility === 'public'
                              ? 'Visible to Everyone'
                              : 'Private (Only Me)'}
                          </span>
                          {currentPerson.birthday ? (
                            <>
                              <span aria-hidden="true">·</span>
                              <span className="font-mono">
                                Birthday {currentPerson.birthday}
                                {birthdayCountdown ? ` (${birthdayCountdown})` : ''}
                              </span>
                            </>
                          ) : null}
                        </div>
                        <h2 className="text-2xl sm:text-3xl font-semibold tracking-tight text-[#111318] dark:text-[#F4F0E8]">
                          {currentPerson.name}
                        </h2>
                        {currentPerson.metWhere || currentPerson.metWhen ? (
                          <p className="text-sm text-[#4C473E] dark:text-[#B5B0A5]">
                            Met{' '}
                            {currentPerson.metWhere
                              ? `at ${currentPerson.metWhere}`
                              : ''}
                            {currentPerson.metWhen ? ` · ${currentPerson.metWhen}` : ''}
                          </p>
                        ) : null}
                      </div>
                    </div>

                    {isOwner ? (
                      <div className="flex flex-wrap items-center gap-2">
                        <div
                          role="group"
                          aria-label="Person profile privacy"
                          className="inline-flex items-center p-0.5 bg-[#EAE4D8] dark:bg-[#1B2030] border border-[#E3DDD2] dark:border-[#262C3D] rounded-lg"
                        >
                          <button
                            type="button"
                            onClick={() => handleSetPersonVisibility(currentPerson, 'public')}
                            aria-pressed={currentPerson.visibility === 'public'}
                            className={`inline-flex items-center gap-1 px-2.5 py-1 text-xs font-medium rounded-md transition-colors cursor-pointer whitespace-nowrap shrink-0 ${
                              currentPerson.visibility === 'public'
                                ? 'bg-[#059669] text-white shadow-xs'
                                : 'text-[#5A554C] dark:text-[#A39E93] hover:text-[#111318] dark:hover:text-white'
                            }`}
                          >
                            <Globe className="w-3 h-3" />
                            Everyone
                          </button>
                          <button
                            type="button"
                            onClick={() => handleSetPersonVisibility(currentPerson, 'private')}
                            aria-pressed={currentPerson.visibility === 'private'}
                            className={`inline-flex items-center gap-1 px-2.5 py-1 text-xs font-medium rounded-md transition-colors cursor-pointer whitespace-nowrap shrink-0 ${
                              currentPerson.visibility === 'private'
                                ? 'bg-[#13161F] dark:bg-[#2563EB] text-white shadow-xs'
                                : 'text-[#5A554C] dark:text-[#A39E93] hover:text-[#111318] dark:hover:text-white'
                            }`}
                          >
                            <Lock className="w-3 h-3" />
                            Only Me
                          </button>
                        </div>
                        <button
                          type="button"
                          onClick={() => onSendCardToPerson(currentPerson.name)}
                          className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium bg-[#13161F] dark:bg-[#2563EB] text-[#F7F4ED] dark:text-white rounded-lg hover:bg-[#232838] dark:hover:bg-[#1D4ED8] cursor-pointer whitespace-nowrap shrink-0"
                        >
                          <Gift className="w-3.5 h-3.5" />
                          Send Occasion Card
                        </button>
                        <button
                          type="button"
                          onClick={() => openEditPerson(currentPerson)}
                          className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium border border-[#E3DDD2] dark:border-[#262C3D] text-[#111318] dark:text-[#F4F0E8] rounded-lg hover:bg-[#EFEAE0] dark:hover:bg-[#1B2030] cursor-pointer"
                        >
                          <Edit2 className="w-3.5 h-3.5" />
                          Edit
                        </button>
                        <button
                          type="button"
                          onClick={() => deletePerson(currentPerson.id)}
                          aria-label={`Delete ${currentPerson.name}`}
                          className="p-1.5 text-[#6B665C] dark:text-[#A39E93] hover:text-[#BE123C] dark:hover:text-[#FDA4AF] border border-[#E3DDD2] dark:border-[#262C3D] rounded-lg cursor-pointer"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      </div>
                    ) : null}
                  </div>

                  <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                    <div>
                      <p className="text-xs font-mono text-[#6B665C] dark:text-[#A39E93] mb-2">
                        Interests &amp; Favorite Things
                      </p>
                      {(currentPerson.interests || []).length > 0 ? (
                        <p className="text-sm text-[#111318] dark:text-[#F4F0E8] leading-relaxed">
                          {(currentPerson.interests || []).join(' · ')}
                        </p>
                      ) : (
                        <p className="text-sm text-[#8E887B] dark:text-[#6B665C]">No interests recorded yet.</p>
                      )}
                    </div>

                    <div>
                      <p className="text-xs font-mono text-[#6B665C] dark:text-[#A39E93] mb-2">
                        Shared Moments
                      </p>
                      {(currentPerson.sharedMoments || []).length > 0 ? (
                        <ul className="space-y-1.5 text-sm text-[#3A362E] dark:text-[#D6D1C7] list-disc list-inside">
                          {(currentPerson.sharedMoments || []).map((moment, idx) => (
                            <li key={idx}>{moment}</li>
                          ))}
                        </ul>
                      ) : (
                        <p className="text-sm text-[#8E887B] dark:text-[#6B665C]">No shared moments listed yet.</p>
                      )}
                    </div>
                  </div>

                  {linkedDiariesForPerson.length > 0 ? (
                    <div className="pt-5 border-t border-[#EFEAE0] dark:border-[#262C3D] space-y-2">
                      <p className="text-xs font-mono text-[#6B665C] dark:text-[#A39E93]">
                        Mentioned in Diary Entries
                      </p>
                      <div className="flex flex-wrap gap-3">
                        {linkedDiariesForPerson.map((d) => (
                          <button
                            key={d.id}
                            type="button"
                            onClick={() => {
                              setActiveDiaryId(d.id);
                              onChangeSubPage('journal');
                            }}
                            className="text-xs font-medium text-[#1D4ED8] dark:text-[#93C5FD] hover:underline cursor-pointer"
                          >
                            {d.title} ({formatDisplayDate(d.entryDate)})
                          </button>
                        ))}
                      </div>
                    </div>
                  ) : null}
                </section>

                {/* SECTION 2 (NEXT SECTION): Rich Obsidian Special Letter & Pictures Together */}
                <section className="space-y-6">
                  {/* Obsidian Special Letter Box */}
                  <div className="bg-[#13161F] dark:bg-[#171C28] text-[#F7F4ED] border border-[#262B38] dark:border-[#262C3D] rounded-2xl p-8 space-y-5">
                    <div className="flex flex-wrap items-center justify-between gap-4">
                      <div className="flex items-center gap-2.5">
                        <Heart className="w-4 h-4 text-[#FBBF24]" />
                        <h3 className="text-xl font-semibold tracking-tight">
                          Something Special for {currentPerson.name}
                        </h3>
                      </div>

                      {isOwner && !editingLetterInline ? (
                        <button
                          type="button"
                          onClick={() => {
                            setInlineLetterDraft(currentPerson.specialNote || '');
                            setEditingLetterInline(true);
                          }}
                          className="text-xs font-medium text-[#93C5FD] hover:underline cursor-pointer"
                        >
                          Write / Edit Special Letter
                        </button>
                      ) : null}
                    </div>

                    {editingLetterInline ? (
                      <div className="space-y-3">
                        <textarea
                          rows={6}
                          maxLength={10000}
                          value={inlineLetterDraft}
                          onChange={(e) => setInlineLetterDraft(e.target.value)}
                          placeholder={`Write something special for ${currentPerson.name}...`}
                          className="w-full p-4 text-base font-serif bg-[#1B1F2C] border border-[#343A4D] rounded-xl text-[#F7F4ED] leading-relaxed focus:outline-none focus:border-[#93C5FD]"
                        />
                        <div className="flex justify-end gap-2">
                          <button
                            type="button"
                            onClick={() => setEditingLetterInline(false)}
                            className="px-3.5 py-1.5 text-xs font-medium border border-[#343A4D] text-[#D6D1C7] rounded-lg cursor-pointer"
                          >
                            Cancel
                          </button>
                          <button
                            type="button"
                            onClick={handleSaveInlineLetter}
                            className="inline-flex items-center gap-1.5 px-4 py-1.5 text-xs font-medium bg-[#2563EB] text-white rounded-lg cursor-pointer"
                          >
                            <Check className="w-3.5 h-3.5" />
                            Save Letter
                          </button>
                        </div>
                      </div>
                    ) : currentPerson.specialNote ? (
                      <p className="font-serif text-[17.5px] leading-[1.85] text-[#EDE9DF] whitespace-pre-line">
                        {currentPerson.specialNote}
                      </p>
                    ) : (
                      <p className="text-sm text-[#A5A095]">
                        Nothing written yet in this special section.
                      </p>
                    )}
                  </div>

                  {/* Pictures Together Photo Gallery */}
                  <div className="bg-[#FFFDF9] dark:bg-[#13161F] border border-[#E3DDD2] dark:border-[#262C3D] rounded-2xl p-8 space-y-5">
                    <div className="flex flex-wrap items-center justify-between gap-4">
                      <div>
                        <h3 className="text-lg font-semibold text-[#111318] dark:text-[#F4F0E8]">
                          Pictures Together
                        </h3>
                        <p className="text-xs text-[#6B665C] dark:text-[#A39E93]">
                          {personPhotos.length} photo{personPhotos.length === 1 ? '' : 's'} in this shared memory gallery
                        </p>
                      </div>

                      {isOwner ? (
                        <button
                          type="button"
                          onClick={openAddPhotoModal}
                          className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-medium bg-[#13161F] dark:bg-[#2563EB] text-[#F7F4ED] dark:text-white rounded-lg hover:bg-[#232838] dark:hover:bg-[#1D4ED8] cursor-pointer whitespace-nowrap shrink-0"
                        >
                          <Camera className="w-3.5 h-3.5" />
                          Add Picture Together
                        </button>
                      ) : null}
                    </div>

                    {personPhotos.length === 0 ? (
                      <div className="border border-dashed border-[#D8D0C3] dark:border-[#2A3248] rounded-2xl p-10 text-center">
                        <p className="text-sm text-[#6B665C] dark:text-[#A39E93] mb-3">
                          No pictures together added yet for {currentPerson.name}.
                        </p>
                        {isOwner ? (
                          <button
                            type="button"
                            onClick={openAddPhotoModal}
                            className="px-4 py-2 text-xs font-medium bg-[#1D4ED8] dark:bg-[#2563EB] text-white rounded-lg cursor-pointer"
                          >
                            Upload First Photo Together
                          </button>
                        ) : null}
                      </div>
                    ) : (
                      <div className="grid grid-cols-1 sm:grid-cols-2 gap-5">
                        {personPhotos.map((ph, idx) => (
                          <div
                            key={ph.id}
                            className="bg-[#F8F5EE] dark:bg-[#171C28] border border-[#E3DDD2] dark:border-[#262C3D] rounded-2xl overflow-hidden flex flex-col justify-between"
                          >
                            <button
                              type="button"
                              onClick={() => setLightboxIdx(idx)}
                              className="aspect-[4/3] w-full overflow-hidden cursor-pointer block"
                            >
                              <ImageWithFallback
                                src={ph.url}
                                alt={ph.caption || `Photo with ${currentPerson.name}`}
                                className="w-full h-full object-cover hover:scale-[1.02] transition-transform duration-200"
                              />
                            </button>
                            <div className="p-4 flex items-start justify-between gap-3">
                              <div className="min-w-0">
                                {ph.caption ? (
                                  <p className="text-sm text-[#111318] dark:text-[#F4F0E8] leading-snug">
                                    {ph.caption}
                                  </p>
                                ) : null}
                                {ph.takenDate ? (
                                  <p className="text-xs font-mono text-[#6B665C] dark:text-[#A39E93] mt-1">
                                    {formatDisplayDate(ph.takenDate)}
                                  </p>
                                ) : null}
                              </div>
                              {isOwner ? (
                                <button
                                  type="button"
                                  onClick={() => deletePersonPhoto(currentPerson.id, ph.id)}
                                  aria-label="Remove photo"
                                  className="p-1.5 text-[#8E887B] dark:text-[#A39E93] hover:text-[#BE123C] dark:hover:text-[#FDA4AF] cursor-pointer shrink-0"
                                >
                                  <Trash2 className="w-3.5 h-3.5" />
                                </button>
                              ) : null}
                            </div>
                          </div>
                        ))}
                      </div>
                    )}
                  </div>
                </section>
              </>
            ) : (
              <div className="bg-[#FFFDF9] dark:bg-[#13161F] border border-[#E3DDD2] dark:border-[#262C3D] rounded-2xl p-12 text-center">
                <p className="text-sm text-[#5A554C] dark:text-[#A39E93] mb-4">
                  Add someone you met to record their details, write a special tribute, and collect photos together.
                </p>
                {isOwner ? (
                  <button
                    type="button"
                    onClick={openNewPerson}
                    className="px-4 py-2 text-xs font-medium bg-[#1D4ED8] dark:bg-[#2563EB] text-white rounded-lg cursor-pointer"
                  >
                    Add First Person
                  </button>
                ) : null}
              </div>
            )}
          </main>
        </div>
      ) : null}

      {/* Keyboard-Navigable Photo Lightbox */}
      {lightboxPhoto ? (
        <div
          className="fixed inset-0 z-50 bg-[#0D0F14]/92 flex items-center justify-center p-6"
          role="dialog"
          aria-modal="true"
          onClick={() => setLightboxIdx(null)}
        >
          <button
            type="button"
            onClick={() => setLightboxIdx(null)}
            aria-label="Close lightbox"
            className="absolute top-6 right-6 p-2.5 bg-white/10 text-white rounded-full hover:bg-white/20 cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>

          {personPhotos.length > 1 ? (
            <>
              <button
                type="button"
                onClick={(e) => {
                  e.stopPropagation();
                  setLightboxIdx((prev) =>
                    prev === null
                      ? 0
                      : (prev - 1 + personPhotos.length) % personPhotos.length
                  );
                }}
                aria-label="Previous photo"
                className="absolute left-6 p-3 bg-white/10 text-white rounded-full hover:bg-white/20 cursor-pointer"
              >
                <ChevronLeft className="w-5 h-5" />
              </button>
              <button
                type="button"
                onClick={(e) => {
                  e.stopPropagation();
                  setLightboxIdx((prev) =>
                    prev === null ? 0 : (prev + 1) % personPhotos.length
                  );
                }}
                aria-label="Next photo"
                className="absolute right-6 p-3 bg-white/10 text-white rounded-full hover:bg-white/20 cursor-pointer"
              >
                <ChevronRight className="w-5 h-5" />
              </button>
            </>
          ) : null}

          <div
            className="max-w-4xl w-full space-y-4"
            onClick={(e) => e.stopPropagation()}
          >
            <img
              src={lightboxPhoto.url}
              alt={lightboxPhoto.caption || 'Shared memory'}
              referrerPolicy="no-referrer"
              className="w-full max-h-[78vh] object-contain rounded-xl"
            />
            <div className="text-center text-white space-y-1">
              {lightboxPhoto.caption ? (
                <p className="text-sm">{lightboxPhoto.caption}</p>
              ) : null}
              <p className="text-xs font-mono text-zinc-400">
                {lightboxPhoto.takenDate ? formatDisplayDate(lightboxPhoto.takenDate) : ''}
                {personPhotos.length > 1 && lightboxIdx !== null
                  ? ` · ${lightboxIdx + 1} / ${personPhotos.length}`
                  : ''}
              </p>
            </div>
          </div>
        </div>
      ) : null}

      {/* Diary Entry Modal */}
      {diaryModalOpen ? (
        <div
          className="fixed inset-0 z-50 bg-[#111318]/50 dark:bg-black/70 backdrop-blur-sm flex items-center justify-center p-4 overflow-y-auto"
          role="dialog"
          aria-modal="true"
        >
          <div className="bg-[#FFFDF9] dark:bg-[#13161F] border border-[#E3DDD2] dark:border-[#262C3D] rounded-2xl max-w-2xl w-full p-6 space-y-5 my-8">
            <div className="flex items-center justify-between">
              <h3 className="text-lg font-semibold text-[#111318] dark:text-[#F4F0E8]">
                {editingDiary ? 'Edit Diary Entry' : 'New Diary Entry'}
              </h3>
              <button
                type="button"
                onClick={() => setDiaryModalOpen(false)}
                className="p-1.5 text-[#6B665C] dark:text-[#A39E93] hover:text-[#111318] dark:hover:text-[#F4F0E8] rounded-lg cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <form onSubmit={handleSaveDiary} className="space-y-4">
              <div>
                <label className="block text-xs font-medium text-[#4C473E] dark:text-[#B5B0A5] mb-1">Title</label>
                <input
                  type="text"
                  required
                  maxLength={160}
                  value={dTitle}
                  onChange={(e) => setDTitle(e.target.value)}
                  className="w-full px-3 py-2 text-sm bg-white dark:bg-[#1B2030] border border-[#DFD8CA] dark:border-[#2A3248] text-[#111318] dark:text-[#F4F0E8] rounded-lg"
                />
              </div>

              <div className="grid grid-cols-2 sm:grid-cols-3 gap-3">
                <div>
                  <label className="block text-xs font-medium text-[#4C473E] dark:text-[#B5B0A5] mb-1">Date</label>
                  <input
                    type="date"
                    required
                    value={dDate}
                    onChange={(e) => setDDate(e.target.value)}
                    className="w-full px-3 py-2 text-sm bg-white dark:bg-[#1B2030] border border-[#DFD8CA] dark:border-[#2A3248] text-[#111318] dark:text-[#F4F0E8] rounded-lg"
                  />
                </div>
                <div>
                  <label className="block text-xs font-medium text-[#4C473E] dark:text-[#B5B0A5] mb-1">Mood</label>
                  <select
                    value={dMood}
                    onChange={(e) => setDMood(e.target.value as DiaryMood)}
                    className="w-full px-3 py-2 text-sm border border-[#DFD8CA] dark:border-[#2A3248] rounded-lg bg-white dark:bg-[#1B2030] text-[#111318] dark:text-[#F4F0E8]"
                  >
                    {DIARY_MOODS.map((m) => (
                      <option key={m} value={m}>
                        {m}
                      </option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className="block text-xs font-medium text-[#4C473E] dark:text-[#B5B0A5] mb-1">
                    Tags (comma separated)
                  </label>
                  <input
                    type="text"
                    value={dTagsText}
                    onChange={(e) => setDTagsText(e.target.value)}
                    placeholder="Travel, Morning"
                    className="w-full px-3 py-2 text-sm bg-white dark:bg-[#1B2030] border border-[#DFD8CA] dark:border-[#2A3248] text-[#111318] dark:text-[#F4F0E8] rounded-lg"
                  />
                </div>
              </div>

              <div>
                <label className="block text-xs font-medium text-[#4C473E] dark:text-[#B5B0A5] mb-1">
                  Diary Entry
                </label>
                <textarea
                  rows={8}
                  required
                  maxLength={15000}
                  value={dContent}
                  onChange={(e) => setDContent(e.target.value)}
                  className="w-full px-3 py-2 text-sm font-serif bg-white dark:bg-[#1B2030] border border-[#DFD8CA] dark:border-[#2A3248] text-[#111318] dark:text-[#F4F0E8] rounded-lg leading-relaxed"
                />
              </div>

              {people.length > 0 ? (
                <div>
                  <label className="block text-xs font-medium text-[#4C473E] dark:text-[#B5B0A5] mb-1.5">
                    Tag People Met Today
                  </label>
                  <div className="flex flex-wrap gap-2">
                    {people.map((person) => {
                      const checked = dTaggedPeople.includes(person.id);
                      return (
                        <button
                          key={person.id}
                          type="button"
                          onClick={() =>
                            setDTaggedPeople((prev) =>
                              checked
                                ? prev.filter((id) => id !== person.id)
                                : [...prev, person.id].slice(0, 10)
                            )
                          }
                          className={`px-2.5 py-1 text-xs rounded-lg border cursor-pointer ${
                            checked
                              ? 'bg-[#13161F] dark:bg-[#2563EB] text-[#F7F4ED] dark:text-white border-[#13161F] dark:border-[#2563EB]'
                              : 'bg-white dark:bg-[#1B2030] text-[#4C473E] dark:text-[#D6D1C7] border-[#DFD8CA] dark:border-[#2A3248]'
                          }`}
                        >
                          {person.name}
                        </button>
                      );
                    })}
                  </div>
                </div>
              ) : null}

              <PrivacySelector
                value={dVisibility}
                onChange={setDVisibility}
                publicDesc="Anyone visiting your website can read this journal entry."
                privateDesc="No one else can see this—only visible when you sign in."
              />

              <div className="flex items-center justify-end gap-2 pt-2">
                <button
                  type="button"
                  onClick={() => setDiaryModalOpen(false)}
                  className="px-4 py-2 text-xs font-medium border border-[#DFD8CA] dark:border-[#2A3248] text-[#4C473E] dark:text-[#D6D1C7] rounded-lg cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="px-4 py-2 text-xs font-medium bg-[#1D4ED8] dark:bg-[#2563EB] text-white rounded-lg cursor-pointer"
                >
                  Save Entry
                </button>
              </div>
            </form>
          </div>
        </div>
      ) : null}

      {/* Person Profile + Special Note Modal */}
      {personModalOpen ? (
        <div
          className="fixed inset-0 z-50 bg-[#111318]/50 dark:bg-black/70 backdrop-blur-sm flex items-center justify-center p-4 overflow-y-auto"
          role="dialog"
          aria-modal="true"
        >
          <div className="bg-[#FFFDF9] dark:bg-[#13161F] border border-[#E3DDD2] dark:border-[#262C3D] rounded-2xl max-w-2xl w-full p-6 space-y-5 my-8">
            <div className="flex items-center justify-between">
              <h3 className="text-lg font-semibold text-[#111318] dark:text-[#F4F0E8]">
                {editingPerson ? `Edit ${editingPerson.name}` : 'Add Person You Met'}
              </h3>
              <button
                type="button"
                onClick={() => setPersonModalOpen(false)}
                className="p-1.5 text-[#6B665C] dark:text-[#A39E93] hover:text-[#111318] dark:hover:text-[#F4F0E8] rounded-lg cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <form onSubmit={handleSavePerson} className="space-y-4">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-medium text-[#4C473E] dark:text-[#B5B0A5] mb-1">
                    Full Name
                  </label>
                  <input
                    type="text"
                    required
                    maxLength={100}
                    value={pName}
                    onChange={(e) => setPName(e.target.value)}
                    className="w-full px-3 py-2 text-sm bg-white dark:bg-[#1B2030] border border-[#DFD8CA] dark:border-[#2A3248] text-[#111318] dark:text-[#F4F0E8] rounded-lg"
                  />
                </div>
                <div>
                  <label className="block text-xs font-medium text-[#4C473E] dark:text-[#B5B0A5] mb-1">
                    Relationship / Circle
                  </label>
                  <select
                    value={pRel}
                    onChange={(e) => setPRel(e.target.value as RelationshipType)}
                    className="w-full px-3 py-2 text-sm border border-[#DFD8CA] dark:border-[#2A3248] rounded-lg bg-white dark:bg-[#1B2030] text-[#111318] dark:text-[#F4F0E8]"
                  >
                    {RELATIONSHIP_TYPES.map((r) => (
                      <option key={r} value={r}>
                        {r}
                      </option>
                    ))}
                  </select>
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                <div>
                  <label className="block text-xs font-medium text-[#4C473E] dark:text-[#B5B0A5] mb-1">
                    Where We Met
                  </label>
                  <input
                    type="text"
                    maxLength={160}
                    value={pMetWhere}
                    onChange={(e) => setPMetWhere(e.target.value)}
                    placeholder="Coffee shop, Workshop..."
                    className="w-full px-3 py-2 text-sm bg-white dark:bg-[#1B2030] border border-[#DFD8CA] dark:border-[#2A3248] text-[#111318] dark:text-[#F4F0E8] rounded-lg"
                  />
                </div>
                <div>
                  <label className="block text-xs font-medium text-[#4C473E] dark:text-[#B5B0A5] mb-1">
                    When We Met
                  </label>
                  <input
                    type="text"
                    maxLength={40}
                    value={pMetWhen}
                    onChange={(e) => setPMetWhen(e.target.value)}
                    placeholder="Oct 2026"
                    className="w-full px-3 py-2 text-sm bg-white dark:bg-[#1B2030] border border-[#DFD8CA] dark:border-[#2A3248] text-[#111318] dark:text-[#F4F0E8] rounded-lg"
                  />
                </div>
                <div>
                  <label className="block text-xs font-medium text-[#4C473E] dark:text-[#B5B0A5] mb-1">
                    Birthday
                  </label>
                  <input
                    type="text"
                    maxLength={30}
                    value={pBirthday}
                    onChange={(e) => setPBirthday(e.target.value)}
                    placeholder="May 14"
                    className="w-full px-3 py-2 text-sm bg-white dark:bg-[#1B2030] border border-[#DFD8CA] dark:border-[#2A3248] text-[#111318] dark:text-[#F4F0E8] rounded-lg"
                  />
                </div>
              </div>

              <div>
                <label className="block text-xs font-medium text-[#4C473E] dark:text-[#B5B0A5] mb-1">
                  Portrait Photo URL or Upload
                </label>
                <div className="flex gap-2">
                  <input
                    type="text"
                    value={pAvatar}
                    onChange={(e) => setPAvatar(e.target.value)}
                    placeholder="https://... or upload"
                    className="flex-1 px-3 py-2 text-sm bg-white dark:bg-[#1B2030] border border-[#DFD8CA] dark:border-[#2A3248] text-[#111318] dark:text-[#F4F0E8] rounded-lg"
                  />
                  <label className="inline-flex items-center gap-1.5 px-3 py-2 text-xs font-medium border border-[#DFD8CA] dark:border-[#2A3248] bg-white dark:bg-[#1B2030] text-[#111318] dark:text-[#F4F0E8] rounded-lg hover:bg-[#EFEAE0] dark:hover:bg-[#262C3D] cursor-pointer shrink-0">
                    <Upload className="w-3.5 h-3.5" />
                    Upload
                    <input
                      type="file"
                      accept="image/*"
                      onChange={handlePersonAvatarUpload}
                      className="hidden"
                    />
                  </label>
                </div>
              </div>

              <div>
                <label className="block text-xs font-medium text-[#4C473E] dark:text-[#B5B0A5] mb-1">
                  Interests &amp; Favorite Things (comma separated)
                </label>
                <input
                  type="text"
                  value={pInterestsText}
                  onChange={(e) => setPInterestsText(e.target.value)}
                  placeholder="Matcha, Film cameras, Hiking"
                  className="w-full px-3 py-2 text-sm bg-white dark:bg-[#1B2030] border border-[#DFD8CA] dark:border-[#2A3248] text-[#111318] dark:text-[#F4F0E8] rounded-lg"
                />
              </div>

              <div>
                <label className="block text-xs font-medium text-[#4C473E] dark:text-[#B5B0A5] mb-1">
                  Shared Moments (one per line)
                </label>
                <textarea
                  rows={3}
                  value={pMomentsText}
                  onChange={(e) => setPMomentsText(e.target.value)}
                  placeholder="First coffee walk&#10;Summer road trip"
                  className="w-full px-3 py-2 text-sm bg-white dark:bg-[#1B2030] border border-[#DFD8CA] dark:border-[#2A3248] text-[#111318] dark:text-[#F4F0E8] rounded-lg"
                />
              </div>

              <div>
                <label className="block text-xs font-medium text-[#4C473E] dark:text-[#B5B0A5] mb-1">
                  Something Special for Them (Heartfelt Letter / Tribute)
                </label>
                <textarea
                  rows={5}
                  maxLength={10000}
                  value={pSpecialNote}
                  onChange={(e) => setPSpecialNote(e.target.value)}
                  placeholder="Write something special about them and what your connection means..."
                  className="w-full px-3 py-2 text-sm font-serif bg-white dark:bg-[#1B2030] border border-[#DFD8CA] dark:border-[#2A3248] text-[#111318] dark:text-[#F4F0E8] rounded-lg leading-relaxed"
                />
              </div>

              <PrivacySelector
                value={pVisibility}
                onChange={setPVisibility}
                publicDesc="Show this person, special note, and public photos to everyone."
                privateDesc="Keep this person and heartfelt letter private to only you."
              />

              <div className="flex items-center justify-end gap-2 pt-2">
                <button
                  type="button"
                  onClick={() => setPersonModalOpen(false)}
                  className="px-4 py-2 text-xs font-medium border border-[#DFD8CA] dark:border-[#2A3248] text-[#4C473E] dark:text-[#D6D1C7] rounded-lg cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="px-4 py-2 text-xs font-medium bg-[#1D4ED8] dark:bg-[#2563EB] text-white rounded-lg cursor-pointer"
                >
                  Save Person
                </button>
              </div>
            </form>
          </div>
        </div>
      ) : null}

      {/* Add Photo Together Modal */}
      {photoModalOpen && currentPerson ? (
        <div
          className="fixed inset-0 z-50 bg-[#111318]/50 dark:bg-black/70 backdrop-blur-sm flex items-center justify-center p-4"
          role="dialog"
          aria-modal="true"
        >
          <div className="bg-[#FFFDF9] dark:bg-[#13161F] border border-[#E3DDD2] dark:border-[#262C3D] rounded-2xl max-w-md w-full p-6 space-y-5">
            <div className="flex items-center justify-between">
              <h3 className="text-lg font-semibold text-[#111318] dark:text-[#F4F0E8]">
                Add Picture with {currentPerson.name}
              </h3>
              <button
                type="button"
                onClick={() => setPhotoModalOpen(false)}
                className="p-1.5 text-[#6B665C] dark:text-[#A39E93] hover:text-[#111318] dark:hover:text-[#F4F0E8] rounded-lg cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <form onSubmit={handleSavePhoto} className="space-y-4">
              <div>
                <label className="block text-xs font-medium text-[#4C473E] dark:text-[#B5B0A5] mb-1">
                  Photo URL or Upload
                </label>
                <div className="flex gap-2">
                  <input
                    type="text"
                    required
                    value={phUrl}
                    onChange={(e) => setPhUrl(e.target.value)}
                    placeholder="https://... or upload photo"
                    className="flex-1 px-3 py-2 text-sm bg-white dark:bg-[#1B2030] border border-[#DFD8CA] dark:border-[#2A3248] text-[#111318] dark:text-[#F4F0E8] rounded-lg"
                  />
                  <label className="inline-flex items-center gap-1.5 px-3 py-2 text-xs font-medium border border-[#DFD8CA] dark:border-[#2A3248] bg-white dark:bg-[#1B2030] text-[#111318] dark:text-[#F4F0E8] rounded-lg hover:bg-[#EFEAE0] dark:hover:bg-[#262C3D] cursor-pointer shrink-0">
                    <Upload className="w-3.5 h-3.5" />
                    Upload
                    <input
                      type="file"
                      accept="image/*"
                      onChange={handlePhotoFileUpload}
                      className="hidden"
                    />
                  </label>
                </div>
              </div>

              {phUrl ? (
                <div className="aspect-[4/3] rounded-xl overflow-hidden border border-[#E3DDD2] dark:border-[#262C3D]">
                  <ImageWithFallback
                    src={phUrl}
                    alt="Preview"
                    className="w-full h-full object-cover"
                  />
                </div>
              ) : null}

              <div>
                <label className="block text-xs font-medium text-[#4C473E] dark:text-[#B5B0A5] mb-1">
                  Memory Caption
                </label>
                <input
                  type="text"
                  maxLength={300}
                  value={phCaption}
                  onChange={(e) => setPhCaption(e.target.value)}
                  placeholder="Afternoon coffee after the gallery opening..."
                  className="w-full px-3 py-2 text-sm bg-white dark:bg-[#1B2030] border border-[#DFD8CA] dark:border-[#2A3248] text-[#111318] dark:text-[#F4F0E8] rounded-lg"
                />
              </div>

              <div>
                <label className="block text-xs font-medium text-[#4C473E] dark:text-[#B5B0A5] mb-1">Date</label>
                <input
                  type="date"
                  value={phDate}
                  onChange={(e) => setPhDate(e.target.value)}
                  className="w-full px-3 py-2 text-sm bg-white dark:bg-[#1B2030] border border-[#DFD8CA] dark:border-[#2A3248] text-[#111318] dark:text-[#F4F0E8] rounded-lg"
                />
              </div>

              {currentPerson.visibility === 'public' ? (
                <PrivacySelector
                  value={phVisibility}
                  onChange={setPhVisibility}
                  publicDesc="Visible to everyone viewing this person."
                  privateDesc="Only visible to you in private mode."
                />
              ) : (
                <div className="p-3 rounded-xl border border-[#DFD8CA] dark:border-[#2A3248] bg-[#F8F5EE] dark:bg-[#171C28] flex items-center gap-2 text-xs text-[#6B665C] dark:text-[#A39E93]">
                  <Lock className="w-3.5 h-3.5 shrink-0" />
                  <span>Only Me (Private) — matches this person’s privacy setting.</span>
                </div>
              )}

              <div className="flex items-center justify-end gap-2 pt-2">
                <button
                  type="button"
                  onClick={() => setPhotoModalOpen(false)}
                  className="px-4 py-2 text-xs font-medium border border-[#DFD8CA] dark:border-[#2A3248] text-[#4C473E] dark:text-[#D6D1C7] rounded-lg cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="px-4 py-2 text-xs font-medium bg-[#1D4ED8] dark:bg-[#2563EB] text-white rounded-lg cursor-pointer"
                >
                  Add Photo
                </button>
              </div>
            </form>
          </div>
        </div>
      ) : null}
    </div>
  );
};
