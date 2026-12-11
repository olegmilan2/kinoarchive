import { useMemo, useState } from 'react';
import { Search, Star, Heart, Calendar, MessageSquare, RotateCcw, Film, X } from 'lucide-react';
import type { MediaItem } from '../types';
import { formatRuDate } from '../lib/storage';
import { PosterImage } from './PosterImage';

interface ArchiveGridProps {
  items: MediaItem[];
  onSelect: (item: MediaItem) => void;
}

type SortKey = 'date_desc' | 'rating_desc' | 'title_asc';

export function ArchiveGrid({ items, onSelect }: ArchiveGridProps) {
  const [search, setSearch] = useState('');
  const [yearFilter, setYearFilter] = useState<string>('all');
  const [ratingFilter, setRatingFilter] = useState<string>('all');
  const [sortBy, setSortBy] = useState<SortKey>('date_desc');

  const availableYears = useMemo(() => {
    const years = new Set<string>();
    for (const item of items) {
      if (item.watchedAt && item.watchedAt.length >= 4) {
        years.add(item.watchedAt.slice(0, 4));
      }
    }
    return Array.from(years).sort((a, b) => b.localeCompare(a));
  }, [items]);

  const filteredItems = useMemo(() => {
    const q = search.trim().toLowerCase();

    const filtered = items.filter((item) => {
      if (q) {
        const matchesTitle = item.title.toLowerCase().includes(q);
        const matchesOrig = item.originalTitle.toLowerCase().includes(q);
        const matchesNote = item.note.toLowerCase().includes(q);
        if (!matchesTitle && !matchesOrig && !matchesNote) return false;
      }

      if (yearFilter !== 'all') {
        const watchYear = item.watchedAt?.slice(0, 4) ?? '';
        if (watchYear !== yearFilter) return false;
      }

      if (ratingFilter !== 'all') {
        if (ratingFilter === 'unrated') {
          if (item.rating !== null) return false;
        } else {
          if (item.rating !== Number(ratingFilter)) return false;
        }
      }

      return true;
    });

    return filtered.sort((a, b) => {
      if (sortBy === 'rating_desc') {
        const rA = a.rating ?? -1;
        const rB = b.rating ?? -1;
        if (rB !== rA) return rB - rA;
      } else if (sortBy === 'title_asc') {
        return a.title.localeCompare(b.title, 'ru');
      }
      // Default: most recently watched first, then updatedAt
      const dA = a.watchedAt ?? '';
      const dB = b.watchedAt ?? '';
      if (dB !== dA) return dB.localeCompare(dA);
      return b.updatedAt.localeCompare(a.updatedAt);
    });
  }, [items, search, yearFilter, ratingFilter, sortBy]);

  const hasActiveFilters = search.trim() !== '' || yearFilter !== 'all' || ratingFilter !== 'all';

  const resetFilters = () => {
    setSearch('');
    setYearFilter('all');
    setRatingFilter('all');
  };

  if (items.length === 0) {
    return (
      <div className="rounded-3xl bg-[#13131B] border border-white/[0.07] px-6 py-16 text-center">
        <div className="w-14 h-14 rounded-2xl bg-white/[0.05] border border-white/[0.08] flex items-center justify-center mx-auto mb-4">
          <Film className="w-7 h-7 text-zinc-500" />
        </div>
        <h3 className="text-base sm:text-lg font-semibold text-white">
          Архив просмотренного пока пуст
        </h3>
        <p className="text-sm text-zinc-400 mt-1.5 max-w-md mx-auto">
          Начните вводить название фильма или сериала в поиске сверху — и добавьте первый постер с оценкой в 2 клика.
        </p>
      </div>
    );
  }

  return (
    <div className="space-y-4">
      {/* Search + Filters Bar */}
      <div className="flex flex-col lg:flex-row gap-2.5">
        <div className="relative flex-1">
          <Search className="w-4 h-4 text-zinc-500 absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Поиск по архиву (название или заметка)…"
            className="w-full h-10 pl-10 pr-9 rounded-xl bg-[#14141C] border border-white/[0.08] text-sm text-white placeholder:text-zinc-500 focus:outline-none focus:border-rose-500/50 transition"
          />
          {search && (
            <button
              type="button"
              onClick={() => setSearch('')}
              className="absolute right-2.5 top-1/2 -translate-y-1/2 p-1 text-zinc-400 hover:text-white cursor-pointer"
              aria-label="Сбросить поиск по архиву"
            >
              <X className="w-3.5 h-3.5" />
            </button>
          )}
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <select
            value={yearFilter}
            onChange={(e) => setYearFilter(e.target.value)}
            aria-label="Фильтр по году просмотра"
            className="h-10 px-3 rounded-xl bg-[#14141C] border border-white/[0.08] text-xs sm:text-sm text-zinc-200 focus:outline-none focus:border-rose-500/50 cursor-pointer"
          >
            <option value="all">Год просмотра: Все</option>
            {availableYears.map((y) => (
              <option key={y} value={y}>
                {y} год
              </option>
            ))}
          </select>

          <select
            value={ratingFilter}
            onChange={(e) => setRatingFilter(e.target.value)}
            aria-label="Фильтр по оценке"
            className="h-10 px-3 rounded-xl bg-[#14141C] border border-white/[0.08] text-xs sm:text-sm text-zinc-200 focus:outline-none focus:border-rose-500/50 cursor-pointer"
          >
            <option value="all">Оценка: Любая</option>
            {[10, 9, 8, 7, 6, 5, 4, 3, 2, 1].map((r) => (
              <option key={r} value={String(r)}>
                ★ {r} из 10
              </option>
            ))}
            <option value="unrated">Без оценки</option>
          </select>

          <select
            value={sortBy}
            onChange={(e) => setSortBy(e.target.value as SortKey)}
            aria-label="Сортировка"
            className="h-10 px-3 rounded-xl bg-[#14141C] border border-white/[0.08] text-xs sm:text-sm text-zinc-200 focus:outline-none focus:border-rose-500/50 cursor-pointer"
          >
            <option value="date_desc">По дате просмотра</option>
            <option value="rating_desc">По оценке</option>
            <option value="title_asc">По названию</option>
          </select>

          {hasActiveFilters && (
            <button
              type="button"
              onClick={resetFilters}
              className="inline-flex items-center gap-1.5 h-10 px-3 rounded-xl bg-white/[0.06] hover:bg-white/[0.11] text-xs font-medium text-zinc-300 border border-white/[0.08] transition cursor-pointer"
            >
              <RotateCcw className="w-3.5 h-3.5" />
              <span>Сбросить</span>
            </button>
          )}
        </div>
      </div>

      {/* Results */}
      {filteredItems.length === 0 ? (
        <div className="rounded-2xl bg-[#13131B] border border-white/[0.07] px-6 py-12 text-center">
          <p className="text-sm text-zinc-400">
            Нет фильмов, подходящих под выбранные фильтры.
          </p>
          <button
            type="button"
            onClick={resetFilters}
            className="mt-3 text-xs font-semibold text-rose-400 hover:text-rose-300 cursor-pointer"
          >
            Сбросить фильтры
          </button>
        </div>
      ) : (
        <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5 xl:grid-cols-6 gap-3.5 sm:gap-4">
          {filteredItems.map((item) => (
            <button
              key={item.uid}
              type="button"
              onClick={() => onSelect(item)}
              className="group text-left rounded-2xl bg-[#13131B] border border-white/[0.07] hover:border-white/[0.2] overflow-hidden shadow-lg shadow-black/40 transition-all duration-200 hover:-translate-y-0.5 active:scale-[0.98] flex flex-col cursor-pointer"
            >
              <div className="relative aspect-[2/3] w-full overflow-hidden bg-zinc-900">
                <PosterImage
                  posterPath={item.posterPath}
                  title={item.title}
                  mediaType={item.mediaType}
                  size="w342"
                  className="w-full h-full transition-transform duration-300 group-hover:scale-105"
                />

                <div className="absolute inset-x-0 bottom-0 h-20 bg-gradient-to-t from-black/90 via-black/40 to-transparent pointer-events-none" />

                {/* Top badges */}
                <div className="absolute top-2 left-2 right-2 flex items-center justify-between gap-1 pointer-events-none">
                  {item.mediaType === 'tv' ? (
                    <span className="px-1.5 py-0.5 rounded-md bg-black/75 backdrop-blur-md text-[10px] font-semibold uppercase tracking-wide text-zinc-200 border border-white/10">
                      Сериал
                    </span>
                  ) : (
                    <span />
                  )}

                  {item.isFavorite && (
                  <div className="absolute top-2 left-2 z-10 flex h-6 w-6 items-center justify-center rounded-full bg-rose-500/90 text-white shadow-md">
                    <Heart className="h-3.5 w-3.5 fill-white" />
                  </div>
                )}
                {item.rating !== null && (
                    <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-lg bg-black/80 backdrop-blur-md text-xs font-bold text-amber-400 border border-amber-400/30 shadow-md tabular-nums">
                      <Star className="w-3 h-3 fill-amber-400" />
                      {item.rating}
                    </span>
                  )}
                </div>

                {/* Note indicator */}
                {item.note && (
                  <div
                    className="absolute bottom-2 right-2 p-1.5 rounded-lg bg-black/70 backdrop-blur-md text-zinc-300 border border-white/10"
                    title={item.note}
                  >
                    <MessageSquare className="w-3 h-3" />
                  </div>
                )}
              </div>

              <div className="p-2.5 sm:p-3 flex-1 flex flex-col justify-between gap-1.5">
                <div>
                  <h3 className="text-xs sm:text-sm font-semibold text-zinc-100 group-hover:text-white line-clamp-2 leading-snug">
                    {item.title}
                  </h3>
                  {item.year && (
                    <span className="text-[11px] text-zinc-500 tabular-nums">{item.year}</span>
                  )}
                </div>

                {item.watchedAt && (
                  <div className="flex items-center gap-1 text-[11px] text-zinc-400 pt-1 border-t border-white/[0.05] tabular-nums">
                    <Calendar className="w-3 h-3 text-zinc-500 shrink-0" />
                    <span className="truncate">{formatRuDate(item.watchedAt)}</span>
                  </div>
                )}
              </div>
            </button>
          ))}
        </div>
      )}
    </div>
  );
}
