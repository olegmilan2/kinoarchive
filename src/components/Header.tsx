import { useRef } from 'react';
import { Clapperboard, Download, Upload } from 'lucide-react';

interface HeaderProps {
  onExport: () => void;
  onImportFile: (file: File) => void;
  hasItems: boolean;
  onlineCount?: number;
}

export function Header({ onExport, onImportFile, hasItems, onlineCount = 1 }: HeaderProps) {
  const fileInputRef = useRef<HTMLInputElement>(null);

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) {
      onImportFile(file);
    }
    e.target.value = '';
  };

  return (
    <header className="sticky top-0 z-40 border-b border-white/[0.07] bg-[#0B0B0F]/85 backdrop-blur-xl safe-top">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 h-16 flex items-center justify-between gap-3">
        <div className="flex items-center gap-3 min-w-0">
          <div className="w-9 h-9 rounded-xl bg-gradient-to-br from-[#FF2E4C] to-[#B90914] flex items-center justify-center shadow-lg shadow-rose-950/50 shrink-0">
            <Clapperboard className="w-5 h-5 text-white" />
          </div>
          <div className="min-w-0">
            <h1 className="text-base sm:text-lg font-bold tracking-tight text-white truncate">
              КиноАрхив
            </h1>
            <p className="text-[11px] text-zinc-400 hidden sm:block leading-none mt-0.5">
              Личная библиотека фильмов и сериалов
            </p>
          </div>
        </div>

        <div className="flex items-center gap-2 shrink-0">
          <div className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-emerald-500/10 border border-emerald-500/25 text-emerald-300 text-xs font-medium shrink-0">
              <span className="relative flex h-2 w-2">
                <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-emerald-400 opacity-75"></span>
                <span className="relative inline-flex rounded-full h-2 w-2 bg-emerald-400"></span>
              </span>
              <span className="tabular-nums">{onlineCount} онлайн</span>
            </div>
            <button
            type="button"
            onClick={onExport}
            disabled={!hasItems}
            title="Экспорт архива (JSON)"
            className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl text-xs font-medium bg-white/[0.06] hover:bg-white/[0.11] active:scale-[0.98] text-zinc-200 border border-white/[0.08] transition disabled:opacity-40 disabled:pointer-events-none cursor-pointer"
          >
            <Download className="w-3.5 h-3.5 text-zinc-300" />
            <span className="hidden md:inline">Экспорт архива (JSON)</span>
            <span className="md:hidden">Экспорт</span>
          </button>

          <button
            type="button"
            onClick={() => fileInputRef.current?.click()}
            title="Импорт архива из JSON"
            className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl text-xs font-medium bg-white/[0.06] hover:bg-white/[0.11] active:scale-[0.98] text-zinc-200 border border-white/[0.08] transition cursor-pointer"
          >
            <Upload className="w-3.5 h-3.5 text-zinc-300" />
            <span>Импорт</span>
          </button>

          <input
            ref={fileInputRef}
            type="file"
            accept="application/json,.json"
            onChange={handleFileChange}
            className="hidden"
          />
        </div>
      </div>
    </header>
  );
}
