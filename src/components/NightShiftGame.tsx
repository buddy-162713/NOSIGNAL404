import React, { useCallback, useEffect, useRef, useState } from 'react';
import {
  AlertTriangle,
  BatteryCharging,
  Camera,
  Flame,
  Flashlight,
  Lock,
  Radio,
  RotateCcw,
  ShieldAlert,
  Unlock,
  Volume2,
  Wind,
} from 'lucide-react';
import { horrorAudio } from '../audio/horrorAudio';
import { LookZone } from './HorrorSceneCanvas';
import { SignalWaveform } from './SignalWaveform';

export interface GameVisualBridge {
  lookZone: LookZone;
  flashlightOn: boolean;
  doorOpenAmount: number;
  doorLocked: boolean;
  windowShutterClosed: boolean;
  windowEntityLevel: number;
  ghostSurge: number;
  blackout: boolean;
  sanity: number;
  holdingBreath: boolean;
}

interface NightShiftGameProps {
  soundEnabled: boolean;
  onEnableSound: () => void;
  onExitTo404: () => void;
  onVisualStateChange: (state: GameVisualBridge) => void;
  reducedMotion: boolean;
}

type ShiftPhase = 'BRIEFING' | 'PLAYING' | 'GAME_OVER' | 'VICTORY';
type Difficulty = 'standard' | 'nightmare';
type CctvCam = 'CAM01' | 'CAM02' | 'CAM03' | 'CAM04';

const TARGET_FREQS = [91.6, 97.2, 101.8, 104.4];

export const NightShiftGame: React.FC<NightShiftGameProps> = ({
  soundEnabled,
  onEnableSound,
  onExitTo404,
  onVisualStateChange,
  reducedMotion,
}) => {
  const cctvCanvasRef = useRef<HTMLCanvasElement | null>(null);

  const [phase, setPhase] = useState<ShiftPhase>('BRIEFING');
  const [difficulty, setDifficulty] = useState<Difficulty>('standard');

  const [lookZone, setLookZone] = useState<LookZone>('center');
  const [activeCam, setActiveCam] = useState<CctvCam>('CAM01');
  const [flashlightOn, setFlashlightOn] = useState(true);
  const [doorLocked, setDoorLocked] = useState(false);
  const [windowShutterClosed, setWindowShutterClosed] = useState(false);
  const [holdingBreath, setHoldingBreath] = useState(false);

  const [hourProgress, setHourProgress] = useState(0);
  const [battery, setBattery] = useState(100);
  const [power, setPower] = useState(100);
  const [sanity, setSanity] = useState(100);
  const [doorOpenAmount, setDoorOpenAmount] = useState(0);
  const [windowEntityLevel, setWindowEntityLevel] = useState(0);
  const [ventLevel, setVentLevel] = useState(0); // 0..1 overhead vent crawler!
  const [mimicActive, setMimicActive] = useState(false);
  const [ghostSurge, setGhostSurge] = useState(0);
  const [shakeScreen, setShakeScreen] = useState(false);
  const [camHijack, setCamHijack] = useState(false);
  const [ventFlash, setVentFlash] = useState(false);

  const [dialValue, setDialValue] = useState(880);
  const [packetsSent, setPacketsSent] = useState(0);
  const [lockProgress, setLockProgress] = useState(0);
  const [eventLog, setEventLog] = useState<string>(
    'BLOOD TERMINAL ONLINE. Monitor CCTV feeds, the corridor door, storm window, and overhead vent.'
  );
  const [deathCause, setDeathCause] = useState<string>('');
  const [scaresSurvived, setScaresSurvived] = useState(0);

  const stateRef = useRef({
    phase,
    difficulty,
    lookZone,
    activeCam,
    flashlightOn,
    doorLocked,
    windowShutterClosed,
    holdingBreath,
    hourProgress,
    battery,
    power,
    sanity,
    doorOpenAmount,
    windowEntityLevel,
    ventLevel,
    mimicActive,
    packetsSent,
    dialValue,
    lockProgress,
    scaresSurvived,
    camHijack,
  });

  useEffect(() => {
    stateRef.current = {
      phase,
      difficulty,
      lookZone,
      activeCam,
      flashlightOn,
      doorLocked,
      windowShutterClosed,
      holdingBreath,
      hourProgress,
      battery,
      power,
      sanity,
      doorOpenAmount,
      windowEntityLevel,
      ventLevel,
      mimicActive,
      packetsSent,
      dialValue,
      lockProgress,
      scaresSurvived,
      camHijack,
    };
  }, [
    phase,
    difficulty,
    lookZone,
    activeCam,
    flashlightOn,
    doorLocked,
    windowShutterClosed,
    holdingBreath,
    hourProgress,
    battery,
    power,
    sanity,
    doorOpenAmount,
    windowEntityLevel,
    ventLevel,
    mimicActive,
    packetsSent,
    dialValue,
    lockProgress,
    scaresSurvived,
    camHijack,
  ]);

  const blackout = power <= 0;

  useEffect(() => {
    onVisualStateChange({
      lookZone,
      flashlightOn: flashlightOn && battery > 0,
      doorOpenAmount,
      doorLocked,
      windowShutterClosed,
      windowEntityLevel,
      ghostSurge,
      blackout,
      sanity,
      holdingBreath,
    });
  }, [
    lookZone,
    flashlightOn,
    battery,
    doorOpenAmount,
    doorLocked,
    windowShutterClosed,
    windowEntityLevel,
    ghostSurge,
    blackout,
    sanity,
    holdingBreath,
    onVisualStateChange,
  ]);

  const triggerJumpscare = useCallback(
    (cause: string) => {
      horrorAudio.playJumpscare();
      setTimeout(() => horrorAudio.playGirlGhostLaugh(0, 1.1), 160);
      setGhostSurge(1);
      if (!reducedMotion) {
        setShakeScreen(true);
        setTimeout(() => setShakeScreen(false), 600);
      }
      setDeathCause(cause);
      setPhase('GAME_OVER');
      horrorAudio.stopRadioStatic();
    },
    [reducedMotion]
  );

  const purgeOverheadVent = useCallback(() => {
    if (stateRef.current.phase !== 'PLAYING' || stateRef.current.power < 8) return;
    horrorAudio.playSwitchClick(true);
    horrorAudio.playSquishScare(0);
    setPower((p) => Math.max(0, p - 10));
    setVentFlash(true);
    setTimeout(() => setVentFlash(false), 260);
    if (stateRef.current.ventLevel > 0.35) {
      setScaresSurvived((c) => c + 1);
      setEventLog('UV STEAM PURGE! Something shrieked inside the overhead duct and scrambled back!');
    } else {
      setEventLog('Vent purged (-10% Generator Power).');
    }
    setVentLevel(0);
  }, []);

  const startShift = useCallback(
    (selectedDiff: Difficulty) => {
      if (!soundEnabled) {
        onEnableSound();
      }
      setDifficulty(selectedDiff);
      setLookZone('center');
      setActiveCam('CAM01');
      setFlashlightOn(true);
      setDoorLocked(false);
      setWindowShutterClosed(false);
      setHoldingBreath(false);
      setHourProgress(0);
      setBattery(100);
      setPower(100);
      setSanity(100);
      setDoorOpenAmount(0.05);
      setWindowEntityLevel(0);
      setVentLevel(0);
      setMimicActive(false);
      setGhostSurge(0);
      setCamHijack(false);
      setDialValue(880);
      setPacketsSent(0);
      setLockProgress(0);
      setScaresSurvived(0);
      setDeathCause('');
      setEventLog('00:00 AM — Blood Terminal armed. Switch CCTV cams and guard all 3 entry points!');
      setPhase('PLAYING');

      setTimeout(() => {
        horrorAudio.playGhostWhisper(-0.4);
      }, 900);
    },
    [soundEnabled, onEnableSound]
  );

  useEffect(() => {
    if (phase !== 'PLAYING') return;

    const onKeyDown = (e: KeyboardEvent) => {
      if (e.repeat) return;
      const key = e.key.toLowerCase();
      if (key === 'a' || e.key === 'ArrowLeft') {
        setLookZone((prev) => (prev === 'right' ? 'center' : 'left'));
        horrorAudio.playSwitchClick(false);
      } else if (key === 'd' || e.key === 'ArrowRight') {
        setLookZone((prev) => (prev === 'left' ? 'center' : 'right'));
        horrorAudio.playSwitchClick(false);
      } else if (key === 's' || e.key === 'ArrowDown') {
        setLookZone('center');
      } else if (key === 'f') {
        setFlashlightOn((prev) => {
          horrorAudio.playSwitchClick(false);
          return !prev;
        });
      } else if (key === 'e') {
        if (stateRef.current.power > 0) {
          setDoorLocked((prev) => {
            horrorAudio.playSwitchClick(true);
            return !prev;
          });
        }
      } else if (key === 'w') {
        if (stateRef.current.power > 0) {
          setWindowShutterClosed((prev) => {
            horrorAudio.playSwitchClick(true);
            return !prev;
          });
        }
      } else if (key === 'q') {
        purgeOverheadVent();
      } else if (e.code === 'Space') {
        e.preventDefault();
        setHoldingBreath(true);
      }
    };

    const onKeyUp = (e: KeyboardEvent) => {
      if (e.code === 'Space') {
        setHoldingBreath(false);
      }
    };

    window.addEventListener('keydown', onKeyDown);
    window.addEventListener('keyup', onKeyUp);
    return () => {
      window.removeEventListener('keydown', onKeyDown);
      window.removeEventListener('keyup', onKeyUp);
    };
  }, [phase, purgeOverheadVent]);

  // Live Grainy Night-Vision CCTV Monitor Renderer
  useEffect(() => {
    if (phase !== 'PLAYING') return;
    let animId = 0;

    const drawCctv = (now: number) => {
      const canvas = cctvCanvasRef.current;
      if (canvas) {
        const ctx = canvas.getContext('2d');
        if (ctx) {
          const s = stateRef.current;
          const w = canvas.width;
          const h = canvas.height;

          ctx.fillStyle = '#030805';
          ctx.fillRect(0, 0, w, h);

          // Night-vision camera hallway/vent geometry
          const threat =
            s.activeCam === 'CAM01'
              ? s.doorOpenAmount
              : s.activeCam === 'CAM02'
              ? s.windowEntityLevel
              : s.activeCam === 'CAM03'
              ? s.ventLevel
              : s.power < 30
              ? 0.8
              : 0.15;

          ctx.strokeStyle = 'rgba(74, 222, 128, 0.28)';
          ctx.lineWidth = 1.2;
          ctx.strokeRect(26, 18, w - 52, h - 36);
          ctx.beginPath();
          ctx.moveTo(0, 0);
          ctx.lineTo(26, 18);
          ctx.moveTo(w, 0);
          ctx.lineTo(w - 26, 18);
          ctx.moveTo(0, h);
          ctx.lineTo(26, h - 18);
          ctx.moveTo(w, h);
          ctx.lineTo(w - 26, h - 18);
          ctx.stroke();

          // Render creepy entity silhouette inside CCTV feed
          if (s.camHijack || threat > 0.25) {
            const scale = s.camHijack ? 1.55 : 0.45 + threat * 0.8;
            const cx = w / 2 + (Math.random() - 0.5) * 4;
            const cy = h * 0.52;
            ctx.fillStyle = s.camHijack ? 'rgba(239, 68, 68, 0.85)' : 'rgba(187, 247, 208, 0.72)';
            ctx.beginPath();
            ctx.ellipse(cx, cy - 8 * scale, 18 * scale, 24 * scale, 0, 0, Math.PI * 2);
            ctx.fill();
            ctx.fillStyle = '#020403';
            ctx.beginPath();
            ctx.arc(cx - 6 * scale, cy - 11 * scale, 3.5 * scale, 0, Math.PI * 2);
            ctx.arc(cx + 6 * scale, cy - 11 * scale, 3.5 * scale, 0, Math.PI * 2);
            ctx.fill();
            ctx.fillStyle = '#ffffff';
            ctx.fillRect(cx - 6 * scale, cy - 12 * scale, 2, 2);
            ctx.fillRect(cx + 6 * scale, cy - 12 * scale, 2, 2);
          }

          // Heavy CCTV static & scanlines
          for (let i = 0; i < 95; i++) {
            ctx.fillStyle =
              Math.random() > 0.5 ? 'rgba(134, 239, 172, 0.14)' : 'rgba(0, 0, 0, 0.35)';
            ctx.fillRect(Math.random() * w, Math.random() * h, 14, 1.5);
          }

          ctx.fillStyle = s.camHijack ? '#ef4444' : '#4ade80';
          ctx.font = 'bold 10px "JetBrains Mono", monospace';
          ctx.fillText(
            `${s.activeCam} // ${s.camHijack ? 'SIGNAL HIJACKED' : 'REC ● NIGHT VISION'}`,
            10,
            15
          );
        }
      }
      animId = requestAnimationFrame(drawCctv);
    };

    animId = requestAnimationFrame(drawCctv);
    return () => cancelAnimationFrame(animId);
  }, [phase]);

  // Core Simulation Loop
  useEffect(() => {
    if (phase !== 'PLAYING') return;

    let lastHeartbeat = 0;
    let lastDoorAudio = 0;
    let lastWindowAudio = 0;
    let lastVentAudio = 0;
    let lastHijack = 0;

    const interval = window.setInterval(() => {
      const s = stateRef.current;
      const now = performance.now();
      const mult = s.difficulty === 'nightmare' ? 1.42 : 1.0;

      const nextHour = s.hourProgress + 0.38;
      if (nextHour >= 360) {
        setHourProgress(360);
        setPhase('VICTORY');
        horrorAudio.stopRadioStatic();
        return;
      }
      setHourProgress(nextHour);

      let powerDelta = 0.1;
      if (s.doorLocked) powerDelta -= 0.72;
      if (s.windowShutterClosed) powerDelta -= 0.72;
      const nextPower = Math.max(0, Math.min(100, s.power + powerDelta));
      setPower(nextPower);

      if (nextPower <= 0 && (s.doorLocked || s.windowShutterClosed)) {
        setDoorLocked(false);
        setWindowShutterClosed(false);
        setEventLog('GENERATOR OVERLOAD — TOTAL BLACKOUT!');
        horrorAudio.playSwitchClick(true);
      }

      const nextBatt = s.flashlightOn
        ? Math.max(0, s.battery - 0.36)
        : Math.min(100, s.battery + 0.28);
      setBattery(nextBatt);
      if (nextBatt <= 0 && s.flashlightOn) setFlashlightOn(false);

      // 1. Corridor Stalker
      let nextDoor = s.doorOpenAmount;
      if (s.doorLocked) {
        nextDoor = Math.max(0, nextDoor - 0.09);
        if (s.doorOpenAmount > 0.35 && nextDoor <= 0.35) {
          setScaresSurvived((c) => c + 1);
          setEventLog('Heavy knuckles scrape outside the bolted door... it retreated.');
          horrorAudio.playSquishScare(-0.85);
        }
      } else {
        const pressure = (s.lookZone !== 'left' ? 0.0082 : 0.004) * mult * (nextPower <= 0 ? 1.5 : 1);
        nextDoor = Math.min(1, nextDoor + pressure);
        if (s.lookZone === 'left' && s.flashlightOn && nextBatt > 0 && nextDoor < 0.75) {
          nextDoor = Math.max(0.05, nextDoor - 0.006);
        }
        if (nextDoor > 0.38 && now - lastDoorAudio > 4200) {
          lastDoorAudio = now;
          horrorAudio.playDoorCreak(-0.78);
          setTimeout(() => horrorAudio.playSquishScare(-0.65), 420);
          setEventLog('CAM 01 ALERT: Corridor door creaking open behind your left shoulder!');
        }
      }
      setDoorOpenAmount(nextDoor);
      if (nextDoor >= 0.99 && !s.doorLocked) {
        triggerJumpscare('The Corridor Stalker tore open the unbolted door.');
        return;
      }

      // 2. Lillian Window Ghost
      let nextWin = s.windowEntityLevel;
      if (s.windowShutterClosed) {
        nextWin = Math.max(0, nextWin - 0.11);
        if (s.windowEntityLevel > 0.4 && nextWin <= 0.4) {
          setScaresSurvived((c) => c + 1);
          setEventLog('Nails drag across the steel shutter... Lillian drifted away.');
        }
      } else {
        if (nextWin < 0.05 && Math.random() < 0.018 * mult) {
          nextWin = 0.25;
          horrorAudio.playGirlGhostLaugh(0.75, 0.9);
          setEventLog('CAM 02 ALERT: Girl ghost laughter outside the rain window!');
        } else if (nextWin > 0.05) {
          if (s.holdingBreath && !s.flashlightOn) {
            nextWin = Math.max(0, nextWin - 0.055);
            if (nextWin <= 0.05) {
              setScaresSurvived((c) => c + 1);
              setEventLog('She couldn’t hear your breathing in the dark and faded away.');
            }
          } else {
            const rage = s.lookZone === 'right' && s.flashlightOn ? 0.042 : 0.016;
            nextWin = Math.min(1, nextWin + rage * mult);
          }
          if (nextWin > 0.45 && now - lastWindowAudio > 3800) {
            lastWindowAudio = now;
            horrorAudio.playWindowScratch(0.8);
            if (Math.random() < 0.65) {
              setTimeout(() => horrorAudio.playGirlGhostLaugh(0.65, 1.0), 300);
            }
          }
        }
      }
      setWindowEntityLevel(nextWin);
      if (nextWin >= 0.99 && !s.windowShutterClosed) {
        triggerJumpscare('Lillian shattered the storm window after spotting your flashlight.');
        return;
      }

      // 3. Overhead Vent Crawler (New Terror!)
      const nextVent = Math.min(1, s.ventLevel + 0.008 * mult);
      setVentLevel(nextVent);
      if (nextVent > 0.5 && now - lastVentAudio > 4000) {
        lastVentAudio = now;
        horrorAudio.playHeavyMetalDrag(0);
        setEventLog('CAM 03 ALERT: Wet scraping inside the OVERHEAD VENT! Purge Vent (Q)!');
      }
      if (nextVent >= 0.99) {
        triggerJumpscare('The Vent Crawler dropped straight down onto your desk from the ceiling duct.');
        return;
      }

      // 4. Signal Mimic & Radio Packets
      if (!s.mimicActive && Math.random() < 0.008 * mult) {
        setMimicActive(true);
        horrorAudio.playGhostWhisper(0.1);
        setEventLog('RADIO HIJACKED ON 104.4 MHZ — DEGAUSS IMMEDIATELY!');
      }

      const targetFreq = TARGET_FREQS[Math.min(TARGET_FREQS.length - 1, s.packetsSent)];
      const currentFreq = Number((s.dialValue / 10).toFixed(1));
      if (!s.mimicActive && s.lookZone === 'center' && Math.abs(currentFreq - targetFreq) <= 0.2) {
        const nextLock = s.lockProgress + 2.8;
        if (nextLock >= 100) {
          const nextPackets = s.packetsSent + 1;
          setPacketsSent(nextPackets);
          setLockProgress(0);
          horrorAudio.playSwitchClick(true);
          setEventLog(
            nextPackets >= TARGET_FREQS.length
              ? 'ALL 4 BEACON PACKETS BROADCAST — SURVIVE UNTIL 06:00 AM!'
              : `Packet ${nextPackets}/4 transmitted! Tune to ${TARGET_FREQS[nextPackets].toFixed(1)} MHz.`
          );
        } else {
          setLockProgress(nextLock);
        }
      } else {
        setLockProgress((p) => Math.max(0, p - 1.5));
      }

      // 5. Sanity, CCTV Micro-Jumpscare Hijacks & Heartbeat
      let sanityDelta = 0.07;
      if (s.holdingBreath) sanityDelta -= 0.45;
      if (s.mimicActive) sanityDelta -= 0.7 * mult;
      if (nextDoor > 0.55 || nextWin > 0.55 || nextVent > 0.6) sanityDelta -= 0.38 * mult;
      const nextSanity = Math.max(0, Math.min(100, s.sanity + sanityDelta));
      setSanity(nextSanity);
      if (nextSanity <= 0) {
        triggerJumpscare('Your mind collapsed inside Blood Terminal 404.');
        return;
      }

      if (now - lastHijack > 9500 && Math.random() < 0.05) {
        lastHijack = now;
        horrorAudio.playMicroJumpscare();
        setTimeout(() => horrorAudio.playGirlGhostLaugh(0, 0.95), 90);
        setCamHijack(true);
        setGhostSurge(0.65);
        if (!reducedMotion) {
          setShakeScreen(true);
          setTimeout(() => setShakeScreen(false), 480);
        }
        setTimeout(() => {
          setCamHijack(false);
          setGhostSurge(0);
        }, 420);
      }

      const threat = Math.max(nextDoor, nextWin, nextVent, s.mimicActive ? 0.8 : 0);
      if (threat > 0.38) {
        const bpmMs = Math.max(390, 950 - threat * 560);
        if (now - lastHeartbeat > bpmMs) {
          lastHeartbeat = now;
          horrorAudio.playHeartbeat(0.35 + threat * 0.55);
        }
      }
    }, 100);

    return () => clearInterval(interval);
  }, [phase, triggerJumpscare, reducedMotion]);

  const formatShiftTime = (mins: number) => {
    const totalMins = Math.floor(mins);
    const h = Math.floor(totalMins / 60);
    const m = totalMins % 60;
    return `${String(h === 0 ? 12 : h).padStart(2, '0')}:${String(m).padStart(2, '0')} AM`;
  };

  const currentFreq = (dialValue / 10).toFixed(1);
  const targetFreq = TARGET_FREQS[Math.min(TARGET_FREQS.length - 1, packetsSent)];
  const dangerLevel = Math.max(doorOpenAmount, windowEntityLevel, ventLevel, mimicActive ? 0.85 : 0);
  const heartBpm = Math.round(64 + dangerLevel * 98);

  if (phase === 'BRIEFING') {
    return (
      <section className="relative z-20 mx-auto max-w-4xl px-4 py-8 md:py-14">
        <div className="border border-red-950/70 bg-black/85 backdrop-blur-md p-6 md:p-10 shadow-[0_0_90px_rgba(127,29,29,0.3)]">
          <div className="flex flex-wrap items-center justify-between gap-4 border-b border-red-950/60 pb-5">
            <div>
              <p className="font-mono-tabular text-xs tracking-[0.22em] text-red-400 uppercase">
                CCTV Security & Signal Booth · Sector 404
              </p>
              <h2 className="font-display text-3xl md:text-4xl font-bold text-stone-100 mt-1">
                BLOOD TERMINAL 404
              </h2>
            </div>
            <button
              type="button"
              onClick={onExitTo404}
              className="px-4 py-2 text-xs font-medium text-stone-300 border border-stone-700 hover:border-stone-500 hover:text-white transition-colors whitespace-nowrap shrink-0"
            >
              Return to 404 Page
            </button>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-5 mt-6">
            <div className="border border-stone-800 bg-stone-950/75 p-4">
              <div className="flex items-center gap-2 text-red-400 font-semibold text-sm">
                <Lock className="w-4 h-4 shrink-0" />
                <span>CAM 01 · Corridor Door (A / E)</span>
              </div>
              <p className="text-xs text-stone-400 mt-2 leading-relaxed">
                Listen for timber creaks and wet footsteps. Look Left and lock the{' '}
                <strong className="text-stone-200">Deadbolt (E)</strong> before the stalker enters.
              </p>
            </div>

            <div className="border border-stone-800 bg-stone-950/75 p-4">
              <div className="flex items-center gap-2 text-red-400 font-semibold text-sm">
                <Camera className="w-4 h-4 shrink-0" />
                <span>CAM 02 · Storm Window (D / W)</span>
              </div>
              <p className="text-xs text-stone-400 mt-2 leading-relaxed">
                When you hear the <strong className="text-stone-200">girl ghost laugh</strong>, cut your{' '}
                <strong className="text-stone-200">Flashlight (F)</strong> &{' '}
                <strong className="text-stone-200">Hold Breath (Space)</strong> or drop the Shutter (W).
              </p>
            </div>

            <div className="border border-stone-800 bg-stone-950/75 p-4">
              <div className="flex items-center gap-2 text-red-400 font-semibold text-sm">
                <Flame className="w-4 h-4 shrink-0" />
                <span>CAM 03 · Overhead Vent (Q)</span>
              </div>
              <p className="text-xs text-stone-400 mt-2 leading-relaxed">
                Heavy scraping above your console means the Vent Crawler is descending. Hit{' '}
                <strong className="text-stone-200">Purge Vent (Q)</strong> to blast it back!
              </p>
            </div>
          </div>

          {!soundEnabled && (
            <div className="mt-6 flex items-center gap-2 border border-red-900/70 bg-red-950/35 px-4 py-3 text-xs text-red-200">
              <Volume2 className="w-4 h-4 text-red-400 shrink-0" />
              Starting Blood Terminal 404 automatically enables spatial horror audio & girl ghost laugh cues.
            </div>
          )}

          <div className="mt-7 flex flex-wrap items-center justify-between gap-4 pt-5 border-t border-stone-800/80">
            <div className="flex items-center gap-2">
              <span className="text-xs text-stone-400 mr-2">Intensity:</span>
              <button
                type="button"
                onClick={() => setDifficulty('standard')}
                className={`px-3.5 py-2 text-xs font-medium border transition-colors whitespace-nowrap shrink-0 ${
                  difficulty === 'standard'
                    ? 'border-red-600 bg-red-950/60 text-white'
                    : 'border-stone-800 bg-stone-950 text-stone-400 hover:text-stone-200'
                }`}
              >
                Standard Horror
              </button>
              <button
                type="button"
                onClick={() => setDifficulty('nightmare')}
                className={`px-3.5 py-2 text-xs font-medium border transition-colors whitespace-nowrap shrink-0 ${
                  difficulty === 'nightmare'
                    ? 'border-red-500 bg-red-900/70 text-white'
                    : 'border-stone-800 bg-stone-950 text-stone-400 hover:text-stone-200'
                }`}
              >
                Blood Nightmare
              </button>
            </div>

            <button
              type="button"
              onClick={() => startShift(difficulty)}
              className="px-7 py-3 bg-red-700 hover:bg-red-600 text-white text-sm font-semibold tracking-wider uppercase shadow-[0_0_30px_rgba(185,28,28,0.65)] transition-colors whitespace-nowrap shrink-0"
            >
              Arm Blood Terminal (12:00 AM)
            </button>
          </div>
        </div>
      </section>
    );
  }

  if (phase === 'GAME_OVER' || phase === 'VICTORY') {
    const won = phase === 'VICTORY';
    return (
      <section className={`relative z-30 mx-auto max-w-2xl px-4 py-14 ${shakeScreen ? 'animate-camera-shake' : ''}`}>
        <div className="border border-red-800/80 bg-black/90 p-8 md:p-10 text-center shadow-[0_0_120px_rgba(185,28,28,0.45)]">
          <p className="font-mono-tabular text-xs tracking-[0.28em] text-red-500 uppercase">
            {won ? '06:00 AM · Dawn Breaking' : `Signal Lost · ${formatShiftTime(hourProgress)}`}
          </p>
          <h2 className="font-display text-4xl md:text-5xl font-black text-red-500 mt-2 animate-glitch-title">
            {won ? 'TERMINAL SURVIVED' : 'YOU VANISHED'}
          </h2>
          <p className="text-sm text-stone-300 mt-4 leading-relaxed max-w-md mx-auto">
            {won
              ? 'First light cuts through the cracked glass. All CCTV feeds fall silent.'
              : deathCause}
          </p>

          <div className="grid grid-cols-3 gap-3 mt-7 border-y border-red-950/60 py-4 font-mono-tabular text-xs">
            <div>
              <div className="text-stone-500">TIME</div>
              <div className="text-stone-100 text-base mt-1">{formatShiftTime(hourProgress)}</div>
            </div>
            <div>
              <div className="text-stone-500">PACKETS SENT</div>
              <div className="text-stone-100 text-base mt-1">{packetsSent} / 4</div>
            </div>
            <div>
              <div className="text-stone-500">THREATS REPELLED</div>
              <div className="text-stone-100 text-base mt-1">{scaresSurvived}</div>
            </div>
          </div>

          <div className="flex flex-wrap items-center justify-center gap-4 mt-7">
            <button
              type="button"
              onClick={() => startShift(difficulty)}
              className="inline-flex items-center gap-2 px-6 py-3 bg-red-700 hover:bg-red-600 text-white text-sm font-semibold transition-colors whitespace-nowrap shrink-0"
            >
              <RotateCcw className="w-4 h-4" />
              Play Again
            </button>
            <button
              type="button"
              onClick={onExitTo404}
              className="px-6 py-3 border border-stone-700 hover:border-stone-500 text-stone-300 hover:text-white text-sm font-medium transition-colors whitespace-nowrap shrink-0"
            >
              Return to 404 Station
            </button>
          </div>
        </div>
      </section>
    );
  }

  return (
    <section
      className={`relative z-20 mx-auto max-w-6xl px-4 py-4 flex flex-col justify-between min-h-[calc(100vh-88px)] ${
        shakeScreen ? 'animate-camera-shake' : ''
      }`}
    >
      {ventFlash && (
        <div className="fixed inset-0 bg-cyan-200/20 pointer-events-none z-40" aria-hidden="true" />
      )}

      {/* Top Blood Terminal Telemetry Strip */}
      <div className="grid grid-cols-2 md:grid-cols-6 gap-2.5 bg-black/80 border border-red-950/70 backdrop-blur-sm p-3 font-mono-tabular text-xs">
        <div>
          <span className="text-stone-500 block text-[11px]">CLOCK</span>
          <span className="text-base font-bold text-stone-100">{formatShiftTime(hourProgress)}</span>
        </div>
        <div>
          <span className="text-stone-500 block text-[11px]">PULSE</span>
          <span className={`text-base font-bold ${heartBpm > 115 ? 'text-red-400' : 'text-stone-200'}`}>
            {heartBpm} BPM
          </span>
        </div>
        <div>
          <span className="text-stone-500 block text-[11px]">SANITY</span>
          <span className={`text-base font-bold ${sanity < 35 ? 'text-red-400' : 'text-cyan-300'}`}>
            {Math.round(sanity)}%
          </span>
        </div>
        <div>
          <span className="text-stone-500 block text-[11px]">OVERHEAD VENT</span>
          <span className={`text-base font-bold ${ventLevel > 0.5 ? 'text-red-400' : 'text-stone-200'}`}>
            {Math.round(ventLevel * 100)}%
          </span>
        </div>
        <div>
          <span className="text-stone-500 block text-[11px]">POWER</span>
          <span className={`text-base font-bold ${power < 25 ? 'text-amber-400' : 'text-stone-200'}`}>
            {blackout ? 'BLACKOUT' : `${Math.round(power)}%`}
          </span>
        </div>
        <div>
          <span className="text-stone-500 block text-[11px]">FLASHLIGHT</span>
          <span className="text-base font-bold text-stone-200">
            {Math.round(battery)}% {flashlightOn ? '· ON' : '· OFF'}
          </span>
        </div>
      </div>

      {/* Center CCTV + Radio Desk Controls */}
      <div className="my-auto py-3 flex flex-col items-center gap-3">
        <div
          role="status"
          aria-live="polite"
          className={`w-full max-w-3xl px-4 py-2 border text-xs md:text-sm text-center backdrop-blur-sm ${
            dangerLevel > 0.5
              ? 'border-red-700 bg-red-950/80 text-red-100'
              : 'border-stone-800 bg-black/75 text-stone-300'
          }`}
        >
          {eventLog}
        </div>

        <div className="flex flex-wrap items-center justify-center gap-2 bg-black/80 border border-stone-800 p-1.5">
          <button
            type="button"
            onClick={() => {
              setLookZone('left');
              horrorAudio.playSwitchClick(false);
            }}
            className={`px-4 py-2 text-xs font-medium whitespace-nowrap ${
              lookZone === 'left'
                ? 'bg-red-900/80 text-white border border-red-600'
                : 'text-stone-400 hover:text-white'
            }`}
          >
            ← Corridor (A) {doorOpenAmount > 0.35 && <span className="text-red-400 font-bold">!</span>}
          </button>
          <button
            type="button"
            onClick={() => {
              setLookZone('center');
              horrorAudio.playSwitchClick(false);
            }}
            className={`px-4 py-2 text-xs font-medium whitespace-nowrap ${
              lookZone === 'center'
                ? 'bg-stone-800 text-white border border-stone-600'
                : 'text-stone-400 hover:text-white'
            }`}
          >
            CCTV & Radio Desk (S)
          </button>
          <button
            type="button"
            onClick={() => {
              setLookZone('right');
              horrorAudio.playSwitchClick(false);
            }}
            className={`px-4 py-2 text-xs font-medium whitespace-nowrap ${
              lookZone === 'right'
                ? 'bg-red-900/80 text-white border border-red-600'
                : 'text-stone-400 hover:text-white'
            }`}
          >
            Storm Window (D) → {windowEntityLevel > 0.35 && <span className="text-red-400 font-bold">!</span>}
          </button>
        </div>

        {lookZone === 'center' && (
          <div className="w-full max-w-3xl grid grid-cols-1 md:grid-cols-2 gap-4">
            {/* Live Night-Vision CCTV Security Feed */}
            <div className="border border-stone-800 bg-black/85 p-3.5 flex flex-col gap-2.5">
              <canvas
                ref={cctvCanvasRef}
                width={320}
                height={180}
                className="w-full aspect-video border border-emerald-950 bg-black"
              />
              <div className="grid grid-cols-4 gap-1.5 font-mono-tabular text-[11px]">
                {(['CAM01', 'CAM02', 'CAM03', 'CAM04'] as const).map((cam) => (
                  <button
                    key={cam}
                    type="button"
                    onClick={() => {
                      setActiveCam(cam);
                      horrorAudio.playSwitchClick(false);
                    }}
                    className={`py-1.5 border transition-colors ${
                      activeCam === cam
                        ? 'border-emerald-600 bg-emerald-950/60 text-emerald-200'
                        : 'border-stone-800 bg-stone-950 text-stone-400 hover:text-white'
                    }`}
                  >
                    {cam}
                  </button>
                ))}
              </div>
            </div>

            {/* Emergency Beacon Receiver + Vent Purge */}
            <div className="border border-stone-800 bg-black/85 p-4 flex flex-col justify-between gap-3">
              <div className="flex items-center justify-between">
                <div>
                  <div className="text-[11px] font-mono-tabular text-stone-400">
                    BEACON ({packetsSent}/4 SENT)
                  </div>
                  <div className="text-sm font-mono-tabular text-stone-200">
                    Target:{' '}
                    <span className="text-red-400 font-bold">
                      {packetsSent >= 4 ? 'DONE' : `${targetFreq.toFixed(1)} MHz`}
                    </span>
                  </div>
                </div>
                <div className="font-mono-tabular text-lg font-bold text-red-400">{currentFreq} MHz</div>
              </div>

              <SignalWaveform soundEnabled={soundEnabled} dangerLevel={dangerLevel} />

              <input
                type="range"
                min={880}
                max={1080}
                step={2}
                value={dialValue}
                aria-label="Tune emergency beacon frequency"
                onChange={(e) => {
                  const v = Number(e.target.value);
                  setDialValue(v);
                  horrorAudio.updateRadioTuning(v / 10, true);
                }}
                onPointerUp={() => horrorAudio.stopRadioStatic()}
                className="receiver-dial w-full"
              />

              <div className="flex items-center justify-between gap-2">
                <div className="flex-1">
                  <div className="h-2 bg-stone-900 overflow-hidden">
                    <div
                      className="h-full bg-red-600 transition-all duration-100"
                      style={{ width: `${lockProgress}%` }}
                    />
                  </div>
                </div>
                {mimicActive && (
                  <button
                    type="button"
                    onClick={() => {
                      setMimicActive(false);
                      setScaresSurvived((c) => c + 1);
                      horrorAudio.playSwitchClick(true);
                    }}
                    className="inline-flex items-center gap-1 px-3 py-1.5 bg-red-700 text-white text-xs font-semibold whitespace-nowrap"
                  >
                    <ShieldAlert className="w-3.5 h-3.5" />
                    Degauss
                  </button>
                )}
              </div>
            </div>
          </div>
        )}

        {lookZone === 'left' && (
          <div className="w-full max-w-md border border-stone-800 bg-black/85 p-5 flex items-center justify-between gap-4">
            <div>
              <div className="text-xs text-stone-400">CORRIDOR TIMBER DOOR</div>
              <div className="text-sm font-semibold text-stone-100 mt-1">
                {doorLocked
                  ? 'Deadbolt Engaged (Draining Power)'
                  : doorOpenAmount > 0.4
                  ? 'DOOR CREAKING WIDE — LOCK NOW!'
                  : 'Door Ajar — Monitor Hallway'}
              </div>
            </div>
            <button
              type="button"
              disabled={blackout}
              onClick={() => {
                setDoorLocked((p) => !p);
                horrorAudio.playSwitchClick(true);
              }}
              className={`inline-flex items-center gap-2 px-4 py-2.5 text-xs font-semibold border whitespace-nowrap ${
                doorLocked
                  ? 'border-red-500 bg-red-800 text-white'
                  : 'border-stone-700 bg-stone-900 text-stone-200 hover:border-red-600'
              } disabled:opacity-40`}
            >
              {doorLocked ? <Lock className="w-4 h-4" /> : <Unlock className="w-4 h-4" />}
              {doorLocked ? 'Unlock (E)' : 'Deadbolt (E)'}
            </button>
          </div>
        )}

        {lookZone === 'right' && (
          <div className="w-full max-w-md border border-stone-800 bg-black/85 p-5 flex items-center justify-between gap-4">
            <div>
              <div className="text-xs text-stone-400">EXTERIOR STORM WINDOW</div>
              <div className="text-sm font-semibold text-stone-100 mt-1">
                {windowShutterClosed
                  ? 'Steel Shutter Sealed (Draining Power)'
                  : windowEntityLevel > 0.35
                  ? 'LILLIAN AT THE GLASS — KILL LIGHT & HIDE!'
                  : 'Rain & Pines — Watch Lightning Flashes'}
              </div>
            </div>
            <button
              type="button"
              disabled={blackout}
              onClick={() => {
                setWindowShutterClosed((p) => !p);
                horrorAudio.playSwitchClick(true);
              }}
              className={`inline-flex items-center gap-2 px-4 py-2.5 text-xs font-semibold border whitespace-nowrap ${
                windowShutterClosed
                  ? 'border-red-500 bg-red-800 text-white'
                  : 'border-stone-700 bg-stone-900 text-stone-200 hover:border-red-600'
              } disabled:opacity-40`}
            >
              <AlertTriangle className="w-4 h-4" />
              {windowShutterClosed ? 'Open Shutter (W)' : 'Drop Shutter (W)'}
            </button>
          </div>
        )}
      </div>

      {/* Bottom Survival Action Bar */}
      <div className="flex flex-wrap items-center justify-between gap-3 bg-black/85 border border-stone-800 p-3">
        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={() => {
              setFlashlightOn((p) => !p);
              horrorAudio.playSwitchClick(false);
            }}
            className={`inline-flex items-center gap-2 px-4 py-2 text-xs font-semibold border whitespace-nowrap ${
              flashlightOn && battery > 0
                ? 'border-amber-600/80 bg-amber-950/50 text-amber-100'
                : 'border-stone-700 bg-stone-950 text-stone-400'
            }`}
          >
            {flashlightOn ? <Flashlight className="w-4 h-4" /> : <BatteryCharging className="w-4 h-4" />}
            {flashlightOn ? 'Light: ON (F)' : 'Light: OFF (F)'}
          </button>

          <button
            type="button"
            onPointerDown={() => setHoldingBreath(true)}
            onPointerUp={() => setHoldingBreath(false)}
            onPointerLeave={() => setHoldingBreath(false)}
            className={`inline-flex items-center gap-2 px-4 py-2 text-xs font-semibold border whitespace-nowrap ${
              holdingBreath
                ? 'border-red-500 bg-red-950 text-red-100'
                : 'border-stone-700 bg-stone-950 text-stone-300'
            }`}
          >
            <Wind className="w-4 h-4" />
            {holdingBreath ? 'Holding Breath...' : 'Hold Breath (Space)'}
          </button>

          <button
            type="button"
            disabled={power < 8}
            onClick={purgeOverheadVent}
            className={`inline-flex items-center gap-2 px-4 py-2 text-xs font-semibold border whitespace-nowrap ${
              ventLevel > 0.5
                ? 'border-red-500 bg-red-900 text-white'
                : 'border-cyan-800 bg-cyan-950/40 text-cyan-200'
            } disabled:opacity-40`}
          >
            <Flame className="w-4 h-4" />
            Purge Vent (Q)
          </button>
        </div>

        <button
          type="button"
          onClick={() => {
            horrorAudio.stopRadioStatic();
            onExitTo404();
          }}
          className="px-3.5 py-2 text-xs text-stone-400 hover:text-white border border-stone-800 hover:border-stone-600 whitespace-nowrap"
        >
          Abort Terminal
        </button>
      </div>
    </section>
  );
};
