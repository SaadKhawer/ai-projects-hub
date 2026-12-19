import { useEffect, useState, type MouseEvent } from 'react';
import {
  motion,
  useMotionValue,
  useReducedMotion,
  useSpring,
  useTransform,
} from 'framer-motion';
import { Clock, MoreHorizontal, Pause, Play, Star, Video, Volume2 } from 'lucide-react';

/**
 * Easy-to-swap participant configuration.
 * Add a real photo URL to `imageUrl` for any tile to replace the built-in illustrated portrait.
 */
export interface HeroParticipant {
  id: string;
  name: string;
  positionClass: string;
  floatDelay: number;
  floatRange: number;
  parallaxFactor: number;
  ringAccent?: boolean;
  bgGradient: string;
  hairColor: string;
  skinTone: string;
  shirtColor: string;
  glasses?: boolean;
  imageUrl?: string;
}

const HERO_PARTICIPANTS: HeroParticipant[] = [
  {
    id: 'conrad',
    name: 'Conrad',
    positionClass: 'left-0 top-10 sm:left-1 sm:top-10',
    floatDelay: 0,
    floatRange: 7,
    parallaxFactor: 14,
    ringAccent: true,
    bgGradient: 'linear-gradient(135deg, #F3E8E2 0%, #DFD3CA 100%)',
    hairColor: '#2B211E',
    skinTone: '#F2C7AE',
    shirtColor: '#2C5166',
    glasses: true,
  },
  {
    id: 'elena',
    name: 'Elena',
    positionClass: 'right-0 top-12 sm:right-1 sm:top-12',
    floatDelay: 0.9,
    floatRange: 8,
    parallaxFactor: -12,
    bgGradient: 'linear-gradient(135deg, #E8DDD4 0%, #CBBFB6 100%)',
    hairColor: '#3A2C26',
    skinTone: '#F3CDB8',
    shirtColor: '#1E1F26',
    glasses: true,
  },
  {
    id: 'maya',
    name: 'Maya',
    positionClass: 'left-0 bottom-10 sm:left-1 sm:bottom-10',
    floatDelay: 1.4,
    floatRange: 6,
    parallaxFactor: 10,
    bgGradient: 'linear-gradient(135deg, #EFECE8 0%, #D9D4CC 100%)',
    hairColor: '#1B181A',
    skinTone: '#CE926E',
    shirtColor: '#8B8E94',
    glasses: false,
  },
  {
    id: 'sofia',
    name: 'Sofia',
    positionClass: 'right-0 bottom-6 sm:right-1 sm:bottom-6',
    floatDelay: 0.5,
    floatRange: 7,
    parallaxFactor: -14,
    bgGradient: 'linear-gradient(135deg, #273B47 0%, #1B2933 100%)',
    hairColor: '#694A35',
    skinTone: '#F4CEB9',
    shirtColor: '#EFEFEF',
    glasses: true,
  },
];

// Normalized bar heights creating an authentic meeting-speech waveform cadence
const WAVEFORM_HEIGHTS = [
  18, 28, 14, 38, 24, 46, 20, 56, 30, 42, 16, 62, 34, 22, 48, 68, 26, 52, 32,
  18, 64, 36, 44, 20, 58, 28, 40, 22, 50, 30, 16, 38, 24, 32, 18, 26, 14, 22,
];

const LIVE_TYPING_TEXT = 'The only thing left is to get the final illustration, ';
const FADING_TAIL = 'and';

function AvatarIllustration({ participant, size = 56 }: { participant: HeroParticipant; size?: number }) {
  if (participant.imageUrl) {
    return (
      <img
        src={participant.imageUrl}
        alt={participant.name}
        className="h-full w-full object-cover"
      />
    );
  }

  return (
    <svg
      viewBox="0 0 80 80"
      width={size}
      height={size}
      className="h-full w-full"
      aria-hidden="true"
    >
      {/* Shoulders / torso */}
      <path
        d="M16 80 C18 60, 28 54, 40 54 C52 54, 62 60, 64 80 Z"
        fill={participant.shirtColor}
      />
      {/* Neck */}
      <rect x="34" y="45" width="12" height="12" rx="5" fill={participant.skinTone} />
      {/* Back hair for long-hair silhouettes */}
      {participant.id !== 'conrad' && (
        <path
          d="M21 36 C20 20, 60 20, 59 36 L61 58 C53 56, 27 56, 19 58 Z"
          fill={participant.hairColor}
        />
      )}
      {/* Face */}
      <ellipse cx="40" cy="34" rx="14" ry="16" fill={participant.skinTone} />
      {/* Front Hair */}
      <path
        d={
          participant.id === 'conrad'
            ? 'M25 30 C25 16, 55 15, 55 30 C51 23, 29 23, 25 30 Z'
            : 'M25 31 C27 16, 53 16, 55 31 C49 24, 33 22, 25 31 Z'
        }
        fill={participant.hairColor}
      />
      {/* Eyes */}
      <circle cx="34.5" cy="33" r="1.7" fill="#18181B" />
      <circle cx="45.5" cy="33" r="1.7" fill="#18181B" />
      {/* Subtle smile */}
      <path
        d="M35.5 40.5 Q40 43.5 44.5 40.5"
        fill="none"
        stroke="#8C5342"
        strokeWidth="1.6"
        strokeLinecap="round"
      />
      {/* Glasses */}
      {participant.glasses && (
        <g stroke="#27272A" strokeWidth="1.4" fill="none">
          <rect x="29.5" y="29.5" width="9" height="7" rx="2.2" />
          <rect x="41.5" y="29.5" width="9" height="7" rx="2.2" />
          <line x1="38.5" y1="33" x2="41.5" y2="33" />
        </g>
      )}
    </svg>
  );
}

function SparkleStar({ className }: { className?: string }) {
  return (
    <svg viewBox="0 0 24 24" fill="none" className={className} aria-hidden="true">
      <defs>
        <linearGradient id="livoSparkleGrad" x1="0%" y1="0%" x2="100%" y2="100%">
          <stop offset="0%" stopColor="#8B5CF6" />
          <stop offset="55%" stopColor="#EC4899" />
          <stop offset="100%" stopColor="#FB923C" />
        </linearGradient>
      </defs>
      <path
        d="M12 2L14.2 9.2L21.5 11.5L14.2 13.8L12 21L9.8 13.8L2.5 11.5L9.8 9.2L12 2Z"
        fill="url(#livoSparkleGrad)"
      />
      <circle cx="18.5" cy="5.5" r="1.3" fill="url(#livoSparkleGrad)" />
    </svg>
  );
}

function formatTimer(totalSeconds: number): string {
  const hrs = Math.floor(totalSeconds / 3600);
  const mins = Math.floor((totalSeconds % 3600) / 60);
  const secs = totalSeconds % 60;
  return [hrs, mins, secs].map((n) => String(n).padStart(2, '0')).join(':');
}

export function HeroAnalysisVisual() {
  const shouldReduceMotion = useReducedMotion();
  const [paused, setPaused] = useState(false);
  const [elapsedSeconds, setElapsedSeconds] = useState(339); // 00:05:39
  const [typedCount, setTypedCount] = useState(LIVE_TYPING_TEXT.length);

  // Subtle mouse-move parallax using spring-smoothed GPU transforms
  const pointerX = useMotionValue(0);
  const pointerY = useMotionValue(0);
  const smoothX = useSpring(pointerX, { stiffness: 120, damping: 24 });
  const smoothY = useSpring(pointerY, { stiffness: 120, damping: 24 });

  const phoneRotateY = useTransform(smoothX, [-1, 1], [-2.5, 2.5]);
  const phoneRotateX = useTransform(smoothY, [-1, 1], [2, -2]);
  const cardParallaxX = useTransform(smoothX, [-1, 1], [-8, 8]);
  const cardParallaxY = useTransform(smoothY, [-1, 1], [-6, 6]);
  const tilePosParallaxX = useTransform(smoothX, [-1, 1], [-12, 12]);
  const tileNegParallaxX = useTransform(smoothX, [-1, 1], [12, -12]);
  const tileParallaxY = useTransform(smoothY, [-1, 1], [-9, 9]);

  const handleMouseMove = (e: MouseEvent<HTMLDivElement>) => {
    if (shouldReduceMotion) return;
    const rect = e.currentTarget.getBoundingClientRect();
    const nx = ((e.clientX - rect.left) / rect.width) * 2 - 1;
    const ny = ((e.clientY - rect.top) / rect.height) * 2 - 1;
    pointerX.set(nx);
    pointerY.set(ny);
  };

  const handleMouseLeave = () => {
    pointerX.set(0);
    pointerY.set(0);
  };

  // Gentle live timer increment
  useEffect(() => {
    if (paused || shouldReduceMotion) return;
    const id = window.setInterval(() => {
      setElapsedSeconds((prev) => (prev >= 375 ? 339 : prev + 1));
    }, 1000);
    return () => window.clearInterval(id);
  }, [paused, shouldReduceMotion]);

  // Live typing cycle for the overlapping insight card
  useEffect(() => {
    if (paused || shouldReduceMotion) {
      setTypedCount(LIVE_TYPING_TEXT.length);
      return;
    }
    let idx = 18;
    let holdTicks = 0;
    const id = window.setInterval(() => {
      if (idx < LIVE_TYPING_TEXT.length) {
        idx += 1;
        setTypedCount(idx);
      } else if (holdTicks < 28) {
        holdTicks += 1;
      } else {
        idx = 10;
        holdTicks = 0;
        setTypedCount(idx);
      }
    }, 55);
    return () => window.clearInterval(id);
  }, [paused, shouldReduceMotion]);

  return (
    <motion.div
      onMouseMove={handleMouseMove}
      onMouseLeave={handleMouseLeave}
      initial={shouldReduceMotion ? false : { opacity: 0, y: 18 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.45, delay: 0.2 }}
      className="relative mx-auto flex min-h-[520px] w-full max-w-[590px] items-center justify-center py-6 sm:min-h-[560px]"
    >
      {/* Curved Connector Line + Floating Sparkle Node (desktop/tablet) */}
      <svg
        viewBox="0 0 150 120"
        className="pointer-events-none absolute left-[46px] top-[128px] z-20 hidden h-28 w-36 sm:block"
        fill="none"
        aria-hidden="true"
      >
        <defs>
          <linearGradient id="connectorCurveGrad" x1="0%" y1="0%" x2="100%" y2="100%">
            <stop offset="0%" stopColor="#FB923C" stopOpacity="0.65" />
            <stop offset="55%" stopColor="#EC4899" stopOpacity="0.7" />
            <stop offset="100%" stopColor="#8B5CF6" stopOpacity="0.75" />
          </linearGradient>
        </defs>
        <motion.path
          d="M 14 4 C 16 56, 48 86, 118 94"
          stroke="url(#connectorCurveGrad)"
          strokeWidth="1.4"
          strokeLinecap="round"
          strokeDasharray={210}
          initial={shouldReduceMotion ? false : { strokeDashoffset: 210, opacity: 0 }}
          animate={{ strokeDashoffset: 0, opacity: 1 }}
          transition={{ duration: 0.9, delay: 0.45, ease: 'easeOut' }}
        />
      </svg>

      {/* Gradient Sparkle Node sitting along the curved connector */}
      <motion.div
        aria-hidden="true"
        initial={shouldReduceMotion ? false : { scale: 0, opacity: 0 }}
        animate={
          shouldReduceMotion
            ? { opacity: 1 }
            : { scale: 1, opacity: 1, y: [-3, 3, -3] }
        }
        transition={{
          scale: { duration: 0.35, delay: 0.85 },
          y: { duration: 4.2, repeat: Infinity, ease: 'easeInOut' },
        }}
        className="pointer-events-none absolute left-[72px] top-[188px] z-30 hidden h-7 w-7 items-center justify-center rounded-full shadow-[0_6px_18px_rgba(236,72,153,0.45)] sm:flex"
        style={{ background: 'linear-gradient(135deg, #8B5CF6 0%, #EC4899 55%, #FB923C 100%)' }}
      >
        <svg viewBox="0 0 16 16" className="h-3.5 w-3.5 text-white" fill="currentColor">
          <path d="M8 1.5L9.4 6.1L14 7.5L9.4 8.9L8 13.5L6.6 8.9L2 7.5L6.6 6.1L8 1.5Z" />
        </svg>
      </motion.div>

      {/* Four Rounded-Square Floating Video Participant Tiles */}
      <div className="pointer-events-none absolute inset-0 hidden sm:block">
        {HERO_PARTICIPANTS.map((p) => (
          <motion.div
            key={p.id}
            style={{
              x: p.parallaxFactor > 0 ? tilePosParallaxX : tileNegParallaxX,
              y: tileParallaxY,
            }}
            initial={shouldReduceMotion ? false : { opacity: 0, scale: 0.92 }}
            animate={{ opacity: 1, scale: 1 }}
            transition={{ duration: 0.4, delay: 0.25 + p.floatDelay * 0.1 }}
            className={`absolute z-10 ${p.positionClass}`}
          >
            {/* Staggered idle floating translateY loop */}
            <motion.div
              animate={
                shouldReduceMotion
                  ? undefined
                  : { y: [-p.floatRange, p.floatRange, -p.floatRange] }
              }
              transition={{
                duration: 4.5 + p.floatDelay,
                repeat: Infinity,
                ease: 'easeInOut',
                delay: p.floatDelay,
              }}
              className="relative h-[82px] w-[104px] overflow-hidden rounded-[20px] shadow-[0_14px_34px_rgba(17,17,24,0.12)]"
              style={{
                background: p.bgGradient,
                padding: p.ringAccent ? '2px' : '0px',
                backgroundImage: p.ringAccent
                  ? 'linear-gradient(135deg, rgba(139,92,246,0.45), rgba(251,146,60,0.45))'
                  : undefined,
              }}
            >
              <div
                className="relative h-full w-full overflow-hidden rounded-[18px]"
                style={{ background: p.bgGradient }}
              >
                <AvatarIllustration participant={p} size={96} />
                {/* Bottom mini mic + camera pills */}
                <div className="absolute inset-x-0 bottom-1.5 flex items-center justify-center gap-1.5">
                  <span className="flex h-5 w-5 items-center justify-center rounded-full bg-black/35 text-white/95 backdrop-blur-md">
                    <Volume2 size={10} strokeWidth={2} />
                  </span>
                  <span className="flex h-5 w-5 items-center justify-center rounded-full bg-black/35 text-white/95 backdrop-blur-md">
                    <Video size={10} strokeWidth={2} />
                  </span>
                </div>
              </div>
            </motion.div>
          </motion.div>
        ))}
      </div>

      {/* Central Dark Phone-Style Meeting Card */}
      <motion.div
        style={shouldReduceMotion ? undefined : { rotateY: phoneRotateY, rotateX: phoneRotateX }}
        className="relative z-20 w-[256px] overflow-visible sm:w-[270px]"
      >
        {/* Top-Right Floating G2-Style Rating Badge */}
        <motion.div
          initial={shouldReduceMotion ? false : { opacity: 0, y: -8, scale: 0.94 }}
          animate={
            shouldReduceMotion
              ? { opacity: 1 }
              : { opacity: 1, scale: 1, y: [-2, 3, -2] }
          }
          transition={{
            opacity: { duration: 0.35, delay: 0.45 },
            y: { duration: 5, repeat: Infinity, ease: 'easeInOut' },
          }}
          className="absolute -right-2 -top-5 z-40 flex items-center gap-2 rounded-[16px] border border-white/80 bg-white/95 px-3 py-2 shadow-[0_12px_32px_rgba(17,17,24,0.12)] backdrop-blur-md sm:-right-8"
        >
          <span
            className="flex h-6 w-6 shrink-0 items-center justify-center rounded-full text-[10px] font-bold text-white"
            style={{ background: 'linear-gradient(135deg, #8B5CF6, #EC4899)' }}
          >
            G²
          </span>
          <div className="flex flex-col leading-tight">
            <div className="flex items-center gap-1">
              <div className="flex items-center gap-0.5 text-[#A855F7]">
                {Array.from({ length: 5 }).map((_, i) => (
                  <Star key={i} size={9} fill="currentColor" strokeWidth={0} />
                ))}
              </div>
              <span className="font-mono text-[10px] font-bold text-[#111118] tabular-nums">5.0 / 5.0</span>
            </div>
            <span className="text-[9px] font-medium text-[#767588]">#1 Rated • 6,000+ Reviews</span>
          </div>
        </motion.div>

        {/* Phone Body */}
        <div className="relative overflow-hidden rounded-[28px] bg-white shadow-[0_24px_64px_rgba(17,17,24,0.13)] ring-1 ring-black/[0.06]">
          {/* Upper Dark Audio Header */}
          <div className="bg-[#0B0B0F] px-5 pb-4 pt-6 text-white">
            <div className="flex items-start justify-between gap-3">
              <p className="text-[18px] font-medium leading-[1.2] tracking-[-0.02em] text-white">
                End-of-Sprint
                <br />
                Meeting
              </p>
              <span className="flex h-8 w-8 items-center justify-center rounded-full bg-white/10 text-white/75">
                <MoreHorizontal size={15} />
              </span>
            </div>

            {/* Animated Audio Waveform + Moving Red Playhead */}
            <div className="relative mt-6 h-16 overflow-hidden">
              <div className="flex h-full items-center justify-between gap-[3px]">
                {WAVEFORM_HEIGHTS.map((h, i) => {
                  const isActiveZone = i < 24;
                  return (
                    <motion.span
                      key={i}
                      className="w-[2px] origin-center rounded-full"
                      style={{
                        height: `${h}%`,
                        backgroundColor: isActiveZone
                          ? 'rgba(255,255,255,0.86)'
                          : 'rgba(255,255,255,0.28)',
                      }}
                      animate={
                        paused || shouldReduceMotion
                          ? { scaleY: 1 }
                          : { scaleY: [0.68, 1.18, 0.78, 1.05, 0.68] }
                      }
                      transition={{
                        duration: 1.4 + (i % 5) * 0.22,
                        repeat: Infinity,
                        ease: 'easeInOut',
                        delay: (i % 7) * 0.1,
                      }}
                    />
                  );
                })}
              </div>

              {/* Moving Red Playhead */}
              <motion.div
                aria-hidden="true"
                className="pointer-events-none absolute bottom-0 top-0 w-[1.5px] bg-[#EF4444]"
                animate={
                  paused || shouldReduceMotion
                    ? { left: '62%' }
                    : { left: ['42%', '74%', '42%'] }
                }
                transition={{
                  duration: 9,
                  repeat: Infinity,
                  ease: 'easeInOut',
                }}
              >
                <span className="absolute -left-[2.5px] -top-0.5 h-2 w-2 rounded-full bg-[#EF4444] shadow-[0_0_8px_#EF4444]" />
              </motion.div>
            </div>

            {/* Waveform Timestamp Ruler */}
            <div className="mt-2.5 flex items-center justify-between border-t border-white/10 pt-2 font-mono text-[9px] text-white/45 tabular-nums">
              <span>05:15</span>
              <span>05:30</span>
              <span className="text-white/80">05:45</span>
              <span>06:00</span>
              <span>06:15</span>
            </div>
          </div>

          {/* Timer + Analysing Sparkle Strip */}
          <div className="flex items-center justify-between border-b border-black/[0.06] bg-white px-5 py-3">
            <div className="flex items-center gap-1.5 text-[12px] font-medium text-[#111118]">
              <Clock size={14} strokeWidth={1.75} className="text-[#767588]" />
              <span className="font-mono tabular-nums">{formatTimer(elapsedSeconds)}</span>
            </div>

            <div className="flex items-center gap-1.5 text-[11px] font-medium">
              <motion.div
                animate={
                  paused || shouldReduceMotion
                    ? undefined
                    : { rotate: [0, 18, -12, 0], scale: [1, 1.15, 1] }
                }
                transition={{ duration: 3, repeat: Infinity, ease: 'easeInOut' }}
              >
                <SparkleStar className="h-3.5 w-3.5" />
              </motion.div>
              <span className="bg-gradient-to-r from-[#8B5CF6] via-[#EC4899] to-[#FB923C] bg-clip-text text-transparent">
                Analysing...
              </span>
            </div>
          </div>

          {/* Transcript List Inside Phone */}
          <div className="relative space-y-3 bg-white px-5 pb-10 pt-16 text-left">
            <p className="text-[11.5px] font-medium leading-snug text-[#111118]">
              Perfect. Any blockers on your side, Liam?
            </p>

            <div>
              <p className="text-[10px] font-medium text-[#767588]">
                <span className="text-[#111118]">Sofia</span>
                <span className="ml-2 font-mono tabular-nums">04:34</span>
              </p>
              <p className="mt-0.5 text-[11px] leading-[1.45] text-[#454552]">
                Go with the slim variant. The thick one is only for the web dashboard; mobile uses the lighter style.
              </p>
            </div>

            <div className="opacity-45">
              <p className="text-[10px] font-medium text-[#767588]">
                <span>Conrad</span>
                <span className="ml-2 font-mono tabular-nums">03:55</span>
              </p>
              <p className="mt-0.5 truncate text-[11px] text-[#767588]">
                Quick question — regarding the final release
              </p>
            </div>

            {/* Bottom White Fade + Circular Pause/Play Button */}
            <div className="pointer-events-none absolute inset-x-0 bottom-0 h-14 bg-gradient-to-t from-white via-white/90 to-transparent" />
            <button
              type="button"
              onClick={() => setPaused((p) => !p)}
              aria-label={paused ? 'Resume live waveform preview' : 'Pause live waveform preview'}
              className="absolute bottom-3 left-1/2 flex h-10 w-10 -translate-x-1/2 items-center justify-center rounded-full bg-[#0B0B0F] text-white shadow-[0_8px_20px_rgba(17,17,24,0.28)] transition-transform duration-150 hover:scale-105 active:scale-95"
            >
              {paused ? <Play size={14} fill="currentColor" /> : <Pause size={14} fill="currentColor" />}
            </button>
          </div>
        </div>

        {/* Overlapping White Translucent Chat / Insight Card */}
        <motion.div
          style={shouldReduceMotion ? undefined : { x: cardParallaxX, y: cardParallaxY }}
          initial={shouldReduceMotion ? false : { opacity: 0, x: -16 }}
          animate={{ opacity: 1, x: 0 }}
          transition={{ duration: 0.45, delay: 0.35 }}
          className="relative z-30 -mt-[214px] mb-[104px] ml-1 mr-4 rounded-[20px] border border-white/85 bg-white/95 p-4 shadow-[0_18px_46px_rgba(17,17,24,0.14)] backdrop-blur-xl sm:-ml-12 sm:mr-6"
        >
          <div className="flex items-center gap-2">
            <div
              className="h-7 w-7 shrink-0 overflow-hidden rounded-full border border-black/10"
              style={{ background: HERO_PARTICIPANTS[0].bgGradient }}
            >
              <AvatarIllustration participant={HERO_PARTICIPANTS[0]} size={28} />
            </div>
            <span className="rounded-full bg-[#0B0B0F] px-2.5 py-0.5 text-[10.5px] font-semibold text-white">
              Conrad
            </span>
            <span
              className="inline-flex items-center gap-1 rounded-full px-2 py-0.5 font-mono text-[10px] font-semibold text-white tabular-nums"
              style={{ background: 'linear-gradient(95deg, #8B5CF6 0%, #EC4899 55%, #FB923C 100%)' }}
            >
              <span>|||</span>
              <span>05:45</span>
            </span>
          </div>

          <p className="mt-2.5 text-[12.5px] font-medium leading-[1.4] text-[#111118]">
            <span>{LIVE_TYPING_TEXT.slice(0, typedCount)}</span>
            {typedCount >= LIVE_TYPING_TEXT.length && (
              <span className="text-[#9E9DAE]">{FADING_TAIL}</span>
            )}
            {!paused && !shouldReduceMotion && (
              <span
                aria-hidden="true"
                className="ml-0.5 inline-block h-3.5 w-[1.5px] animate-pulse bg-[#8B5CF6] align-middle"
              />
            )}
          </p>
        </motion.div>
      </motion.div>

      {/* Mobile Compact Participant Strip (keeps layout clean on < 640px) */}
      <div className="mt-4 flex items-center justify-center gap-2 sm:hidden">
        {HERO_PARTICIPANTS.map((p) => (
          <div
            key={p.id}
            className="h-11 w-11 overflow-hidden rounded-[12px] border border-white/80 shadow-soft"
            style={{ background: p.bgGradient }}
            title={p.name}
          >
            <AvatarIllustration participant={p} size={44} />
          </div>
        ))}
      </div>
    </motion.div>
  );
}
