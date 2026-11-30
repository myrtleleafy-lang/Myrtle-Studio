import React, { useEffect, useMemo, useState } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import {
  Check,
  Copy,
  Edit2,
  Gift,
  Lock,
  Plus,
  Search,
  Share2,
  Trash2,
  Upload,
  X,
} from 'lucide-react';
import { useLife } from '../context/LifeContext';
import { GENERATED_ASSETS } from '../data/starterShowcase';
import { processUploadedMedia } from '../lib/media';
import {
  OCCASION_TYPES,
  type CardAccentTone,
  type CardAnimationStyle,
  type OccasionCard,
  type OccasionType,
  type Visibility,
} from '../types/models';
import { ImageWithFallback } from './ImageWithFallback';
import { ThemeToggle } from './ThemeToggle';

interface CardsViewProps {
  prefillRecipient?: string;
  onClearPrefill?: () => void;
  onOpenGiftCard: (cardId: string) => void;
  onOpenCommandPalette: () => void;
}

const ACCENT_MAP: Record<
  CardAccentTone,
  {
    border: string;
    button: string;
    label: string;
    coverBg: string;
    coverText: string;
    particle: string;
  }
> = {
  cobalt: {
    border: 'border-[#1D4ED8]/30 dark:border-[#60A5FA]/35',
    button: 'bg-[#1D4ED8] hover:bg-[#1E40AF] dark:bg-[#2563EB] dark:hover:bg-[#1D4ED8] text-white',
    label: 'text-[#1D4ED8] dark:text-[#93C5FD]',
    coverBg: 'bg-[#0F172A]',
    coverText: 'text-[#93C5FD]',
    particle: '#60A5FA',
  },
  rose: {
    border: 'border-[#9F1239]/30 dark:border-[#FB7185]/35',
    button: 'bg-[#9F1239] hover:bg-[#881337] dark:bg-[#BE123C] dark:hover:bg-[#9F1239] text-white',
    label: 'text-[#9F1239] dark:text-[#FDA4AF]',
    coverBg: 'bg-[#3B0A1A]',
    coverText: 'text-[#FDA4AF]',
    particle: '#FB7185',
  },
  sage: {
    border: 'border-[#0F766E]/30 dark:border-[#34D399]/35',
    button: 'bg-[#0F766E] hover:bg-[#115E59] dark:bg-[#059669] dark:hover:bg-[#047857] text-white',
    label: 'text-[#0F766E] dark:text-[#34D399]',
    coverBg: 'bg-[#062E2A]',
    coverText: 'text-[#6EE7B7]',
    particle: '#34D399',
  },
  amber: {
    border: 'border-[#B45309]/30 dark:border-[#FBBF24]/35',
    button: 'bg-[#B45309] hover:bg-[#92400E] dark:bg-[#D97706] dark:hover:bg-[#B45309] text-white',
    label: 'text-[#B45309] dark:text-[#FBBF24]',
    coverBg: 'bg-[#2B1705]',
    coverText: 'text-[#FCD34D]',
    particle: '#FBBF24',
  },
  ink: {
    border: 'border-[#262B38] dark:border-[#374151]',
    button: 'bg-[#13161F] hover:bg-[#232838] dark:bg-[#2563EB] dark:hover:bg-[#1D4ED8] text-[#F7F4ED] dark:text-white',
    label: 'text-[#111318] dark:text-[#D6D1C7]',
    coverBg: 'bg-[#13161F]',
    coverText: 'text-[#E3DDD2]',
    particle: '#D6D1C7',
  },
};

const CONFETTI_BURSTS = [
  { x: -120, y: -90, r: -25 },
  { x: 110, y: -100, r: 30 },
  { x: -160, y: 10, r: -45 },
  { x: 155, y: 20, r: 40 },
  { x: -80, y: 95, r: 20 },
  { x: 95, y: 85, r: -35 },
  { x: 0, y: -130, r: 15 },
];

export const OccasionCardReveal: React.FC<{
  card: OccasionCard;
  onClose?: () => void;
  isStandaloneShare?: boolean;
}> = ({ card, onClose, isStandaloneShare = false }) => {
  const { notify } = useLife();
  const [opened, setOpened] = useState(false);
  const [copied, setCopied] = useState(false);

  const tone = ACCENT_MAP[card.accentTone] || ACCENT_MAP.cobalt;
  const shareUrl = `${window.location.origin}${window.location.pathname}?card=${card.id}`;

  const handleCopy = async () => {
    try {
      await navigator.clipboard.writeText(shareUrl);
      setCopied(true);
      notify('Shareable card link copied.', 'success');
      setTimeout(() => setCopied(false), 2500);
    } catch {
      notify('Copy the URL from your browser bar to share.', 'neutral');
    }
  };

  return (
    <div
      className={`${
        isStandaloneShare
          ? 'min-h-screen bg-[#F5F2EB] dark:bg-[#0B0D12] py-12 px-4 flex flex-col items-center justify-center'
          : 'fixed inset-0 z-50 bg-[#0D0F14]/75 dark:bg-black/80 backdrop-blur-md p-4 flex items-center justify-center overflow-y-auto'
      }`}
    >
      <div className="max-w-2xl w-full space-y-4">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-2 text-xs font-mono">
            <span className={isStandaloneShare ? 'text-[#5A554C] dark:text-[#A39E93]' : 'text-[#D6D1C7]'}>
              Digital Occasion Card · {card.occasion}
            </span>
          </div>
          <div className="flex items-center gap-2">
            {isStandaloneShare ? <ThemeToggle /> : null}
            <button
              type="button"
              onClick={handleCopy}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium bg-[#FFFDF9] dark:bg-[#13161F] border border-[#E3DDD2] dark:border-[#262C3D] text-[#111318] dark:text-[#F4F0E8] rounded-lg hover:bg-[#EFEAE0] dark:hover:bg-[#1B2030] cursor-pointer"
            >
              {copied ? <Check className="w-3.5 h-3.5 text-[#0F766E] dark:text-[#34D399]" /> : <Copy className="w-3.5 h-3.5" />}
              {copied ? 'Link Copied' : 'Copy Share Link'}
            </button>
            {onClose ? (
              <button
                type="button"
                onClick={onClose}
                className="px-3 py-1.5 text-xs font-medium bg-[#FFFDF9] dark:bg-[#13161F] border border-[#E3DDD2] dark:border-[#262C3D] text-[#111318] dark:text-[#F4F0E8] rounded-lg hover:bg-[#EFEAE0] dark:hover:bg-[#1B2030] cursor-pointer"
              >
                {isStandaloneShare ? 'Explore Website' : 'Close'}
              </button>
            ) : null}
          </div>
        </div>

        <AnimatePresence mode="wait">
          {!opened ? (
            <motion.div
              key="sealed"
              initial={{ opacity: 0, y: 12 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, scale: 0.96 }}
              transition={{ duration: 0.25 }}
              className={`${tone.coverBg} text-[#F7F4ED] border border-white/10 rounded-3xl p-10 sm:p-16 text-center space-y-6 shadow-2xl`}
            >
              <p className={`text-xs font-mono ${tone.coverText}`}>
                {card.occasion} Digital Keepsake
              </p>
              <h2 className="text-3xl sm:text-4xl font-semibold tracking-tight [text-wrap:balance]">
                A note for {card.recipientName}
              </h2>
              <p className="text-sm text-[#D6D1C7]">
                From {card.senderName} · {card.title}
              </p>
              <div className="pt-4">
                <button
                  type="button"
                  onClick={() => setOpened(true)}
                  className={`inline-flex items-center gap-2 px-7 py-3.5 text-sm font-medium rounded-xl transition-transform active:scale-95 cursor-pointer ${tone.button}`}
                >
                  <Gift className="w-4 h-4" />
                  Open Occasion Card
                </button>
              </div>
            </motion.div>
          ) : (
            <motion.div
              key="opened"
              initial={
                card.animationStyle === 'kinetic'
                  ? { opacity: 0, y: 24, scale: 0.95 }
                  : card.animationStyle === 'confetti'
                  ? { opacity: 0, scale: 0.9 }
                  : { opacity: 0, rotateX: -10, y: 14 }
              }
              animate={{ opacity: 1, scale: 1, rotateX: 0, y: 0 }}
              transition={{ duration: 0.45, ease: [0.16, 1, 0.3, 1] }}
              className={`relative bg-[#FFFDF9] dark:bg-[#13161F] border ${tone.border} rounded-3xl overflow-hidden shadow-2xl`}
            >
              {card.animationStyle === 'confetti' ? (
                <div className="pointer-events-none absolute inset-x-0 top-12 flex justify-center overflow-visible">
                  {CONFETTI_BURSTS.map((b, i) => (
                    <motion.span
                      key={i}
                      initial={{ opacity: 1, x: 0, y: 0, scale: 0.6 }}
                      animate={{ opacity: 0, x: b.x, y: b.y, rotate: b.r, scale: 1.2 }}
                      transition={{ duration: 0.9, ease: 'easeOut' }}
                      className="absolute w-2.5 h-2.5 rounded-sm"
                      style={{ backgroundColor: tone.particle }}
                    />
                  ))}
                </div>
              ) : null}

              <div className="p-8 sm:p-10 space-y-8">
                {card.gifUrl ? (
                  <motion.div
                    initial={{ opacity: 0, scale: 0.98 }}
                    animate={{ opacity: 1, scale: 1 }}
                    transition={{ delay: 0.12, duration: 0.35 }}
                    className="aspect-[16/10] w-full rounded-2xl overflow-hidden border border-[#E3DDD2] dark:border-[#262C3D] bg-[#EFEAE0] dark:bg-[#1B2030]"
                  >
                    <ImageWithFallback
                      src={card.gifUrl}
                      alt={card.title}
                      className="w-full h-full object-cover"
                      fallbackTitle={card.title}
                    />
                  </motion.div>
                ) : null}

                <div className="space-y-4">
                  <div className="flex flex-wrap items-center gap-2 text-xs font-mono text-[#6B665C] dark:text-[#A39E93]">
                    <span className={tone.label}>{card.occasion}</span>
                    <span aria-hidden="true">·</span>
                    <span>To {card.recipientName}</span>
                  </div>

                  <h2 className="text-2xl sm:text-3xl font-semibold tracking-tight text-[#111318] dark:text-[#F4F0E8]">
                    {card.title}
                  </h2>

                  <p className="font-serif text-lg leading-[1.85] text-[#22201C] dark:text-[#E5E0D5] whitespace-pre-line">
                    {card.message}
                  </p>
                </div>

                <div className="pt-6 border-t border-[#EFEAE0] dark:border-[#262C3D] flex flex-wrap items-center justify-between gap-4">
                  <p className="font-serif italic text-base text-[#4C473E] dark:text-[#B5B0A5]">
                    With warmth, {card.senderName}
                  </p>
                  <button
                    type="button"
                    onClick={() => setOpened(false)}
                    className="text-xs font-medium text-[#6B665C] dark:text-[#A39E93] hover:text-[#111318] dark:hover:text-[#F4F0E8] cursor-pointer"
                  >
                    Replay Reveal
                  </button>
                </div>
              </div>
            </motion.div>
          )}
        </AnimatePresence>
      </div>
    </div>
  );
};

export const CardsView: React.FC<CardsViewProps> = ({
  prefillRecipient,
  onClearPrefill,
  onOpenGiftCard,
  onOpenCommandPalette,
}) => {
  const {
    isOwner,
    occasionCards,
    creativeItems,
    notify,
    saveOccasionCard,
    deleteOccasionCard,
  } = useLife();

  const [occasionFilter, setOccasionFilter] = useState<'All' | OccasionType>('All');
  const [studioOpen, setStudioOpen] = useState(false);
  const [editingCard, setEditingCard] = useState<OccasionCard | null>(null);

  const [cTitle, setCTitle] = useState('');
  const [cOccasion, setCOccasion] = useState<OccasionType>('Birthday');
  const [cRecipient, setCRecipient] = useState('');
  const [cSender, setCSender] = useState('Myrtle');
  const [cMessage, setCMessage] = useState('');
  const [cGifUrl, setCGifUrl] = useState(GENERATED_ASSETS.botanicalCard);
  const [cAnim, setCAnim] = useState<CardAnimationStyle>('envelope');
  const [cTone, setCTone] = useState<CardAccentTone>('cobalt');
  const [cVisibility, setCVisibility] = useState<Visibility>('public');

  useEffect(() => {
    if (prefillRecipient && isOwner) {
      setEditingCard(null);
      setCTitle(`Warm Wishes for ${prefillRecipient}`);
      setCOccasion('Birthday');
      setCRecipient(prefillRecipient);
      setCSender('Myrtle');
      setCMessage('');
      setCGifUrl(GENERATED_ASSETS.botanicalCard);
      setCAnim('envelope');
      setCTone('rose');
      setCVisibility('public');
      setStudioOpen(true);
      onClearPrefill?.();
    }
  }, [prefillRecipient, isOwner, onClearPrefill]);

  const filteredCards = useMemo(() => {
    return occasionCards.filter(
      (c) => occasionFilter === 'All' || c.occasion === occasionFilter
    );
  }, [occasionCards, occasionFilter]);

  const galleryMediaChoices = useMemo(() => {
    const items = creativeItems
      .filter((i) => i.mediaUrl)
      .map((i) => ({
        title: i.title,
        url: i.mediaUrl!,
      }));
    return [
      { title: 'Botanical Card Art', url: GENERATED_ASSETS.botanicalCard },
      { title: 'Kyoto Morning', url: GENERATED_ASSETS.kyotoTravel },
      ...items,
    ];
  }, [creativeItems]);

  const openNewCardStudio = () => {
    setEditingCard(null);
    setCTitle('');
    setCOccasion('Birthday');
    setCRecipient('');
    setCSender('Myrtle');
    setCMessage('');
    setCGifUrl(GENERATED_ASSETS.botanicalCard);
    setCAnim('envelope');
    setCTone('cobalt');
    setCVisibility('public');
    setStudioOpen(true);
  };

  const openEditCardStudio = (card: OccasionCard) => {
    setEditingCard(card);
    setCTitle(card.title);
    setCOccasion(card.occasion);
    setCRecipient(card.recipientName);
    setCSender(card.senderName);
    setCMessage(card.message);
    setCGifUrl(card.gifUrl || '');
    setCAnim(card.animationStyle);
    setCTone(card.accentTone);
    setCVisibility(card.visibility);
    setStudioOpen(true);
  };

  const handleGifUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    try {
      const res = await processUploadedMedia(file);
      setCGifUrl(res.dataUrl);
    } catch (err) {
      notify(err instanceof Error ? err.message : 'Upload failed', 'error');
    }
  };

  const handleSaveCard = async (e: React.FormEvent) => {
    e.preventDefault();
    const id = await saveOccasionCard(
      {
        title: cTitle,
        occasion: cOccasion,
        recipientName: cRecipient,
        senderName: cSender,
        message: cMessage,
        gifUrl: cGifUrl,
        animationStyle: cAnim,
        accentTone: cTone,
        visibility: cVisibility,
      },
      editingCard?.id
    );
    setStudioOpen(false);
    if (id) onOpenGiftCard(id);
  };

  const copyCardLink = async (cardId: string) => {
    const url = `${window.location.origin}${window.location.pathname}?card=${cardId}`;
    try {
      await navigator.clipboard.writeText(url);
      notify('Shareable occasion card link copied.', 'success');
    } catch {
      notify('Copy link from the card reveal view.', 'neutral');
    }
  };

  return (
    <div className="max-w-7xl mx-auto px-6 py-10 space-y-8">
      <div className="border-b border-[#E3DDD2] dark:border-[#262C3D] pb-6 flex flex-wrap items-end justify-between gap-4">
        <div>
          <p className="text-xs font-mono text-[#9F1239] dark:text-[#FDA4AF] mb-1">
            My GIF Digital Card Occasion
          </p>
          <h1 className="text-3xl font-semibold tracking-tight text-[#111318] dark:text-[#F4F0E8]">
            Animated Occasion Cards &amp; Studio
          </h1>
          <p className="text-sm text-[#5A554C] dark:text-[#A39E93] mt-1">
            Create animated GIF digital greeting cards for birthdays, milestones, and thank-you notes, then share a direct reveal link.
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
            <button
              type="button"
              onClick={openNewCardStudio}
              className="inline-flex items-center gap-1.5 px-4 py-2 text-xs font-medium bg-[#1D4ED8] dark:bg-[#2563EB] text-white rounded-lg hover:bg-[#1E40AF] dark:hover:bg-[#1D4ED8] cursor-pointer whitespace-nowrap shrink-0"
            >
              <Plus className="w-3.5 h-3.5" />
              Create Occasion Card
            </button>
          ) : null}
        </div>
      </div>

      <div className="flex flex-wrap items-center gap-2">
        <button
          type="button"
          onClick={() => setOccasionFilter('All')}
          className={`px-3 py-1.5 text-xs font-medium rounded-lg cursor-pointer transition-colors ${
            occasionFilter === 'All'
              ? 'bg-[#13161F] dark:bg-[#2563EB] text-[#F7F4ED] dark:text-white'
              : 'bg-[#FFFDF9] dark:bg-[#13161F] border border-[#E3DDD2] dark:border-[#262C3D] text-[#5A554C] dark:text-[#A39E93] hover:text-[#111318] dark:hover:text-[#F4F0E8]'
          }`}
        >
          All Occasions ({occasionCards.length})
        </button>
        {OCCASION_TYPES.map((occ) => (
          <button
            key={occ}
            type="button"
            onClick={() => setOccasionFilter(occ)}
            className={`px-3 py-1.5 text-xs font-medium rounded-lg cursor-pointer transition-colors ${
              occasionFilter === occ
                ? 'bg-[#13161F] dark:bg-[#2563EB] text-[#F7F4ED] dark:text-white'
                : 'bg-[#FFFDF9] dark:bg-[#13161F] border border-[#E3DDD2] dark:border-[#262C3D] text-[#5A554C] dark:text-[#A39E93] hover:text-[#111318] dark:hover:text-[#F4F0E8]'
            }`}
          >
            {occ}
          </button>
        ))}
      </div>

      {filteredCards.length === 0 ? (
        <div className="bg-[#FFFDF9] dark:bg-[#13161F] border border-[#E3DDD2] dark:border-[#262C3D] rounded-2xl p-12 text-center">
          <p className="text-sm text-[#5A554C] dark:text-[#A39E93] mb-4">
            No occasion cards in this category yet.
          </p>
          {isOwner ? (
            <button
              type="button"
              onClick={openNewCardStudio}
              className="px-4 py-2 text-xs font-medium bg-[#1D4ED8] dark:bg-[#2563EB] text-white rounded-lg cursor-pointer"
            >
              Design First GIF Card
            </button>
          ) : null}
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          {filteredCards.map((card) => {
            const tone = ACCENT_MAP[card.accentTone] || ACCENT_MAP.cobalt;
            return (
              <article
                key={card.id}
                className="bg-[#FFFDF9] dark:bg-[#13161F] border border-[#E3DDD2] dark:border-[#262C3D] rounded-2xl overflow-hidden flex flex-col justify-between hover:-translate-y-0.5 transition-transform"
              >
                <div>
                  <div className="aspect-[4/3] w-full bg-[#EFEAE0] dark:bg-[#1B2030] overflow-hidden">
                    <ImageWithFallback
                      src={card.gifUrl}
                      alt={card.title}
                      className="w-full h-full object-cover"
                      fallbackTitle={card.occasion}
                    />
                  </div>
                  <div className="p-6 space-y-2.5">
                    <div className="flex flex-wrap items-center gap-2 text-xs text-[#6B665C] dark:text-[#A39E93]">
                      <span className={`font-medium ${tone.label}`}>{card.occasion}</span>
                      <span aria-hidden="true">·</span>
                      <span>For {card.recipientName}</span>
                      <span aria-hidden="true">·</span>
                      <span className="capitalize">{card.animationStyle}</span>
                      {card.visibility === 'private' ? (
                        <>
                          <span aria-hidden="true">·</span>
                          <span className="inline-flex items-center gap-1">
                            <Lock className="w-3 h-3" /> Private
                          </span>
                        </>
                      ) : null}
                    </div>
                    <h3 className="text-lg font-semibold text-[#111318] dark:text-[#F4F0E8]">{card.title}</h3>
                    <p className="font-serif text-sm text-[#4C473E] dark:text-[#B5B0A5] line-clamp-3 leading-relaxed">
                      {card.message}
                    </p>
                  </div>
                </div>

                <div className="px-6 py-4 border-t border-[#EFEAE0] dark:border-[#262C3D] flex items-center justify-between gap-2">
                  <button
                    type="button"
                    onClick={() => onOpenGiftCard(card.id)}
                    className={`px-3.5 py-2 text-xs font-medium rounded-lg cursor-pointer whitespace-nowrap shrink-0 ${tone.button}`}
                  >
                    Open Card View
                  </button>

                  <div className="flex items-center gap-1.5">
                    <button
                      type="button"
                      onClick={() => copyCardLink(card.id)}
                      aria-label={`Copy share link for ${card.title}`}
                      className="p-2 text-[#4C473E] dark:text-[#A39E93] hover:text-[#111318] dark:hover:text-[#F4F0E8] border border-[#E3DDD2] dark:border-[#262C3D] rounded-lg cursor-pointer"
                    >
                      <Share2 className="w-3.5 h-3.5" />
                    </button>
                    {isOwner ? (
                      <>
                        <button
                          type="button"
                          onClick={() => openEditCardStudio(card)}
                          aria-label={`Edit ${card.title}`}
                          className="p-2 text-[#4C473E] dark:text-[#A39E93] hover:text-[#111318] dark:hover:text-[#F4F0E8] border border-[#E3DDD2] dark:border-[#262C3D] rounded-lg cursor-pointer"
                        >
                          <Edit2 className="w-3.5 h-3.5" />
                        </button>
                        <button
                          type="button"
                          onClick={() => deleteOccasionCard(card.id)}
                          aria-label={`Delete ${card.title}`}
                          className="p-2 text-[#5A554C] dark:text-[#A39E93] hover:text-[#BE123C] dark:hover:text-[#FDA4AF] border border-[#E3DDD2] dark:border-[#262C3D] rounded-lg cursor-pointer"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      </>
                    ) : null}
                  </div>
                </div>
              </article>
            );
          })}
        </div>
      )}

      {/* Animated Occasion Card Studio Modal */}
      {studioOpen ? (
        <div
          className="fixed inset-0 z-50 bg-[#111318]/55 dark:bg-black/75 backdrop-blur-sm flex items-center justify-center p-4 overflow-y-auto"
          role="dialog"
          aria-modal="true"
        >
          <div className="bg-[#FFFDF9] dark:bg-[#13161F] border border-[#E3DDD2] dark:border-[#262C3D] rounded-2xl max-w-5xl w-full p-6 space-y-5 my-8">
            <div className="flex items-center justify-between border-b border-[#EFEAE0] dark:border-[#262C3D] pb-4">
              <div>
                <h3 className="text-lg font-semibold text-[#111318] dark:text-[#F4F0E8]">
                  {editingCard ? 'Edit Occasion GIF Card' : 'Occasion GIF Card Studio'}
                </h3>
                <p className="text-xs text-[#6B665C] dark:text-[#A39E93]">
                  Compose your card on the left and preview the rich themed layout on the right.
                </p>
              </div>
              <button
                type="button"
                onClick={() => setStudioOpen(false)}
                className="p-1.5 text-[#6B665C] dark:text-[#A39E93] hover:text-[#111318] dark:hover:text-[#F4F0E8] rounded-lg cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="grid grid-cols-1 lg:grid-cols-12 gap-8">
              <form onSubmit={handleSaveCard} className="lg:col-span-7 space-y-4">
                <div>
                  <label className="block text-xs font-medium text-[#4C473E] dark:text-[#B5B0A5] mb-1">
                    Card Headline
                  </label>
                  <input
                    type="text"
                    required
                    maxLength={140}
                    value={cTitle}
                    onChange={(e) => setCTitle(e.target.value)}
                    placeholder="Happy Birthday, Claire!"
                    className="w-full px-3 py-2 text-sm bg-white dark:bg-[#1B2030] border border-[#DFD8CA] dark:border-[#2A3248] text-[#111318] dark:text-[#F4F0E8] rounded-lg"
                  />
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                  <div>
                    <label className="block text-xs font-medium text-[#4C473E] dark:text-[#B5B0A5] mb-1">
                      Occasion
                    </label>
                    <select
                      value={cOccasion}
                      onChange={(e) => setCOccasion(e.target.value as OccasionType)}
                      className="w-full px-3 py-2 text-sm border border-[#DFD8CA] dark:border-[#2A3248] rounded-lg bg-white dark:bg-[#1B2030] text-[#111318] dark:text-[#F4F0E8]"
                    >
                      {OCCASION_TYPES.map((o) => (
                        <option key={o} value={o}>
                          {o}
                        </option>
                      ))}
                    </select>
                  </div>
                  <div>
                    <label className="block text-xs font-medium text-[#4C473E] dark:text-[#B5B0A5] mb-1">
                      Recipient Name
                    </label>
                    <input
                      type="text"
                      required
                      maxLength={100}
                      value={cRecipient}
                      onChange={(e) => setCRecipient(e.target.value)}
                      placeholder="Claire"
                      className="w-full px-3 py-2 text-sm bg-white dark:bg-[#1B2030] border border-[#DFD8CA] dark:border-[#2A3248] text-[#111318] dark:text-[#F4F0E8] rounded-lg"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-medium text-[#4C473E] dark:text-[#B5B0A5] mb-1">
                      From (Sender)
                    </label>
                    <input
                      type="text"
                      required
                      maxLength={100}
                      value={cSender}
                      onChange={(e) => setCSender(e.target.value)}
                      className="w-full px-3 py-2 text-sm bg-white dark:bg-[#1B2030] border border-[#DFD8CA] dark:border-[#2A3248] text-[#111318] dark:text-[#F4F0E8] rounded-lg"
                    />
                  </div>
                </div>

                <div className="grid grid-cols-2 gap-3">
                  <div>
                    <label className="block text-xs font-medium text-[#4C473E] dark:text-[#B5B0A5] mb-1">
                      Reveal Animation
                    </label>
                    <select
                      value={cAnim}
                      onChange={(e) => setCAnim(e.target.value as CardAnimationStyle)}
                      className="w-full px-3 py-2 text-sm border border-[#DFD8CA] dark:border-[#2A3248] rounded-lg bg-white dark:bg-[#1B2030] text-[#111318] dark:text-[#F4F0E8]"
                    >
                      <option value="envelope">Envelope Unfold</option>
                      <option value="confetti">Celebration Particle Burst</option>
                      <option value="kinetic">Kinetic Slide</option>
                      <option value="minimal">Minimalist Frame</option>
                    </select>
                  </div>
                  <div>
                    <label className="block text-xs font-medium text-[#4C473E] dark:text-[#B5B0A5] mb-1">
                      Jewel Accent Tone
                    </label>
                    <select
                      value={cTone}
                      onChange={(e) => setCTone(e.target.value as CardAccentTone)}
                      className="w-full px-3 py-2 text-sm border border-[#DFD8CA] dark:border-[#2A3248] rounded-lg bg-white dark:bg-[#1B2030] text-[#111318] dark:text-[#F4F0E8]"
                    >
                      <option value="cobalt">Royal Cobalt</option>
                      <option value="rose">Deep Rose</option>
                      <option value="sage">Forest Emerald</option>
                      <option value="amber">Burnished Gold</option>
                      <option value="ink">Obsidian Ink</option>
                    </select>
                  </div>
                </div>

                <div>
                  <label className="block text-xs font-medium text-[#4C473E] dark:text-[#B5B0A5] mb-1">
                    GIF / Card Artwork URL or Upload
                  </label>
                  <div className="flex gap-2 mb-2">
                    <input
                      type="text"
                      value={cGifUrl}
                      onChange={(e) => setCGifUrl(e.target.value)}
                      placeholder="https://... (.gif, .png, .jpg)"
                      className="flex-1 px-3 py-2 text-sm bg-white dark:bg-[#1B2030] border border-[#DFD8CA] dark:border-[#2A3248] text-[#111318] dark:text-[#F4F0E8] rounded-lg"
                    />
                    <label className="inline-flex items-center gap-1.5 px-3 py-2 text-xs font-medium border border-[#DFD8CA] dark:border-[#2A3248] bg-white dark:bg-[#1B2030] text-[#111318] dark:text-[#F4F0E8] rounded-lg hover:bg-[#EFEAE0] dark:hover:bg-[#262C3D] cursor-pointer shrink-0">
                      <Upload className="w-3.5 h-3.5" />
                      Upload GIF
                      <input
                        type="file"
                        accept="image/*,.gif"
                        onChange={handleGifUpload}
                        className="hidden"
                      />
                    </label>
                  </div>
                  <div className="flex flex-wrap gap-1.5">
                    {galleryMediaChoices.slice(0, 4).map((choice, idx) => (
                      <button
                        key={idx}
                        type="button"
                        onClick={() => setCGifUrl(choice.url)}
                        className="px-2.5 py-1 text-[11px] border border-[#DFD8CA] dark:border-[#2A3248] bg-white dark:bg-[#1B2030] rounded-md hover:bg-[#EFEAE0] dark:hover:bg-[#262C3D] text-[#4C473E] dark:text-[#D6D1C7] cursor-pointer"
                      >
                        Use {choice.title}
                      </button>
                    ))}
                  </div>
                </div>

                <div>
                  <label className="block text-xs font-medium text-[#4C473E] dark:text-[#B5B0A5] mb-1">
                    Personal Message
                  </label>
                  <textarea
                    rows={4}
                    required
                    maxLength={3000}
                    value={cMessage}
                    onChange={(e) => setCMessage(e.target.value)}
                    placeholder="Write your heartfelt message..."
                    className="w-full px-3 py-2 text-sm font-serif bg-white dark:bg-[#1B2030] border border-[#DFD8CA] dark:border-[#2A3248] text-[#111318] dark:text-[#F4F0E8] rounded-lg leading-relaxed"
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
                    {cVisibility === 'public'
                      ? 'Shareable (Public Link)'
                      : 'Private Draft'}
                  </button>
                  <div className="flex gap-2">
                    <button
                      type="button"
                      onClick={() => setStudioOpen(false)}
                      className="px-4 py-2 text-xs font-medium border border-[#DFD8CA] dark:border-[#2A3248] text-[#4C473E] dark:text-[#D6D1C7] rounded-lg cursor-pointer"
                    >
                      Cancel
                    </button>
                    <button
                      type="submit"
                      className="px-4 py-2 text-xs font-medium bg-[#1D4ED8] dark:bg-[#2563EB] text-white rounded-lg cursor-pointer"
                    >
                      Save &amp; Preview Card
                    </button>
                  </div>
                </div>
              </form>

              <div className="lg:col-span-5 bg-[#EFEAE0] dark:bg-[#0F121A] border border-[#DFD8CA] dark:border-[#262C3D] rounded-2xl p-5 flex flex-col justify-between">
                <div className="space-y-4">
                  <p className="text-xs font-mono text-[#5A554C] dark:text-[#A39E93]">Live Card Preview</p>
                  <div
                    className={`bg-[#FFFDF9] dark:bg-[#13161F] border ${
                      (ACCENT_MAP[cTone] || ACCENT_MAP.cobalt).border
                    } rounded-2xl overflow-hidden p-5 space-y-4 shadow-sm`}
                  >
                    {cGifUrl ? (
                      <div className="aspect-[4/3] rounded-xl overflow-hidden border border-[#E3DDD2] dark:border-[#262C3D]">
                        <ImageWithFallback
                          src={cGifUrl}
                          alt="Card artwork preview"
                          className="w-full h-full object-cover"
                        />
                      </div>
                    ) : null}

                    <div className="space-y-2">
                      <p
                        className={`text-xs font-mono ${
                          (ACCENT_MAP[cTone] || ACCENT_MAP.cobalt).label
                        }`}
                      >
                        {cOccasion} · To {cRecipient || 'Recipient'}
                      </p>
                      <h4 className="text-lg font-semibold text-[#111318] dark:text-[#F4F0E8]">
                        {cTitle || 'Your Card Headline'}
                      </h4>
                      <p className="font-serif text-sm text-[#3A362E] dark:text-[#D6D1C7] leading-relaxed whitespace-pre-line">
                        {cMessage || 'Your personalized greeting message appears here.'}
                      </p>
                    </div>

                    <p className="font-serif italic text-xs text-[#6B665C] dark:text-[#A39E93] pt-2 border-t border-[#EFEAE0] dark:border-[#262C3D]">
                      With warmth, {cSender || 'You'}
                    </p>
                  </div>
                </div>
                <p className="text-[11px] text-[#5A554C] dark:text-[#A39E93] mt-4">
                  Reveal style: <span className="font-medium capitalize">{cAnim}</span>
                </p>
              </div>
            </div>
          </div>
        </div>
      ) : null}
    </div>
  );
};
