import { useEffect } from 'react';
import { Calendar, Compass, Layers, MapPin, Ruler, X } from 'lucide-react';
import type { ArtworkRecord } from '../data/artGallery.ts';

interface ArtModalProps {
  artwork: ArtworkRecord | null;
  onClose: () => void;
}

export function ArtModal({ artwork, onClose }: ArtModalProps) {
  useEffect(() => {
    if (!artwork) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [artwork, onClose]);

  if (!artwork) return null;

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-[#0f0b08]/88 p-4 sm:p-8"
      role="dialog"
      aria-modal="true"
      aria-label={`${artwork.title} by ${artwork.artist}`}
      onClick={onClose}
    >
      <div
        className="relative w-full max-w-5xl max-h-[90vh] bg-[#1a130e] border border-[#d6b376]/40 shadow-2xl grid grid-cols-1 md:grid-cols-12 overflow-hidden"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Close button */}
        <button
          type="button"
          onClick={onClose}
          aria-label="Close artwork details"
          className="absolute top-3.5 right-3.5 z-10 flex items-center justify-center w-9 h-9 bg-[#140e0a]/90 border border-[#d6b376]/40 text-[#efe3cf] hover:text-[#f3ca78] hover:border-[#f3ca78] transition-colors cursor-pointer"
        >
          <X className="w-4 h-4" />
        </button>

        {/* LEFT PANE: Full crisp artwork display */}
        <div className="md:col-span-6 bg-[#110c09] border-b md:border-b-0 md:border-r border-[#d6b376]/22 flex flex-col items-center justify-center p-6 sm:p-8 min-h-[280px]">
          <div className="p-2.5 sm:p-3 bg-[#241911] border border-[#cfa75d]/55 shadow-2xl max-w-full">
            <img
              src={artwork.imageUrl}
              alt={`${artwork.title} painted by ${artwork.artist}`}
              className="max-h-[58vh] w-auto max-w-full object-contain block"
            />
          </div>
          <div className="mt-4 text-[11px] tracking-[0.14em] uppercase text-[#a8967c] text-center">
            {artwork.medium} · {artwork.dimensions}
          </div>
        </div>

        {/* RIGHT PANE: Rich museum plaque details, meaning & facts */}
        <div className="md:col-span-6 overflow-y-auto archival-scroll p-6 sm:p-9 text-[#f2e8d7]">
          <div className="text-[11px] tracking-[0.24em] uppercase text-[#d8af63] mb-2">
            Art Gallery · by Ronak
          </div>
          <h2 className="font-display text-3xl sm:text-4xl font-semibold tracking-tight text-[#fbf3e4] leading-tight pr-8">
            {artwork.title}
          </h2>
          <p className="font-serif-read italic text-lg text-[#dfd0b8] mt-1">
            {artwork.artist}
          </p>

          {/* Key metadata grid */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 mt-6 pt-5 border-t border-[#d6b376]/20 text-xs">
            <div className="flex items-start gap-2.5">
              <Calendar className="w-3.5 h-3.5 text-[#d8af63] mt-0.5 shrink-0" />
              <div>
                <div className="text-[10px] uppercase tracking-wider text-[#a8967c]">Created</div>
                <div className="text-[#f2e8d7] font-medium mt-0.5">{artwork.year}</div>
              </div>
            </div>
            <div className="flex items-start gap-2.5">
              <Compass className="w-3.5 h-3.5 text-[#d8af63] mt-0.5 shrink-0" />
              <div>
                <div className="text-[10px] uppercase tracking-wider text-[#a8967c]">Origin</div>
                <div className="text-[#f2e8d7] font-medium mt-0.5">{artwork.origin}</div>
              </div>
            </div>
            <div className="flex items-start gap-2.5">
              <Layers className="w-3.5 h-3.5 text-[#d8af63] mt-0.5 shrink-0" />
              <div>
                <div className="text-[10px] uppercase tracking-wider text-[#a8967c]">Movement</div>
                <div className="text-[#f2e8d7] font-medium mt-0.5">{artwork.movement}</div>
              </div>
            </div>
            <div className="flex items-start gap-2.5">
              <MapPin className="w-3.5 h-3.5 text-[#d8af63] mt-0.5 shrink-0" />
              <div>
                <div className="text-[10px] uppercase tracking-wider text-[#a8967c]">Location</div>
                <div className="text-[#f2e8d7] font-medium mt-0.5">{artwork.location}</div>
              </div>
            </div>
            <div className="flex items-start gap-2.5 sm:col-span-2">
              <Ruler className="w-3.5 h-3.5 text-[#d8af63] mt-0.5 shrink-0" />
              <div>
                <div className="text-[10px] uppercase tracking-wider text-[#a8967c]">Dimensions & Medium</div>
                <div className="text-[#f2e8d7] font-medium mt-0.5">
                  {artwork.medium} — {artwork.dimensions}
                </div>
              </div>
            </div>
          </div>

          {/* Meaning & Story */}
          <div className="mt-6 pt-5 border-t border-[#d6b376]/20">
            <h3 className="text-[11px] font-semibold uppercase tracking-[0.2em] text-[#d8af63] mb-2">
              Meaning & Story
            </h3>
            <p className="font-serif-read text-[15px] leading-relaxed text-[#e6dac6]">
              {artwork.meaning}
            </p>
          </div>

          {/* Key Facts */}
          <div className="mt-6 pt-5 border-t border-[#d6b376]/20">
            <h3 className="text-[11px] font-semibold uppercase tracking-[0.2em] text-[#d8af63] mb-3">
              Notable Facts
            </h3>
            <ul className="space-y-2.5">
              {artwork.facts.map((fact, idx) => (
                <li
                  key={idx}
                  className="flex items-start gap-2.5 text-sm leading-relaxed text-[#ded1bc]"
                >
                  <span className="w-1.5 h-1.5 bg-[#d8af63] mt-2 shrink-0" />
                  <span>{fact}</span>
                </li>
              ))}
            </ul>
          </div>
        </div>
      </div>
    </div>
  );
}
