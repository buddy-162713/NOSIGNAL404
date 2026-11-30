import React, { useEffect, useState } from 'react';
import { horrorAudio } from '../audio/horrorAudio';

interface ScreenDistortionOverlayProps {
  activeHover: boolean;
  reducedMotion: boolean;
  soundEnabled: boolean;
  inGame: boolean;
}

export const ScreenDistortionOverlay: React.FC<ScreenDistortionOverlayProps> = ({
  activeHover,
  reducedMotion,
  soundEnabled,
  inGame,
}) => {
  const [randomSurge, setRandomSurge] = useState(false);
  const [tearSeed, setTearSeed] = useState(0);

  // Random haunted signal-distortion bursts
  useEffect(() => {
    if (reducedMotion) {
      setRandomSurge(false);
      return;
    }

    let timeoutId = 0;
    let endTimeoutId = 0;

    const scheduleNext = () => {
      const delay = inGame
        ? 9500 + Math.random() * 9000
        : 5500 + Math.random() * 7000;

      timeoutId = window.setTimeout(() => {
        setTearSeed(Math.floor(Math.random() * 1000));
        setRandomSurge(true);

        if (soundEnabled && Math.random() < 0.45) {
          horrorAudio.playWindowScratch((Math.random() - 0.5) * 1.2);
        }

        const duration = 260 + Math.random() * 340;
        endTimeoutId = window.setTimeout(() => {
          setRandomSurge(false);
          scheduleNext();
        }, duration);
      }, delay);
    };

    scheduleNext();
    return () => {
      clearTimeout(timeoutId);
      clearTimeout(endTimeoutId);
    };
  }, [reducedMotion, soundEnabled, inGame]);

  // Refresh tear band positions when hovering sensitive areas
  useEffect(() => {
    if (!activeHover || reducedMotion) return;
    setTearSeed((s) => (s + 17) % 1000);
    const interval = window.setInterval(() => {
      setTearSeed((s) => (s + 31) % 1000);
    }, 180);
    return () => clearInterval(interval);
  }, [activeHover, reducedMotion]);

  const active = activeHover || randomSurge;
  const band1Top = 12 + (tearSeed % 24);
  const band2Top = 44 + ((tearSeed * 3) % 22);
  const band3Top = 74 + ((tearSeed * 7) % 16);

  return (
    <div
      aria-hidden="true"
      className="fixed inset-0 z-30 pointer-events-none overflow-hidden select-none"
    >
      {/* Subtle always-on CRT phosphor scanline pulse */}
      <div
        className={`absolute inset-0 transition-opacity duration-200 ${
          active ? 'opacity-80' : 'opacity-20'
        }`}
        style={{
          background:
            'repeating-linear-gradient(0deg, rgba(255,255,255,0.03) 0px, rgba(255,255,255,0.03) 1px, transparent 1px, transparent 3px)',
        }}
      />

      {active && (
        <>
          {/* Chromatic RGB Edge Bleed */}
          <div
            className={`absolute inset-0 ${
              reducedMotion ? 'opacity-30' : 'animate-chromatic-split opacity-65'
            }`}
            style={{
              boxShadow:
                'inset 4px 0 22px rgba(239, 68, 68, 0.42), inset -4px 0 22px rgba(34, 211, 238, 0.35)',
            }}
          />

          {/* Rolling VHS Tracking Bar */}
          {!reducedMotion && (
            <div
              className="absolute inset-x-0 h-14 animate-tracking-roll opacity-45"
              style={{
                background:
                  'linear-gradient(180deg, transparent 0%, rgba(220,38,38,0.18) 35%, rgba(255,255,255,0.12) 50%, rgba(34,211,238,0.16) 65%, transparent 100%)',
              }}
            />
          )}

          {/* Horizontal Signal-Tear Slices */}
          {!reducedMotion && (
            <>
              <div
                className="absolute inset-x-0 h-3 animate-vhs-tear bg-gradient-to-r from-red-500/25 via-white/15 to-cyan-400/25"
                style={{ top: `${band1Top}%` }}
              />
              <div
                className="absolute inset-x-0 h-1.5 animate-vhs-tear bg-gradient-to-r from-cyan-400/25 via-red-500/30 to-transparent"
                style={{ top: `${band2Top}%`, animationDelay: '60ms' }}
              />
              <div
                className="absolute inset-x-0 h-4 animate-vhs-tear bg-gradient-to-r from-transparent via-red-600/22 to-white/15"
                style={{ top: `${band3Top}%`, animationDelay: '110ms' }}
              />
            </>
          )}

          {/* Subtle Haunted Interference Status Whisper */}
          <div className="absolute bottom-14 right-4 font-mono-tabular text-[10px] tracking-[0.26em] text-red-400/75 uppercase">
            {randomSurge ? 'ERR // SIGNAL FRACTURE' : 'UNSTABLE SECTOR 404'}
          </div>
        </>
      )}
    </div>
  );
};
