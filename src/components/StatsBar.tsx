import { Film, Star, Bookmark } from 'lucide-react';

interface StatsBarProps {
  watchedCount: number;
  watchlistCount: number;
  averageRating: number | null;
}

export function StatsBar({ watchedCount, watchlistCount, averageRating }: StatsBarProps) {
  return (
    <div className="grid grid-cols-2 sm:grid-cols-3 gap-2.5 sm:gap-3">
      <div className="flex items-center gap-3 px-3.5 py-2.5 rounded-2xl bg-[#14141C] border border-white/[0.07]">
        <div className="w-9 h-9 rounded-xl bg-emerald-500/15 border border-emerald-500/20 flex items-center justify-center shrink-0">
          <Film className="w-4 h-4 text-emerald-400" />
        </div>
        <div className="min-w-0">
          <div className="text-[11px] uppercase tracking-wider text-zinc-400 font-medium truncate">
            Всего просмотрено
          </div>
          <div className="text-lg sm:text-xl font-bold text-white tabular-nums leading-tight">
            {watchedCount}
          </div>
        </div>
      </div>

      <div className="flex items-center gap-3 px-3.5 py-2.5 rounded-2xl bg-[#14141C] border border-white/[0.07]">
        <div className="w-9 h-9 rounded-xl bg-amber-500/15 border border-amber-500/20 flex items-center justify-center shrink-0">
          <Star className="w-4 h-4 text-amber-400 fill-amber-400" />
        </div>
        <div className="min-w-0">
          <div className="text-[11px] uppercase tracking-wider text-zinc-400 font-medium truncate">
            Средняя оценка
          </div>
          <div className="text-lg sm:text-xl font-bold text-white tabular-nums leading-tight">
            {averageRating !== null ? (
              <>
                {averageRating.toFixed(1)}
                <span className="text-xs font-medium text-zinc-500 ml-1">/ 10</span>
              </>
            ) : (
              <span className="text-zinc-500">—</span>
            )}
          </div>
        </div>
      </div>

      <div className="col-span-2 sm:col-span-1 flex items-center gap-3 px-3.5 py-2.5 rounded-2xl bg-[#14141C] border border-white/[0.07]">
        <div className="w-9 h-9 rounded-xl bg-rose-500/15 border border-rose-500/20 flex items-center justify-center shrink-0">
          <Bookmark className="w-4 h-4 text-rose-400" />
        </div>
        <div className="min-w-0">
          <div className="text-[11px] uppercase tracking-wider text-zinc-400 font-medium truncate">
            Хочу посмотреть
          </div>
          <div className="text-lg sm:text-xl font-bold text-white tabular-nums leading-tight">
            {watchlistCount}
          </div>
        </div>
      </div>
    </div>
  );
}
