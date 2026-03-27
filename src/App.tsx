/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState, useEffect, useCallback, useRef, useMemo } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import {
  Play,
  Pause,
  RotateCcw,
  Info,
  ChevronRight,
  Volume2,
  VolumeX,
  Music,
  Check,
  Eye,
  X,
} from 'lucide-react';

// --- Types ---

interface Painting {
  id: string;
  title: string;
  artist: string;
  year: string;
  description: string;
  imageUrl: string;
  musicUrl: string;
  musicTitle: string;
  location: string;
  medium: string;
}

type Difficulty = 3 | 4 | 5;

// --- Data ---

const PAINTINGS: Painting[] = [
  {
    id: 'starry-night',
    title: 'The Starry Night',
    artist: 'Vincent van Gogh',
    year: '1889',
    description:
      'Painted during his stay at the asylum of Saint-Paul-de-Mausole, The Starry Night depicts the view from his window just before sunrise, with the addition of an idealized village. The swirling night sky and bold, expressive brushwork make this one of the most iconic paintings in Western art.',
    imageUrl: '/paintings/starry-night.jpg',
    musicUrl: '/music/clair-de-lune.ogg',
    musicTitle: 'Clair de Lune — Claude Debussy',
    location: 'Museum of Modern Art, New York',
    medium: 'Oil on canvas',
  },
  {
    id: 'girl-pearl-earring',
    title: 'Girl with a Pearl Earring',
    artist: 'Johannes Vermeer',
    year: '1665',
    description:
      'Often referred to as the "Mona Lisa of the North," this tronie depicts a girl wearing an exotic dress, an oriental turban, and what appears to be a very large pearl earring. Her enigmatic gaze and the luminous pearl have captivated viewers across centuries.',
    imageUrl: '/paintings/girl-pearl-earring.jpg',
    musicUrl: '/music/gymnopedie.ogg',
    musicTitle: 'Gymnopédie No. 1 — Erik Satie',
    location: 'Mauritshuis, The Hague',
    medium: 'Oil on canvas',
  },
  {
    id: 'water-lilies',
    title: 'Water Lilies',
    artist: 'Claude Monet',
    year: '1906',
    description:
      'Part of Monet\'s famous series of approximately 250 oil paintings depicting his flower garden at Giverny. The shimmering reflections of light on water and the floating lilies dissolve the boundary between sky and pond, embodying the essence of Impressionism.',
    imageUrl: '/paintings/water-lilies.jpg',
    musicUrl: '/music/bach-air.ogg',
    musicTitle: 'Air on the G String — J.S. Bach',
    location: 'Art Institute of Chicago',
    medium: 'Oil on canvas',
  },
  {
    id: 'the-kiss',
    title: 'The Kiss',
    artist: 'Gustav Klimt',
    year: '1907',
    description:
      'Painted during Klimt\'s celebrated "Golden Phase," The Kiss depicts a couple embracing on a flowery meadow. The interplay of geometric patterns, gold leaf, and tender intimacy creates one of the most beloved images of romantic love in art history.',
    imageUrl: '/paintings/the-kiss.jpg',
    musicUrl: '/music/chopin-nocturne.ogg',
    musicTitle: 'Nocturne Op. 15 No. 1 — Frédéric Chopin',
    location: 'Österreichische Galerie Belvedere, Vienna',
    medium: 'Oil and gold leaf on canvas',
  },
  {
    id: 'mona-lisa',
    title: 'Mona Lisa',
    artist: 'Leonardo da Vinci',
    year: '1503',
    description:
      "The most famous painting in the world. Leonardo's pioneering sfumato technique, the subject's mysterious smile, and the atmospheric landscape have inspired centuries of admiration, study, and imitation across the globe.",
    imageUrl: '/paintings/mona-lisa.jpg',
    musicUrl: '/music/arabesque.oga',
    musicTitle: 'Arabesque No. 2 — Claude Debussy',
    location: 'Musée du Louvre, Paris',
    medium: 'Oil on poplar panel',
  },
];

const DIFFICULTIES: { value: Difficulty; label: string }[] = [
  { value: 3, label: '3×3' },
  { value: 4, label: '4×4' },
  { value: 5, label: '5×5' },
];

// --- Utilities ---

const formatTime = (seconds: number): string => {
  const m = Math.floor(seconds / 60);
  const s = seconds % 60;
  return `${m.toString().padStart(2, '0')}:${s.toString().padStart(2, '0')}`;
};

const shuffleArray = (arr: number[]): number[] => {
  const a = [...arr];
  for (let i = a.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [a[i], a[j]] = [a[j], a[i]];
  }
  return a.every((v, i) => v === i) ? shuffleArray(arr) : a;
};

// --- PuzzleBoard ---

const PuzzleBoard = ({
  painting,
  gridSize,
  onComplete,
}: {
  painting: Painting;
  gridSize: Difficulty;
  onComplete: () => void;
}) => {
  const [tiles, setTiles] = useState<number[]>([]);
  const [selectedIndex, setSelectedIndex] = useState<number | null>(null);
  const [moves, setMoves] = useState(0);
  const [timer, setTimer] = useState(0);
  const [started, setStarted] = useState(false);
  const [completed, setCompleted] = useState(false);
  const [showRef, setShowRef] = useState(false);
  const [imgReady, setImgReady] = useState(false);

  const [drag, setDrag] = useState<{
    fromIdx: number;
    value: number;
    x: number;
    y: number;
  } | null>(null);
  const [hoveredCell, setHoveredCell] = useState<number | null>(null);

  const gridRef = useRef<HTMLDivElement>(null);
  const startRef = useRef<{
    x: number;
    y: number;
    idx: number;
    hasMoved: boolean;
  } | null>(null);

  const correct = useMemo(() => {
    const s = new Set<number>();
    tiles.forEach((t, i) => {
      if (t === i) s.add(i);
    });
    return s;
  }, [tiles]);

  useEffect(() => {
    if (!started || completed) return;
    const id = setInterval(() => setTimer((t) => t + 1), 1000);
    return () => clearInterval(id);
  }, [started, completed]);

  const reset = useCallback(() => {
    const solved = Array.from({ length: gridSize * gridSize }, (_, i) => i);
    setTiles(shuffleArray(solved));
    setMoves(0);
    setTimer(0);
    setStarted(false);
    setCompleted(false);
    setSelectedIndex(null);
    setDrag(null);
    setHoveredCell(null);
  }, [gridSize]);

  useEffect(() => {
    reset();
  }, [reset, painting.id]);

  useEffect(() => {
    setImgReady(false);
    const img = new Image();
    img.onload = () => setImgReady(true);
    img.src = painting.imageUrl;
  }, [painting.imageUrl]);

  const onCompleteRef = useRef(onComplete);
  onCompleteRef.current = onComplete;

  const swap = useCallback(
    (i: number, j: number) => {
      if (i === j || completed) return;
      if (!started) setStarted(true);
      setTiles((prev) => {
        const next = [...prev];
        [next[i], next[j]] = [next[j], next[i]];
        if (next.every((v, k) => v === k)) {
          setCompleted(true);
          setTimeout(() => onCompleteRef.current(), 600);
        }
        return next;
      });
      setMoves((m) => m + 1);
    },
    [completed, started],
  );

  const cellAt = useCallback(
    (cx: number, cy: number): number | null => {
      const g = gridRef.current;
      if (!g) return null;
      const r = g.getBoundingClientRect();
      const x = cx - r.left;
      const y = cy - r.top;
      if (x < 0 || y < 0 || x > r.width || y > r.height) return null;
      const col = Math.min(
        Math.floor(x / (r.width / gridSize)),
        gridSize - 1,
      );
      const row = Math.min(
        Math.floor(y / (r.height / gridSize)),
        gridSize - 1,
      );
      return row * gridSize + col;
    },
    [gridSize],
  );

  const onDown = useCallback(
    (e: React.PointerEvent, idx: number) => {
      if (completed) return;
      e.preventDefault();
      (e.currentTarget as HTMLElement).setPointerCapture(e.pointerId);
      startRef.current = { x: e.clientX, y: e.clientY, idx, hasMoved: false };
    },
    [completed],
  );

  const onMove = useCallback(
    (e: React.PointerEvent) => {
      const s = startRef.current;
      if (!s) return;
      const dx = e.clientX - s.x;
      const dy = e.clientY - s.y;
      if (!s.hasMoved && Math.hypot(dx, dy) > 8) {
        s.hasMoved = true;
        setSelectedIndex(null);
        setDrag({
          fromIdx: s.idx,
          value: tiles[s.idx],
          x: e.clientX,
          y: e.clientY,
        });
      }
      if (s.hasMoved) {
        setDrag((d) => (d ? { ...d, x: e.clientX, y: e.clientY } : null));
        const c = cellAt(e.clientX, e.clientY);
        setHoveredCell(c !== s.idx ? c : null);
      }
    },
    [tiles, cellAt],
  );

  const onUp = useCallback(
    (e: React.PointerEvent) => {
      const s = startRef.current;
      if (!s) return;
      if (s.hasMoved) {
        const target = cellAt(e.clientX, e.clientY);
        if (target !== null && target !== s.idx) swap(s.idx, target);
        setDrag(null);
        setHoveredCell(null);
      } else {
        if (selectedIndex === null) {
          setSelectedIndex(s.idx);
        } else if (selectedIndex === s.idx) {
          setSelectedIndex(null);
        } else {
          swap(selectedIndex, s.idx);
          setSelectedIndex(null);
        }
      }
      startRef.current = null;
    },
    [cellAt, swap, selectedIndex],
  );

  const onCancel = useCallback(() => {
    startRef.current = null;
    setDrag(null);
    setHoveredCell(null);
  }, []);

  if (!imgReady) {
    return (
      <div
        className="flex items-center justify-center"
        style={{ width: 'min(80vw, min(60vh, 500px))', aspectRatio: '1/1' }}
      >
        <div className="animate-pulse text-xs font-mono uppercase tracking-widest opacity-30">
          Loading masterpiece…
        </div>
      </div>
    );
  }

  return (
    <div className="relative flex flex-col items-center">
      {/* Stats */}
      <div className="flex items-center gap-5 mb-5">
        <div className="text-center">
          <div className="text-[9px] font-mono uppercase tracking-[0.2em] opacity-25 mb-0.5">
            Moves
          </div>
          <div className="text-lg font-serif" style={{ fontVariantNumeric: 'tabular-nums' }}>
            {moves}
          </div>
        </div>
        <div className="w-px h-8 bg-ink/10" />
        <div className="text-center">
          <div className="text-[9px] font-mono uppercase tracking-[0.2em] opacity-25 mb-0.5">
            Time
          </div>
          <div className="text-lg font-mono" style={{ fontVariantNumeric: 'tabular-nums' }}>
            {formatTime(timer)}
          </div>
        </div>
        <div className="w-px h-8 bg-ink/10" />
        <div className="text-center">
          <div className="text-[9px] font-mono uppercase tracking-[0.2em] opacity-25 mb-0.5">
            Placed
          </div>
          <div className="text-lg font-serif" style={{ fontVariantNumeric: 'tabular-nums' }}>
            {correct.size}
            <span className="text-xs opacity-40">/{gridSize * gridSize}</span>
          </div>
        </div>
      </div>

      {/* Grid */}
      <div className="flex items-start">
        <div className="relative">
          <button
            onPointerDown={() => setShowRef(true)}
            onPointerUp={() => setShowRef(false)}
            onPointerCancel={() => setShowRef(false)}
            className="absolute -top-9 right-0 flex items-center gap-1.5 text-[9px] uppercase tracking-widest opacity-30 hover:opacity-60 transition-opacity z-10 select-none"
          >
            <Eye size={11} /> Hold to Preview
          </button>

          <div
            ref={gridRef}
            className="grid gap-[3px] bg-ink/[0.08] p-[3px] rounded-xl shadow-[0_20px_48px_-12px_rgba(0,0,0,0.18)] border border-ink/[0.06]"
            style={{
              gridTemplateColumns: `repeat(${gridSize}, 1fr)`,
              width: 'min(80vw, min(60vh, 500px))',
              aspectRatio: '1/1',
              touchAction: 'none',
              userSelect: 'none',
            }}
          >
            {tiles.map((val, idx) => {
              const row = Math.floor(val / gridSize);
              const col = val % gridSize;
              const sel = selectedIndex === idx;
              const ok = correct.has(idx);
              const src = drag?.fromIdx === idx;
              const tgt = hoveredCell === idx;

              return (
                <motion.div
                  key={val}
                  layout
                  onPointerDown={(e) => onDown(e, idx)}
                  onPointerMove={onMove}
                  onPointerUp={onUp}
                  onPointerCancel={onCancel}
                  className={`
                    relative overflow-hidden rounded-[5px] cursor-grab active:cursor-grabbing
                    transition-[box-shadow,opacity,transform] duration-200
                    ${sel ? 'ring-[2.5px] ring-amber-500/70 ring-inset z-10 shadow-lg shadow-amber-500/15 brightness-105' : 'shadow-sm'}
                    ${src ? 'opacity-25 scale-95' : ''}
                    ${tgt ? 'ring-2 ring-amber-400/50 ring-inset scale-[1.03]' : ''}
                    ${completed ? 'ring-1 ring-amber-400/30' : ''}
                  `}
                  whileHover={
                    !sel && !src && !completed
                      ? { scale: 0.97, transition: { duration: 0.15 } }
                      : undefined
                  }
                  transition={{ type: 'spring', stiffness: 500, damping: 32 }}
                >
                  <div className="absolute inset-0 overflow-hidden">
                    <div
                      className="pointer-events-none"
                      style={{
                        width: `${gridSize * 100}%`,
                        height: `${gridSize * 100}%`,
                        marginLeft: `${-col * 100}%`,
                        marginTop: `${-row * 100}%`,
                        backgroundImage: `url(${painting.imageUrl})`,
                        backgroundSize: 'cover',
                        backgroundPosition: 'center',
                      }}
                    />
                  </div>
                  {ok && !completed && (
                    <motion.div
                      initial={{ scale: 0 }}
                      animate={{ scale: 1 }}
                      className="absolute top-1 right-1 w-3.5 h-3.5 bg-emerald-500/90 rounded-full flex items-center justify-center"
                    >
                      <Check size={8} className="text-white" strokeWidth={3} />
                    </motion.div>
                  )}
                  {sel && (
                    <div className="absolute inset-0 bg-amber-400/10 pointer-events-none" />
                  )}
                </motion.div>
              );
            })}
          </div>

          {/* Mobile reference overlay */}
          <AnimatePresence>
            {showRef && (
              <motion.div
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
                exit={{ opacity: 0 }}
                transition={{ duration: 0.15 }}
                className="absolute inset-0 z-30 rounded-xl overflow-hidden shadow-2xl pointer-events-none"
              >
                <img
                  src={painting.imageUrl}
                  alt="Reference"
                  className="w-full h-full object-cover"
                  referrerPolicy="no-referrer"
                />
              </motion.div>
            )}
          </AnimatePresence>
        </div>
      </div>

      {/* Reset */}
      <div className="mt-8">
        <button
          onClick={reset}
          className="flex items-center gap-2.5 px-6 py-2.5 bg-ink text-bg rounded-full text-[10px] uppercase tracking-[0.15em] hover:bg-accent transition-colors shadow-md hover:shadow-lg"
        >
          <RotateCcw size={12} /> Reset Puzzle
        </button>
      </div>

      {/* Drag ghost */}
      {drag && gridRef.current && (() => {
        const tileW = gridRef.current!.clientWidth / gridSize - 6;
        const tileH = gridRef.current!.clientHeight / gridSize - 6;
        const dCol = drag.value % gridSize;
        const dRow = Math.floor(drag.value / gridSize);
        return (
          <div
            className="fixed pointer-events-none z-[100]"
            style={{
              left: drag.x,
              top: drag.y,
              transform: 'translate(-50%, -50%) scale(1.1)',
            }}
          >
            <div
              className="rounded-lg shadow-2xl ring-2 ring-amber-400/60 overflow-hidden"
              style={{ width: tileW, height: tileH, opacity: 0.92 }}
            >
              <div
                style={{
                  width: `${gridSize * 100}%`,
                  height: `${gridSize * 100}%`,
                  marginLeft: `${-dCol * 100}%`,
                  marginTop: `${-dRow * 100}%`,
                  backgroundImage: `url(${painting.imageUrl})`,
                  backgroundSize: 'cover',
                  backgroundPosition: 'center',
                }}
              />
            </div>
          </div>
        );
      })()}
    </div>
  );
};

// --- App ---

export default function App() {
  const [idx, setIdx] = useState(0);
  const [difficulty, setDifficulty] = useState<Difficulty>(3);
  const [showInfo, setShowInfo] = useState(false);
  const [playing, setPlaying] = useState(true);
  const [muted, setMuted] = useState(false);
  const [done, setDone] = useState(false);
  const audioRef = useRef<HTMLAudioElement | null>(null);
  const autoplayAttempted = useRef(false);

  const painting = PAINTINGS[idx];

  const goTo = (i: number) => {
    setIdx(i);
    setDone(false);
    setShowInfo(false);
  };

  const next = () => goTo((idx + 1) % PAINTINGS.length);

  useEffect(() => {
    const a = audioRef.current;
    if (!a) return;
    a.src = painting.musicUrl;
    if (playing) {
      a.play().catch(() => {});
    }
  }, [painting.musicUrl]);

  // Autoplay on first user interaction (browsers block autoplay without interaction)
  useEffect(() => {
    if (autoplayAttempted.current) return;
    const a = audioRef.current;
    if (!a) return;

    a.src = painting.musicUrl;
    a.play()
      .then(() => {
        autoplayAttempted.current = true;
      })
      .catch(() => {
        const resumeOnInteraction = () => {
          if (audioRef.current && playing) {
            audioRef.current.play().catch(() => {});
          }
          autoplayAttempted.current = true;
          document.removeEventListener('pointerdown', resumeOnInteraction);
          document.removeEventListener('keydown', resumeOnInteraction);
        };
        document.addEventListener('pointerdown', resumeOnInteraction, { once: true });
        document.addEventListener('keydown', resumeOnInteraction, { once: true });
      });
  }, []);

  const togglePlay = () => {
    const a = audioRef.current;
    if (!a) return;
    if (playing) {
      a.pause();
      setPlaying(false);
    } else {
      a.play().catch(console.error);
      setPlaying(true);
    }
  };

  return (
    <div className="min-h-screen flex flex-col relative overflow-hidden selection:bg-accent selection:text-bg">
      {/* Background decoration */}
      <div className="absolute inset-0 pointer-events-none opacity-[0.05]">
        <svg
          className="w-full h-full"
          viewBox="0 0 1000 1000"
          xmlns="http://www.w3.org/2000/svg"
        >
          <path
            d="M0,500 Q250,400 500,500 T1000,500"
            fill="none"
            stroke="currentColor"
            strokeWidth="0.5"
          />
          <path
            d="M0,300 Q250,400 500,300 T1000,300"
            fill="none"
            stroke="currentColor"
            strokeWidth="0.5"
          />
          <circle
            cx="850"
            cy="150"
            r="100"
            fill="none"
            stroke="currentColor"
            strokeWidth="0.5"
          />
        </svg>
      </div>

      {/* Header */}
      <header className="px-5 pt-4 pb-2 md:px-8 md:pt-5 md:pb-3 flex justify-between items-center z-10">
        <div className="flex items-center gap-3">
          <h1 className="text-xl md:text-2xl font-light tracking-tighter uppercase">
            Masterpiece Muse
          </h1>
        </div>
        <div className="flex items-center gap-3">
          <button
            onClick={() => setMuted(!muted)}
            className="p-2 hover:bg-ink/5 rounded-full transition-colors"
          >
            {muted ? <VolumeX size={18} /> : <Volume2 size={18} />}
          </button>
        </div>
      </header>

      {/* Main */}
      <main className="flex-1 flex flex-col items-center justify-center px-4 md:px-8 pb-2 z-10 min-h-0">
        <AnimatePresence mode="wait">
          <motion.div
            key={painting.id}
            initial={{ opacity: 0, y: 16 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -16 }}
            transition={{ duration: 0.6, ease: [0.16, 1, 0.3, 1] }}
            className="w-full max-w-6xl grid grid-cols-1 lg:grid-cols-12 gap-4 lg:gap-10 items-center"
          >
            {/* Left - Info & Controls */}
            <div className="lg:col-span-4 order-2 lg:order-1">
              <div className="space-y-3">
                <div>
                  <div className="text-[10px] font-mono uppercase tracking-widest opacity-40 mb-1.5">
                    {painting.artist}
                  </div>
                  <h2 className="text-3xl md:text-4xl font-serif italic leading-tight mb-2">
                    {painting.title}
                  </h2>
                  <p className="text-xs text-ink/50 leading-relaxed max-w-sm">
                    {painting.year} — Tap to select & swap, or drag to move.
                  </p>
                </div>

                {/* Difficulty */}
                <div>
                  <div className="text-[9px] font-mono uppercase tracking-widest opacity-25 mb-2">
                    Difficulty
                  </div>
                  <div className="flex gap-2">
                    {DIFFICULTIES.map((d) => (
                      <button
                        key={d.value}
                        onClick={() => setDifficulty(d.value)}
                        className={`px-3.5 py-1.5 rounded-full text-[10px] font-mono uppercase tracking-wider transition-all ${
                          difficulty === d.value
                            ? 'bg-ink text-bg shadow-md'
                            : 'bg-ink/5 text-ink/50 hover:bg-ink/10'
                        }`}
                      >
                        {d.label}
                      </button>
                    ))}
                  </div>
                </div>

                {/* Actions */}
                <div className="flex items-center gap-3">
                  <button
                    onClick={() => setShowInfo(true)}
                    className="flex items-center gap-2 text-[10px] uppercase tracking-widest font-semibold group"
                  >
                    <span className="w-7 h-7 rounded-full border border-ink/20 flex items-center justify-center group-hover:bg-ink group-hover:text-bg transition-all">
                      <Info size={12} />
                    </span>
                    Details
                  </button>
                  <button
                    onClick={togglePlay}
                    className="flex items-center gap-2 text-[10px] uppercase tracking-widest font-semibold group"
                  >
                    <span className="w-7 h-7 rounded-full border border-ink/20 flex items-center justify-center group-hover:bg-ink group-hover:text-bg transition-all">
                      {playing ? <Pause size={12} /> : <Play size={12} />}
                    </span>
                    {playing ? 'Pause' : 'Play Music'}
                  </button>
                </div>

                {/* Now playing */}
                <div className="pt-3 border-t border-ink/10 flex items-center gap-2">
                  <Music size={10} className="opacity-25 shrink-0" />
                  <div className="text-[10px] italic font-serif opacity-50 truncate">
                    {painting.musicTitle}
                  </div>
                </div>
              </div>
            </div>

            {/* Right - Puzzle */}
            <div className="lg:col-span-8 order-1 lg:order-2 flex justify-center">
              <div className="relative">
                <PuzzleBoard
                  painting={painting}
                  gridSize={difficulty}
                  onComplete={() => setDone(true)}
                />

                {/* Completion overlay */}
                <AnimatePresence>
                  {done && (
                    <motion.div
                      initial={{ opacity: 0, scale: 0.95 }}
                      animate={{ opacity: 1, scale: 1 }}
                      transition={{
                        duration: 0.5,
                        ease: [0.16, 1, 0.3, 1],
                      }}
                      className="absolute inset-0 bg-bg/90 backdrop-blur-sm flex flex-col items-center justify-center text-center p-8 rounded-xl z-20"
                    >
                      <motion.div
                        initial={{ y: 10, opacity: 0 }}
                        animate={{ y: 0, opacity: 1 }}
                        transition={{ delay: 0.2 }}
                      >
                        <h3 className="text-3xl md:text-4xl font-serif italic mb-3">
                          Masterpiece Restored
                        </h3>
                        <p className="text-sm opacity-50 mb-8 max-w-xs mx-auto">
                          You have beautifully reconstructed{' '}
                          {painting.artist}&apos;s vision. Shall we explore the
                          next masterpiece?
                        </p>
                        <button
                          onClick={next}
                          className="flex items-center gap-3 mx-auto px-8 py-3 bg-ink text-bg rounded-full text-xs uppercase tracking-widest hover:bg-accent transition-colors shadow-lg"
                        >
                          Next Painting <ChevronRight size={14} />
                        </button>
                      </motion.div>
                    </motion.div>
                  )}
                </AnimatePresence>
              </div>
            </div>
          </motion.div>
        </AnimatePresence>
      </main>

      {/* Info Drawer */}
      <AnimatePresence>
        {showInfo && (
          <>
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              onClick={() => setShowInfo(false)}
              className="fixed inset-0 bg-ink/20 backdrop-blur-sm z-40"
            />
            <motion.div
              initial={{ x: '100%' }}
              animate={{ x: 0 }}
              exit={{ x: '100%' }}
              transition={{ type: 'spring', damping: 25, stiffness: 200 }}
              className="fixed top-0 right-0 h-full w-full max-w-md bg-bg shadow-2xl z-50 p-8 md:p-12 overflow-y-auto"
            >
              <button
                onClick={() => setShowInfo(false)}
                className="absolute top-6 right-6 w-8 h-8 flex items-center justify-center rounded-full hover:bg-ink/5 transition-colors"
              >
                <X size={16} />
              </button>
              <div className="mt-8 space-y-10">
                <div className="aspect-[3/4] rounded-lg overflow-hidden shadow-xl">
                  <img
                    src={painting.imageUrl}
                    alt={painting.title}
                    className="w-full h-full object-cover"
                    referrerPolicy="no-referrer"
                  />
                </div>
                <div className="space-y-6">
                  <div>
                    <div className="text-[9px] font-mono uppercase tracking-widest opacity-30 mb-1.5">
                      Artist
                    </div>
                    <h3 className="text-2xl font-serif">{painting.artist}</h3>
                  </div>
                  <div>
                    <div className="text-[9px] font-mono uppercase tracking-widest opacity-30 mb-1.5">
                      About
                    </div>
                    <p className="text-base leading-relaxed font-serif italic opacity-70">
                      {painting.description}
                    </p>
                  </div>
                  <div className="grid grid-cols-3 gap-4 pt-6 border-t border-ink/10">
                    <div>
                      <div className="text-[9px] font-mono uppercase tracking-widest opacity-30 mb-0.5">
                        Year
                      </div>
                      <div className="text-sm">{painting.year}</div>
                    </div>
                    <div>
                      <div className="text-[9px] font-mono uppercase tracking-widest opacity-30 mb-0.5">
                        Medium
                      </div>
                      <div className="text-sm">{painting.medium}</div>
                    </div>
                    <div>
                      <div className="text-[9px] font-mono uppercase tracking-widest opacity-30 mb-0.5">
                        Location
                      </div>
                      <div className="text-sm">{painting.location}</div>
                    </div>
                  </div>
                </div>
              </div>
            </motion.div>
          </>
        )}
      </AnimatePresence>

      {/* Footer */}
      <footer className="px-5 py-3 md:px-8 md:py-4 flex justify-between items-center z-10 shrink-0">
        <div className="flex items-center gap-4">
          <div
            className="text-[10px] font-semibold opacity-60"
            style={{ fontVariantNumeric: 'tabular-nums' }}
          >
            {String(idx + 1).padStart(2, '0')} /{' '}
            {String(PAINTINGS.length).padStart(2, '0')}
          </div>
          <div className="flex gap-1.5">
            {PAINTINGS.map((_, i) => (
              <button
                key={i}
                onClick={() => goTo(i)}
                className={`w-1.5 h-1.5 rounded-full transition-all ${
                  i === idx
                    ? 'bg-ink scale-125'
                    : 'bg-ink/20 hover:bg-ink/40'
                }`}
              />
            ))}
          </div>
          <button onClick={next} className="group flex items-center gap-1.5">
            <span className="text-[10px] uppercase tracking-widest font-semibold group-hover:translate-x-0.5 transition-transform">
              Next
            </span>
            <ChevronRight size={12} className="opacity-40" />
          </button>
        </div>
        <div className="hidden md:block text-[8px] font-mono uppercase tracking-[0.3em] opacity-15">
          Immersive Art Experience
        </div>
      </footer>

      {/* Audio */}
      <audio
        ref={audioRef}
        loop
        muted={muted}
        onPlay={() => setPlaying(true)}
        onPause={() => setPlaying(false)}
      />
    </div>
  );
}
