import React, { useEffect, useRef } from 'react';

export type LookZone = 'left' | 'center' | 'right';

export interface HorrorSceneProps {
  mode: '404' | 'game' | 'home';
  lookZone: LookZone;
  flashlightOn: boolean;
  doorOpenAmount: number; // 0..1
  doorLocked: boolean;
  windowShutterClosed: boolean;
  windowEntityLevel: number; // 0..1
  ghostSurge: number; // 0..1 (close apparition / jumpscare)
  blackout: boolean;
  sanity: number; // 0..100
  holdingBreath?: boolean;
  reducedMotion?: boolean;
}

interface RainDrop {
  x: number;
  y: number;
  len: number;
  speed: number;
  alpha: number;
}

interface DustMote {
  x: number;
  y: number;
  r: number;
  vx: number;
  vy: number;
  alpha: number;
}

export const HorrorSceneCanvas: React.FC<HorrorSceneProps> = ({
  mode,
  lookZone,
  flashlightOn,
  doorOpenAmount,
  doorLocked,
  windowShutterClosed,
  windowEntityLevel,
  ghostSurge,
  blackout,
  sanity,
  holdingBreath = false,
  reducedMotion = false,
}) => {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const pointerRef = useRef({ x: 0.5, y: 0.5, targetX: 0.5, targetY: 0.5 });
  const cameraPanRef = useRef(0); // -1 left, 0 center, +1 right
  const lightningRef = useRef(0);
  const nextLightningRef = useRef(performance.now() + 3500);
  const flickerRef = useRef(1);

  const propsRef = useRef({
    mode,
    lookZone,
    flashlightOn,
    doorOpenAmount,
    doorLocked,
    windowShutterClosed,
    windowEntityLevel,
    ghostSurge,
    blackout,
    sanity,
    holdingBreath,
    reducedMotion,
  });

  useEffect(() => {
    propsRef.current = {
      mode,
      lookZone,
      flashlightOn,
      doorOpenAmount,
      doorLocked,
      windowShutterClosed,
      windowEntityLevel,
      ghostSurge,
      blackout,
      sanity,
      holdingBreath,
      reducedMotion,
    };
  }, [
    mode,
    lookZone,
    flashlightOn,
    doorOpenAmount,
    doorLocked,
    windowShutterClosed,
    windowEntityLevel,
    ghostSurge,
    blackout,
    sanity,
    holdingBreath,
    reducedMotion,
  ]);

  useEffect(() => {
    const onPointerMove = (e: PointerEvent) => {
      pointerRef.current.targetX = e.clientX / Math.max(1, window.innerWidth);
      pointerRef.current.targetY = e.clientY / Math.max(1, window.innerHeight);
    };
    window.addEventListener('pointermove', onPointerMove);
    return () => window.removeEventListener('pointermove', onPointerMove);
  }, []);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const rain: RainDrop[] = Array.from({ length: 130 }, () => ({
      x: Math.random(),
      y: Math.random(),
      len: 14 + Math.random() * 28,
      speed: 0.012 + Math.random() * 0.018,
      alpha: 0.12 + Math.random() * 0.25,
    }));

    const dust: DustMote[] = Array.from({ length: 48 }, () => ({
      x: Math.random(),
      y: Math.random(),
      r: 0.8 + Math.random() * 1.8,
      vx: (Math.random() - 0.5) * 0.00025,
      vy: -0.0001 - Math.random() * 0.00025,
      alpha: 0.1 + Math.random() * 0.35,
    }));

    let animId = 0;

    const resize = () => {
      const dpr = Math.min(window.devicePixelRatio || 1, 1.5);
      canvas.width = Math.floor(window.innerWidth * dpr);
      canvas.height = Math.floor(window.innerHeight * dpr);
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    };
    resize();
    window.addEventListener('resize', resize);

    const drawPaleGhostFace = (
      cx: number,
      cy: number,
      scale: number,
      alpha: number,
      time: number,
      mouthOpenAmount: number
    ) => {
      if (alpha <= 0.01) return;
      ctx.save();
      ctx.globalAlpha = Math.min(1, alpha);
      ctx.translate(cx, cy);
      const jitterX = propsRef.current.reducedMotion ? 0 : Math.sin(time * 0.028) * 2.2 * scale;
      const floatY = propsRef.current.reducedMotion ? 0 : Math.sin(time * 0.0022) * 5 * scale;
      const tilt = propsRef.current.reducedMotion ? -0.05 : -0.07 + Math.sin(time * 0.0035) * 0.055;
      ctx.translate(jitterX, floatY);

      // Eerie cold spectral ectoplasm halo
      const haloGrad = ctx.createRadialGradient(0, 10 * scale, 18 * scale, 0, 20 * scale, 130 * scale);
      haloGrad.addColorStop(0, 'rgba(186, 230, 253, 0.22)');
      haloGrad.addColorStop(0.55, 'rgba(148, 163, 184, 0.08)');
      haloGrad.addColorStop(1, 'rgba(0, 0, 0, 0)');
      ctx.fillStyle = haloGrad;
      ctx.beginPath();
      ctx.arc(0, 18 * scale, 130 * scale, 0, Math.PI * 2);
      ctx.fill();

      // Tattered translucent spectral gown / shoulders dissolving into fog
      const gownGrad = ctx.createLinearGradient(0, 42 * scale, 0, 185 * scale);
      gownGrad.addColorStop(0, 'rgba(205, 210, 215, 0.55)');
      gownGrad.addColorStop(0.5, 'rgba(100, 110, 120, 0.25)');
      gownGrad.addColorStop(1, 'rgba(0, 0, 0, 0)');
      ctx.fillStyle = gownGrad;
      ctx.beginPath();
      ctx.moveTo(-42 * scale, 52 * scale);
      ctx.quadraticCurveTo(-78 * scale, 110 * scale, -84 * scale, 185 * scale);
      ctx.lineTo(84 * scale, 185 * scale);
      ctx.quadraticCurveTo(78 * scale, 110 * scale, 42 * scale, 52 * scale);
      ctx.closePath();
      ctx.fill();

      // Pale gaunt neck with dark shadow collar
      ctx.fillStyle = '#57534e';
      ctx.fillRect(-13 * scale, 40 * scale, 26 * scale, 32 * scale);

      ctx.rotate(tilt);

      // Volume of matted damp dark hair
      const hairGrad = ctx.createRadialGradient(0, -18 * scale, 18 * scale, 0, 0, 92 * scale);
      hairGrad.addColorStop(0, '#0a0a0d');
      hairGrad.addColorStop(0.7, '#040406');
      hairGrad.addColorStop(1, 'rgba(2, 2, 4, 0)');
      ctx.fillStyle = hairGrad;
      ctx.beginPath();
      ctx.ellipse(0, -6 * scale, 66 * scale, 98 * scale, 0, 0, Math.PI * 2);
      ctx.fill();

      // Anatomically sculpted pale corpse face (forehead, hollowed cheeks, jawline)
      const faceGrad = ctx.createRadialGradient(0, -16 * scale, 6 * scale, 0, 4 * scale, 64 * scale);
      faceGrad.addColorStop(0, '#e5e0d8');
      faceGrad.addColorStop(0.45, '#a8a29e');
      faceGrad.addColorStop(0.82, '#44403c');
      faceGrad.addColorStop(1, '#0c0a09');
      ctx.fillStyle = faceGrad;
      ctx.beginPath();
      ctx.moveTo(0, -58 * scale);
      ctx.bezierCurveTo(42 * scale, -56 * scale, 44 * scale, -8 * scale, 34 * scale, 24 * scale);
      ctx.quadraticCurveTo(18 * scale, 54 * scale, 0, 58 * scale);
      ctx.quadraticCurveTo(-18 * scale, 54 * scale, -34 * scale, 24 * scale);
      ctx.bezierCurveTo(-44 * scale, -8 * scale, -42 * scale, -56 * scale, 0, -58 * scale);
      ctx.fill();

      // Hollow cheekbone shadows & subtle nose bridge highlight
      ctx.fillStyle = 'rgba(15, 12, 14, 0.45)';
      ctx.beginPath();
      ctx.ellipse(-25 * scale, 12 * scale, 10 * scale, 18 * scale, 0.25, 0, Math.PI * 2);
      ctx.ellipse(25 * scale, 12 * scale, 10 * scale, 18 * scale, -0.25, 0, Math.PI * 2);
      ctx.fill();

      ctx.strokeStyle = 'rgba(245, 240, 235, 0.35)';
      ctx.lineWidth = 2 * scale;
      ctx.beginPath();
      ctx.moveTo(0, -14 * scale);
      ctx.lineTo(-2 * scale, 12 * scale);
      ctx.stroke();

      // Deep sunken blackened eye sockets
      ctx.fillStyle = '#030305';
      ctx.beginPath();
      ctx.ellipse(-16 * scale, -10 * scale, 11.5 * scale, 13.5 * scale, -0.14, 0, Math.PI * 2);
      ctx.ellipse(16 * scale, -10 * scale, 11.5 * scale, 13.5 * scale, 0.14, 0, Math.PI * 2);
      ctx.fill();

      // Wet corneal reflections + haunting pale irises
      ctx.fillStyle = 'rgba(226, 232, 240, 0.92)';
      ctx.beginPath();
      ctx.arc(-15 * scale, -11 * scale, 2.3 * scale, 0, Math.PI * 2);
      ctx.arc(15 * scale, -11 * scale, 2.3 * scale, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = 'rgba(220, 38, 38, 0.55)';
      ctx.beginPath();
      ctx.arc(-16 * scale, -10 * scale, 4.2 * scale, 0, Math.PI * 2);
      ctx.arc(16 * scale, -10 * scale, 4.2 * scale, 0, Math.PI * 2);
      ctx.fill();

      // Unnatural wide laughing/screaming jaw with faint upper teeth glint
      const jawH = (9 + mouthOpenAmount * 26) * scale;
      ctx.fillStyle = '#040204';
      ctx.beginPath();
      ctx.ellipse(0, 28 * scale + jawH * 0.18, 15 * scale, jawH, 0, 0, Math.PI * 2);
      ctx.fill();

      if (mouthOpenAmount > 0.2) {
        ctx.fillStyle = 'rgba(214, 211, 209, 0.72)';
        for (let t = -2; t <= 2; t++) {
          ctx.fillRect(t * 4.5 * scale - 1.5 * scale, 28 * scale - jawH * 0.45, 3 * scale, 4 * scale);
        }
      }

      // Dripping blood stain from corner of lip
      ctx.strokeStyle = 'rgba(127, 29, 29, 0.8)';
      ctx.lineWidth = 2.2 * scale;
      ctx.beginPath();
      ctx.moveTo(11 * scale, 28 * scale);
      ctx.lineTo(14 * scale, 52 * scale);
      ctx.stroke();

      // Fine hanging wet hair locks across forehead & cheeks
      ctx.strokeStyle = 'rgba(6, 6, 8, 0.9)';
      for (let i = -4; i <= 4; i++) {
        if (i === 0) continue;
        ctx.lineWidth = (2.1 + Math.abs(i % 2)) * scale;
        ctx.beginPath();
        ctx.moveTo(i * 10 * scale, -58 * scale);
        ctx.quadraticCurveTo(
          i * 14 * scale + Math.sin(time * 0.003 + i) * 3.5 * scale,
          8 * scale,
          i * 11 * scale,
          82 * scale
        );
        ctx.stroke();
      }

      ctx.restore();
    };

    const render = (now: number) => {
      const p = propsRef.current;
      const w = window.innerWidth;
      const h = window.innerHeight;

      // Smooth pointer tracking
      pointerRef.current.x += (pointerRef.current.targetX - pointerRef.current.x) * 0.14;
      pointerRef.current.y += (pointerRef.current.targetY - pointerRef.current.y) * 0.14;

      // Smooth camera look pan
      const targetPan = p.lookZone === 'left' ? -1 : p.lookZone === 'right' ? 1 : 0;
      cameraPanRef.current += (targetPan - cameraPanRef.current) * 0.085;
      const panOffset = -cameraPanRef.current * (w * 0.22) + (0.5 - pointerRef.current.x) * 28;

      // Lightning scheduler
      if (now > nextLightningRef.current && !p.reducedMotion) {
        lightningRef.current = 0.85 + Math.random() * 0.15;
        nextLightningRef.current = now + 5200 + Math.random() * 9000;
      }
      lightningRef.current *= 0.88;

      // Hanging lamp flicker calculation
      if (p.blackout) {
        flickerRef.current = 0.03;
      } else if (p.mode === 'home') {
        flickerRef.current = 0.9;
      } else {
        const rand = Math.random();
        if (rand < 0.025) {
          flickerRef.current = 0.12 + Math.random() * 0.25;
        } else {
          flickerRef.current += (0.85 - flickerRef.current) * 0.18;
        }
      }

      // Base room dark gradient
      ctx.fillStyle = p.mode === 'home' ? '#090b10' : '#040406';
      ctx.fillRect(0, 0, w, h);

      ctx.save();
      ctx.translate(panOffset, 0);

      // Architectural room walls & damp perspective ceiling
      const roomLeft = -w * 0.28;
      const roomWidth = w * 1.56;

      // Back wall texture gradient
      const wallGrad = ctx.createLinearGradient(0, 0, 0, h);
      wallGrad.addColorStop(0, '#070709');
      wallGrad.addColorStop(0.5, '#121014');
      wallGrad.addColorStop(1, '#050506');
      ctx.fillStyle = wallGrad;
      ctx.fillRect(roomLeft, 0, roomWidth, h);

      // Peeling damp vertical wallpaper seams, blood drips & glowing cracks
      ctx.strokeStyle = 'rgba(0, 0, 0, 0.72)';
      ctx.lineWidth = 2;
      for (let x = roomLeft; x < roomLeft + roomWidth; x += 120) {
        ctx.beginPath();
        ctx.moveTo(x, 0);
        ctx.lineTo(x, h);
        ctx.stroke();

        // Damp stain blotches
        ctx.fillStyle = 'rgba(18, 12, 10, 0.45)';
        ctx.beginPath();
        ctx.ellipse(x + 48, h * 0.22, 32, 90, 0, 0, Math.PI * 2);
        ctx.fill();
      }

      // Floor plane + Eternal Darkness pulsing eldritch sanity circle ("Bright Darkness")
      const floorY = h * 0.78;
      const floorGrad = ctx.createLinearGradient(0, floorY, 0, h);
      floorGrad.addColorStop(0, '#070609');
      floorGrad.addColorStop(1, '#020203');
      ctx.fillStyle = floorGrad;
      ctx.fillRect(roomLeft, floorY, roomWidth, h - floorY);

      if (p.mode !== 'home') {
        const sigilPulse = 0.22 + Math.sin(now * 0.002) * 0.12 + (100 - p.sanity) * 0.004;
        ctx.save();
        ctx.translate(w * 0.5, h * 0.89);
        ctx.scale(1, 0.34);
        ctx.strokeStyle = `rgba(220, 38, 38, ${Math.min(0.68, sigilPulse)})`;
        ctx.lineWidth = 2.5;
        ctx.beginPath();
        ctx.arc(0, 0, 145, 0, Math.PI * 2);
        ctx.stroke();
        ctx.strokeStyle = `rgba(56, 189, 248, ${Math.min(0.42, sigilPulse * 0.65)})`;
        ctx.lineWidth = 1.5;
        ctx.beginPath();
        ctx.arc(0, 0, 118, 0, Math.PI * 2);
        ctx.stroke();
        for (let r = 0; r < 6; r++) {
          const ang = (r / 6) * Math.PI * 2 + now * 0.0002;
          ctx.beginPath();
          ctx.moveTo(Math.cos(ang) * 118, Math.sin(ang) * 118);
          ctx.lineTo(Math.cos(ang + 2.1) * 118, Math.sin(ang + 2.1) * 118);
          ctx.stroke();
        }
        ctx.restore();
      }

      // --- LEFT: CORRIDOR DOORWAY ---
      const doorX = w * 0.02;
      const doorY = h * 0.16;
      const doorW = Math.max(150, w * 0.16);
      const doorH = h * 0.72;

      // Door frame recess
      ctx.fillStyle = '#020203';
      ctx.fillRect(doorX - 10, doorY - 10, doorW + 20, doorH + 20);

      // Eerie crimson hallway light bleeding behind door
      const redGlowAlpha = (0.18 + p.doorOpenAmount * 0.48) * (p.blackout ? 1.25 : 1);
      const corridorGrad = ctx.createLinearGradient(doorX, doorY, doorX + doorW, doorY + doorH);
      corridorGrad.addColorStop(0, `rgba(120, 12, 18, ${redGlowAlpha})`);
      corridorGrad.addColorStop(1, 'rgba(10, 2, 4, 0.95)');
      ctx.fillStyle = corridorGrad;
      ctx.fillRect(doorX, doorY, doorW, doorH);

      // Corridor Stalker peeking when door cracks open
      if (p.doorOpenAmount > 0.08) {
        const stalkerAlpha = Math.min(0.95, (p.doorOpenAmount - 0.08) * 1.25);
        ctx.save();
        ctx.beginPath();
        ctx.rect(doorX, doorY, doorW, doorH);
        ctx.clip();

        // Tall dark corridor torso
        ctx.fillStyle = `rgba(3, 3, 5, ${stalkerAlpha})`;
        ctx.fillRect(doorX + doorW * 0.35, doorY + doorH * 0.22, doorW * 0.55, doorH * 0.8);

        // Pale gaunt head leaning out of doorway crack
        drawPaleGhostFace(
          doorX + doorW * (0.62 - p.doorOpenAmount * 0.18),
          doorY + doorH * 0.28,
          0.52,
          stalkerAlpha,
          now,
          p.doorOpenAmount * 0.7
        );
        ctx.restore();
      }

      // Swinging wooden door panel
      const panelWidth = doorW * (1 - p.doorOpenAmount * 0.55);
      ctx.fillStyle = '#140f0d';
      ctx.fillRect(doorX, doorY, panelWidth, doorH);
      ctx.strokeStyle = '#2a1f1a';
      ctx.lineWidth = 3;
      ctx.strokeRect(doorX + 10, doorY + 18, Math.max(10, panelWidth - 20), doorH * 0.36);
      ctx.strokeRect(doorX + 10, doorY + doorH * 0.44, Math.max(10, panelWidth - 20), doorH * 0.45);

      // Heavy iron deadbolt bar if locked
      if (p.doorLocked) {
        ctx.fillStyle = '#475569';
        ctx.fillRect(doorX + panelWidth - 36, doorY + doorH * 0.46, 46, 14);
        ctx.fillStyle = '#dc2626';
        ctx.beginPath();
        ctx.arc(doorX + panelWidth - 44, doorY + doorH * 0.47, 4, 0, Math.PI * 2);
        ctx.fill();
      }

      // --- RIGHT: RAIN-LASHED WINDOW & STORM ---
      const winX = w * 0.78;
      const winY = h * 0.16;
      const winW = Math.max(170, w * 0.2);
      const winH = h * 0.46;

      // Exterior storm sky (dark pines + lightning strobe)
      const skyGrad = ctx.createLinearGradient(winX, winY, winX, winY + winH);
      const bolt = lightningRef.current;
      skyGrad.addColorStop(0, bolt > 0.15 ? `rgba(148, 175, 215, ${bolt * 0.85})` : '#060911');
      skyGrad.addColorStop(1, bolt > 0.15 ? `rgba(45, 62, 88, ${bolt * 0.7})` : '#020305');
      ctx.fillStyle = skyGrad;
      ctx.fillRect(winX, winY, winW, winH);

      // Dead forest silhouette outside window
      ctx.fillStyle = '#030407';
      for (let i = 0; i < 6; i++) {
        const tx = winX + (i + 0.3) * (winW / 6);
        ctx.beginPath();
        ctx.moveTo(tx, winY + winH);
        ctx.lineTo(tx - 16, winY + winH * 0.32);
        ctx.lineTo(tx + 18, winY + winH);
        ctx.fill();
      }

      // Window Ghost Entity (seen on lightning flash or high entity threat)
      const winGhostVis = Math.max(
        p.windowEntityLevel,
        bolt > 0.25 && p.mode !== 'home' ? 0.68 : 0
      );
      if (winGhostVis > 0.05 && !p.windowShutterClosed) {
        ctx.save();
        ctx.beginPath();
        ctx.rect(winX, winY, winW, winH);
        ctx.clip();

        drawPaleGhostFace(
          winX + winW * 0.52,
          winY + winH * 0.54,
          0.62,
          winGhostVis,
          now,
          0.35 + winGhostVis * 0.5
        );

        // Pale fingers pressed on glass
        ctx.fillStyle = `rgba(180, 175, 168, ${winGhostVis * 0.75})`;
        for (let f = -2; f <= 2; f++) {
          ctx.beginPath();
          ctx.ellipse(
            winX + winW * 0.24 + f * 9,
            winY + winH * 0.78 + Math.abs(f) * 3,
            3.5,
            16,
            0.1 * f,
            0,
            Math.PI * 2
          );
          ctx.fill();
        }
        ctx.restore();
      }

      // Animated Rain streaks inside window frame
      ctx.save();
      ctx.beginPath();
      ctx.rect(winX, winY, winW, winH);
      ctx.clip();
      rain.forEach((drop) => {
        if (!p.reducedMotion) {
          drop.y += drop.speed;
          drop.x -= drop.speed * 0.14;
          if (drop.y > 1) {
            drop.y = -0.05;
            drop.x = Math.random();
          }
          if (drop.x < 0) drop.x = 1;
        }
        const rx = winX + drop.x * winW;
        const ry = winY + drop.y * winH;
        ctx.strokeStyle = `rgba(170, 195, 225, ${drop.alpha + bolt * 0.35})`;
        ctx.lineWidth = 1.2;
        ctx.beginPath();
        ctx.moveTo(rx, ry);
        ctx.lineTo(rx - 3, ry + drop.len);
        ctx.stroke();
      });

      // Cracked glass lines
      ctx.strokeStyle = 'rgba(200, 220, 240, 0.18)';
      ctx.lineWidth = 1;
      ctx.beginPath();
      ctx.moveTo(winX + winW * 0.22, winY + winH * 0.18);
      ctx.lineTo(winX + winW * 0.42, winY + winH * 0.41);
      ctx.lineTo(winX + winW * 0.31, winY + winH * 0.68);
      ctx.stroke();

      // Steel emergency shutter if closed
      if (p.windowShutterClosed) {
        ctx.fillStyle = '#181a20';
        ctx.fillRect(winX, winY, winW, winH);
        ctx.strokeStyle = '#2c303a';
        ctx.lineWidth = 2;
        for (let sy = winY + 14; sy < winY + winH; sy += 20) {
          ctx.beginPath();
          ctx.moveTo(winX, sy);
          ctx.lineTo(winX + winW, sy);
          ctx.stroke();
        }
      }
      ctx.restore();

      // Window cross-panes & wood frame
      ctx.strokeStyle = '#1b1817';
      ctx.lineWidth = 8;
      ctx.strokeRect(winX, winY, winW, winH);
      ctx.lineWidth = 4;
      ctx.beginPath();
      ctx.moveTo(winX + winW / 2, winY);
      ctx.lineTo(winX + winW / 2, winY + winH);
      ctx.moveTo(winX, winY + winH / 2);
      ctx.lineTo(winX + winW, winY + winH / 2);
      ctx.stroke();

      // Piercing Moonlight & Lightning Shafts slicing through the window ("Bright Darkness")
      if (!p.windowShutterClosed) {
        const moonAlpha = 0.09 + bolt * 0.32;
        const shaftGrad = ctx.createLinearGradient(winX + winW * 0.5, winY, winX - w * 0.28, h);
        shaftGrad.addColorStop(0, `rgba(215, 232, 255, ${moonAlpha * 1.35})`);
        shaftGrad.addColorStop(0.55, `rgba(140, 175, 225, ${moonAlpha * 0.55})`);
        shaftGrad.addColorStop(1, 'rgba(0, 0, 0, 0)');
        ctx.fillStyle = shaftGrad;
        ctx.beginPath();
        ctx.moveTo(winX, winY);
        ctx.lineTo(winX + winW, winY + winH);
        ctx.lineTo(winX - w * 0.16, h);
        ctx.lineTo(winX - w * 0.34, h);
        ctx.closePath();
        ctx.fill();
      }

      // Creeping Shadow Hand reaching slowly out of the doorway frame
      if (p.mode !== 'home') {
        const reach = (Math.sin(now * 0.0018) * 0.5 + 0.5) * 18;
        ctx.fillStyle = 'rgba(2, 2, 4, 0.94)';
        for (let f = 0; f < 4; f++) {
          ctx.beginPath();
          ctx.ellipse(doorX + panelWidth + 6 + reach, doorY + doorH * 0.38 + f * 11, 14, 3.2, -0.15 + f * 0.08, 0, Math.PI * 2);
          ctx.fill();
        }
      }

      // --- CENTER: HYPER-REALISTIC SWINGING INDUSTRIAL CAGE LAMP ---
      const swing = p.reducedMotion ? 0 : Math.sin(now * 0.0014) * 44;
      const lampX = w * 0.5 + swing * 0.35;
      const lampY = h * 0.1;

      // Ceiling junction box + swaying braided cord
      ctx.fillStyle = '#18181b';
      ctx.fillRect(w * 0.5 - 12, 0, 24, 10);
      ctx.strokeStyle = '#09090b';
      ctx.lineWidth = 3.5;
      ctx.beginPath();
      ctx.moveTo(w * 0.5, 8);
      ctx.quadraticCurveTo(w * 0.5 + swing * 0.12, lampY * 0.5, lampX, lampY - 12);
      ctx.stroke();

      // Volumetric lamp light cone + bright floor spotlight pool
      if (!p.blackout) {
        const coneGrad = ctx.createRadialGradient(lampX, lampY + 12, 6, lampX + swing, h * 0.78, w * 0.46);
        const lum = 0.44 * flickerRef.current;
        coneGrad.addColorStop(0, `rgba(255, 248, 220, ${lum * 1.65})`);
        coneGrad.addColorStop(0.32, `rgba(230, 155, 85, ${lum * 0.7})`);
        coneGrad.addColorStop(1, 'rgba(0, 0, 0, 0)');
        ctx.fillStyle = coneGrad;
        ctx.beginPath();
        ctx.moveTo(lampX - 24, lampY + 10);
        ctx.lineTo(lampX + 24, lampY + 10);
        ctx.lineTo(lampX + w * 0.42 + swing, h);
        ctx.lineTo(lampX - w * 0.42 + swing, h);
        ctx.closePath();
        ctx.fill();

        // Warm bright pool on the floorboards
        const floorPool = ctx.createRadialGradient(lampX + swing * 0.9, h * 0.88, 12, lampX + swing * 0.9, h * 0.88, 220);
        floorPool.addColorStop(0, `rgba(255, 225, 165, ${0.26 * flickerRef.current})`);
        floorPool.addColorStop(1, 'rgba(0, 0, 0, 0)');
        ctx.fillStyle = floorPool;
        ctx.fillRect(lampX - 240, h * 0.72, 480, h * 0.28);
      }

      // Rusted socket neck & metallic bell reflector shade with inner rim glow
      ctx.fillStyle = '#27272a';
      ctx.fillRect(lampX - 6, lampY - 16, 12, 10);

      const shadeGrad = ctx.createLinearGradient(lampX - 34, lampY, lampX + 34, lampY);
      shadeGrad.addColorStop(0, '#09090b');
      shadeGrad.addColorStop(0.5, '#3f3f46');
      shadeGrad.addColorStop(1, '#09090b');
      ctx.fillStyle = shadeGrad;
      ctx.beginPath();
      ctx.moveTo(lampX - 34, lampY + 10);
      ctx.lineTo(lampX + 34, lampY + 10);
      ctx.lineTo(lampX + 12, lampY - 8);
      ctx.lineTo(lampX - 12, lampY - 8);
      ctx.closePath();
      ctx.fill();

      // Inner bright specular rim inside reflector
      if (!p.blackout) {
        ctx.strokeStyle = `rgba(253, 230, 178, ${0.75 * flickerRef.current})`;
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.ellipse(lampX, lampY + 10, 32, 5, 0, 0, Math.PI * 2);
        ctx.stroke();
      }

      // Glass bulb envelope + hot glowing coiled tungsten filament
      ctx.fillStyle = p.blackout ? 'rgba(63, 63, 70, 0.45)' : `rgba(255, 245, 210, ${0.95 * flickerRef.current})`;
      ctx.beginPath();
      ctx.ellipse(lampX, lampY + 16, 7.5, 10, 0, 0, Math.PI * 2);
      ctx.fill();

      if (!p.blackout) {
        ctx.strokeStyle = `rgba(255, 255, 255, ${flickerRef.current})`;
        ctx.lineWidth = 1.6;
        ctx.beginPath();
        ctx.moveTo(lampX - 3, lampY + 13);
        ctx.lineTo(lampX, lampY + 18);
        ctx.lineTo(lampX + 3, lampY + 13);
        ctx.stroke();

        // Electrical arc sparks when lamp flickers low!
        if (flickerRef.current < 0.45 && !p.reducedMotion) {
          ctx.strokeStyle = 'rgba(186, 230, 253, 0.9)';
          ctx.lineWidth = 1.4;
          for (let sp = 0; sp < 3; sp++) {
            const ang = Math.random() * Math.PI;
            ctx.beginPath();
            ctx.moveTo(lampX, lampY - 4);
            ctx.lineTo(lampX + Math.cos(ang) * 26, lampY + Math.sin(ang) * 22);
            ctx.stroke();
          }
        }
      }

      // Protective industrial wire cage around bulb
      ctx.strokeStyle = '#18181b';
      ctx.lineWidth = 1.6;
      ctx.beginPath();
      ctx.ellipse(lampX, lampY + 17, 13, 15, 0, 0, Math.PI * 2);
      ctx.moveTo(lampX - 13, lampY + 17);
      ctx.lineTo(lampX + 13, lampY + 17);
      ctx.stroke();

      // Floating dust motes inside lamp cone
      dust.forEach((m) => {
        if (!p.reducedMotion) {
          m.x += m.vx;
          m.y += m.vy;
          if (m.y < 0) m.y = 1;
          if (m.x < 0) m.x = 1;
          if (m.x > 1) m.x = 0;
        }
        ctx.fillStyle = `rgba(245, 225, 195, ${m.alpha * flickerRef.current})`;
        ctx.beginPath();
        ctx.arc(m.x * w, m.y * h, m.r, 0, Math.PI * 2);
        ctx.fill();
      });

      // --- HIDDEN SCRATCHED WALL WRITINGS (Revealed strongly by flashlight) ---
      const fx = pointerRef.current.x * w - panOffset;
      const fy = pointerRef.current.y * h;
      const drawHiddenWallWriting = (text: string, wx: number, wy: number, rot: number) => {
        const dist = Math.hypot(fx - wx, fy - wy);
        const beamVis = p.flashlightOn ? Math.max(0, 1 - dist / 240) : 0;
        const vis = Math.min(0.85, 0.05 + beamVis * 0.78);
        if (vis <= 0.04) return;
        ctx.save();
        ctx.translate(wx, wy);
        ctx.rotate(rot);
        ctx.font = '700 20px "Cinzel", serif';
        ctx.fillStyle = `rgba(145, 16, 22, ${vis})`;
        ctx.fillText(text, 0, 0);
        ctx.restore();
      };

      if (p.mode !== 'home') {
        drawHiddenWallWriting('SHE IS BEHIND YOU', w * 0.25, h * 0.34, -0.08);
        drawHiddenWallWriting('104.4 MHZ', w * 0.63, h * 0.28, 0.05);
        drawHiddenWallWriting('DO NOT BREATHE', w * 0.28, h * 0.68, 0.04);
      }

      ctx.restore(); // End world camera pan

      // --- BRIGHT DARKNESS MASK + HIGH-CONTRAST CURSOR FLASHLIGHT CONE ---
      const mx = pointerRef.current.x * w;
      const my = pointerRef.current.y * h;
      const darknessBase = p.mode === 'home' ? 0.32 : p.blackout ? 0.97 : 0.78;

      if (p.flashlightOn) {
        const flashGrad = ctx.createRadialGradient(mx, my, 22, mx, my, Math.max(w, h) * 0.36);
        flashGrad.addColorStop(0, 'rgba(0, 0, 0, 0)');
        flashGrad.addColorStop(0.42, `rgba(4, 4, 8, ${darknessBase * 0.58})`);
        flashGrad.addColorStop(1, `rgba(1, 1, 3, ${Math.min(0.99, darknessBase + 0.2)})`);
        ctx.fillStyle = flashGrad;
        ctx.fillRect(0, 0, w, h);

        // Stark luminous halogen core ("Bright Darkness")
        const beamTint = ctx.createRadialGradient(mx, my, 0, mx, my, 260);
        beamTint.addColorStop(0, 'rgba(255, 250, 235, 0.22)');
        beamTint.addColorStop(0.4, 'rgba(220, 235, 255, 0.08)');
        beamTint.addColorStop(1, 'rgba(0, 0, 0, 0)');
        ctx.fillStyle = beamTint;
        ctx.fillRect(0, 0, w, h);
      } else {
        ctx.fillStyle = `rgba(1, 1, 3, ${darknessBase})`;
        ctx.fillRect(0, 0, w, h);
      }

      // --- CLOSE-RANGE GHOST APPARITION / JUMPSCARE SURGE ---
      if (p.ghostSurge > 0.02) {
        const surgeScale = 1.6 + p.ghostSurge * 2.5;
        drawPaleGhostFace(w * 0.5, h * 0.44, surgeScale, p.ghostSurge, now, p.ghostSurge);
      }

      // --- SANITY / HOLDING BREATH TUNNEL VISION ---
      if (p.holdingBreath || p.sanity < 60) {
        const pressure = p.holdingBreath
          ? 0.55
          : Math.max(0, (60 - p.sanity) / 60) * 0.5;
        const tunnel = ctx.createRadialGradient(w * 0.5, h * 0.5, w * 0.18, w * 0.5, h * 0.5, w * 0.65);
        tunnel.addColorStop(0, 'rgba(0,0,0,0)');
        tunnel.addColorStop(1, `rgba(45, 0, 4, ${pressure})`);
        ctx.fillStyle = tunnel;
        ctx.fillRect(0, 0, w, h);
      }

      animId = requestAnimationFrame(render);
    };

    animId = requestAnimationFrame(render);
    return () => {
      cancelAnimationFrame(animId);
      window.removeEventListener('resize', resize);
    };
  }, []);

  return (
    <canvas
      ref={canvasRef}
      aria-hidden="true"
      className="fixed inset-0 h-full w-full pointer-events-none z-0"
    />
  );
};
