import { Film, Star, Bookmark, Clock } from "lucide-react";

interface StatsBarProps {
  watchedCount: number;
  watchlistCount: number;
  averageRating: number | null;
  totalMinutes?: number;
}

function formatWatchTime(totalMinutes: number): string {
  if (!totalMinutes || totalMinutes <= 0) return "0 ч";
  const hours = Math.floor(totalMinutes / 60);
  const mins = totalMinutes % 60;
  if (hours >= 48) {
    const days = Math.floor(hours / 24);
    const remHours = hours % 24;
    return `${days} д ${remHours} ч`;
  }
  return mins > 0 ? `${hours} ч ${mins} м` : `${hours} ч`;
}

export function StatsBar({ watchedCount, watchlistCount, averageRating, totalMinutes = 0 }: StatsBarProps) {
  const cardClass = "flex items-center gap-3 px-3.5 py-2.5 rounded-2xl bg-white/[0.03] backdrop-blur-xl border border-white/[0.09] shadow-[0_8px_30px_rgba(0,0,0,0.4)] hover:border-white/[0.16] transition-all duration-300";

  return (
    <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5 sm:gap-3">
      <div className={cardClass}>
        <div className="w-9 h-9 rounded-xl bg-emerald-500/15 border border-emerald-500/20 flex items-center justify-center shrink-0">
          <Film className="w-4 h-4 text-emerald-400" />
        </div>
        <div className="min-w-0">
          <div className="text-[11px] uppercase tracking-wider text-zinc-400 font-medium truncate">Просмотрено</div>
          <div className="text-lg sm:text-xl font-bold text-white tabular-nums leading-tight">{watchedCount}</div>
        </div>
      </div>

      <div className={cardClass}>
        <div className="w-9 h-9 rounded-xl bg-sky-500/15 border border-sky-500/20 flex items-center justify-center shrink-0">
          <Clock className="w-4 h-4 text-sky-400" />
        </div>
        <div className="min-w-0">
          <div className="text-[11px] uppercase tracking-wider text-zinc-400 font-medium truncate">Времени</div>
          <div className="text-lg sm:text-xl font-bold text-white tabular-nums leading-tight">{formatWatchTime(totalMinutes)}</div>
        </div>
      </div>

      <div className={cardClass}>
        <div className="w-9 h-9 rounded-xl bg-amber-500/15 border border-amber-500/20 flex items-center justify-center shrink-0">
          <Star className="w-4 h-4 text-amber-400" />
        </div>
        <div className="min-w-0">
          <div className="text-[11px] uppercase tracking-wider text-zinc-400 font-medium truncate">Средняя оценка</div>
          <div className="text-lg sm:text-xl font-bold text-white tabular-nums leading-tight">
            {averageRating !== null ? (<>{averageRating.toFixed(1)}<span className="text-xs font-medium text-zinc-500 ml-1">/ 10</span></>) : (<span className="text-zinc-600">—</span>)}
          </div>
        </div>
      </div>

      <div className={cardClass}>
        <div className="w-9 h-9 rounded-xl bg-indigo-500/15 border border-indigo-500/20 flex items-center justify-center shrink-0">
          <Bookmark className="w-4 h-4 text-indigo-400" />
        </div>
        <div className="min-w-0">
          <div className="text-[11px] uppercase tracking-wider text-zinc-400 font-medium truncate">В планах</div>
          <div className="text-lg sm:text-xl font-bold text-white tabular-nums leading-tight">{watchlistCount}</div>
        </div>
      </div>
    </div>
  );
}
