import React, { useCallback, useEffect, useMemo, useState } from 'react';
import {
  ArrowLeft,
  ArrowUpRight,
  Radio,
  Skull,
  Volume2,
  VolumeX,
} from 'lucide-react';
import { horrorAudio } from './audio/horrorAudio';
import { HorrorSceneCanvas, LookZone } from './components/HorrorSceneCanvas';
import { GameVisualBridge, NightShiftGame } from './components/NightShiftGame';
import { SignalWaveform } from './components/SignalWaveform';
import { AshenFogGame } from './components/AshenFogGame';
import { ScreenDistortionOverlay } from './components/ScreenDistortionOverlay';

type AppView = '404' | 'ashen_fog' | 'blood_terminal' | 'soundlab' | 'home';

function getInitialView(): AppView {
  const path = window.location.pathname;
  if (path === '/home') return 'home';
  if (path === '/crimson-house' || path === '/ashen-fog') return 'ashen_fog';
  if (path === '/blood-terminal') return 'blood_terminal';
  if (path === '/audio-lab') return 'soundlab';
  return '404';
}

const VIEW_PATHS: Record<AppView, string> = {
  '404': '/',
  ashen_fog: '/crimson-house',
  blood_terminal: '/blood-terminal',
  soundlab: '/audio-lab',
  home: '/home',
};

const HAUNTED_MESSAGES = [
  'YOU WERE NEVER ALONE...',
  'THE DOOR BEHIND YOU JUST MOVED.',
  'DO NOT ANSWER 104.4 MHZ.',
  'SHE IS STANDING OUTSIDE THE RAIN WINDOW.',
  'TURN AROUND SLOWLY...',
  'HER LAUGH IS COMING FROM INSIDE THE SPEAKER.',
];

function getTunerTranscript(freq: number): { text: string; danger: boolean } {
  if (Math.abs(freq - 104.4) <= 0.25) {
    return {
      text: '[104.4 MHZ INTERCEPT] "...don’t turn on the light... she’s already inside the booth—" *childlike laughter*',
      danger: true,
    };
  }
  if (Math.abs(freq - 91.6) <= 0.35) {
    return {
      text: '[91.6 MHZ] "...night shift operator missing since 03:14 AM... corridor deadbolt found torn open..."',
      danger: false,
    };
  }
  if (Math.abs(freq - 97.2) <= 0.35) {
    return {
      text: '[97.2 MHZ] *heavy breathing* "...if you hear nails on the glass, hold your breath and cut the flashlight..."',
      danger: false,
    };
  }
  if (Math.abs(freq - 101.8) <= 0.35) {
    return {
      text: '[101.8 MHZ] *wet footsteps approaching* "...no signal... no rescue... run before 06:00 AM..."',
      danger: true,
    };
  }
  return {
    text: '[STATIC] Tune slowly toward 104.4 MHz to intercept the lost operator...',
    danger: false,
  };
}

export default function App() {
  const [view, setView] = useState<AppView>(getInitialView);
  const [soundEnabled, setSoundEnabled] = useState(false);
  const [volume, setVolume] = useState(0.8);
  const [reducedMotion, setReducedMotion] = useState(false);

  // 404 haunted state
  const [dialValue, setDialValue] = useState(880);
  const [messageIdx, setMessageIdx] = useState(0);
  const [ambientLook, setAmbientLook] = useState<LookZone>('center');
  const [ambientDoorOpen, setAmbientDoorOpen] = useState(0.14);
  const [ambientWindowEntity, setAmbientWindowEntity] = useState(0.08);
  const [ambientGhostSurge, setAmbientGhostSurge] = useState(0);
  const [transitionBlackout, setTransitionBlackout] = useState(false);
  const [flashWhite, setFlashWhite] = useState(false);
  const [pageShake, setPageShake] = useState(false);
  const [sensitiveHover, setSensitiveHover] = useState(false);

  // Active game bridge state
  const [gameVisuals, setGameVisuals] = useState<GameVisualBridge>({
    lookZone: 'center',
    flashlightOn: true,
    doorOpenAmount: 0,
    doorLocked: false,
    windowShutterClosed: false,
    windowEntityLevel: 0,
    ghostSurge: 0,
    blackout: false,
    sanity: 100,
    holdingBreath: false,
  });

  const lostRoute = useMemo(() => {
    const path = window.location.pathname;
    return path && path !== '/' ? path : '/unknown-sector-404';
  }, []);

  const navigateTo = useCallback((nextView: AppView) => {
    horrorAudio.stopRadioStatic();
    horrorAudio.setPocketRadioProximity(0);
    setSensitiveHover(false);
    setView(nextView);
    const targetPath = VIEW_PATHS[nextView];
    if (nextView !== '404' || window.location.pathname === '/home' || window.location.pathname === '/crimson-house' || window.location.pathname === '/ashen-fog' || window.location.pathname === '/blood-terminal' || window.location.pathname === '/audio-lab') {
      if (window.location.pathname !== targetPath) {
        window.history.pushState({}, '', targetPath);
      }
    }
    window.scrollTo({ top: 0, behavior: 'smooth' });
  }, []);

  useEffect(() => {
    const onPopState = () => {
      horrorAudio.stopRadioStatic();
      horrorAudio.setPocketRadioProximity(0);
      setView(getInitialView());
    };
    window.addEventListener('popstate', onPopState);
    return () => window.removeEventListener('popstate', onPopState);
  }, []);

  const toggleSound = useCallback(() => {
    const next = horrorAudio.toggle();
    setSoundEnabled(next);
    if (next) {
      // Immediate subtle haunted welcome sting
      setTimeout(() => horrorAudio.playGhostWhisper(-0.35), 250);
    }
  }, []);

  // Cycle haunted messages + random creepy 404 ambient events
  useEffect(() => {
    if (view !== '404') return;

    const msgTimer = window.setInterval(() => {
      setMessageIdx((i) => (i + 1) % HAUNTED_MESSAGES.length);
    }, 4500);

    const hauntTimer = window.setInterval(() => {
      const roll = Math.random();
      if (roll < 0.28) {
        // Corridor door creaks open a bit + wet squish step
        setAmbientDoorOpen(0.45 + Math.random() * 0.28);
        setAmbientLook('left');
        horrorAudio.playDoorCreak(-0.75);
        setTimeout(() => horrorAudio.playSquishScare(-0.6), 450);
        setTimeout(() => {
          setAmbientDoorOpen(0.14);
          setAmbientLook('center');
        }, 2600);
      } else if (roll < 0.56) {
        // Girl ghost laugh & window apparition
        setAmbientWindowEntity(0.82);
        setAmbientLook('right');
        horrorAudio.playGirlGhostLaugh(0.68, 0.95);
        setTimeout(() => horrorAudio.playWindowScratch(0.75), 550);
        setTimeout(() => {
          setAmbientWindowEntity(0.08);
          setAmbientLook('center');
        }, 2800);
      } else if (roll < 0.85) {
        // Sudden 404 Micro-Jumpscare + Page Shake!
        horrorAudio.playMicroJumpscare();
        setTimeout(() => horrorAudio.playGirlGhostLaugh(0, 0.95), 90);
        setAmbientGhostSurge(0.85);
        if (!reducedMotion) {
          setPageShake(true);
          setFlashWhite(true);
          setTimeout(() => setFlashWhite(false), 120);
          setTimeout(() => setPageShake(false), 500);
        }
        setTimeout(() => setAmbientGhostSurge(0), 360);
      }
    }, 6800);

    return () => {
      clearInterval(msgTimer);
      clearInterval(hauntTimer);
    };
  }, [view, reducedMotion]);

  const handleDialChange = (val: number) => {
    setDialValue(val);
    const mhz = val / 10;
    horrorAudio.updateRadioTuning(mhz, true);

    if (Math.abs(mhz - 104.4) <= 0.15) {
      horrorAudio.playMicroJumpscare();
      setTimeout(() => horrorAudio.playGirlGhostLaugh(0, 1.05), 110);
      setAmbientGhostSurge(0.9);
      setAmbientWindowEntity(0.95);
      if (!reducedMotion) {
        setFlashWhite(true);
        setPageShake(true);
        setTimeout(() => setFlashWhite(false), 140);
        setTimeout(() => setPageShake(false), 520);
      }
      setTimeout(() => {
        setAmbientGhostSurge(0);
        setAmbientWindowEntity(0.12);
      }, 950);
    }
  };

  const enterTheNight = () => {
    if (!soundEnabled) {
      horrorAudio.enable();
      setSoundEnabled(true);
    }
    horrorAudio.stopRadioStatic();
    horrorAudio.playOtherworldSiren();
    setTimeout(() => horrorAudio.playGirlGhostLaugh(0, 1.05), 350);
    setTransitionBlackout(true);
    setAmbientGhostSurge(0.9);
    setTimeout(() => {
      setAmbientGhostSurge(0);
      setTransitionBlackout(false);
      navigateTo('ashen_fog');
    }, 950);
  };

  const currentFreq = Number((dialValue / 10).toFixed(1));
  const transcript = getTunerTranscript(currentFreq);
  const danger404 = Math.abs(currentFreq - 104.4) <= 0.35 ? 0.85 : 0.25;

  const sceneProps =
    view === 'blood_terminal'
      ? {
          mode: 'game' as const,
          ...gameVisuals,
          reducedMotion,
        }
      : view === 'home'
      ? {
          mode: 'home' as const,
          lookZone: 'center' as LookZone,
          flashlightOn: false,
          doorOpenAmount: 0,
          doorLocked: true,
          windowShutterClosed: false,
          windowEntityLevel: 0,
          ghostSurge: 0,
          blackout: false,
          sanity: 100,
          reducedMotion,
        }
      : {
          mode: '404' as const,
          lookZone: ambientLook,
          flashlightOn: true,
          doorOpenAmount: ambientDoorOpen,
          doorLocked: false,
          windowShutterClosed: false,
          windowEntityLevel: ambientWindowEntity,
          ghostSurge: ambientGhostSurge,
          blackout: transitionBlackout,
          sanity: danger404 > 0.5 ? 50 : 88,
          reducedMotion,
        };

  return (
    <div
      className={`relative min-h-screen flex flex-col bg-[#050507] text-[#e5e2dc] overflow-x-hidden ${
        pageShake ? 'animate-camera-shake' : ''
      }`}
    >
      {/* Real-time Procedural Horror Background Scene */}
      <HorrorSceneCanvas {...sceneProps} />

      {/* Atmospheric Film Grain, Scanlines & Vignette */}
      <div className="fixed inset-0 horror-scanlines opacity-55 z-10" aria-hidden="true" />
      <div className="fixed inset-0 horror-grain opacity-35 z-10" aria-hidden="true" />
      <div className="fixed inset-0 horror-vignette z-10" aria-hidden="true" />

      {/* Unstable Haunted Screen Distortion Overlay (Random + Sensitive Hover) */}
      <ScreenDistortionOverlay
        activeHover={sensitiveHover}
        reducedMotion={reducedMotion}
        soundEnabled={soundEnabled}
        inGame={view === 'ashen_fog' || view === 'blood_terminal'}
      />

      {/* Scary Strobe Flash / Blackout Transition Layer */}
      {flashWhite && (
        <div className="fixed inset-0 bg-red-100/30 z-40 pointer-events-none" aria-hidden="true" />
      )}
      {transitionBlackout && (
        <div
          className="fixed inset-0 bg-black/95 z-50 flex items-center justify-center pointer-events-none"
          aria-hidden="true"
        >
          <p className="font-display text-2xl md:text-4xl tracking-[0.28em] text-red-500 animate-glitch-title">
            ENTERING THE NIGHT...
          </p>
        </div>
      )}

      {/* Clean 3-Zone Top Bar */}
      <header className="relative z-30 border-b border-red-950/50 bg-black/70 backdrop-blur-md">
        <div className="mx-auto max-w-6xl px-4 md:px-6 h-16 flex items-center justify-between gap-4">
          <button
            type="button"
            onClick={() => navigateTo('404')}
            onMouseEnter={() => setSensitiveHover(true)}
            onMouseLeave={() => setSensitiveHover(false)}
            className="font-display text-base md:text-lg font-bold tracking-[0.18em] text-stone-100 hover:text-red-400 transition-colors whitespace-nowrap shrink-0"
          >
            NO SIGNAL 404
          </button>

          <nav className="hidden md:flex items-center gap-5 text-sm font-medium text-stone-400" aria-label="Primary navigation">
            <button
              type="button"
              onClick={() => navigateTo('404')}
              className={`hover:text-white transition-colors whitespace-nowrap shrink-0 ${
                view === '404' ? 'text-red-400 underline underline-offset-8' : ''
              }`}
            >
              Signal 404
            </button>
            <button
              type="button"
              onClick={() => navigateTo('ashen_fog')}
              className={`hover:text-white transition-colors whitespace-nowrap shrink-0 ${
                view === 'ashen_fog' ? 'text-red-400 underline underline-offset-8' : ''
              }`}
            >
              3D Crimson House
            </button>
            <button
              type="button"
              onClick={() => navigateTo('blood_terminal')}
              className={`hover:text-white transition-colors whitespace-nowrap shrink-0 ${
                view === 'blood_terminal' ? 'text-red-400 underline underline-offset-8' : ''
              }`}
            >
              Blood Terminal
            </button>
            <button
              type="button"
              onClick={() => navigateTo('soundlab')}
              className={`hover:text-white transition-colors whitespace-nowrap shrink-0 ${
                view === 'soundlab' ? 'text-red-400 underline underline-offset-8' : ''
              }`}
            >
              Audio Lab
            </button>
            <button
              type="button"
              onClick={() => navigateTo('home')}
              className={`hover:text-white transition-colors whitespace-nowrap shrink-0 ${
                view === 'home' ? 'text-amber-300 underline underline-offset-8' : ''
              }`}
            >
              Safe Home
            </button>
          </nav>

          <div className="flex items-center gap-2 shrink-0">
            <a
              href="/this-does-not-exist"
              onMouseEnter={() => setSensitiveHover(true)}
              onMouseLeave={() => setSensitiveHover(false)}
              className="hidden sm:inline-flex items-center gap-1 px-2.5 py-2 text-[11px] font-mono-tabular border border-red-950 bg-black/80 text-red-400 hover:border-red-600 hover:text-red-200 transition-colors whitespace-nowrap shrink-0"
            >
              Test 404 URL
            </a>
            <button
              type="button"
              onClick={toggleSound}
              onMouseEnter={() => setSensitiveHover(true)}
              onMouseLeave={() => setSensitiveHover(false)}
              aria-pressed={soundEnabled}
              className={`inline-flex items-center gap-2 px-3.5 py-2 text-xs font-semibold border transition-colors whitespace-nowrap shrink-0 ${
                soundEnabled
                  ? 'border-red-600 bg-red-950/75 text-red-100 shadow-[0_0_20px_rgba(220,38,38,0.35)]'
                  : 'border-stone-700 bg-stone-950/90 text-stone-300 hover:border-red-700 hover:text-white'
              }`}
            >
              {soundEnabled ? <Volume2 className="w-4 h-4 text-red-400" /> : <VolumeX className="w-4 h-4" />}
              {soundEnabled ? 'Sound: ON' : 'Sound: OFF'}
            </button>
          </div>
        </div>
        {/* Mobile navigation strip */}
        <nav
          className="flex md:hidden items-center gap-2 overflow-x-auto px-3 py-2 border-t border-red-950/40 text-xs font-medium text-stone-300"
          aria-label="Mobile navigation"
        >
          {[
            { id: '404' as const, label: 'Signal 404' },
            { id: 'ashen_fog' as const, label: '3D Crimson House' },
            { id: 'blood_terminal' as const, label: 'Blood Terminal' },
            { id: 'soundlab' as const, label: 'Audio Lab' },
            { id: 'home' as const, label: 'Safe Home' },
          ].map((item) => (
            <button
              key={item.id}
              type="button"
              onClick={() => navigateTo(item.id)}
              className={`px-2.5 py-1 border whitespace-nowrap shrink-0 transition-colors ${
                view === item.id
                  ? item.id === 'home'
                    ? 'border-amber-500/70 bg-amber-950/50 text-amber-200'
                    : 'border-red-600/80 bg-red-950/60 text-red-200'
                  : 'border-stone-800 bg-black/70 hover:text-white'
              }`}
            >
              {item.label}
            </button>
          ))}
          <a
            href="/this-does-not-exist"
            className="px-2.5 py-1 border border-red-950 bg-black/80 text-red-400 whitespace-nowrap shrink-0"
          >
            Test 404
          </a>
        </nav>
      </header>

      {/* Main Views */}
      <main className="relative z-20 flex-1 flex flex-col justify-center">
        {view === '404' && (
          <section className="mx-auto w-full max-w-4xl px-4 py-10 md:py-14 flex flex-col items-center text-center">
            <div className="flex items-center gap-3 text-xs font-mono-tabular tracking-[0.22em] text-stone-400 uppercase">
              <span>The Last Light</span>
              <span aria-hidden="true">/</span>
              <span className="text-red-400">Unknown Frequency 404</span>
            </div>

            <h1
              onMouseEnter={() => setSensitiveHover(true)}
              onMouseLeave={() => setSensitiveHover(false)}
              className="font-display mt-3 text-5xl sm:text-7xl md:text-8xl font-black tracking-[0.06em] text-stone-100 leading-[0.95] animate-glitch-title cursor-default"
            >
              NO SIGNAL
              <span className="block text-red-600 mt-1">404</span>
            </h1>

            <p className="mt-4 font-mono-tabular text-xs sm:text-sm tracking-[0.14em] text-red-300/90">
              THERE IS NO WAY BACK...... if you enter, you vanish.
            </p>

            {/* Iconic Blood Warning Plaque */}
            <div
              role="note"
              onMouseEnter={() => setSensitiveHover(true)}
              onMouseLeave={() => setSensitiveHover(false)}
              className="relative mt-6 px-7 py-3.5 border border-red-800/80 bg-gradient-to-b from-red-950/85 to-black/90 shadow-[0_0_40px_rgba(185,28,28,0.35)] cursor-default"
            >
              <p className="font-display text-sm sm:text-base font-bold tracking-[0.16em] text-red-200 uppercase">
                DO NOT TURN ON THE SOUND!
              </p>
              {/* Realistic crimson blood drips */}
              <span
                aria-hidden="true"
                className="absolute left-6 -bottom-5 w-1.5 h-5 bg-gradient-to-b from-red-600 to-red-950 rounded-b-full animate-blood-drip"
              />
              <span
                aria-hidden="true"
                className="absolute right-10 -bottom-7 w-1 h-7 bg-gradient-to-b from-red-600 to-red-950 rounded-b-full animate-blood-drip"
                style={{ animationDelay: '1.6s' }}
              />
            </div>

            {/* Live Haunted Transmission Line */}
            <div
              aria-live="polite"
              className="mt-8 font-mono-tabular text-xs sm:text-sm tracking-[0.2em] text-red-400 min-h-[1.5rem]"
            >
              {HAUNTED_MESSAGES[messageIdx]}
            </div>

            <p className="mt-3 text-sm sm:text-base text-stone-300 max-w-xl leading-relaxed">
              The signal has vanished. Something is still transmitting from inside the dark room.
            </p>

            <p className="mt-2 text-xs text-stone-400 max-w-lg leading-relaxed">
              <strong className="text-stone-200">404 — Page Not Found:</strong> The route{' '}
              <code className="font-mono-tabular text-red-300">{lostRoute}</code> does not exist on this station.
              Escape safely back to Home, or enter the cursed manor below.
            </p>

            {/* Primary CTA + Safe Escape */}
            <div className="mt-7 flex flex-wrap items-center justify-center gap-4">
              <button
                type="button"
                onClick={enterTheNight}
                onMouseEnter={() => setSensitiveHover(true)}
                onMouseLeave={() => setSensitiveHover(false)}
                onFocus={() => setSensitiveHover(true)}
                onBlur={() => setSensitiveHover(false)}
                className="inline-flex items-center gap-2.5 px-7 py-3.5 bg-red-700 hover:bg-red-600 text-white text-sm font-semibold tracking-[0.14em] uppercase shadow-[0_0_38px_rgba(220,38,38,0.55)] transition-all whitespace-nowrap shrink-0"
              >
                Enter The Night
                <ArrowUpRight className="w-4 h-4" />
              </button>

              <button
                type="button"
                onClick={() => navigateTo('home')}
                className="inline-flex items-center gap-2 px-6 py-3.5 border border-stone-700 bg-black/70 hover:border-stone-400 text-stone-300 hover:text-white text-sm font-medium transition-colors whitespace-nowrap shrink-0"
              >
                <ArrowLeft className="w-4 h-4" />
                Return Home Safely
              </button>
            </div>

            {/* Easy 1-Click Mode & Route Navigator */}
            <div className="mt-7 w-full max-w-3xl grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-2.5 text-left">
              <button
                type="button"
                onClick={() => navigateTo('ashen_fog')}
                onMouseEnter={() => setSensitiveHover(true)}
                onMouseLeave={() => setSensitiveHover(false)}
                className="p-3.5 border border-red-900/70 bg-black/80 hover:border-red-500 hover:bg-red-950/35 transition-colors"
              >
                <div className="text-xs font-bold text-red-400 tracking-wide uppercase">3D Crimson House</div>
                <div className="text-[11px] text-stone-400 mt-1">Fatal Frame II Camera Obscura manor</div>
              </button>
              <button
                type="button"
                onClick={() => navigateTo('blood_terminal')}
                onMouseEnter={() => setSensitiveHover(true)}
                onMouseLeave={() => setSensitiveHover(false)}
                className="p-3.5 border border-stone-800 bg-black/80 hover:border-red-500 hover:bg-red-950/25 transition-colors"
              >
                <div className="text-xs font-bold text-amber-300 tracking-wide uppercase">Blood Terminal</div>
                <div className="text-[11px] text-stone-400 mt-1">Night shift watch &amp; sanity runes</div>
              </button>
              <button
                type="button"
                onClick={() => navigateTo('soundlab')}
                className="p-3.5 border border-stone-800 bg-black/80 hover:border-red-500 hover:bg-red-950/25 transition-colors"
              >
                <div className="text-xs font-bold text-cyan-300 tracking-wide uppercase">Horror Audio Lab</div>
                <div className="text-[11px] text-stone-400 mt-1">Girl ghost laugh, sirens &amp; scares</div>
              </button>
              <a
                href="/this-does-not-exist"
                onMouseEnter={() => setSensitiveHover(true)}
                onMouseLeave={() => setSensitiveHover(false)}
                className="p-3.5 border border-stone-800 bg-black/80 hover:border-red-500 hover:bg-red-950/25 transition-colors block"
              >
                <div className="text-xs font-bold text-rose-300 tracking-wide uppercase">Verify HTTP 404</div>
                <div className="text-[11px] text-stone-400 mt-1">Open /this-does-not-exist (status 404)</div>
              </a>
            </div>

            {/* Emergency Receiver Dial + Live Audio Oscilloscope */}
            <div
              onMouseEnter={() => setSensitiveHover(true)}
              onMouseLeave={() => setSensitiveHover(false)}
              className="mt-9 w-full max-w-xl border border-red-950/70 bg-black/80 backdrop-blur-md p-5 text-left shadow-[0_0_50px_rgba(0,0,0,0.75)]"
            >
              <div className="flex items-center justify-between gap-4 mb-3">
                <label
                  htmlFor="frequencyDial"
                  className="inline-flex items-center gap-2 text-xs font-semibold tracking-[0.16em] text-stone-300 uppercase"
                >
                  <Radio className="w-4 h-4 text-red-500" />
                  Emergency Receiver Dial
                </label>
                <span className="font-mono-tabular text-sm font-bold text-red-400">
                  {currentFreq.toFixed(1)} MHz
                </span>
              </div>

              <SignalWaveform soundEnabled={soundEnabled} dangerLevel={danger404} />

              <input
                id="frequencyDial"
                type="range"
                min={880}
                max={1080}
                step={2}
                value={dialValue}
                onChange={(e) => handleDialChange(Number(e.target.value))}
                onPointerUp={() => horrorAudio.stopRadioStatic()}
                aria-label="Tune emergency radio frequency"
                className="receiver-dial w-full mt-4"
              />

              <div
                aria-live="polite"
                className={`mt-3 font-mono-tabular text-xs leading-relaxed p-3 border ${
                  transcript.danger
                    ? 'border-red-800/80 bg-red-950/45 text-red-200'
                    : 'border-stone-800 bg-stone-950/80 text-stone-400'
                }`}
              >
                {transcript.text}
              </div>
            </div>
          </section>
        )}

        {view === 'ashen_fog' && (
          <AshenFogGame
            soundEnabled={soundEnabled}
            onEnableSound={() => {
              horrorAudio.enable();
              setSoundEnabled(true);
            }}
            onExitTo404={() => navigateTo('404')}
            reducedMotion={reducedMotion}
          />
        )}

        {view === 'blood_terminal' && (
          <NightShiftGame
            soundEnabled={soundEnabled}
            onEnableSound={() => {
              horrorAudio.enable();
              setSoundEnabled(true);
            }}
            onExitTo404={() => navigateTo('404')}
            onVisualStateChange={setGameVisuals}
            reducedMotion={reducedMotion}
          />
        )}

        {view === 'soundlab' && (
          <section className="mx-auto max-w-4xl px-4 py-10 w-full">
            <div className="border border-red-950/70 bg-black/85 backdrop-blur-md p-6 md:p-8">
              <div className="flex flex-wrap items-center justify-between gap-4 border-b border-stone-800 pb-5">
                <div>
                  <p className="font-mono-tabular text-xs tracking-[0.2em] text-red-400 uppercase">
                    Synthesized Web Audio Engine
                  </p>
                  <h2 className="font-display text-3xl font-bold text-stone-100 mt-1">
                    Horror Audio & Scare Lab
                  </h2>
                </div>
                <button
                  type="button"
                  onClick={() => navigateTo('404')}
                  className="px-4 py-2 text-xs border border-stone-700 text-stone-300 hover:text-white transition-colors whitespace-nowrap shrink-0"
                >
                  Back to Signal 404
                </button>
              </div>

              <div className="mt-5 grid grid-cols-1 md:grid-cols-2 gap-4 items-center">
                <div>
                  <label htmlFor="masterVol" className="block text-xs text-stone-400 mb-2">
                    Master Horror Volume ({Math.round(volume * 100)}%)
                  </label>
                  <input
                    id="masterVol"
                    type="range"
                    min={0}
                    max={100}
                    value={Math.round(volume * 100)}
                    onChange={(e) => {
                      const v = Number(e.target.value) / 100;
                      setVolume(v);
                      horrorAudio.setVolume(v);
                    }}
                    className="receiver-dial w-full"
                  />
                </div>
                <div className="flex items-center justify-between md:justify-end gap-4">
                  <label className="inline-flex items-center gap-2 text-xs text-stone-300 cursor-pointer">
                    <input
                      type="checkbox"
                      checked={reducedMotion}
                      onChange={(e) => setReducedMotion(e.target.checked)}
                      className="accent-red-600"
                    />
                    Reduce Camera Shake & Flashes
                  </label>
                </div>
              </div>

              <div className="mt-5">
                <SignalWaveform soundEnabled={soundEnabled} dangerLevel={0.75} />
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3 mt-6">
                {[
                  {
                    label: 'Girl Ghost Laugh',
                    desc: 'Formant-filtered spectral giggle with corridor reverb',
                    action: () => {
                      if (!soundEnabled) {
                        horrorAudio.enable();
                        setSoundEnabled(true);
                      }
                      horrorAudio.playGirlGhostLaugh(0, 1.05);
                      setAmbientGhostSurge(0.7);
                      setTimeout(() => setAmbientGhostSurge(0), 750);
                    },
                  },
                  {
                    label: 'Ghost Whisper (EVP)',
                    desc: 'Breathy phantom hiss panning behind your ears',
                    action: () => {
                      if (!soundEnabled) {
                        horrorAudio.enable();
                        setSoundEnabled(true);
                      }
                      horrorAudio.playGhostWhisper(-0.4);
                    },
                  },
                  {
                    label: 'Timber Door Creak',
                    desc: 'Stick-slip wooden door swinging open in hallway',
                    action: () => {
                      if (!soundEnabled) {
                        horrorAudio.enable();
                        setSoundEnabled(true);
                      }
                      horrorAudio.playDoorCreak(-0.75);
                    },
                  },
                  {
                    label: 'Wet Squish Footstep',
                    desc: 'Organic squelching step approaching from darkness',
                    action: () => {
                      if (!soundEnabled) {
                        horrorAudio.enable();
                        setSoundEnabled(true);
                      }
                      horrorAudio.playSquishScare(-0.5);
                    },
                  },
                  {
                    label: 'Glass Nail Scratch',
                    desc: 'Sharp tapping & scraping outside the rain window',
                    action: () => {
                      if (!soundEnabled) {
                        horrorAudio.enable();
                        setSoundEnabled(true);
                      }
                      horrorAudio.playWindowScratch(0.8);
                    },
                  },
                  {
                    label: 'Jumpscare Screamer',
                    desc: 'Dissonant shriek + sub-bass impact slam',
                    action: () => {
                      if (!soundEnabled) {
                        horrorAudio.enable();
                        setSoundEnabled(true);
                      }
                      horrorAudio.playJumpscare();
                      setAmbientGhostSurge(1);
                      if (!reducedMotion) {
                        setPageShake(true);
                        setTimeout(() => setPageShake(false), 520);
                      }
                      setTimeout(() => setAmbientGhostSurge(0), 550);
                    },
                  },
                  {
                    label: 'Micro Jumpscare + Shake',
                    desc: 'Sudden 320ms pale apparition flash & camera jolt',
                    action: () => {
                      if (!soundEnabled) {
                        horrorAudio.enable();
                        setSoundEnabled(true);
                      }
                      horrorAudio.playMicroJumpscare();
                      setAmbientGhostSurge(0.9);
                      if (!reducedMotion) {
                        setPageShake(true);
                        setTimeout(() => setPageShake(false), 480);
                      }
                      setTimeout(() => setAmbientGhostSurge(0), 360);
                    },
                  },
                  {
                    label: 'Sanity Hallucination',
                    desc: 'Crimson Sanity warped chime & binaural whisper',
                    action: () => {
                      if (!soundEnabled) {
                        horrorAudio.enable();
                        setSoundEnabled(true);
                      }
                      horrorAudio.playSanityHallucination();
                    },
                  },
                  {
                    label: 'Pargon Sanity Rune',
                    desc: 'Ancient eldritch chord pushing back the madness',
                    action: () => {
                      if (!soundEnabled) {
                        horrorAudio.enable();
                        setSoundEnabled(true);
                      }
                      horrorAudio.playRuneCast();
                    },
                  },
                  {
                    label: 'Otherworld Siren',
                    desc: 'Air-raid industrial siren heralding the rusted shift',
                    action: () => {
                      if (!soundEnabled) {
                        horrorAudio.enable();
                        setSoundEnabled(true);
                      }
                      horrorAudio.playOtherworldSiren();
                    },
                  },
                  {
                    label: 'Heavy Metal Blade Drag',
                    desc: 'Iron great-knife scraping across concrete corridors',
                    action: () => {
                      if (!soundEnabled) {
                        horrorAudio.enable();
                        setSoundEnabled(true);
                      }
                      horrorAudio.playHeavyMetalDrag(-0.35);
                    },
                  },
                  {
                    label: 'Melancholic Fog Chord',
                    desc: 'Lonely detuned minor-9th horror motif in the mist',
                    action: () => {
                      if (!soundEnabled) {
                        horrorAudio.enable();
                        setSoundEnabled(true);
                      }
                      horrorAudio.playAkiraChord();
                    },
                  },
                ].map((item) => (
                  <button
                    key={item.label}
                    type="button"
                    onClick={item.action}
                    className="text-left p-4 border border-stone-800 bg-stone-950/80 hover:border-red-700 hover:bg-red-950/30 transition-colors"
                  >
                    <div className="flex items-center justify-between gap-2 text-sm font-semibold text-stone-100">
                      <span>{item.label}</span>
                      <Skull className="w-4 h-4 text-red-500 shrink-0" />
                    </div>
                    <p className="text-xs text-stone-400 mt-1.5 leading-relaxed">{item.desc}</p>
                  </button>
                ))}
              </div>
            </div>
          </section>
        )}

        {view === 'home' && (
          <section className="mx-auto max-w-3xl px-4 py-12">
            <div className="border border-stone-800 bg-black/80 backdrop-blur-md p-8">
              <p className="font-mono-tabular text-xs tracking-[0.2em] text-amber-300 uppercase">
                Broadcast Station Archive · Safe Sector
              </p>
              <h2 className="font-display text-3xl md:text-4xl font-bold text-stone-100 mt-2">
                Outpost 404 — Daylight Log
              </h2>
              <p className="text-sm text-stone-300 mt-4 leading-relaxed">
                You escaped the dead frequency safely. Outpost 404 remains sealed after 00:00 AM due to
                unexplained auditory phenomena on 104.4 MHz and recurring reports of a pale figure near
                the east storm window.
              </p>
              <div className="mt-7 flex flex-wrap items-center gap-4">
                <button
                  type="button"
                  onClick={() => navigateTo('404')}
                  className="px-6 py-3 bg-stone-100 text-stone-950 hover:bg-white text-sm font-semibold transition-colors whitespace-nowrap shrink-0"
                >
                  Return to Signal 404
                </button>
                <button
                  type="button"
                  onClick={enterTheNight}
                  className="px-6 py-3 bg-red-800 hover:bg-red-700 text-white text-sm font-semibold transition-colors whitespace-nowrap shrink-0"
                >
                  Enter 3D Crimson House
                </button>
                <button
                  type="button"
                  onClick={() => navigateTo('blood_terminal')}
                  className="px-6 py-3 border border-red-900/70 bg-black/80 hover:border-red-600 text-red-200 text-sm font-semibold transition-colors whitespace-nowrap shrink-0"
                >
                  Enter Blood Terminal
                </button>
              </div>
            </div>
          </section>
        )}
      </main>

      {/* Clean Minimal Footer */}
      <footer className="relative z-30 border-t border-stone-900/80 bg-black/75 backdrop-blur-sm">
        <div className="mx-auto max-w-6xl px-4 md:px-6 h-12 flex items-center justify-between text-[11px] font-mono-tabular text-stone-500">
          <span>DO NOT TRUST THE SIGNAL</span>
          <span>TARGET FREQ: 104.4 MHZ</span>
        </div>
      </footer>
    </div>
  );
}
