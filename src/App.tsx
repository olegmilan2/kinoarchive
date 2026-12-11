import { fetchMediaRuntime } from "./lib/tmdb";
import { subscribeOnlineCount } from './lib/presence';
import { useCallback, useEffect, useMemo, useState } from 'react';
import { Check, Bookmark, Heart } from 'lucide-react';
import type { MediaItem } from './types';
import type { NormalizedTmdbItem } from './lib/tmdb';
import {
  exportLibraryJson,
  getTodayIsoDate,
  loadLibrary,
  parseImportedJson,
  saveLibrary,
} from './lib/storage';
import { Header } from './components/Header';
import { StatsBar } from './components/StatsBar';
import { SearchBar } from './components/SearchBar';
import { MediaModal } from './components/MediaModal';
import { ArchiveGrid } from './components/ArchiveGrid';
import { WatchlistView } from './components/WatchlistView';
import { Toast, type ToastData } from './components/Toast';

type ActiveTab = 'watched' | 'watchlist' | 'favorites';

export function App() {
  const [items, setItems] = useState<MediaItem[]>(() => loadLibrary());
  const [onlineCount, setOnlineCount] = useState<number>(1);
  const [activeTab, setActiveTab] = useState<ActiveTab>('watched');
  const [selectedItem, setSelectedItem] = useState<NormalizedTmdbItem | MediaItem | null>(null);
  const [toast, setToast] = useState<ToastData | null>(null);

  
  useEffect(() => {
    return subscribeOnlineCount(setOnlineCount);
  }, []);

  useEffect(() => {
    saveLibrary(items);
  }, [items]);

  const showToast = useCallback(
    (
      message: string,
      type: 'success' | 'error' = 'success',
      actionLabel?: string,
      onAction?: () => void
    ) => {
      setToast({
        id: Date.now(),
        message,
        type,
        actionLabel,
        onAction,
      });
    },
    []
  );

  useEffect(() => {
    if (!toast) return;
    const timer = window.setTimeout(() => setToast(null), 4500);
    return () => window.clearTimeout(timer);
  }, [toast]);

  const libraryMap = useMemo(() => {
    const map = new Map<string, MediaItem>();
    for (const item of items) {
      map.set(item.uid, item);
    }
    return map;
  }, [items]);

  const favoriteItems = useMemo(() => items.filter((item) => Boolean(item.isFavorite)), [items]);
  const watchedItems = useMemo(
    () => items.filter((item) => item.status === 'watched'),
    [items]
  );

  const watchlistItems = useMemo(
    () =>
      items
        .filter((item) => item.status === 'watchlist')
        .sort((a, b) => b.updatedAt.localeCompare(a.updatedAt)),
    [items]
  );

  
  const totalWatchedMinutes = useMemo(() => {
    return watchedItems.reduce((acc, item) => acc + (item.runtimeMinutes ?? 0), 0);
  }, [watchedItems]);

  useEffect(() => {
    const missing = watchedItems.filter((it) => typeof it.runtimeMinutes !== "number");
    if (missing.length === 0) return;
    let cancelled = false;
    (async () => {
      for (const target of missing) {
        const mins = await fetchMediaRuntime(target.tmdbId, target.mediaType);
        if (cancelled) return;
        setItems((prev) => prev.map((it) => (it.uid === target.uid ? { ...it, runtimeMinutes: mins } : it)));
      }
    })();
    return () => { cancelled = true; };
  }, [watchedItems]);

  const averageRating = useMemo(() => {
    const rated = watchedItems.filter((item) => item.rating !== null);
    if (rated.length === 0) return null;
    const sum = rated.reduce((acc, item) => acc + (item.rating ?? 0), 0);
    return sum / rated.length;
  }, [watchedItems]);

  const upsertItem = useCallback((nextItem: MediaItem) => {
    setItems((prev) => {
      const exists = prev.some((i) => i.uid === nextItem.uid);
      if (exists) {
        return prev.map((i) => (i.uid === nextItem.uid ? nextItem : i));
      }
      return [nextItem, ...prev];
    });
  }, []);

  const handleSaveWatched = useCallback(
    ({
      item,
      rating,
      note,
      watchedAt,
    }: {
      item: NormalizedTmdbItem | MediaItem;
      rating: number | null;
      note: string;
      isFavorite?: boolean;
      watchedAt: string;
    }) => {
      const now = new Date().toISOString();
      const existing = libraryMap.get(item.uid);
      const saved: MediaItem = {
        uid: item.uid,
        tmdbId: item.tmdbId,
        mediaType: item.mediaType,
        title: item.title,
        originalTitle: item.originalTitle,
        year: item.year,
        posterPath: item.posterPath,
        tmdbRating: item.tmdbRating,
        overview: item.overview,
        status: 'watched',
        rating,
        note,
        watchedAt,
        addedAt: existing?.addedAt ?? now,
        updatedAt: now,
      };
      upsertItem(saved);
      setSelectedItem(null);
      showToast(
        rating !== null
          ? `«${item.title}» в архиве • ★ ${rating}`
          : `«${item.title}» добавлен в архив`
      );
    },
    [libraryMap, upsertItem, showToast]
  );

  const handleSaveWatchlist = useCallback(
    ({ item, note }: { item: NormalizedTmdbItem | MediaItem; note: string }) => {
      const now = new Date().toISOString();
      const existing = libraryMap.get(item.uid);
      const saved: MediaItem = {
        uid: item.uid,
        tmdbId: item.tmdbId,
        mediaType: item.mediaType,
        title: item.title,
        originalTitle: item.originalTitle,
        year: item.year,
        posterPath: item.posterPath,
        tmdbRating: item.tmdbRating,
        overview: item.overview,
        status: 'watchlist',
        rating: null,
        note,
        watchedAt: null,
        addedAt: existing?.addedAt ?? now,
        updatedAt: now,
      };
      upsertItem(saved);
      setSelectedItem(null);
      showToast(`«${item.title}» в списке «Хочу»`);
    },
    [libraryMap, upsertItem, showToast]
  );

  const handleMarkWatchedOneClick = useCallback(
    (item: MediaItem) => {
      const now = new Date().toISOString();
      const updated: MediaItem = {
        ...item,
        status: 'watched',
        watchedAt: getTodayIsoDate(),
        updatedAt: now,
      };
      upsertItem(updated);
      showToast(
        `«${item.title}» отмечен как просмотренный`,
        'success',
        'Оценить ★',
        () => setSelectedItem(updated)
      );
    },
    [upsertItem, showToast]
  );

  const handleToggleFavorite = useCallback((targetItem: NormalizedTmdbItem | MediaItem) => {
    setItems((prev) => {
      const exists = prev.find((it) => it.uid === targetItem.uid);
      const now = new Date().toISOString();
      if (exists) {
        const nextFav = !exists.isFavorite;
        showToast(nextFav ? `«${exists.title}» добавлен в Избранное ❤️` : `Убрано из Избранного`);
        return prev.map((it) => it.uid === targetItem.uid ? { ...it, isFavorite: nextFav, updatedAt: now } : it);
      } else {
        showToast(`«${targetItem.title}» добавлен в Избранное ❤️`);
        const newItem: MediaItem = {
          uid: targetItem.uid,
          tmdbId: targetItem.tmdbId,
          mediaType: targetItem.mediaType,
          title: targetItem.title,
          originalTitle: targetItem.originalTitle,
          year: targetItem.year,
          posterPath: targetItem.posterPath,
          tmdbRating: targetItem.tmdbRating,
          overview: targetItem.overview,
          status: "watched",
          rating: 10,
          note: "",
          watchedAt: getTodayIsoDate(),
          addedAt: now,
          updatedAt: now,
          isFavorite: true,
        };
        return [newItem, ...prev];
      }
    });
  }, [showToast]);

  const handleRemove = useCallback(
    (uid: string) => {
      const target = libraryMap.get(uid);
      setItems((prev) => prev.filter((item) => item.uid !== uid));
      setSelectedItem((current) => (current?.uid === uid ? null : current));
      if (target) {
        showToast(`«${target.title}» удалён из библиотеки`);
      }
    },
    [libraryMap, showToast]
  );

  const handleExport = useCallback(() => {
    exportLibraryJson(watchedItems);
    showToast(`Экспортировано записей: ${items.length}`);
  }, [items, showToast]);

  const handleImportFile = useCallback(
    async (file: File) => {
      try {
        const text = await file.text();
        const imported = parseImportedJson(text);
        if (imported.length === 0) {
          showToast('Файл пустой или не содержит фильмов', 'error');
          return;
        }

        setItems((prev) => {
          const merged = new Map<string, MediaItem>();
          for (const item of prev) {
            merged.set(item.uid, item);
          }
          for (const item of imported) {
            merged.set(item.uid, item);
          }
          return Array.from(merged.values());
        });

        showToast(`Импортировано записей: ${imported.length}`);
      } catch (err) {
        showToast(
          err instanceof Error ? err.message : 'Ошибка чтения JSON-файла',
          'error'
        );
      }
    },
    [showToast]
  );

  return (
    <div className="min-h-screen bg-[#0B0B0F] text-zinc-100 relative overflow-x-hidden">
      {/* Subtle cinema ambient backdrop */}
      <div
        aria-hidden="true"
        className="pointer-events-none fixed inset-x-0 top-0 h-[420px] bg-[radial-gradient(ellipse_at_top,_rgba(229,9,20,0.13),_transparent_70%)]"
      />

      <Header
        onExport={handleExport}
        onImportFile={handleImportFile}
        hasItems={watchedItems.length > 0}
        onlineCount={onlineCount}
      />

      <main className="relative z-10 max-w-7xl mx-auto px-4 sm:px-6 py-5 sm:py-7 space-y-5 sm:space-y-6 pb-20">
        {/* Compact Top Stats */}
        <StatsBar
          watchedCount={watchedItems.length}
          watchlistCount={watchlistItems.length}
          averageRating={averageRating}
          totalMinutes={totalWatchedMinutes}
        />

        {/* Instant Live Autocomplete Search */}
        <section aria-label="Поиск фильмов и сериалов">
          <SearchBar libraryMap={libraryMap} onSelectItem={setSelectedItem} />
        </section>

        {/* Navigation Tabs */}
        <div className="flex items-center gap-2 border-b border-white/[0.08] pb-3">
          <button
            type="button"
            onClick={() => setActiveTab('watched')}
            className={`inline-flex items-center gap-2 justify-center px-2 py-2.5 sm:px-4 rounded-xl text-xs sm:text-sm font-semibold transition cursor-pointer ${
              activeTab === 'watched'
                ? 'bg-white text-zinc-950 shadow-lg shadow-white/10'
                : 'bg-white/[0.05] text-zinc-300 hover:bg-white/[0.09] hover:text-white'
            }`}
          >
            <Check className="w-4 h-4 stroke-[2.5]" />
            <span>Просмотрено</span>
            <span
              className={`px-1.5 py-0.5 rounded-md text-xs tabular-nums ${
                activeTab === 'watched'
                  ? 'bg-zinc-950/10 text-zinc-800'
                  : 'bg-white/10 text-zinc-300'
              }`}
            >
              {watchedItems.length}
            </span>
          </button>

          <button
            type="button"
            onClick={() => setActiveTab('watchlist')}
            className={`inline-flex items-center gap-2 justify-center px-2 py-2.5 sm:px-4 rounded-xl text-xs sm:text-sm font-semibold transition cursor-pointer ${
              activeTab === 'watchlist'
                ? 'bg-white text-zinc-950 shadow-lg shadow-white/10'
                : 'bg-white/[0.05] text-zinc-300 hover:bg-white/[0.09] hover:text-white'
            }`}
          >
            <Bookmark className="w-4 h-4" />
            <span>Хочу</span>
            <span
              className={`px-1.5 py-0.5 rounded-md text-xs tabular-nums ${
                activeTab === 'watchlist'
                  ? 'bg-zinc-950/10 text-zinc-800'
                  : 'bg-white/10 text-zinc-300'
              }`}
            >
              {watchlistItems.length}
            </span>
          </button>
          <button
            type="button"
            onClick={() => setActiveTab('favorites')}
            className={`inline-flex items-center gap-2 justify-center px-2 py-2.5 sm:px-4 rounded-xl text-xs sm:text-sm font-semibold transition cursor-pointer ${
              activeTab === 'favorites'
                ? 'bg-rose-500/20 text-rose-300 ring-1 ring-rose-500/40 shadow-lg'
                : 'bg-white/[0.03] text-zinc-400 hover:text-white hover:bg-white/[0.06]'
            }`}
          >
            <Heart className="w-4 h-4 fill-rose-400 text-rose-400" />
            <span>Избранное</span>
            <span className="px-1.5 py-0.5 rounded-md text-xs tabular-nums bg-white/[0.08]">
              {favoriteItems.length}
            </span>
          </button>
        </div>

                  

        {/* Active Tab Content */}
        {activeTab === 'favorites' ? (
          <ArchiveGrid items={favoriteItems} onSelect={setSelectedItem} />
        ) : activeTab === 'watched' ? (
          <ArchiveGrid items={watchedItems} onSelect={setSelectedItem} />
        ) : (
          <WatchlistView
            items={watchlistItems}
            onSelect={setSelectedItem}
            onMarkWatched={handleMarkWatchedOneClick}
            onRemove={handleRemove}
          />
        )}
      </main>

      <MediaModal
        savedItems={items}
        item={selectedItem}
        existing={selectedItem ? libraryMap.get(selectedItem.uid) : undefined}
        onClose={() => setSelectedItem(null)}
        onSaveWatched={handleSaveWatched}
        onSaveWatchlist={handleSaveWatchlist}
        onToggleFavorite={handleToggleFavorite}
        onRemove={handleRemove}
      />

      <Toast toast={toast} onDismiss={() => setToast(null)} />
    </div>
  );
}

export default App;
