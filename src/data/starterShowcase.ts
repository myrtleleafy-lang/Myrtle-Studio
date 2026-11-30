import type {
  CreativeItem,
  DiaryEntry,
  Habit,
  HabitLog,
  LearningTopic,
  Milestone,
  OccasionCard,
  PersonPhoto,
  PersonProfile,
  SiteProfile,
  SocialConnection,
} from '../types/models';

export const GENERATED_ASSETS = {
  heroStudio: '/src/assets/images/hero_minimalist_studio_1796009871919.jpg',
  creativeStillLife: '/src/assets/images/creative_still_life_1796009871534.jpg',
  kyotoTravel: '/src/assets/images/milestone_travel_kyoto_1796009872800.jpg',
  botanicalCard: '/src/assets/images/occasion_botanical_card_1796009872606.jpg',
  peopleCoffee: '/src/assets/images/people_memories_coffee_1796009873671.jpg',
};

export const STARTER_PROFILE: SiteProfile = {
  id: 'main',
  displayName: 'Myrtle Studio',
  tagline: 'A quiet, living archive of milestones, daily craft, diaries, people I meet, and digital keepsakes.',
  bio: 'This personal corner brings together everything I am building, learning, and remembering—from daily habits and long-horizon bucket list adventures to honest diary pages, portraits of meaningful friends, creative sketches, and animated occasion cards.',
  location: 'Pacific Northwest',
  heroImageUrl: GENERATED_ASSETS.heroStudio,
  ownerUid: 'starter_owner',
};

export const STARTER_MILESTONES: Milestone[] = [
  {
    id: 'ms_kyoto_solo',
    title: 'Walk the Cedar Trails of Kyoto at Dawn',
    description: 'Spend two unhurried weeks documenting temple architecture, quiet morning tea houses, and analog 35mm street frames.',
    category: 'Travel',
    type: 'bucket_item',
    status: 'achieved',
    progress: 100,
    priority: 'high',
    targetDate: '2026-10-15',
    achievedDate: '2026-10-18',
    reflection: 'Walking through misty cedar stone paths before sunrise taught me how much clarity lives in slow mornings.',
    imageUrl: GENERATED_ASSETS.kyotoTravel,
    visibility: 'public',
    ownerUid: 'starter_owner',
  },
  {
    id: 'ms_watercolor_series',
    title: 'Complete 24 Botanical & Gouache Studies',
    description: 'Paint two small-format color and botanical studies every month on textured cotton paper.',
    category: 'Craft',
    type: 'milestone',
    status: 'in_progress',
    progress: 75,
    priority: 'high',
    targetDate: '2026-12-31',
    imageUrl: GENERATED_ASSETS.creativeStillLife,
    visibility: 'public',
    ownerUid: 'starter_owner',
  },
  {
    id: 'ms_half_marathon',
    title: 'Run a Coastal Half Marathon Under 1:55',
    description: 'Consistent four-day weekly aerobic base, mobility work, and long Sunday trail runs.',
    category: 'Health',
    type: 'milestone',
    status: 'in_progress',
    progress: 64,
    priority: 'medium',
    targetDate: '2027-04-12',
    visibility: 'public',
    ownerUid: 'starter_owner',
  },
  {
    id: 'ms_ceramics_wheel',
    title: 'Throw a 6-Piece Stoneware Dinner Set',
    description: 'Learn centering, trimming, and matte ash glazing at the community kiln studio.',
    category: 'Craft',
    type: 'bucket_item',
    status: 'planned',
    progress: 20,
    priority: 'medium',
    targetDate: '2027-08-01',
    visibility: 'public',
    ownerUid: 'starter_owner',
  },
  {
    id: 'ms_japanese_n3',
    title: 'Reach Conversational Japanese (JLPT N3)',
    description: 'Daily kanji review, reading short essays, and weekly conversation practice.',
    category: 'Learning',
    type: 'milestone',
    status: 'in_progress',
    progress: 52,
    priority: 'medium',
    targetDate: '2027-07-05',
    visibility: 'public',
    ownerUid: 'starter_owner',
  },
  {
    id: 'ms_design_monograph',
    title: 'Publish an Annual Printed Life Monograph',
    description: 'Bind the year’s best diary essays, sketches, and portraits into a small linen-bound keepsake book.',
    category: 'Personal',
    type: 'bucket_item',
    status: 'in_progress',
    progress: 40,
    priority: 'high',
    targetDate: '2026-12-28',
    visibility: 'public',
    ownerUid: 'starter_owner',
  },
];

export const STARTER_HABITS: Habit[] = [
  {
    id: 'hab_morning_pages',
    title: 'Morning Sketch & Journal (20 min)',
    category: 'Craft',
    targetFrequency: 'daily',
    currentStreak: 18,
    bestStreak: 34,
    visibility: 'public',
    ownerUid: 'starter_owner',
  },
  {
    id: 'hab_trail_run',
    title: 'Outdoor Run or Brisk Walk (5 km)',
    category: 'Health',
    targetFrequency: 'daily',
    currentStreak: 9,
    bestStreak: 21,
    visibility: 'public',
    ownerUid: 'starter_owner',
  },
  {
    id: 'hab_japanese_anki',
    title: 'Language & Reading Practice',
    category: 'Learning',
    targetFrequency: 'daily',
    currentStreak: 27,
    bestStreak: 42,
    visibility: 'public',
    ownerUid: 'starter_owner',
  },
  {
    id: 'hab_reach_out',
    title: 'Write a Thoughtful Note to Someone',
    category: 'Personal',
    targetFrequency: 'weekly',
    currentStreak: 11,
    bestStreak: 16,
    visibility: 'public',
    ownerUid: 'starter_owner',
  },
];

export function buildStarterHabitLogs(): HabitLog[] {
  const logs: HabitLog[] = [];
  const today = new Date();
  const habitIds = STARTER_HABITS.map((h) => h.id);
  for (let offset = 0; offset < 110; offset += 1) {
    const dt = new Date(today);
    dt.setDate(today.getDate() - offset);
    const iso = `${dt.getFullYear()}-${String(dt.getMonth() + 1).padStart(2, '0')}-${String(dt.getDate()).padStart(2, '0')}`;
    habitIds.forEach((habitId, idx) => {
      // Deterministic organic pattern for starter heatmap
      const hash = (offset * 17 + idx * 31) % 10;
      const shouldLog = offset < 12 ? hash < 8 : hash < 6;
      if (shouldLog) {
        logs.push({
          id: `${iso}_${habitId}`,
          habitId,
          date: iso,
          completed: true,
          visibility: 'public',
          ownerUid: 'starter_owner',
        });
      }
    });
  }
  return logs;
}

export const STARTER_PEOPLE: PersonProfile[] = [
  {
    id: 'person_claire',
    name: 'Claire Lin',
    relationship: 'Friend',
    avatarUrl: GENERATED_ASSETS.peopleCoffee,
    metWhere: 'Cedar & Roast Coffee Bar, Portland',
    metWhen: 'March 2024',
    birthday: 'May 14',
    interests: ['Pour-over coffee', 'Film photography', 'Bookbinding', 'Botanical prints'],
    sharedMoments: [
      'Two-hour rainy Sunday sketch session by the front window',
      'Road trip along the Oregon coast with disposable cameras',
      'Trading handmade birthday postcards every spring',
    ],
    specialNote:
      'Claire, you have a rare gift for turning an ordinary Tuesday morning into a conversation that stays with me for months. Thank you for always reminding me to slow down, carry an extra roll of film, and celebrate the quiet milestones just as loudly as the big ones. No matter how busy seasons get, sitting across a wooden table with coffee and two sketchbooks with you always feels like home.',
    visibility: 'public',
    ownerUid: 'starter_owner',
  },
  {
    id: 'person_kenji',
    name: 'Kenji Sato',
    relationship: 'Mentor',
    avatarUrl: GENERATED_ASSETS.kyotoTravel,
    metWhere: 'Architecture & Craft Workshop, Kyoto',
    metWhen: 'October 2026',
    birthday: 'September 3',
    interests: ['Timber joinery', 'Morning walks', 'Minimalist typography', 'Matcha'],
    sharedMoments: [
      'Early 6 AM walk through Higashiyama stone alleys',
      'Critique of my first handmade monograph binding',
    ],
    specialNote:
      'Meeting you in Kyoto reshaped how I think about patience and proportion. Your advice—"leave room for light to enter the frame"—guides not only my design work, but how I structure my days.',
    visibility: 'public',
    ownerUid: 'starter_owner',
  },
];

export const STARTER_PERSON_PHOTOS: Record<string, PersonPhoto[]> = {
  person_claire: [
    {
      id: 'photo_claire_1',
      url: GENERATED_ASSETS.peopleCoffee,
      caption: 'Sunday morning pour-over and catching up on our winter travel sketchbooks.',
      takenDate: '2026-11-10',
      visibility: 'public',
      ownerUid: 'starter_owner',
    },
    {
      id: 'photo_claire_2',
      url: GENERATED_ASSETS.botanicalCard,
      caption: 'Pressed eucalyptus frame we put together after the botanical market.',
      takenDate: '2026-09-22',
      visibility: 'public',
      ownerUid: 'starter_owner',
    },
  ],
  person_kenji: [
    {
      id: 'photo_kenji_1',
      url: GENERATED_ASSETS.kyotoTravel,
      caption: 'Morning mist along the cedar garden path right after our workshop.',
      takenDate: '2026-10-18',
      visibility: 'public',
      ownerUid: 'starter_owner',
    },
  ],
};

export const STARTER_DIARIES: DiaryEntry[] = [
  {
    id: 'diary_quiet_mornings',
    title: 'Notes on Building a Slower, More Intentional Year',
    content:
      'There is a particular stillness around 6:40 AM when the window light hits the oak desk at an angle and the coffee is still too hot to drink quickly.\n\nFor years I treated milestones like items on an urgent checklist—crossing one off only to sprint immediately toward the next. Lately, keeping track of daily habits alongside real conversations with friends like Claire has shifted my focus. A good life is less about dramatic leaps and more about noticing the texture of ordinary days.\n\nThis month I want to finish the botanical gouache series, keep protecting twenty quiet minutes every morning for sketching, and write longer letters to the people who shaped my year.',
    mood: 'Calm',
    entryDate: '2026-11-24',
    tags: ['Reflections', 'Slow Living', 'Studio'],
    taggedPersonIds: ['person_claire'],
    visibility: 'public',
    ownerUid: 'starter_owner',
  },
  {
    id: 'diary_kyoto_rain',
    title: 'Rain on Stone Paths & Cedar Architecture',
    content:
      'Everything in Kyoto felt quieter after the morning rain. Walking beside Kenji before the neighborhood woke up, we talked about why traditional craftspeople leave subtle imperfections in stoneware and joinery.\n\nI filled twelve pages in my linen sketchbook before noon and took only four photographs—a personal record for restraint.',
    mood: 'Grateful',
    entryDate: '2026-10-18',
    tags: ['Kyoto', 'Travel', 'Craft'],
    taggedPersonIds: ['person_kenji'],
    visibility: 'public',
    ownerUid: 'starter_owner',
  },
];

export const STARTER_CREATIVE: CreativeItem[] = [
  {
    id: 'cr_gouache_palette',
    title: 'Gouache & Brass Material Study',
    kind: 'artwork',
    mediaUrl: GENERATED_ASSETS.creativeStillLife,
    notes: 'Testing cobalt, ochre, olive, and charcoal pigments on heavy 300gsm cotton rag paper.',
    boardName: 'Studio Textures',
    aspectRatio: 'landscape',
    visibility: 'public',
    ownerUid: 'starter_owner',
  },
  {
    id: 'cr_sunlit_desk',
    title: 'Morning Window Light Reference',
    kind: 'moodboard',
    mediaUrl: GENERATED_ASSETS.heroStudio,
    notes: 'Warm oak and plaster shadow studies for the annual printed monograph cover.',
    boardName: 'Studio Textures',
    aspectRatio: 'landscape',
    visibility: 'public',
    ownerUid: 'starter_owner',
  },
  {
    id: 'cr_botanical_print',
    title: 'Pressed Eucalyptus & Ranunculus Study',
    kind: 'artwork',
    mediaUrl: GENERATED_ASSETS.botanicalCard,
    notes: 'Botanical specimen layout created as the visual base for celebration greeting cards.',
    boardName: 'Botanical Keepsakes',
    aspectRatio: 'portrait',
    visibility: 'public',
    ownerUid: 'starter_owner',
  },
  {
    id: 'cr_kinetic_note',
    title: 'Typographic Rhythm & Grid Notes',
    kind: 'note',
    notes: 'Pair generous outer margins with hairline dividers. Let photography and motion carry the color while typography holds the structure steady.',
    boardName: 'Design Principles',
    aspectRatio: 'square',
    visibility: 'public',
    ownerUid: 'starter_owner',
  },
];

export const STARTER_CARDS: OccasionCard[] = [
  {
    id: 'card_claire_bday',
    title: 'Pressed Botanical Wishes for Claire',
    occasion: 'Birthday',
    recipientName: 'Claire',
    senderName: 'Myrtle',
    message:
      'Wishing you a year filled with sunny corner tables, crisp rolls of 35mm film, and calm mornings that never feel rushed. Thank you for being the kindest creative companion.',
    gifUrl: GENERATED_ASSETS.botanicalCard,
    animationStyle: 'envelope',
    accentTone: 'cobalt',
    visibility: 'public',
    ownerUid: 'starter_owner',
  },
  {
    id: 'card_kenji_thanks',
    title: 'Gratitude from Kyoto',
    occasion: 'Thank You',
    recipientName: 'Kenji',
    senderName: 'Myrtle',
    message:
      'Thank you for sharing your time, tea, and wisdom during that quiet morning walk in Higashiyama. Your words continue to shape every project on my desk.',
    gifUrl: GENERATED_ASSETS.kyotoTravel,
    animationStyle: 'kinetic',
    accentTone: 'sage',
    visibility: 'public',
    ownerUid: 'starter_owner',
  },
];

export const STARTER_CONNECTIONS: SocialConnection[] = [
  {
    id: 'conn_youtube',
    platform: 'YouTube',
    handle: '@MyrtleStudioArchive',
    profileUrl: 'https://www.youtube.com',
    purpose: 'Deep-dive craft documentaries, watercolor studies, and Japanese listening practice.',
    dailyBudgetMinutes: 45,
    visibility: 'public',
    ownerUid: 'starter_owner',
  },
  {
    id: 'conn_instagram',
    platform: 'Instagram',
    handle: '@myrtle.sketchbook',
    profileUrl: 'https://www.instagram.com',
    purpose: 'Saved gouache reels, botanical composition references, and ceramic glazes.',
    dailyBudgetMinutes: 20,
    visibility: 'public',
    ownerUid: 'starter_owner',
  },
  {
    id: 'conn_facebook',
    platform: 'Facebook',
    handle: 'Pacific Craft & Trail Collective',
    profileUrl: 'https://www.facebook.com',
    purpose: 'Community pottery kiln schedules, local running club meetups, and bookbinding threads.',
    dailyBudgetMinutes: 15,
    visibility: 'public',
    ownerUid: 'starter_owner',
  },
  {
    id: 'conn_whatsapp',
    platform: 'WhatsApp',
    handle: 'Study Circle & Self-Notes',
    profileUrl: 'https://web.whatsapp.com',
    purpose: 'Private language-exchange voice notes, shared reading PDFs, and daily learning links.',
    dailyBudgetMinutes: 25,
    visibility: 'private',
    ownerUid: 'starter_owner',
  },
];

export function buildStarterLearningTopics(): LearningTopic[] {
  const now = new Date();
  const todayIso = `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, '0')}-${String(
    now.getDate()
  ).padStart(2, '0')}`;

  return [
    {
      id: 'topic_yt_japanese',
      title: 'Japanese Pitch Accent & Natural Shadowing Series',
      sourcePlatform: 'YouTube',
      connectionId: 'conn_youtube',
      sourceUrl: 'https://www.youtube.com',
      category: 'Learning',
      notes: 'Picked from YouTube Watch Later: repeat two 10-minute dialogue clips every evening without subtitles.',
      status: 'learning',
      progress: 55,
      reminderEnabled: true,
      reminderMinutes: 60,
      reminderTime: '19:30',
      dailyScreenLimitMinutes: 40,
      loggedMinutesToday: 22,
      totalMinutesSpent: 340,
      lastStudiedDate: todayIso,
      visibility: 'public',
      ownerUid: 'starter_owner',
    },
    {
      id: 'topic_ig_gouache',
      title: 'Wet-on-Wet Botanical Gouache Layering Reels',
      sourcePlatform: 'Instagram',
      connectionId: 'conn_instagram',
      sourceUrl: 'https://www.instagram.com',
      category: 'Craft',
      notes: 'Saved Instagram collection: study pigment dilution ratios and warm shadow glazing before opening the sketchbook.',
      status: 'learning',
      progress: 70,
      reminderEnabled: true,
      reminderMinutes: 120,
      reminderTime: '08:30',
      dailyScreenLimitMinutes: 25,
      loggedMinutesToday: 15,
      totalMinutesSpent: 195,
      lastStudiedDate: todayIso,
      visibility: 'public',
      ownerUid: 'starter_owner',
    },
    {
      id: 'topic_fb_ceramics',
      title: 'Cone 6 Matte Ash Glaze Chemistry Notes',
      sourcePlatform: 'Facebook',
      connectionId: 'conn_facebook',
      sourceUrl: 'https://www.facebook.com',
      category: 'Craft',
      notes: 'Community ceramicists group breakdown on wood-ash stoneware finishes and kiln firing ramps.',
      status: 'queued',
      progress: 25,
      reminderEnabled: false,
      reminderMinutes: 180,
      dailyScreenLimitMinutes: 30,
      loggedMinutesToday: 0,
      totalMinutesSpent: 45,
      lastStudiedDate: todayIso,
      visibility: 'public',
      ownerUid: 'starter_owner',
    },
    {
      id: 'topic_wa_reading',
      title: 'Weekly Architecture & Bookbinding Voice Memos',
      sourcePlatform: 'WhatsApp',
      connectionId: 'conn_whatsapp',
      sourceUrl: 'https://web.whatsapp.com',
      category: 'Personal',
      notes: 'Saved voice summaries and reading links sent in my study group.',
      status: 'learning',
      progress: 40,
      reminderEnabled: true,
      reminderMinutes: 90,
      dailyScreenLimitMinutes: 20,
      loggedMinutesToday: 10,
      totalMinutesSpent: 110,
      lastStudiedDate: todayIso,
      visibility: 'private',
      ownerUid: 'starter_owner',
    },
  ];
}

