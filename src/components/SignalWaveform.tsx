import React, { useEffect, useRef } from 'react';
import { horrorAudio } from '../audio/horrorAudio';

interface SignalWaveformProps {
  soundEnabled: boolean;
  dangerLevel: number; // 0..1
}

export const SignalWaveform: React.FC<SignalWaveformProps> = ({ soundEnabled, dangerLevel }) => {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    let animId = 0;
    const render = (time: number) => {
      const w = canvas.width;
      const h = canvas.height;
      ctx.clearRect(0, 0, w, h);

      // Grid baseline
      ctx.strokeStyle = 'rgba(220, 38, 38, 0.14)';
      ctx.lineWidth = 1;
      ctx.beginPath();
      ctx.moveTo(0, h / 2);
      ctx.lineTo(w, h / 2);
      ctx.stroke();

      const samples = horrorAudio.getWaveformData();
      ctx.strokeStyle = dangerLevel > 0.55 ? '#ef4444' : '#fca5a5';
      ctx.lineWidth = 1.6;
      ctx.beginPath();

      for (let i = 0; i < samples.length; i++) {
        const x = (i / (samples.length - 1)) * w;
        let norm = (samples[i] - 128) / 128;
        if (!soundEnabled) {
          // Faint ominous idle tremble when audio is off
          norm = Math.sin(time * 0.008 + i * 0.6) * (0.04 + dangerLevel * 0.18);
        }
        const y = h / 2 + norm * (h * 0.42);
        if (i === 0) ctx.moveTo(x, y);
        else ctx.lineTo(x, y);
      }
      ctx.stroke();

      animId = requestAnimationFrame(render);
    };

    animId = requestAnimationFrame(render);
    return () => cancelAnimationFrame(animId);
  }, [soundEnabled, dangerLevel]);

  return (
    <canvas
      ref={canvasRef}
      width={360}
      height={44}
      aria-label="Live broadcast signal oscilloscope"
      className="w-full h-11 rounded border border-red-950/60 bg-black/55"
    />
  );
};
