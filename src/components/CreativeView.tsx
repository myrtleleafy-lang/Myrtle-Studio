import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  ChevronLeft,
  ChevronRight,
  Download,
  Edit2,
  Eraser,
  Lock,
  Plus,
  RotateCcw,
  Save,
  Search,
  Trash2,
  Upload,
  X,
} from 'lucide-react';
import { useLife } from '../context/LifeContext';
import { processUploadedMedia } from '../lib/media';
import type {
  AspectRatioType,
  CreativeItem,
  CreativeKind,
  CreativeSubPage,
  Visibility,
} from '../types/models';
import { ImageWithFallback } from './ImageWithFallback';
import { ThemeToggle } from './ThemeToggle';

interface CreativeViewProps {
  subPage: CreativeSubPage;
  onChangeSubPage: (page: CreativeSubPage) => void;
  onOpenCommandPalette: () => void;
}

const PEN_COLORS = [
  '#111318',
  '#F7F4ED',
  '#1D4ED8',
  '#BE123C',
  '#0F766E',
  '#D97706',
];

const PAPER_MODES = [
  { id: 'ivory', label: 'Ivory Paper', bg: '#FFFDF9' },
  { id: 'obsidian', label: 'Obsidian Slate', bg: '#13161F' },
  { id: 'blueprint', label: 'Blueprint Indigo', bg: '#1E293B' },
] as const;

export const CreativeView: React.FC<CreativeViewProps> = ({
  subPage,
  onChangeSubPage,
  onOpenCommandPalette,
}) => {
  const { isOwner, creativeItems, notify, saveCreativeItem, deleteCreativeItem } =
    useLife();

  const [kindFilter, setKindFilter] = useState<'all' | CreativeKind>('all');
  const [lightboxIdx, setLightboxIdx] = useState<number | null>(null);

  // Add/Edit Modal
  const [modalOpen, setModalOpen] = useState(false);
  const [editingItem, setEditingItem] = useState<CreativeItem | null>(null);
  const [cTitle, setCTitle] = useState('');
  const [cKind, setCKind] = useState<CreativeKind>('artwork');
  const [cMediaUrl, setCMediaUrl] = useState('');
  const [cNotes, setCNotes] = useState('');
  const [cBoard, setCBoard] = useState('Studio Textures');
  const [cAspect, setCAspect] = useState<AspectRatioType>('landscape');
  const [cVisibility, setCVisibility] = useState<Visibility>('public');

  // Canvas Sketchpad State
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const [isDrawing, setIsDrawing] = useState(false);
  const [penColor, setPenColor] = useState('#111318');
  const [eraserOn, setEraserOn] = useState(false);
  const [paperBg, setPaperBg] = useState<string>('#FFFDF9');
  const [penSize, setPenSize] = useState(3);
  const [sketchTitle, setSketchTitle] = useState('Untitled Ink Study');
  const [history, setHistory] = useState<string[]>([]);

  useEffect(() => {
    if (subPage !== 'sketchpad') return;
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;
    if (history.length === 0) {
      ctx.fillStyle = paperBg;
      ctx.fillRect(0, 0, canvas.width, canvas.height);
    }
  }, [subPage, history.length, paperBg]);

  const galleryItems = useMemo(() => {
    return creativeItems.filter((item) => {
      if (kindFilter === 'all') return true;
      return item.kind === kindFilter;
    });
  }, [creativeItems, kindFilter]);

  const mediaGalleryItems = useMemo(
    () => galleryItems.filter((i) => Boolean(i.mediaUrl)),
    [galleryItems]
  );

  useEffect(() => {
    if (lightboxIdx === null) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        setLightboxIdx(null);
      } else if (e.key === 'ArrowRight' && mediaGalleryItems.length > 0) {
        setLightboxIdx((prev) =>
          prev === null ? 0 : (prev + 1) % mediaGalleryItems.length
        );
      } else if (e.key === 'ArrowLeft' && mediaGalleryItems.length > 0) {
        setLightboxIdx((prev) =>
          prev === null
            ? 0
            : (prev - 1 + mediaGalleryItems.length) % mediaGalleryItems.length
        );
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [lightboxIdx, mediaGalleryItems.length]);

  const moodboardGroups = useMemo(() => {
    const groups = new Map<string, CreativeItem[]>();
    creativeItems
      .filter((i) => i.kind === 'moodboard' || i.kind === 'note' || i.boardName)
      .forEach((item) => {
        const board = item.boardName || 'General Notes';
        if (!groups.has(board)) groups.set(board, []);
        groups.get(board)!.push(item);
      });
    return Array.from(groups.entries());
  }, [creativeItems]);

  const openNewCreative = (defaultKind: CreativeKind = 'artwork') => {
    setEditingItem(null);
    setCTitle('');
    setCKind(defaultKind);
    setCMediaUrl('');
    setCNotes('');
    setCBoard('Studio Textures');
    setCAspect('landscape');
    setCVisibility('public');
    setModalOpen(true);
  };

  const openEditCreative = (item: CreativeItem) => {
    setEditingItem(item);
    setCTitle(item.title);
    setCKind(item.kind);
    setCMediaUrl(item.mediaUrl || '');
    setCNotes(item.notes || '');
    setCBoard(item.boardName || '');
    setCAspect(item.aspectRatio);
    setCVisibility(item.visibility);
    setModalOpen(true);
  };

  const handleUploadMedia = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    try {
      const res = await processUploadedMedia(file);
      setCMediaUrl(res.dataUrl);
      if (res.isGif) setCKind('gif');
    } catch (err) {
      notify(err instanceof Error ? err.message : 'Upload failed', 'error');
    }
  };

  const handleSaveCreative = async (e: React.FormEvent) => {
    e.preventDefault();
    await saveCreativeItem(
      {
        title: cTitle,
        kind: cKind,
        mediaUrl: cMediaUrl,
        notes: cNotes,
        boardName: cBoard,
        aspectRatio: cAspect,
        visibility: cVisibility,
      },
      editingItem?.id
    );
    setModalOpen(false);
  };

  const getCanvasPoint = (e: React.PointerEvent<HTMLCanvasElement>) => {
    const canvas = canvasRef.current;
    if (!canvas) return { x: 0, y: 0 };
    const rect = canvas.getBoundingClientRect();
    return {
      x: ((e.clientX - rect.left) / rect.width) * canvas.width,
      y: ((e.clientY - rect.top) / rect.height) * canvas.height,
    };
  };

  const startStroke = (e: React.PointerEvent<HTMLCanvasElement>) => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;
    setHistory((prev) => [...prev.slice(-14), canvas.toDataURL('image/png')]);
    const pt = getCanvasPoint(e);
    ctx.beginPath();
    ctx.moveTo(pt.x, pt.y);
    ctx.strokeStyle = eraserOn ? paperBg : penColor;
    ctx.lineWidth = eraserOn ? Math.max(12, penSize * 2) : penSize;
    ctx.lineCap = 'round';
    ctx.lineJoin = 'round';
    setIsDrawing(true);
  };

  const moveStroke = (e: React.PointerEvent<HTMLCanvasElement>) => {
    if (!isDrawing) return;
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;
    const pt = getCanvasPoint(e);
    ctx.lineTo(pt.x, pt.y);
    ctx.stroke();
  };

  const endStroke = () => {
    if (!isDrawing) return;
    setIsDrawing(false);
  };

  const undoCanvas = () => {
    const canvas = canvasRef.current;
    if (!canvas || history.length === 0) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;
    const prevSnapshot = history[history.length - 1];
    const img = new Image();
    img.onload = () => {
      ctx.clearRect(0, 0, canvas.width, canvas.height);
      ctx.drawImage(img, 0, 0);
    };
    img.src = prevSnapshot;
    setHistory((prev) => prev.slice(0, -1));
  };

  const clearCanvas = (newBg?: string) => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;
    setHistory((prev) => [...prev.slice(-14), canvas.toDataURL('image/png')]);
    const bgToUse = newBg || paperBg;
    if (newBg) {
      setPaperBg(newBg);
      if (newBg === '#FFFDF9' && penColor === '#F7F4ED') setPenColor('#111318');
      if (newBg !== '#FFFDF9' && penColor === '#111318') setPenColor('#F7F4ED');
    }
    ctx.fillStyle = bgToUse;
    ctx.fillRect(0, 0, canvas.width, canvas.height);
  };

  const downloadCanvasPng = () => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const link = document.createElement('a');
    link.download = `${sketchTitle.toLowerCase().replace(/\s+/g, '-') || 'sketch'}.png`;
    link.href = canvas.toDataURL('image/png');
    link.click();
  };

  const saveCanvasToGallery = async () => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const dataUrl = canvas.toDataURL('image/jpeg', 0.85);
    await saveCreativeItem({
      title: sketchTitle.trim() || 'Untitled Ink Study',
      kind: 'sketch',
      mediaUrl: dataUrl,
      notes: 'Drawn directly in the Creative Studio Sketchpad.',
      boardName: 'Sketchbook',
      aspectRatio: 'landscape',
      visibility: 'public',
    });
    onChangeSubPage('gallery');
  };

  const lightboxItem =
    lightboxIdx !== null && mediaGalleryItems[lightboxIdx]
      ? mediaGalleryItems[lightboxIdx]
      : null;

  return (
    <div className="max-w-7xl mx-auto px-6 py-10 space-y-8">
      {/* Header & Sub-tabs */}
      <div className="border-b border-[#E3DDD2] dark:border-[#262C3D] pb-6 space-y-6">
        <div className="flex flex-wrap items-end justify-between gap-4">
          <div>
            <p className="text-xs font-mono text-[#B45309] dark:text-[#FBBF24] mb-1">Creative Section</p>
            <h1 className="text-3xl font-semibold tracking-tight text-[#111318] dark:text-[#F4F0E8]">
              {subPage === 'gallery'
                ? 'Personal GIF & Artwork Gallery'
                : subPage === 'moodboards'
                ? 'Moodboards & Creative Project Notes'
                : 'Studio Sketchpad'}
            </h1>
            <p className="text-sm text-[#5A554C] dark:text-[#A39E93] mt-1">
              {subPage === 'gallery'
                ? 'Upload personal GIFs, illustrations, sketches, and visual experiments.'
                : subPage === 'moodboards'
                ? 'Curated visual boards, palettes, and architectural project notes.'
                : 'Draw ink or color sketches on paper or slate and save straight into your gallery.'}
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
                onClick={() =>
                  openNewCreative(subPage === 'moodboards' ? 'moodboard' : 'gif')
                }
                className="inline-flex items-center gap-1.5 px-4 py-2 text-xs font-medium bg-[#1D4ED8] dark:bg-[#2563EB] text-white rounded-lg hover:bg-[#1E40AF] dark:hover:bg-[#1D4ED8] cursor-pointer whitespace-nowrap shrink-0"
              >
                <Plus className="w-3.5 h-3.5" />
                Add GIF / Artwork
              </button>
            ) : null}
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-1.5 p-1.5 bg-[#EAE4D8] dark:bg-[#181D2B] rounded-xl w-fit">
          <button
            type="button"
            onClick={() => onChangeSubPage('gallery')}
            className={`px-4 py-2 text-xs font-medium rounded-lg transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
              subPage === 'gallery'
                ? 'bg-[#13161F] dark:bg-[#2563EB] text-[#F7F4ED] dark:text-white shadow-sm'
                : 'text-[#5A554C] dark:text-[#A39E93] hover:text-[#111318] dark:hover:text-[#F4F0E8]'
            }`}
          >
            GIF &amp; Art Gallery
          </button>
          <button
            type="button"
            onClick={() => onChangeSubPage('moodboards')}
            className={`px-4 py-2 text-xs font-medium rounded-lg transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
              subPage === 'moodboards'
                ? 'bg-[#13161F] dark:bg-[#2563EB] text-[#F7F4ED] dark:text-white shadow-sm'
                : 'text-[#5A554C] dark:text-[#A39E93] hover:text-[#111318] dark:hover:text-[#F4F0E8]'
            }`}
          >
            Moodboards &amp; Notes
          </button>
          <button
            type="button"
            onClick={() => onChangeSubPage('sketchpad')}
            className={`px-4 py-2 text-xs font-medium rounded-lg transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
              subPage === 'sketchpad'
                ? 'bg-[#13161F] dark:bg-[#2563EB] text-[#F7F4ED] dark:text-white shadow-sm'
                : 'text-[#5A554C] dark:text-[#A39E93] hover:text-[#111318] dark:hover:text-[#F4F0E8]'
            }`}
          >
            Canvas Sketchpad
          </button>
        </div>
      </div>

      {/* TAB 1: GIF & ART GALLERY */}
      {subPage === 'gallery' ? (
        <div className="space-y-6">
          <div className="flex flex-wrap items-center gap-2">
            {(
              [
                { id: 'all', label: 'All Works' },
                { id: 'gif', label: 'GIFs' },
                { id: 'artwork', label: 'Artwork' },
                { id: 'sketch', label: 'Sketches' },
                { id: 'moodboard', label: 'Moodboards' },
                { id: 'note', label: 'Notes' },
              ] as const
            ).map((f) => (
              <button
                key={f.id}
                type="button"
                onClick={() => setKindFilter(f.id)}
                className={`px-3 py-1.5 text-xs font-medium rounded-lg cursor-pointer transition-colors ${
                  kindFilter === f.id
                    ? 'bg-[#13161F] dark:bg-[#2563EB] text-[#F7F4ED] dark:text-white'
                    : 'bg-[#FFFDF9] dark:bg-[#13161F] border border-[#E3DDD2] dark:border-[#262C3D] text-[#5A554C] dark:text-[#A39E93] hover:text-[#111318] dark:hover:text-[#F4F0E8]'
                }`}
              >
                {f.label}
              </button>
            ))}
          </div>

          {galleryItems.length === 0 ? (
            <div className="bg-[#FFFDF9] dark:bg-[#13161F] border border-[#E3DDD2] dark:border-[#262C3D] rounded-2xl p-12 text-center">
              <p className="text-sm text-[#5A554C] dark:text-[#A39E93] mb-4">
                No works in this filter yet.
              </p>
              {isOwner ? (
                <button
                  type="button"
                  onClick={() => openNewCreative('gif')}
                  className="px-4 py-2 text-xs font-medium bg-[#1D4ED8] dark:bg-[#2563EB] text-white rounded-lg cursor-pointer"
                >
                  Upload First Piece
                </button>
              ) : null}
            </div>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
              {galleryItems.map((item, idx) => {
                const mediaIndex = mediaGalleryItems.findIndex((m) => m.id === item.id);
                return (
                  <article
                    key={item.id}
                    className={`bg-[#FFFDF9] dark:bg-[#13161F] border border-[#E3DDD2] dark:border-[#262C3D] rounded-2xl overflow-hidden flex flex-col justify-between ${
                      idx === 0 && item.aspectRatio === 'landscape' ? 'md:col-span-2' : ''
                    }`}
                  >
                    <div>
                      {item.mediaUrl ? (
                        <button
                          type="button"
                          onClick={() => mediaIndex >= 0 && setLightboxIdx(mediaIndex)}
                          className="w-full aspect-[4/3] bg-[#EFEAE0] dark:bg-[#1B2030] overflow-hidden block cursor-pointer"
                        >
                          <ImageWithFallback
                            src={item.mediaUrl}
                            alt={item.title}
                            className="w-full h-full object-cover hover:scale-[1.02] transition-transform duration-200"
                            fallbackTitle={item.title}
                          />
                        </button>
                      ) : (
                        <div className="p-8 bg-[#13161F] dark:bg-[#171C28] text-[#F7F4ED] min-h-[200px] flex items-center border-b border-transparent dark:border-[#262C3D]">
                          <p className="font-serif text-lg leading-relaxed">
                            {item.notes}
                          </p>
                        </div>
                      )}

                      <div className="p-6 space-y-2">
                        <div className="flex items-center gap-2 text-xs text-[#6B665C] dark:text-[#A39E93]">
                          <span className="capitalize font-medium text-[#B45309] dark:text-[#FBBF24]">
                            {item.kind}
                          </span>
                          {item.boardName ? (
                            <>
                              <span aria-hidden="true">·</span>
                              <span>{item.boardName}</span>
                            </>
                          ) : null}
                          {item.visibility === 'private' ? (
                            <>
                              <span aria-hidden="true">·</span>
                              <span className="inline-flex items-center gap-1">
                                <Lock className="w-3 h-3" /> Private
                              </span>
                            </>
                          ) : null}
                        </div>
                        <h3 className="text-lg font-semibold text-[#111318] dark:text-[#F4F0E8]">
                          {item.title}
                        </h3>
                        {item.mediaUrl && item.notes ? (
                          <p className="text-sm text-[#5A554C] dark:text-[#B5B0A5] leading-relaxed">
                            {item.notes}
                          </p>
                        ) : null}
                      </div>
                    </div>

                    {isOwner ? (
                      <div className="px-6 py-3.5 border-t border-[#EFEAE0] dark:border-[#262C3D] flex justify-end gap-2">
                        <button
                          type="button"
                          onClick={() => openEditCreative(item)}
                          className="p-1.5 text-[#5A554C] dark:text-[#A39E93] hover:text-[#111318] dark:hover:text-[#F4F0E8] border border-[#E3DDD2] dark:border-[#262C3D] rounded-lg cursor-pointer"
                          aria-label={`Edit ${item.title}`}
                        >
                          <Edit2 className="w-3.5 h-3.5" />
                        </button>
                        <button
                          type="button"
                          onClick={() => deleteCreativeItem(item.id)}
                          className="p-1.5 text-[#5A554C] dark:text-[#A39E93] hover:text-[#BE123C] dark:hover:text-[#FDA4AF] border border-[#E3DDD2] dark:border-[#262C3D] rounded-lg cursor-pointer"
                          aria-label={`Delete ${item.title}`}
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      </div>
                    ) : null}
                  </article>
                );
              })}
            </div>
          )}
        </div>
      ) : null}

      {/* TAB 2: MOODBOARDS & CREATIVE NOTES */}
      {subPage === 'moodboards' ? (
        <div className="space-y-10">
          {moodboardGroups.length === 0 ? (
            <div className="bg-[#FFFDF9] dark:bg-[#13161F] border border-[#E3DDD2] dark:border-[#262C3D] rounded-2xl p-12 text-center">
              <p className="text-sm text-[#5A554C] dark:text-[#A39E93] mb-4">
                No moodboards or project notes created yet.
              </p>
              {isOwner ? (
                <button
                  type="button"
                  onClick={() => openNewCreative('moodboard')}
                  className="px-4 py-2 text-xs font-medium bg-[#1D4ED8] dark:bg-[#2563EB] text-white rounded-lg cursor-pointer"
                >
                  Create Moodboard Item
                </button>
              ) : null}
            </div>
          ) : (
            moodboardGroups.map(([boardName, items]) => (
              <section key={boardName} className="space-y-4">
                <div className="flex items-center justify-between border-b border-[#E3DDD2] dark:border-[#262C3D] pb-3">
                  <h2 className="text-xl font-semibold text-[#111318] dark:text-[#F4F0E8]">{boardName}</h2>
                  <span className="text-xs font-mono text-[#6B665C] dark:text-[#A39E93] tabular-nums">
                    {items.length} item{items.length === 1 ? '' : 's'}
                  </span>
                </div>

                <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
                  {items.map((item) => {
                    const mediaIndex = mediaGalleryItems.findIndex((m) => m.id === item.id);
                    return (
                      <div
                        key={item.id}
                        className="bg-[#FFFDF9] dark:bg-[#13161F] border border-[#E3DDD2] dark:border-[#262C3D] rounded-2xl overflow-hidden flex flex-col justify-between"
                      >
                        <div>
                          {item.mediaUrl ? (
                            <button
                              type="button"
                              onClick={() => mediaIndex >= 0 && setLightboxIdx(mediaIndex)}
                              className="aspect-[4/3] w-full overflow-hidden block cursor-pointer"
                            >
                              <ImageWithFallback
                                src={item.mediaUrl}
                                alt={item.title}
                                className="w-full h-full object-cover"
                                fallbackTitle={item.title}
                              />
                            </button>
                          ) : null}
                          <div className="p-5 space-y-2">
                            <p className="text-xs text-[#B45309] dark:text-[#FBBF24] capitalize font-medium">
                              {item.kind}
                            </p>
                            <h3 className="text-base font-semibold text-[#111318] dark:text-[#F4F0E8]">
                              {item.title}
                            </h3>
                            {item.notes ? (
                              <p className="text-sm text-[#4C473E] dark:text-[#B5B0A5] font-serif leading-relaxed">
                                {item.notes}
                              </p>
                            ) : null}
                          </div>
                        </div>
                        {isOwner ? (
                          <div className="px-5 py-3 border-t border-[#EFEAE0] dark:border-[#262C3D] flex justify-end gap-2">
                            <button
                              type="button"
                              onClick={() => openEditCreative(item)}
                              className="text-xs text-[#4C473E] dark:text-[#B5B0A5] hover:text-[#111318] dark:hover:text-[#F4F0E8] cursor-pointer"
                            >
                              Edit
                            </button>
                          </div>
                        ) : null}
                      </div>
                    );
                  })}
                </div>
              </section>
            ))
          )}
        </div>
      ) : null}

      {/* TAB 3: INTERACTIVE CANVAS SKETCHPAD */}
      {subPage === 'sketchpad' ? (
        <div className="bg-[#FFFDF9] dark:bg-[#13161F] border border-[#E3DDD2] dark:border-[#262C3D] rounded-2xl p-6 space-y-5">
          <div className="flex flex-wrap items-center justify-between gap-4 border-b border-[#EFEAE0] dark:border-[#262C3D] pb-4">
            <div className="flex flex-wrap items-center gap-4">
              <input
                type="text"
                value={sketchTitle}
                maxLength={140}
                onChange={(e) => setSketchTitle(e.target.value)}
                aria-label="Sketch title"
                className="px-3 py-1.5 text-sm font-medium bg-white dark:bg-[#1B2030] border border-[#DFD8CA] dark:border-[#2A3248] text-[#111318] dark:text-[#F4F0E8] rounded-lg focus:outline-none focus:border-[#1D4ED8] dark:focus:border-[#60A5FA]"
              />

              <div className="flex items-center gap-1.5">
                {PEN_COLORS.map((c) => (
                  <button
                    key={c}
                    type="button"
                    onClick={() => {
                      setEraserOn(false);
                      setPenColor(c);
                    }}
                    aria-label={`Select color ${c}`}
                    className={`w-6 h-6 rounded-full cursor-pointer border-2 transition-transform ${
                      !eraserOn && penColor === c
                        ? 'border-[#1D4ED8] dark:border-[#60A5FA] scale-110'
                        : 'border-[#DFD8CA] dark:border-[#2A3248]'
                    }`}
                    style={{ backgroundColor: c }}
                  />
                ))}
                <button
                  type="button"
                  onClick={() => setEraserOn((prev) => !prev)}
                  aria-label="Eraser tool"
                  className={`p-1.5 rounded-lg border text-xs cursor-pointer ${
                    eraserOn
                      ? 'bg-[#13161F] dark:bg-[#2563EB] text-white border-[#13161F] dark:border-[#2563EB]'
                      : 'bg-white dark:bg-[#1B2030] text-[#4C473E] dark:text-[#D6D1C7] border-[#DFD8CA] dark:border-[#2A3248]'
                  }`}
                >
                  <Eraser className="w-3.5 h-3.5" />
                </button>
              </div>

              <div className="flex items-center gap-2 text-xs text-[#4C473E] dark:text-[#B5B0A5]">
                <span>Stroke</span>
                <input
                  type="range"
                  min={1}
                  max={18}
                  value={penSize}
                  onChange={(e) => setPenSize(Number(e.target.value))}
                  className="w-24 accent-[#1D4ED8] dark:accent-[#60A5FA] cursor-pointer"
                />
                <span className="font-mono tabular-nums w-6">{penSize}px</span>
              </div>

              <div className="flex items-center gap-1.5">
                {PAPER_MODES.map((paper) => (
                  <button
                    key={paper.id}
                    type="button"
                    onClick={() => clearCanvas(paper.bg)}
                    className={`px-2.5 py-1 text-[11px] rounded-md border cursor-pointer ${
                      paperBg === paper.bg
                        ? 'bg-[#13161F] dark:bg-[#2563EB] text-[#F7F4ED] dark:text-white border-[#13161F] dark:border-[#2563EB]'
                        : 'bg-white dark:bg-[#1B2030] text-[#5A554C] dark:text-[#A39E93] border-[#DFD8CA] dark:border-[#2A3248]'
                    }`}
                  >
                    {paper.label}
                  </button>
                ))}
              </div>
            </div>

            <div className="flex flex-wrap items-center gap-2">
              <button
                type="button"
                onClick={undoCanvas}
                disabled={history.length === 0}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium border border-[#DFD8CA] dark:border-[#2A3248] text-[#111318] dark:text-[#F4F0E8] rounded-lg hover:bg-[#EFEAE0] dark:hover:bg-[#1B2030] disabled:opacity-40 cursor-pointer"
              >
                <RotateCcw className="w-3.5 h-3.5" />
                Undo
              </button>
              <button
                type="button"
                onClick={() => clearCanvas()}
                className="px-3 py-1.5 text-xs font-medium border border-[#DFD8CA] dark:border-[#2A3248] text-[#111318] dark:text-[#F4F0E8] rounded-lg hover:bg-[#EFEAE0] dark:hover:bg-[#1B2030] cursor-pointer"
              >
                Clear
              </button>
              <button
                type="button"
                onClick={downloadCanvasPng}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium border border-[#DFD8CA] dark:border-[#2A3248] text-[#111318] dark:text-[#F4F0E8] rounded-lg hover:bg-[#EFEAE0] dark:hover:bg-[#1B2030] cursor-pointer"
              >
                <Download className="w-3.5 h-3.5" />
                Download PNG
              </button>
              {isOwner ? (
                <button
                  type="button"
                  onClick={saveCanvasToGallery}
                  className="inline-flex items-center gap-1.5 px-4 py-1.5 text-xs font-medium bg-[#1D4ED8] dark:bg-[#2563EB] text-white rounded-lg hover:bg-[#1E40AF] dark:hover:bg-[#1D4ED8] cursor-pointer"
                >
                  <Save className="w-3.5 h-3.5" />
                  Save to Gallery
                </button>
              ) : null}
            </div>
          </div>

          <div className="border border-[#DFD8CA] dark:border-[#2A3248] rounded-xl overflow-hidden">
            <canvas
              ref={canvasRef}
              width={1080}
              height={600}
              onPointerDown={startStroke}
              onPointerMove={moveStroke}
              onPointerUp={endStroke}
              onPointerLeave={endStroke}
              className="w-full h-auto touch-none cursor-crosshair block"
            />
          </div>
        </div>
      ) : null}

      {/* Keyboard-Navigable Gallery Lightbox */}
      {lightboxItem ? (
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

          {mediaGalleryItems.length > 1 ? (
            <>
              <button
                type="button"
                onClick={(e) => {
                  e.stopPropagation();
                  setLightboxIdx((prev) =>
                    prev === null
                      ? 0
                      : (prev - 1 + mediaGalleryItems.length) % mediaGalleryItems.length
                  );
                }}
                aria-label="Previous artwork"
                className="absolute left-6 p-3 bg-white/10 text-white rounded-full hover:bg-white/20 cursor-pointer"
              >
                <ChevronLeft className="w-5 h-5" />
              </button>
              <button
                type="button"
                onClick={(e) => {
                  e.stopPropagation();
                  setLightboxIdx((prev) =>
                    prev === null ? 0 : (prev + 1) % mediaGalleryItems.length
                  );
                }}
                aria-label="Next artwork"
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
              src={lightboxItem.mediaUrl}
              alt={lightboxItem.title}
              referrerPolicy="no-referrer"
              className="w-full max-h-[78vh] object-contain rounded-xl"
            />
            <div className="text-center text-white space-y-1">
              <p className="text-base font-medium">{lightboxItem.title}</p>
              {lightboxItem.notes ? (
                <p className="text-sm text-zinc-300">{lightboxItem.notes}</p>
              ) : null}
            </div>
          </div>
        </div>
      ) : null}

      {/* Add/Edit Creative Modal */}
      {modalOpen ? (
        <div
          className="fixed inset-0 z-50 bg-[#111318]/50 dark:bg-black/70 backdrop-blur-sm flex items-center justify-center p-4 overflow-y-auto"
          role="dialog"
          aria-modal="true"
        >
          <div className="bg-[#FFFDF9] dark:bg-[#13161F] border border-[#E3DDD2] dark:border-[#262C3D] rounded-2xl max-w-lg w-full p-6 space-y-5 my-8">
            <div className="flex items-center justify-between">
              <h3 className="text-lg font-semibold text-[#111318] dark:text-[#F4F0E8]">
                {editingItem ? 'Edit Creative Work' : 'Add GIF, Artwork or Note'}
              </h3>
              <button
                type="button"
                onClick={() => setModalOpen(false)}
                className="p-1.5 text-[#6B665C] dark:text-[#A39E93] hover:text-[#111318] dark:hover:text-[#F4F0E8] rounded-lg cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <form onSubmit={handleSaveCreative} className="space-y-4">
              <div>
                <label className="block text-xs font-medium text-[#4C473E] dark:text-[#B5B0A5] mb-1">Title</label>
                <input
                  type="text"
                  required
                  maxLength={140}
                  value={cTitle}
                  onChange={(e) => setCTitle(e.target.value)}
                  className="w-full px-3 py-2 text-sm bg-white dark:bg-[#1B2030] border border-[#DFD8CA] dark:border-[#2A3248] text-[#111318] dark:text-[#F4F0E8] rounded-lg"
                />
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-medium text-[#4C473E] dark:text-[#B5B0A5] mb-1">Type</label>
                  <select
                    value={cKind}
                    onChange={(e) => setCKind(e.target.value as CreativeKind)}
                    className="w-full px-3 py-2 text-sm border border-[#DFD8CA] dark:border-[#2A3248] rounded-lg bg-white dark:bg-[#1B2030] text-[#111318] dark:text-[#F4F0E8]"
                  >
                    <option value="gif">Personal GIF</option>
                    <option value="artwork">Artwork / Photo</option>
                    <option value="moodboard">Moodboard</option>
                    <option value="sketch">Sketch</option>
                    <option value="note">Project Note</option>
                  </select>
                </div>
                <div>
                  <label className="block text-xs font-medium text-[#4C473E] dark:text-[#B5B0A5] mb-1">
                    Board Name
                  </label>
                  <input
                    type="text"
                    maxLength={80}
                    value={cBoard}
                    onChange={(e) => setCBoard(e.target.value)}
                    placeholder="Studio Textures"
                    className="w-full px-3 py-2 text-sm bg-white dark:bg-[#1B2030] border border-[#DFD8CA] dark:border-[#2A3248] text-[#111318] dark:text-[#F4F0E8] rounded-lg"
                  />
                </div>
              </div>

              <div>
                <label className="block text-xs font-medium text-[#4C473E] dark:text-[#B5B0A5] mb-1">
                  GIF / Image URL or Upload
                </label>
                <div className="flex gap-2">
                  <input
                    type="text"
                    value={cMediaUrl}
                    onChange={(e) => setCMediaUrl(e.target.value)}
                    placeholder="https://... (supports .gif, .png, .jpg)"
                    className="flex-1 px-3 py-2 text-sm bg-white dark:bg-[#1B2030] border border-[#DFD8CA] dark:border-[#2A3248] text-[#111318] dark:text-[#F4F0E8] rounded-lg"
                  />
                  <label className="inline-flex items-center gap-1.5 px-3 py-2 text-xs font-medium border border-[#DFD8CA] dark:border-[#2A3248] bg-white dark:bg-[#1B2030] text-[#111318] dark:text-[#F4F0E8] rounded-lg hover:bg-[#EFEAE0] dark:hover:bg-[#262C3D] cursor-pointer shrink-0">
                    <Upload className="w-3.5 h-3.5" />
                    Upload
                    <input
                      type="file"
                      accept="image/*,.gif"
                      onChange={handleUploadMedia}
                      className="hidden"
                    />
                  </label>
                </div>
              </div>

              <div>
                <label className="block text-xs font-medium text-[#4C473E] dark:text-[#B5B0A5] mb-1">
                  Creative Notes
                </label>
                <textarea
                  rows={4}
                  maxLength={3000}
                  value={cNotes}
                  onChange={(e) => setCNotes(e.target.value)}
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
                  {cVisibility === 'public' ? 'Public Gallery' : 'Private Draft'}
                </button>
                <div className="flex gap-2">
                  <button
                    type="button"
                    onClick={() => setModalOpen(false)}
                    className="px-4 py-2 text-xs font-medium border border-[#DFD8CA] dark:border-[#2A3248] text-[#4C473E] dark:text-[#D6D1C7] rounded-lg cursor-pointer"
                  >
                    Cancel
                  </button>
                  <button
                    type="submit"
                    className="px-4 py-2 text-xs font-medium bg-[#1D4ED8] dark:bg-[#2563EB] text-white rounded-lg cursor-pointer"
                  >
                    Save Piece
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
