import { useEffect, useRef, useState } from 'react';
import { Search, X, Loader2, Star, Check, Bookmark } from 'lucide-react';
import type { MediaItem } from '../types';
import { searchTmdbMulti, type NormalizedTmdbItem } from '../lib/tmdb';
import { PosterImage } from './PosterImage';

interface SearchBarProps {
  libraryMap: Map<string, MediaItem>;
  onSelectItem: (item: NormalizedTmdbItem) => void;
}

export function SearchBar({ libraryMap, onSelectItem }: SearchBarProps) {
  const [query, setQuery] = useState('');
  const [results, setResults] = useState<NormalizedTmdbItem[]>([]);
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [isOpen, setIsOpen] = useState(false);
  const [activeIndex, setActiveIndex] = useState(-1);

  const containerRef = useRef<HTMLDivElement>(null);
  const inputRef = useRef<HTMLInputElement>(null);

  // Close dropdown on outside click
  useEffect(() => {
    const handleClickOutside = (e: MouseEvent) => {
      if (containerRef.current && !containerRef.current.contains(e.target as Node)) {
        setIsOpen(false);
      }
    };
    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, []);

  // Global "/" shortcut to focus search
  useEffect(() => {
    const handleKey = (e: KeyboardEvent) => {
      if (
        e.key === '/' &&
        document.activeElement?.tagName !== 'INPUT' &&
        document.activeElement?.tagName !== 'TEXTAREA' &&
        document.activeElement?.tagName !== 'SELECT'
      ) {
        e.preventDefault();
        inputRef.current?.focus();
      }
    };
    document.addEventListener('keydown', handleKey);
    return () => document.removeEventListener('keydown', handleKey);
  }, []);

  // 300ms debounced TMDB /search/multi
  useEffect(() => {
    const trimmed = query.trim();
    if (!trimmed) {
      setResults([]);
      setIsLoading(false);
      setError(null);
      setIsOpen(false);
      setActiveIndex(-1);
      return;
    }

    const controller = new AbortController();
    setIsLoading(true);
    setError(null);

    const timer = window.setTimeout(async () => {
      try {
        const items = await searchTmdbMulti(trimmed, controller.signal);
        setResults(items);
        setIsOpen(true);
        setActiveIndex(-1);
      } catch (err) {
        if ((err as Error).name === 'AbortError') return;
        setError('Не удалось выполнить поиск в TMDB. Проверьте соединение.');
        setResults([]);
        setIsOpen(true);
      } finally {
        if (!controller.signal.aborted) {
          setIsLoading(false);
        }
      }
    }, 300);

    return () => {
      window.clearTimeout(timer);
      controller.abort();
    };
  }, [query]);

  const handleChoose = (item: NormalizedTmdbItem) => {
    setIsOpen(false);
    setActiveIndex(-1);
    onSelectItem(item);
  };

  const handleKeyDown = (e: React.KeyboardEvent<HTMLInputElement>) => {
    if (!isOpen || results.length === 0) {
      if (e.key === 'Escape') {
        setIsOpen(false);
        inputRef.current?.blur();
      }
      return;
    }

    if (e.key === 'ArrowDown') {
      e.preventDefault();
      setActiveIndex((prev) => (prev + 1) % results.length);
    } else if (e.key === 'ArrowUp') {
      e.preventDefault();
      setActiveIndex((prev) => (prev <= 0 ? results.length - 1 : prev - 1));
    } else if (e.key === 'Enter' && activeIndex >= 0) {
      e.preventDefault();
      handleChoose(results[activeIndex]);
    } else if (e.key === 'Escape') {
      setIsOpen(false);
    }
  };

  const clearSearch = () => {
    setQuery('');
    setResults([]);
    setIsOpen(false);
    setError(null);
    inputRef.current?.focus();
  };

  return (
    <div ref={containerRef} className="relative w-full">
      <div className="relative group">
        <div className="pointer-events-none absolute inset-y-0 left-0 flex items-center pl-4">
          {isLoading ? (
            <Loader2 className="w-5 h-5 text-rose-500 animate-spin" />
          ) : (
            <Search className="w-5 h-5 text-zinc-400 group-focus-within:text-rose-400 transition-colors" />
          )}
        </div>

        <input
          ref={inputRef}
          type="text"
          value={query}
          onChange={(e) => setQuery(e.target.value)}
          onFocus={() => {
            if (query.trim() && (results.length > 0 || error)) {
              setIsOpen(true);
            }
          }}
          onKeyDown={handleKeyDown}
          placeholder="Найти фильм или сериал… например, «властелин колец 2»"
          aria-label="Поиск фильмов и сериалов"
          autoComplete="off"
          spellCheck={false}
          className="w-full h-13 sm:h-14 pl-12 pr-14 rounded-2xl bg-[#14141D] text-base text-white placeholder:text-zinc-500 border border-white/[0.09] focus:border-rose-500/60 focus:ring-4 focus:ring-rose-500/15 focus:outline-none shadow-lg shadow-black/40 transition-all"
        />

        <div className="absolute inset-y-0 right-0 flex items-center pr-3 gap-1.5">
          {query ? (
            <button
              type="button"
              onClick={clearSearch}
              className="p-2 rounded-xl text-zinc-400 hover:text-white hover:bg-white/10 transition cursor-pointer"
              aria-label="Очистить поиск"
            >
              <X className="w-4 h-4" />
            </button>
          ) : (
            <kbd className="hidden sm:inline-flex items-center justify-center h-6 px-2 text-[11px] font-mono text-zinc-500 bg-white/[0.04] border border-white/[0.08] rounded-md select-none">
              /
            </kbd>
          )}
        </div>
      </div>

      {isOpen && (
        <div className="absolute left-0 right-0 top-full mt-2 z-50 rounded-2xl bg-[#15151F]/98 backdrop-blur-2xl border border-white/[0.11] shadow-[0_24px_64px_rgba(0,0,0,0.85)] overflow-hidden animate-dropdown-in">
          {error ? (
            <div className="px-4 py-5 text-center text-sm text-rose-300">{error}</div>
          ) : results.length === 0 && !isLoading ? (
            <div className="px-4 py-6 text-center text-sm text-zinc-400">
              По запросу «{query.trim()}» ничего не найдено
            </div>
          ) : (
            <ul className="max-h-[65vh] sm:max-h-[440px] overflow-y-auto divide-y divide-white/[0.06]">
              {results.map((item, idx) => {
                const existing = libraryMap.get(item.uid);
                const isWatched = existing?.status === 'watched';
                const isWatchlist = existing?.status === 'watchlist';
                const showOriginal =
                  item.originalTitle &&
                  item.originalTitle.toLowerCase() !== item.title.toLowerCase();

                return (
                  <li key={item.uid}>
                    <button
                      type="button"
                      onClick={() => handleChoose(item)}
                      onMouseEnter={() => setActiveIndex(idx)}
                      className={`w-full flex items-center gap-3.5 px-3.5 py-2.5 text-left transition-colors cursor-pointer ${
                        activeIndex === idx ? 'bg-white/[0.08]' : 'hover:bg-white/[0.05]'
                      }`}
                    >
                      <PosterImage
                        posterPath={item.posterPath}
                        title={item.title}
                        mediaType={item.mediaType}
                        size="w185"
                        className="w-11 h-16 rounded-lg shrink-0 shadow-md ring-1 ring-white/10"
                      />

                      <div className="min-w-0 flex-1">
                        <div className="flex items-start justify-between gap-2">
                          <div className="min-w-0">
                            <p className="text-sm sm:text-[15px] font-semibold text-white truncate">
                              {item.title}
                            </p>
                            {showOriginal && (
                              <p className="text-xs text-zinc-400 truncate mt-0.5">
                                {item.originalTitle}
                              </p>
                            )}
                          </div>

                          {isWatched && (
                            <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-[11px] font-semibold bg-emerald-500/15 text-emerald-300 border border-emerald-500/35 shrink-0 shadow-sm">
                              <Check className="w-3 h-3 stroke-[2.5]" />
                              <span>
                                Уже просмотрено • ★ {existing.rating ?? '—'}
                              </span>
                            </span>
                          )}

                          {isWatchlist && (
                            <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-[11px] font-medium bg-rose-500/15 text-rose-300 border border-rose-500/30 shrink-0">
                              <Bookmark className="w-3 h-3" />
                              <span>Хочу посмотреть</span>
                            </span>
                          )}
                        </div>

                        <div className="flex flex-wrap items-center gap-x-2.5 gap-y-1 mt-1.5 text-xs text-zinc-400">
                          <span className="px-1.5 py-0.5 rounded bg-white/[0.06] text-zinc-300 text-[10px] font-medium uppercase tracking-wide">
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
                      </div>
                    </button>
                  </li>
                );
              })}
            </ul>
          )}
        </div>
      )}
    </div>
  );
}
