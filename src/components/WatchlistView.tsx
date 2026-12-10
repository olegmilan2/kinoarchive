import { Bookmark, Check, Star, Trash2 } from 'lucide-react';
import type { MediaItem } from '../types';
import { PosterImage } from './PosterImage';

interface WatchlistViewProps {
  items: MediaItem[];
  onSelect: (item: MediaItem) => void;
  onMarkWatched: (item: MediaItem) => void;
  onRemove: (uid: string) => void;
}

export function WatchlistView({
  items,
  onSelect,
  onMarkWatched,
  onRemove,
}: WatchlistViewProps) {
  if (items.length === 0) {
    return (
      <div className="rounded-3xl bg-[#13131B] border border-white/[0.07] px-6 py-16 text-center">
        <div className="w-14 h-14 rounded-2xl bg-white/[0.05] border border-white/[0.08] flex items-center justify-center mx-auto mb-4">
          <Bookmark className="w-7 h-7 text-zinc-500" />
        </div>
        <h3 className="text-base sm:text-lg font-semibold text-white">
          Список «Хочу посмотреть» пуст
        </h3>
        <p className="text-sm text-zinc-400 mt-1.5 max-w-md mx-auto">
          Найдите фильм или сериал через поиск и нажмите «+ Хочу посмотреть», чтобы не забыть посмотреть позже.
        </p>
      </div>
    );
  }

  return (
    <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3.5">
      {items.map((item) => {
        const showOriginal =
          item.originalTitle &&
          item.originalTitle.toLowerCase() !== item.title.toLowerCase();

        return (
          <div
            key={item.uid}
            className="group rounded-2xl bg-[#13131B] border border-white/[0.07] hover:border-white/[0.16] p-3 flex gap-3.5 shadow-lg shadow-black/40 transition-all"
          >
            <button
              type="button"
              onClick={() => onSelect(item)}
              className="shrink-0 rounded-xl overflow-hidden focus:outline-none cursor-pointer"
              aria-label={`Открыть ${item.title}`}
            >
              <PosterImage
                posterPath={item.posterPath}
                title={item.title}
                mediaType={item.mediaType}
                size="w185"
                className="w-20 h-30 sm:w-22 sm:h-33 rounded-xl ring-1 ring-white/10 transition-transform duration-300 group-hover:scale-105"
              />
            </button>

            <div className="min-w-0 flex-1 flex flex-col justify-between">
              <div>
                <div className="flex items-start justify-between gap-2">
                  <button
                    type="button"
                    onClick={() => onSelect(item)}
                    className="text-left min-w-0 cursor-pointer"
                  >
                    <h3 className="text-sm sm:text-base font-semibold text-white group-hover:text-rose-200 transition-colors line-clamp-2 leading-snug">
                      {item.title}
                    </h3>
                    {showOriginal && (
                      <p className="text-xs text-zinc-400 truncate mt-0.5">
                        {item.originalTitle}
                      </p>
                    )}
                  </button>

                  <button
                    type="button"
                    onClick={() => onRemove(item.uid)}
                    className="p-1.5 rounded-lg text-zinc-500 hover:text-rose-400 hover:bg-rose-500/10 transition shrink-0 cursor-pointer"
                    title="Удалить из списка"
                    aria-label={`Удалить ${item.title}`}
                  >
                    <Trash2 className="w-4 h-4" />
                  </button>
                </div>

                <div className="flex flex-wrap items-center gap-2 mt-1.5 text-xs text-zinc-400">
                  <span className="px-1.5 py-0.5 rounded bg-white/[0.06] text-zinc-300 text-[10px] font-medium uppercase">
                    {item.mediaType === 'tv' ? 'Сериал' : 'Фильм'}
                  </span>
                  {item.year && <span className="tabular-nums">{item.year}</span>}
                  {item.tmdbRating > 0 && (
                    <span className="inline-flex items-center gap-1 text-amber-400 font-medium tabular-nums">
                      <Star className="w-3 h-3 fill-amber-400" />
                      {item.tmdbRating.toFixed(1)}
                    </span>
                  )}
                </div>

                {item.note && (
                  <p className="text-xs text-zinc-400 mt-2 line-clamp-2 italic">
                    «{item.note}»
                  </p>
                )}
              </div>

              <button
                type="button"
                onClick={() => onMarkWatched(item)}
                className="mt-3 w-full inline-flex items-center justify-center gap-1.5 h-9 px-3 rounded-xl text-xs font-semibold bg-emerald-500/15 hover:bg-emerald-500/25 active:scale-[0.98] text-emerald-300 border border-emerald-500/30 transition cursor-pointer"
              >
                <Check className="w-3.5 h-3.5 stroke-[2.5]" />
                <span>Отметить как просмотрено</span>
              </button>
            </div>
          </div>
        );
      })}
    </div>
  );
}
