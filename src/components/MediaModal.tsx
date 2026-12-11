import { useEffect, useState } from 'react';
import { X, Heart, Star, Check, BookmarkPlus, Trash2, Calendar, BookmarkCheck } from 'lucide-react';
import type { MediaItem } from '../types';
import { fetchSimilarMedia, type NormalizedTmdbItem } from '../lib/tmdb';
import { getTodayIsoDate } from '../lib/storage';
import { PosterImage } from './PosterImage';

interface MediaModalProps {
  item: NormalizedTmdbItem | MediaItem | null;
  existing: MediaItem | undefined;
  onClose: () => void;
  onSaveWatched: (payload: {
    item: NormalizedTmdbItem | MediaItem;
    rating: number | null;
    note: string;
    isFavorite?: boolean;
    watchedAt: string;
  }) => void;
  onSaveWatchlist: (payload: {
    item: NormalizedTmdbItem | MediaItem;
    note: string;
    isFavorite?: boolean;
  }) => void;
  onRemove: (uid: string) => void;
  onToggleFavorite?: (item: NormalizedTmdbItem | MediaItem) => void;
}

const RATING_LABELS: Record<number, string> = {
  1: 'Ужасно',
  2: 'Очень плохо',
  3: 'Плохо',
  4: 'Слабо',
  5: 'Средне',
  6: 'Неплохо',
  7: 'Хорошо',
  8: 'Отлично',
  9: 'Великолепно',
  10: 'Шедевр',
};

export function MediaModal({
  item,
  existing,
  onClose,
  onSaveWatched,
  onSaveWatchlist,
  onRemove,
  onToggleFavorite,
}: MediaModalProps) {
  const [rating, setRating] = useState<number | null>(existing?.rating ?? 8);
  const [hoveredStar, setHoveredStar] = useState<number | null>(null);
  const [activeItem, setActiveItem] = useState<NormalizedTmdbItem | MediaItem | null>(item);
  const [similar, setSimilar] = useState<NormalizedTmdbItem[]>([]);
  const [loadingSimilar, setLoadingSimilar] = useState(false);
  const [note, setNote] = useState(existing?.note ?? '');
  const [isFavorite, setIsFavorite] = useState(Boolean(existing?.isFavorite));
  const [watchedAt, setWatchedAt] = useState(existing?.watchedAt ?? getTodayIsoDate());

  useEffect(() => {
    if (!item) return;
    setRating(existing?.rating ?? null);
    setActiveItem(item);
    if (!item) setSimilar([]);
    setNote(existing?.note ?? '');
    setIsFavorite(Boolean(existing?.isFavorite));
    setWatchedAt(existing?.watchedAt ?? getTodayIsoDate());
    setHoveredStar(null);
  }, [item, existing]);

  useEffect(() => {
    if (!item) return;
    const handleEsc = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    document.addEventListener('keydown', handleEsc);
    const originalOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    return () => {
      document.removeEventListener('keydown', handleEsc);
      document.body.style.overflow = originalOverflow;
    };
  }, [item, onClose]);

  
  useEffect(() => {
    const target = activeItem || item;
    if (!target) {
      setSimilar([]);
      return;
    }
    const ctrl = new AbortController();
    setLoadingSimilar(true);
    fetchSimilarMedia(target.tmdbId, target.mediaType, ctrl.signal)
      .then((list) => setSimilar(list))
      .catch(() => {})
      .finally(() => setLoadingSimilar(false));
    return () => ctrl.abort();
  }, [activeItem?.uid, item?.uid]);

  if (!item) return null;
  const current = activeItem || item;

  const displayStar = hoveredStar ?? rating ?? 0;
  const showOriginal =
    current.originalTitle && current.originalTitle.toLowerCase() !== current.title.toLowerCase();

  return (
    <div
      className="fixed inset-0 z-50 flex items-end sm:items-center justify-center bg-black/75 backdrop-blur-sm sm:p-4"
      onClick={onClose}
      role="dialog"
      aria-modal="true"
      aria-labelledby="modal-title"
    >
      <div
        className="w-full sm:max-w-lg rounded-t-3xl sm:rounded-3xl bg-[#14141D] border border-white/[0.1] shadow-[0_32px_80px_rgba(0,0,0,0.9)] overflow-hidden animate-modal-in max-h-[82dvh] flex flex-col"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Top bar with poster + metadata */}
        <div className="relative p-4 sm:p-6 pb-4 flex gap-4 border-b border-white/[0.07]">
          <PosterImage
            posterPath={current.posterPath}
            title={current.title}
            mediaType={current.mediaType}
            size="w342"
            className="w-22 h-33 sm:w-26 sm:h-39 rounded-xl shrink-0 shadow-xl ring-1 ring-white/10"
          />

          <div className="min-w-0 flex-1 pr-20">
            <div className="flex flex-wrap items-center gap-1.5 mb-1.5">
              <span className="px-2 py-0.5 rounded-md bg-white/[0.08] text-zinc-200 text-[10px] font-semibold uppercase tracking-wider">
                {current.mediaType === 'tv' ? 'Сериал' : 'Фильм'}
              </span>
              {current.year && (
                <span className="text-xs text-zinc-400 font-medium tabular-nums">
                  {current.year}
                </span>
              )}
              {current.tmdbRating > 0 && (
                <span className="inline-flex items-center gap-1 text-xs font-semibold text-amber-400 bg-amber-500/10 border border-amber-500/20 px-2 py-0.5 rounded-md tabular-nums">
                  TMDB ★ {current.tmdbRating.toFixed(1)}
                </span>
              )}
            </div>

            <h2
              id="modal-title"
              className="text-lg sm:text-xl font-bold text-white leading-snug"
            >
              {current.title}
            </h2>
            {showOriginal && (
              <p className="text-xs sm:text-sm text-zinc-400 mt-0.5 truncate">
                {current.originalTitle}
              </p>
            )}

            {current.overview && (
              <p className="text-xs text-zinc-400/90 mt-2.5 line-clamp-3 leading-relaxed">
                {current.overview}
              </p>
            )}
          </div>

          <div className="absolute top-3.5 right-3.5 flex items-center gap-1.5 z-20">
            <button
              type="button"
              onClick={() => { setIsFavorite((prev) => !prev); if (onToggleFavorite) onToggleFavorite(current); }}
              title={isFavorite ? "Убрать из избранного" : "В избранное (100% рекомендую)"}
              aria-label="Избранное"
              className={`p-2 rounded-full transition cursor-pointer ${
                isFavorite
                  ? "bg-rose-500/20 text-rose-400 ring-1 ring-rose-500/40"
                  : "bg-white/[0.06] hover:bg-white/[0.12] text-zinc-400 hover:text-white"
              }`}
            >
              <Heart className={`w-4 h-4 ${isFavorite ? "fill-rose-400 text-rose-400" : ""}`} />
            </button>
            <button
              type="button"
              onClick={onClose}
            className="p-2 rounded-full bg-white/[0.06] hover:bg-white/[0.12] text-zinc-400 hover:text-white transition cursor-pointer"
            aria-label="Закрыть окно"
          >
            <X className="w-4 h-4" />
            </button>
          </div>
        </div>

        {/* Scrollable body: 1-10 stars, note, watch date */}
        <div className="p-4 sm:p-6 space-y-4 overflow-y-auto">
          <div>
            <div className="flex items-center justify-between mb-2">
              <span className="text-xs font-semibold uppercase tracking-wider text-zinc-400">
                Ваша оценка (1–10)
              </span>
              <span className="text-xs font-semibold text-amber-400 tabular-nums">
                {displayStar > 0
                  ? `${displayStar} / 10 — ${RATING_LABELS[displayStar]}`
                  : 'Нажмите на звезду'}
              </span>
            </div>

            <div
              className="grid grid-cols-10 gap-1 sm:gap-1.5 bg-[#0E0E14] p-2 rounded-2xl border border-white/[0.07]"
              onMouseLeave={() => setHoveredStar(null)}
            >
              {Array.from({ length: 10 }, (_, i) => i + 1).map((value) => {
                const active = value <= displayStar;
                return (
                  <button
                    key={value}
                    type="button"
                    onMouseEnter={() => setHoveredStar(value)}
                    onClick={() => setRating(rating === value ? null : value)}
                    className={`flex flex-col items-center justify-center py-2 rounded-xl transition-all cursor-pointer active:scale-90 ${
                      active
                        ? 'bg-amber-500/15 text-amber-400'
                        : 'text-zinc-600 hover:text-zinc-300 hover:bg-white/[0.04]'
                    }`}
                    aria-label={`Оценка ${value} из 10`}
                  >
                    <Star
                      className={`w-4 h-4 sm:w-5 sm:h-5 transition-transform ${
                        active ? 'fill-amber-400 text-amber-400 scale-105' : ''
                      }`}
                    />
                    <span className="text-[10px] font-semibold mt-1 tabular-nums">{value}</span>
                  </button>
                );
              })}
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
            <div className="sm:col-span-2">
              <label
                htmlFor="media-note"
                className="block text-xs font-semibold uppercase tracking-wider text-zinc-400 mb-1.5"
              >
                Короткая заметка
              </label>
              <textarea
                id="media-note"
                rows={2}
                value={note}
                onChange={(e) => setNote(e.target.value)}
                placeholder="Впечатления, любимая сцена или рекомендация…"
                className="w-full rounded-xl bg-[#0E0E14] border border-white/[0.08] px-3 py-2 text-sm text-white placeholder:text-zinc-600 focus:outline-none focus:border-rose-500/50 resize-none"
              />
            </div>

            <div>
              <label
                htmlFor="media-date"
                className="flex items-center gap-1 text-xs font-semibold uppercase tracking-wider text-zinc-400 mb-1.5"
              >
                <Calendar className="w-3.5 h-3.5" />
                Дата
              </label>
              <input
                id="media-date"
                type="date"
                value={watchedAt}
                max={getTodayIsoDate()}
                onChange={(e) => setWatchedAt(e.target.value || getTodayIsoDate())}
                className="w-full h-[62px] rounded-xl bg-[#0E0E14] border border-white/[0.08] px-3 text-sm text-white focus:outline-none focus:border-rose-500/50 tabular-nums"
              />
            </div>
          </div>
        </div>

        {/* Similar movies / shows */}
          {(loadingSimilar || similar.length > 0) && (
            <div className="space-y-2 pt-1">
              <div className="flex items-center justify-between">
                <span className="text-xs font-semibold uppercase tracking-wider text-zinc-400">
                  Похожие {current.mediaType === 'tv' ? 'сериалы' : 'фильмы'}
                </span>
                {loadingSimilar && <span className="text-[11px] text-zinc-500">Загрузка...</span>}
              </div>
              <div className="flex gap-2.5 overflow-x-auto pb-1">
                {similar.map((sim: NormalizedTmdbItem) => (
                  <button
                    type="button"
                    key={sim.uid}
                    onClick={() => {
                      setActiveItem(sim);
                      setRating(null);
                      setNote('');
                    }}
                    className="w-24 shrink-0 rounded-xl border border-white/[0.08] bg-white/[0.03] p-1.5 text-left transition hover:border-white/25 hover:bg-white/[0.07]"
                  >
                    <div className="aspect-[2/3] w-full overflow-hidden rounded-lg bg-zinc-900">
                      <PosterImage
                        posterPath={sim.posterPath}
                        title={sim.title}
                        mediaType={sim.mediaType}
                        size="w185"
                        className="h-full w-full object-cover"
                      />
                    </div>
                    <p className="mt-1.5 line-clamp-2 text-[11px] font-medium leading-tight text-zinc-200">
                      {sim.title}
                    </p>
                    <div className="mt-0.5 flex items-center justify-between text-[10px] text-zinc-400">
                      <span>{sim.year || '—'}</span>
                      {sim.tmdbRating > 0 && <span className="text-amber-400">★ {sim.tmdbRating.toFixed(1)}</span>}
                    </div>
                  </button>
                ))}
              </div>
            </div>
          )}

          {/* Action buttons */}
        <div className="p-4 sm:p-6 pt-3 border-t border-white/[0.07] bg-[#111118] safe-bottom space-y-2.5">
          <div className="flex flex-col sm:flex-row gap-2.5">
            <button
              type="button"
              onClick={() =>
                onSaveWatched({
                  item: current,
                  rating,
                  note: note.trim(),
      isFavorite,
                  watchedAt: watchedAt || getTodayIsoDate(),
                })
              }
              className="flex-1 inline-flex items-center justify-center gap-2 h-12 px-5 rounded-2xl text-sm sm:text-base font-semibold bg-gradient-to-r from-[#00C853] to-[#00A844] hover:brightness-110 active:scale-[0.98] text-white shadow-lg shadow-emerald-950/60 transition cursor-pointer"
            >
              <Check className="w-5 h-5 stroke-[2.5]" />
              <span>
                {existing?.status === 'watched' ? 'Сохранить изменения' : 'Просмотрено'}
              </span>
            </button>

            <button
              type="button"
              onClick={() =>
                onSaveWatchlist({
                  item: current,
                  note: note.trim(),
      isFavorite,
                })
              }
              className={`sm:w-auto inline-flex items-center justify-center gap-2 h-12 px-4 rounded-2xl text-sm font-semibold border transition active:scale-[0.98] cursor-pointer ${
                existing?.status === 'watchlist'
                  ? 'bg-rose-500/15 border-rose-500/40 text-rose-200 hover:bg-rose-500/25'
                  : 'bg-white/[0.06] hover:bg-white/[0.11] border-white/[0.1] text-zinc-100'
              }`}
            >
              {existing?.status === 'watchlist' ? (
                <>
                  <BookmarkCheck className="w-4 h-4 text-rose-400" />
                  <span>Обновить в списке</span>
                </>
              ) : (
                <>
                  <BookmarkPlus className="w-4 h-4 text-rose-400" />
                  <span>Хочу посмотреть</span>
                </>
              )}
            </button>
          </div>

          {existing && (
            <button
              type="button"
              onClick={() => onRemove(existing.uid)}
              className="w-full inline-flex items-center justify-center gap-1.5 py-2 rounded-xl text-xs font-medium text-zinc-400 hover:text-rose-400 hover:bg-rose-500/10 transition cursor-pointer"
            >
              <Trash2 className="w-3.5 h-3.5" />
              <span>Удалить из библиотеки</span>
            </button>
          )}
        </div>
      </div>
    </div>
  );
}
