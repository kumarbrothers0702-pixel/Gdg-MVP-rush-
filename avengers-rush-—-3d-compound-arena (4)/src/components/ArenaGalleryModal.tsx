import { Box, Download, X } from 'lucide-react';
import { ARENAS, type ArenaId } from '../scene/presets';

interface ArenaGalleryModalProps {
  open: boolean;
  activeArenaId: ArenaId;
  onSelectArena: (id: ArenaId) => void;
  onClose: () => void;
}

export function ArenaGalleryModal({
  open,
  activeArenaId,
  onSelectArena,
  onClose,
}: ArenaGalleryModalProps) {
  if (!open) return null;

  return (
    <div
      className="fixed inset-0 z-40 flex items-center justify-center bg-black/80 p-4 sm:p-6"
      role="dialog"
      aria-modal="true"
      aria-label="Cropped arena images"
      onClick={onClose}
    >
      <div
        className="w-full max-w-5xl max-h-[90vh] overflow-y-auto rounded-xl border border-white/15 bg-[#12151c] p-5 sm:p-6 shadow-2xl"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-start justify-between gap-4 pb-5 border-b border-white/10">
          <div>
            <h2 className="font-display text-xl sm:text-2xl font-semibold tracking-wide text-slate-50">
              Battle Playground &amp; 3D Stages
            </h2>
            <p className="mt-1 text-sm text-slate-400">
              Every reference plate is preserved untouched and paired with its live animated 3D stage.
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close arena gallery"
            className="flex h-10 w-10 shrink-0 items-center justify-center rounded-lg border border-white/15 text-slate-300 transition-colors hover:bg-white/10 hover:text-white focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-amber-400"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        <div className="mt-5 grid grid-cols-1 md:grid-cols-2 gap-5">
          {ARENAS.map((arena) => {
            const isActive = arena.id === activeArenaId;
            return (
              <div
                key={arena.id}
                className={`group flex flex-col overflow-hidden rounded-lg border bg-[#181c26] transition-colors ${
                  isActive ? 'border-amber-400/70' : 'border-white/10 hover:border-white/25'
                }`}
              >
                <div className="relative aspect-[16/9] w-full overflow-hidden bg-black">
                  <img
                    src={arena.src}
                    alt={arena.title}
                    className="h-full w-full object-cover transition-transform duration-300 group-hover:scale-[1.02]"
                    referrerPolicy="no-referrer"
                  />
                </div>
                <div className="flex flex-1 flex-col justify-between gap-3 p-4">
                  <div>
                    <div className="flex items-center justify-between gap-2 text-xs text-slate-400 tabular-nums">
                      <span>
                        {arena.slot} · {arena.dimensions}
                      </span>
                      <span style={{ color: arena.accent }} className="font-medium whitespace-nowrap">
                        {isActive ? 'Active in 3D' : 'Live 3D Ready'}
                      </span>
                    </div>
                    <h3 className="mt-1.5 font-display text-base font-semibold text-slate-100">
                      {arena.title}
                    </h3>
                    <p className="mt-1 text-xs leading-relaxed text-slate-400">
                      {arena.subtitle}
                    </p>
                  </div>
                  <div className="flex items-center justify-between gap-2 pt-2 border-t border-white/10">
                    <button
                      type="button"
                      onClick={() => {
                        onSelectArena(arena.id);
                        onClose();
                      }}
                      className="inline-flex items-center gap-1.5 rounded-md border border-white/20 bg-white/10 px-3 py-1.5 text-xs font-medium text-white transition-colors hover:bg-white/20 whitespace-nowrap shrink-0"
                    >
                      <Box className="h-3.5 w-3.5" />
                      {isActive ? 'Currently Viewing' : 'Enter 3D Stage'}
                    </button>
                    <a
                      href={arena.src}
                      download={arena.src.split('/').pop()}
                      className="inline-flex items-center gap-1.5 rounded-md border border-white/15 bg-white/5 px-3 py-1.5 text-xs font-medium text-slate-200 transition-colors hover:bg-white/15 hover:text-white whitespace-nowrap shrink-0"
                    >
                      <Download className="h-3.5 w-3.5" />
                      PNG
                    </a>
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
}
