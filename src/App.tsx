import { useCallback, useEffect, useRef, useState } from 'react';
import { Volume2, VolumeX } from 'lucide-react';
import { ArtModal } from './components/ArtModal.tsx';
import { BookReader } from './components/BookReader.tsx';
import { FossilModal } from './components/FossilModal.tsx';
import { SculptureModal } from './components/SculptureModal.tsx';
import { SpaceModal } from './components/SpaceModal.tsx';
import { ART_GALLERY_WORKS, type ArtworkRecord } from './data/artGallery.ts';
import { FOSSILS_CATALOG, type FossilRecord } from './data/fossils.ts';
import { INDIAN_AND_WORLD_BOOKS } from './data/indianBooks.ts';
import { FEATURED_LECTERNS, WINGS } from './data/libraryWings.ts';
import { SCULPTURES_CATALOG, type SculptureRecord } from './data/sculptures.ts';
import { ALL_SPACE_RECORDS, type SpaceExhibitRecord } from './data/space.ts';
import { LibraryViewport } from './three/LibraryViewport.tsx';
import { SpatialAudioEngine } from './three/spatialAudio.ts';
import type { FloorZone } from './three/wingBuilders.ts';
import type { BookRecord, HoverTarget, SavedBookmark } from './types/library.ts';

const BOOKMARKS_KEY = 'pushtakalya_bookmarks_v1';
const PROGRESS_KEY = 'pushtakalya_progress_v1';

function loadBookmarks(): SavedBookmark[] {
  try {
    const raw = localStorage.getItem(BOOKMARKS_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw) as SavedBookmark[];
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

function loadProgressMap(): Record<string, { page: number; totalPages: number }> {
  try {
    const raw = localStorage.getItem(PROGRESS_KEY);
    if (!raw) return {};
    return JSON.parse(raw) as Record<string, { page: number; totalPages: number }>;
  } catch {
    return {};
  }
}

export default function App() {
  const [entered, setEntered] = useState(false);
  const [audioEnabled, setAudioEnabled] = useState(false);
  const [webglError, setWebglError] = useState<string | null>(null);

  const [hoverTarget, setHoverTarget] = useState<HoverTarget | null>(null);
  const [floorZone, setFloorZone] = useState<FloorZone>('ground');
  const [activeArtwork, setActiveArtwork] = useState<ArtworkRecord | null>(null);
  const [activeSculpture, setActiveSculpture] = useState<SculptureRecord | null>(null);
  const [activeFossil, setActiveFossil] = useState<FossilRecord | null>(null);
  const [activeSpace, setActiveSpace] = useState<SpaceExhibitRecord | null>(null);
  const [readingBook, setReadingBook] = useState<BookRecord | null>(null);
  const [readingStartPage, setReadingStartPage] = useState(1);

  const [bookmarks, setBookmarks] = useState<SavedBookmark[]>(() => loadBookmarks());
  const progressMapRef = useRef<Record<string, { page: number; totalPages: number }>>(loadProgressMap());
  const audioRef = useRef<SpatialAudioEngine | null>(null);

  if (!audioRef.current) {
    audioRef.current = new SpatialAudioEngine();
  }

  useEffect(() => {
    const engine = audioRef.current;
    return () => {
      engine?.dispose();
    };
  }, []);

  useEffect(() => {
    try {
      localStorage.setItem(BOOKMARKS_KEY, JSON.stringify(bookmarks));
    } catch {
      // Storage unavailable
    }
  }, [bookmarks]);

  const handleToggleAudio = useCallback(() => {
    const engine = audioRef.current;
    if (!engine) return;
    const next = !audioEnabled;
    engine.setEnabled(next);
    engine.setWing('rotunda');
    setAudioEnabled(next);
  }, [audioEnabled]);

  const handleEnter = useCallback(() => {
    setEntered(true);
    const engine = audioRef.current;
    if (engine) {
      engine.setEnabled(true);
      engine.setWing('rotunda');
      engine.playPortalChime();
      setAudioEnabled(true);
    }
  }, []);

  const handleOpenBook = useCallback((book: BookRecord) => {
    const saved = progressMapRef.current[String(book.id)];
    setReadingStartPage(saved?.page ?? 1);
    setReadingBook(book);
    audioRef.current?.playPageTurn();
  }, []);

  const handleSelectTarget = useCallback(
    (target: HoverTarget) => {
      if (target.type === 'artwork' && target.artworkId) {
        const found = ART_GALLERY_WORKS.find((a) => a.id === target.artworkId);
        if (found) {
          setActiveArtwork(found);
          audioRef.current?.playPageTurn();
        }
        return;
      }
      if (target.type === 'sculpture' && target.sculptureId) {
        const found = SCULPTURES_CATALOG.find((s) => s.id === target.sculptureId);
        if (found) {
          setActiveSculpture(found);
          audioRef.current?.playPageTurn();
        }
        return;
      }
      if (target.type === 'fossil' && target.fossilId) {
        const found = FOSSILS_CATALOG.find((f) => f.id === target.fossilId);
        if (found) {
          setActiveFossil(found);
          audioRef.current?.playPageTurn();
        }
        return;
      }
      if (target.type === 'space' && target.spaceId) {
        const found = ALL_SPACE_RECORDS.find((s) => s.id === target.spaceId);
        if (found) {
          setActiveSpace(found);
          audioRef.current?.playPageTurn();
        }
        return;
      }
      if ((target.type === 'book' || target.type === 'lectern') && (target.bookId || target.wikisourcePage)) {
        const seedMeta = INDIAN_AND_WORLD_BOOKS.find(
          (b) =>
            (target.wikisourcePage && b.wikisourcePage === target.wikisourcePage) ||
            (target.bookId && b.id === target.bookId)
        );
        const lecternMeta = FEATURED_LECTERNS.find(
          (l) =>
            (target.wikisourcePage && l.wikisourcePage === target.wikisourcePage) ||
            (target.bookId && l.id === target.bookId)
        );
        const language: 'en' | 'hi' =
          target.language ??
          seedMeta?.language ??
          lecternMeta?.language ??
          (target.wikisourcePage ? 'hi' : 'en');
        const wikisourcePage =
          target.wikisourcePage ?? seedMeta?.wikisourcePage ?? lecternMeta?.wikisourcePage;
        const bookId = target.bookId ?? seedMeta?.id ?? lecternMeta?.id ?? 0;
        const title = target.title || seedMeta?.title || lecternMeta?.title || `Volume #${bookId}`;
        const author = target.author || seedMeta?.author || lecternMeta?.author || 'Classic Author';
        const category = target.category || seedMeta?.category || lecternMeta?.category || 'Classics';
        const isHindi = language === 'hi' || Boolean(wikisourcePage);

        const book: BookRecord = {
          id: bookId,
          title,
          authors: [{ name: author, birthYear: null, deathYear: null }],
          subjects: [category],
          bookshelves: [category],
          languages: [isHindi ? 'hi' : 'en'],
          downloadCount: 0,
          coverUrl: isHindi
            ? null
            : `https://www.gutenberg.org/cache/epub/${bookId}/pg${bookId}.cover.medium.jpg`,
          textUrl: isHindi
            ? null
            : `https://www.gutenberg.org/cache/epub/${bookId}/pg${bookId}.txt`,
          gutenbergUrl: isHindi
            ? `https://hi.wikisource.org/wiki/${encodeURIComponent(wikisourcePage || title)}`
            : `https://www.gutenberg.org/ebooks/${bookId}`,
          category,
          language,
          wikisourcePage,
        };
        handleOpenBook(book);
      }
    },
    [handleOpenBook]
  );

  const handleToggleBookmark = useCallback((book: BookRecord, page: number, totalPages: number) => {
    setBookmarks((prev) => {
      const exists = prev.some((b) => b.book.id === book.id);
      if (exists) return prev.filter((b) => b.book.id !== book.id);
      return [{ book, page, totalPages, updatedAt: Date.now() }, ...prev];
    });
  }, []);

  const handleProgressChange = useCallback((book: BookRecord, page: number, totalPages: number) => {
    progressMapRef.current[String(book.id)] = { page, totalPages };
    try {
      localStorage.setItem(PROGRESS_KEY, JSON.stringify(progressMapRef.current));
    } catch {
      // ignore storage errors
    }
    setBookmarks((prev) => {
      if (!prev.some((b) => b.book.id === book.id)) return prev;
      return prev.map((b) =>
        b.book.id === book.id ? { ...b, page, totalPages, updatedAt: Date.now() } : b
      );
    });
  }, []);

  const wing = WINGS.rotunda;
  const inGallery = floorZone === 'gallery' || floorZone === 'corridor';
  const inSculpture = floorZone === 'sculpture_hall' || floorZone === 'sculpture_corridor';
  const inFossil = floorZone === 'fossil_hall' || floorZone === 'fossil_corridor';
  const inSpace = floorZone === 'space_hall' || floorZone === 'space_corridor';
  const overlayOpen = Boolean(readingBook || activeArtwork || activeSculpture || activeFossil || activeSpace);
  const isCurrentBookmarked = readingBook
    ? bookmarks.some((b) => b.book.id === readingBook.id)
    : false;
  const isAimedOnItem =
    hoverTarget?.type === 'book' || hoverTarget?.type === 'lectern';

  return (
    <div className="relative w-screen h-screen overflow-hidden bg-[#140d09] text-[#f6ead4]">
      {/* Dedicated isolated 3D WebGL Canvas — Saraswati Mandap only */}
      {webglError ? (
        <div className="w-full h-full flex items-center justify-center p-8 text-center">
          <div className="max-w-md space-y-4">
            <h1 className="font-display text-4xl tracking-widest text-[#e8be66]">PUSTAKALYA</h1>
            <p className="text-sm text-[#c7b398]">{webglError}</p>
          </div>
        </div>
      ) : (
        <LibraryViewport
          activeWing="rotunda"
          entered={entered}
          overlayOpen={overlayOpen}
          audioEngine={audioRef.current}
          onHoverTarget={setHoverTarget}
          onSelectTarget={handleSelectTarget}
          onZoneChange={setFloorZone}
          onWebglError={setWebglError}
        />
      )}

      {/* Minimalist Home Screen: PUSTAKALYA by RONAK + Enter button only */}
      {!entered && (
        <div className="fixed inset-0 z-20 flex flex-col items-center justify-center bg-gradient-to-b from-[#160a05]/58 via-[#120804]/44 to-[#120804]/72 px-6 text-center select-none">
          <h1 className="font-display text-5xl sm:text-7xl md:text-8xl font-semibold tracking-[0.16em] text-[#fbf1de]">
            PUSTAKALYA
          </h1>
          <p className="mt-3 text-sm sm:text-base tracking-[0.28em] uppercase text-[#e8be66]">
            by RONAK
          </p>
          <button
            type="button"
            onClick={handleEnter}
            className="mt-10 px-12 py-3.5 text-sm font-semibold tracking-[0.16em] uppercase bg-[#d89e3c] text-[#1a0d06] hover:bg-[#eab656] transition-colors cursor-pointer"
          >
            Enter
          </button>
        </div>
      )}

      {/* Minimal Top-Left Area Readout */}
      {entered && !overlayOpen && (
        <div className="fixed top-5 left-6 z-10 pointer-events-none select-none">
          <div className="font-display text-[11px] tracking-[0.26em] text-[#e8be66]">
            {inSpace
              ? 'SPACE & COSMOS · BY RONAK'
              : inFossil
                ? 'FOSSIL GALLERY · BY RONAK'
                : inSculpture
                  ? 'SCULPTURE & HERITAGE · BY RONAK'
                  : inGallery
                    ? 'ART GALLERY · BY RONAK'
                    : 'PUSTAKALYA · BY RONAK'}
          </div>
          <div className="font-display text-2xl font-medium tracking-wide text-[#fbf1de] leading-tight mt-0.5">
            {inSpace
              ? 'Cosmic Observatory'
              : inFossil
                ? 'Natural History Museum'
                : inSculpture
                  ? 'Heritage Museum Wing'
                  : inGallery
                    ? 'Vintage Modern Museum'
                    : wing.name}
          </div>
          <div className="text-[11px] text-[#d5c3a8] mt-1 flex items-center gap-2">
            {inSpace ? (
              <span className="text-[#9bc8ff]">Solar System, Rockets & Station</span>
            ) : inFossil ? (
              <span className="text-[#b8d4d6]">T-Rex & 9 Animal Skeletons</span>
            ) : inSculpture ? (
              <span className="text-[#dec49f]">15 Indian & World Masterpieces</span>
            ) : inGallery ? (
              <span className="text-[#d9c3a2]">World & Indian Masterpieces</span>
            ) : (
              <>
                <span className="text-[#8ab8d8]">Left: English</span>
                <span aria-hidden="true" className="text-[#e0a94d]/50">·</span>
                <span className="font-devanagari text-[#f2a666]">Right: हिन्दी</span>
              </>
            )}
          </div>
        </div>
      )}

      {/* Top-Right Audio Toggle Icon Only */}
      {entered && !overlayOpen && (
        <button
          type="button"
          onClick={handleToggleAudio}
          aria-label={audioEnabled ? 'Mute audio' : 'Unmute audio'}
          title={audioEnabled ? 'Mute audio' : 'Unmute audio'}
          className="fixed top-5 right-6 z-20 flex items-center justify-center w-11 h-11 bg-[#1a0e08]/92 border border-[#e0a94d]/45 text-[#e8be66] hover:bg-[#2a170d] hover:border-[#f2cb72] transition-colors cursor-pointer"
        >
          {audioEnabled ? <Volume2 className="w-5 h-5" /> : <VolumeX className="w-5 h-5 text-[#cbb79b]" />}
        </button>
      )}

      {/* CENTER AIM DOT + Instant Close-Range Book Label */}
      {entered && !overlayOpen && (
        <>
          <div className="fixed inset-0 flex items-center justify-center pointer-events-none z-10">
              <div
              className={`relative flex items-center justify-center transition-transform duration-150 ${
                isAimedOnItem ? 'scale-125' : 'scale-100'
              }`}
            >
              <div
                className={`w-6 h-6 rounded-full border transition-colors ${
                  isAimedOnItem
                    ? 'border-[#f5cd6e] bg-[#f5cd6e]/12'
                    : 'border-[#f6ead4]/55'
                }`}
              />
              <div
                className={`absolute w-1.5 h-1.5 rounded-full transition-colors ${
                  isAimedOnItem ? 'bg-[#ffe082]' : 'bg-[#f6ead4]'
                }`}
              />
            </div>
          </div>

          {hoverTarget &&
            hoverTarget.type !== 'artwork' &&
            hoverTarget.type !== 'sculpture' &&
            hoverTarget.type !== 'fossil' &&
            hoverTarget.type !== 'space' && (
            <div className="fixed top-[calc(50%+30px)] left-1/2 -translate-x-1/2 z-10 pointer-events-none px-5 py-3 bg-[#1a0e08]/95 border border-[#e0a94d]/60 text-center max-w-sm shadow-2xl">
              <div className="flex items-center justify-center gap-2 text-[10px] tracking-[0.18em] uppercase mb-1">
                {hoverTarget.language && (
                  <span
                    className={
                      hoverTarget.language === 'hi'
                        ? 'text-[#f2a666] font-devanagari font-semibold'
                        : 'text-[#8ab8d8] font-semibold'
                    }
                  >
                    {hoverTarget.language === 'hi' ? 'हिन्दी' : 'English'}
                  </span>
                )}
                {hoverTarget.language && hoverTarget.category && (
                  <span className="text-[#e0a94d]/40">·</span>
                )}
                {hoverTarget.category && (
                  <span className="text-[#e8be66]">{hoverTarget.category}</span>
                )}
              </div>
              <div
                className={`${
                  hoverTarget.language === 'hi' ? 'font-devanagari text-lg' : 'font-display text-xl'
                } font-semibold text-[#fbf1de] leading-snug`}
              >
                {hoverTarget.title}
              </div>
              <div
                className={`${
                  hoverTarget.language === 'hi' ? 'font-devanagari' : ''
                } text-xs text-[#dbc7aa] mt-0.5`}
              >
                {hoverTarget.subtitle}
              </div>
              <div className="mt-2 pt-2 border-t border-[#e0a94d]/20 text-[11px] font-medium text-[#f2cb72]">
                Press E or Click to read
              </div>
            </div>
          )}
        </>
      )}

      <ArtModal artwork={activeArtwork} onClose={() => setActiveArtwork(null)} />

      <SculptureModal sculpture={activeSculpture} onClose={() => setActiveSculpture(null)} />

      <FossilModal fossil={activeFossil} onClose={() => setActiveFossil(null)} />

      <SpaceModal item={activeSpace} onClose={() => setActiveSpace(null)} />

      <BookReader
        book={readingBook}
        initialPage={readingStartPage}
        isBookmarked={isCurrentBookmarked}
        onToggleBookmark={handleToggleBookmark}
        onProgressChange={handleProgressChange}
        onPageTurnSound={() => audioRef.current?.playPageTurn()}
        onClose={() => setReadingBook(null)}
      />
    </div>
  );
}
