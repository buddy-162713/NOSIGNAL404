import * as THREE from 'three';

export interface ProceduralTextures {
  wallpaperMap: THREE.CanvasTexture;
  woodFloorMap: THREE.CanvasTexture;
  ceilingMap: THREE.CanvasTexture;
  paintingMap: THREE.CanvasTexture;
  shojiMap: THREE.CanvasTexture;
  ropeGirlFaceMap: THREE.CanvasTexture;
  sailorUniformMap: THREE.CanvasTexture;
  burlapMaskMap: THREE.CanvasTexture;
  plaidBloodMap: THREE.CanvasTexture;
  ropeMap: THREE.CanvasTexture;
  humanFaceMap: THREE.CanvasTexture;
  missingPosterMap: THREE.CanvasTexture;
  radioOscMap: THREE.CanvasTexture;
  ritualMapTex: THREE.CanvasTexture;
  windowGhostMap: THREE.CanvasTexture;
  dispose: () => void;
}

function makeCanvas(w: number, h: number, draw: (ctx: CanvasRenderingContext2D) => void): HTMLCanvasElement {
  const c = document.createElement('canvas');
  c.width = w;
  c.height = h;
  const ctx = c.getContext('2d')!;
  draw(ctx);
  return c;
}

export function createProceduralTextures(maxAnisotropy: number): ProceduralTextures {
  const prepColor = (canvas: HTMLCanvasElement, repeatX = 1, repeatY = 1) => {
    const tex = new THREE.CanvasTexture(canvas);
    tex.colorSpace = THREE.SRGBColorSpace;
    tex.wrapS = THREE.RepeatWrapping;
    tex.wrapT = THREE.RepeatWrapping;
    tex.repeat.set(repeatX, repeatY);
    tex.anisotropy = maxAnisotropy;
    return tex;
  };

  // 1. Peeling Damp Floral Wallpaper + Mold + Blood (Reference Image 2 Hallway)
  const wallpaperCanvas = makeCanvas(512, 512, (ctx) => {
    ctx.fillStyle = '#33372d';
    ctx.fillRect(0, 0, 512, 512);

    ctx.fillStyle = 'rgba(20, 23, 18, 0.62)';
    for (let y = 0; y < 512; y += 48) {
      for (let x = (y / 48) % 2 === 0 ? 0 : 24; x < 512; x += 48) {
        ctx.beginPath();
        ctx.ellipse(x, y, 10, 16, 0, 0, Math.PI * 2);
        ctx.fill();
        ctx.beginPath();
        ctx.ellipse(x, y, 16, 6, 0, 0, Math.PI * 2);
        ctx.fill();
      }
    }

    // Damp black mold patches & torn plaster holes
    for (let i = 0; i < 20; i++) {
      const mx = Math.random() * 512;
      const my = Math.random() * 512;
      const mr = 22 + Math.random() * 58;
      const g = ctx.createRadialGradient(mx, my, 4, mx, my, mr);
      g.addColorStop(0, 'rgba(8, 9, 7, 0.92)');
      g.addColorStop(1, 'rgba(8, 9, 7, 0)');
      ctx.fillStyle = g;
      ctx.beginPath();
      ctx.arc(mx, my, mr, 0, Math.PI * 2);
      ctx.fill();
    }

    ctx.fillStyle = '#19130f';
    ctx.fillRect(0, 385, 512, 127);
    ctx.fillStyle = '#0d0907';
    ctx.fillRect(0, 380, 512, 10);

    // Blood hand/claw scrape stain
    ctx.fillStyle = 'rgba(84, 8, 12, 0.8)';
    for (let s = 0; s < 5; s++) {
      ctx.fillRect(140 + s * 11, 200, 5, 58 + (s % 3) * 20);
    }
  });

  // 2. Rotting Creaking Mansion Floorboards
  const floorCanvas = makeCanvas(512, 512, (ctx) => {
    ctx.fillStyle = '#201610';
    ctx.fillRect(0, 0, 512, 512);
    for (let x = 0; x < 512; x += 64) {
      const shade = 22 + ((x * 7) % 16);
      ctx.fillStyle = `rgb(${shade + 8},${shade},${shade - 6})`;
      ctx.fillRect(x, 0, 62, 512);
      ctx.fillStyle = '#090605';
      ctx.fillRect(x + 62, 0, 2, 512);
    }
    for (let i = 0; i < 2200; i++) {
      ctx.fillStyle = 'rgba(6,4,3,0.4)';
      ctx.fillRect(Math.random() * 512, Math.random() * 512, 2, 14);
    }
  });

  // 3. Stained Damp Ceiling Plaster
  const ceilCanvas = makeCanvas(256, 256, (ctx) => {
    ctx.fillStyle = '#1c1e19';
    ctx.fillRect(0, 0, 256, 256);
    for (let i = 0; i < 14; i++) {
      const x = Math.random() * 256;
      const y = Math.random() * 256;
      const g = ctx.createRadialGradient(x, y, 5, x, y, 58);
      g.addColorStop(0, 'rgba(6,6,5,0.75)');
      g.addColorStop(1, 'rgba(6,6,5,0)');
      ctx.fillStyle = g;
      ctx.fillRect(0, 0, 256, 256);
    }
  });

  // 4. Crooked Haunted Oil Portrait Painting
  const paintCanvas = makeCanvas(256, 320, (ctx) => {
    ctx.fillStyle = '#261c12';
    ctx.fillRect(0, 0, 256, 320);
    ctx.strokeStyle = '#5c4627';
    ctx.lineWidth = 16;
    ctx.strokeRect(8, 8, 240, 304);
    ctx.fillStyle = '#0b0c0f';
    ctx.fillRect(24, 24, 208, 272);
    ctx.fillStyle = '#52525b';
    ctx.beginPath();
    ctx.ellipse(128, 128, 38, 52, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#030305';
    ctx.beginPath();
    ctx.arc(112, 120, 9, 0, Math.PI * 2);
    ctx.arc(144, 120, 9, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#991b1b';
    ctx.fillRect(122, 165, 12, 5);
    ctx.fillStyle = '#141418';
    ctx.fillRect(76, 185, 104, 110);
  });

  // 5. Traditional Japanese Shoji Screen
  const shojiCanvas = makeCanvas(256, 256, (ctx) => {
    ctx.fillStyle = '#aba290';
    ctx.fillRect(0, 0, 256, 256);
    ctx.fillStyle = 'rgba(18,14,10,0.52)';
    ctx.fillRect(0, 180, 256, 76);
    ctx.strokeStyle = '#231810';
    ctx.lineWidth = 8;
    for (let x = 0; x <= 256; x += 64) {
      ctx.beginPath();
      ctx.moveTo(x, 0);
      ctx.lineTo(x, 256);
      ctx.stroke();
    }
    for (let y = 0; y <= 256; y += 64) {
      ctx.beginPath();
      ctx.moveTo(0, y);
      ctx.lineTo(256, y);
      ctx.stroke();
    }
  });

  // 6. Rope-Bound Cracked Porcelain Girl Ghost Face (Ultra-Creepy Image 1!)
  const ropeGirlCanvas = makeCanvas(512, 512, (ctx) => {
    const bg = ctx.createRadialGradient(256, 240, 28, 256, 256, 256);
    bg.addColorStop(0, '#cfd4d9');
    bg.addColorStop(0.58, '#959ca3');
    bg.addColorStop(1, '#32363c');
    ctx.fillStyle = bg;
    ctx.fillRect(0, 0, 512, 512);

    // Subtle skin mottling & decayed ash grime
    for (let i = 0; i < 420; i++) {
      ctx.fillStyle = i % 2 === 0 ? 'rgba(20,22,26,0.12)' : 'rgba(235,240,245,0.08)';
      ctx.beginPath();
      ctx.arc(Math.random() * 512, Math.random() * 512, 2 + Math.random() * 9, 0, Math.PI * 2);
      ctx.fill();
    }

    // Jagged cracked porcelain web across cheeks, forehead & jaw
    ctx.strokeStyle = 'rgba(24, 18, 20, 0.85)';
    ctx.lineWidth = 2.6;
    [
      [152, 315, 204, 375, 224, 412],
      [352, 290, 296, 362, 276, 405],
      [188, 138, 222, 192, 210, 224],
      [330, 148, 302, 204, 318, 232],
      [150, 224, 186, 246, 174, 288],
      [362, 218, 328, 248, 338, 284],
    ].forEach(([x1, y1, x2, y2, x3, y3]) => {
      ctx.beginPath();
      ctx.moveTo(x1, y1);
      ctx.lineTo(x2, y2);
      ctx.lineTo(x3, y3);
      ctx.stroke();
    });

    // Rotted dark flesh tear / dried blood on lower right jaw (exact match to Image 1)
    const rot = ctx.createRadialGradient(168, 338, 6, 168, 338, 56);
    rot.addColorStop(0, 'rgba(78, 24, 22, 0.88)');
    rot.addColorStop(0.55, 'rgba(115, 48, 42, 0.55)');
    rot.addColorStop(1, 'rgba(115, 48, 42, 0)');
    ctx.fillStyle = rot;
    ctx.beginPath();
    ctx.arc(168, 338, 56, 0, Math.PI * 2);
    ctx.fill();

    // Sunken bruised eye hollows + stark unblinking eerie staring eyes
    [186, 326].forEach((ex) => {
      const hollow = ctx.createRadialGradient(ex, 224, 14, ex, 224, 52);
      hollow.addColorStop(0, 'rgba(5, 5, 8, 0.96)');
      hollow.addColorStop(0.6, 'rgba(18, 16, 22, 0.72)');
      hollow.addColorStop(1, 'rgba(0, 0, 0, 0)');
      ctx.fillStyle = hollow;
      ctx.beginPath();
      ctx.arc(ex, 224, 52, 0, Math.PI * 2);
      ctx.fill();

      // Dark sclera + pale lifeless ring + pinpoint pitch pupil
      ctx.fillStyle = '#070709';
      ctx.beginPath();
      ctx.ellipse(ex, 224, 30, 19, 0, 0, Math.PI * 2);
      ctx.fill();

      ctx.fillStyle = '#dce2e8';
      ctx.beginPath();
      ctx.arc(ex, 224, 11.5, 0, Math.PI * 2);
      ctx.fill();

      ctx.fillStyle = '#020203';
      ctx.beginPath();
      ctx.arc(ex, 224, 6.2, 0, Math.PI * 2);
      ctx.fill();

      ctx.fillStyle = 'rgba(255,255,255,0.85)';
      ctx.beginPath();
      ctx.arc(ex - 3, 221, 2.2, 0, Math.PI * 2);
      ctx.fill();
    });

    // Pale nose bridge shadow + dark nostrils
    ctx.fillStyle = 'rgba(20, 20, 24, 0.42)';
    ctx.fillRect(244, 246, 24, 44);
    ctx.fillStyle = '#09090b';
    ctx.beginPath();
    ctx.arc(246, 294, 4.5, 0, Math.PI * 2);
    ctx.arc(266, 294, 4.5, 0, Math.PI * 2);
    ctx.fill();

    // Wide bruised stitched/split mouth with dried blood
    ctx.strokeStyle = '#1f0b0d';
    ctx.lineWidth = 7;
    ctx.beginPath();
    ctx.moveTo(164, 344);
    ctx.quadraticCurveTo(256, 368, 348, 344);
    ctx.stroke();

    ctx.strokeStyle = 'rgba(110, 18, 22, 0.72)';
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.moveTo(174, 352);
    ctx.quadraticCurveTo(256, 376, 338, 352);
    ctx.stroke();
  });

  // 7. Dark Tattered Sailor Uniform + White Collar Stripes + Dried Blood
  const sailorCanvas = makeCanvas(256, 256, (ctx) => {
    ctx.fillStyle = '#182032';
    ctx.fillRect(0, 0, 256, 256);
    ctx.fillStyle = '#9aa5b4';
    ctx.fillRect(0, 16, 256, 8);
    ctx.fillRect(0, 32, 256, 6);
    for (let i = 0; i < 80; i++) {
      ctx.fillStyle = i % 5 === 0 ? 'rgba(85,12,16,0.48)' : 'rgba(8,10,14,0.48)';
      ctx.fillRect(Math.random() * 256, Math.random() * 256, 12, 22);
    }
  });

  // 8. Sack-Masked Butcher Burlap Head Texture (Reference Image 2!)
  const burlapCanvas = makeCanvas(256, 256, (ctx) => {
    ctx.fillStyle = '#909874';
    ctx.fillRect(0, 0, 256, 256);
    for (let i = 0; i < 2000; i++) {
      ctx.fillStyle = i % 2 === 0 ? 'rgba(35,38,26,0.32)' : 'rgba(205,210,180,0.18)';
      ctx.fillRect(Math.random() * 256, Math.random() * 256, 4, 2);
    }
    [90, 166].forEach((ex) => {
      const g = ctx.createRadialGradient(ex, 108, 7, ex, 108, 32);
      g.addColorStop(0, '#010102');
      g.addColorStop(0.7, '#090a07');
      g.addColorStop(1, 'rgba(144,152,116,0)');
      ctx.fillStyle = g;
      ctx.beginPath();
      ctx.arc(ex, 108, 32, 0, Math.PI * 2);
      ctx.fill();
    });
    ctx.fillStyle = '#20211c';
    ctx.fillRect(104, 174, 48, 38);
  });

  // 9. Bloody Red & Charcoal Plaid Flannel (Reference Image 2!)
  const plaidCanvas = makeCanvas(256, 256, (ctx) => {
    ctx.fillStyle = '#5c1212';
    ctx.fillRect(0, 0, 256, 256);
    ctx.fillStyle = 'rgba(12, 12, 14, 0.76)';
    for (let i = 0; i < 256; i += 32) {
      ctx.fillRect(i, 0, 14, 256);
      ctx.fillRect(0, i, 256, 14);
    }
    ctx.fillStyle = 'rgba(185, 28, 28, 0.5)';
    for (let i = 18; i < 256; i += 64) {
      ctx.fillRect(i, 0, 6, 256);
      ctx.fillRect(0, i, 256, 6);
    }
    for (let b = 0; b < 34; b++) {
      ctx.fillStyle = 'rgba(72, 4, 6, 0.84)';
      ctx.beginPath();
      ctx.arc(Math.random() * 256, Math.random() * 256, 6 + Math.random() * 18, 0, Math.PI * 2);
      ctx.fill();
    }
  });

  // 10. Coarse Twisted Hemp Rope
  const ropeCanvas = makeCanvas(128, 128, (ctx) => {
    ctx.fillStyle = '#7c654c';
    ctx.fillRect(0, 0, 128, 128);
    ctx.strokeStyle = '#36281c';
    ctx.lineWidth = 6;
    for (let y = -32; y < 160; y += 14) {
      ctx.beginPath();
      ctx.moveTo(0, y);
      ctx.lineTo(128, y + 36);
      ctx.stroke();
    }
  });

  // 11. Realistic Survivor Face
  const humanFaceCanvas = makeCanvas(256, 256, (ctx) => {
    ctx.fillStyle = '#cfa68d';
    ctx.fillRect(0, 0, 256, 256);
    ctx.fillStyle = '#1f1814';
    ctx.fillRect(74, 96, 30, 10);
    ctx.fillRect(152, 96, 30, 10);
    ctx.fillStyle = '#ffffff';
    ctx.fillRect(80, 108, 18, 10);
    ctx.fillRect(158, 108, 18, 10);
    ctx.fillStyle = '#1e293b';
    ctx.fillRect(86, 109, 7, 8);
    ctx.fillRect(164, 109, 7, 8);
    ctx.fillStyle = '#7f3f3a';
    ctx.fillRect(110, 172, 36, 7);
  });

  // 12. MISSING Flyer + Blood Handprint (Reference Image 3!)
  const missingCanvas = makeCanvas(256, 320, (ctx) => {
    ctx.fillStyle = '#bdb29c';
    ctx.fillRect(0, 0, 256, 320);
    ctx.fillStyle = 'rgba(40,30,22,0.22)';
    ctx.fillRect(0, 0, 256, 320);
    ctx.fillStyle = '#141210';
    ctx.font = 'bold 38px serif';
    ctx.textAlign = 'center';
    ctx.fillText('MISSING', 128, 52);
    ctx.fillStyle = '#18181b';
    ctx.fillRect(48, 72, 160, 154);
    // Ghost girl silhouette in flyer
    ctx.fillStyle = '#a1a1aa';
    ctx.beginPath();
    ctx.arc(128, 130, 28, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#09090b';
    ctx.fillRect(92, 108, 20, 65);
    ctx.fillRect(144, 108, 20, 65);
    ctx.fillRect(114, 124, 10, 8);
    ctx.fillRect(132, 124, 10, 8);
    ctx.fillStyle = '#7f1d1d';
    ctx.font = 'bold 16px monospace';
    ctx.fillText('LAST SEEN 03:14 AM', 128, 260);
    // Blood handprint smear
    ctx.fillStyle = 'rgba(135, 10, 14, 0.85)';
    ctx.beginPath();
    ctx.arc(195, 240, 20, 0, Math.PI * 2);
    ctx.fill();
    for (let f = -2; f <= 2; f++) {
      ctx.fillRect(192 + f * 7, 198 + Math.abs(f) * 5, 4, 26);
    }
  });

  // 13. Vintage Red Oscilloscope Radio Faceplate (Reference Image 3!)
  const radioCanvas = makeCanvas(256, 160, (ctx) => {
    ctx.fillStyle = '#181412';
    ctx.fillRect(0, 0, 256, 160);
    ctx.strokeStyle = '#524438';
    ctx.lineWidth = 6;
    ctx.strokeRect(4, 4, 248, 152);
    // Speaker grill left
    ctx.fillStyle = '#090807';
    ctx.fillRect(18, 22, 82, 86);
    ctx.strokeStyle = '#3f352c';
    ctx.lineWidth = 2;
    for (let r = 10; r < 40; r += 9) {
      ctx.beginPath();
      ctx.arc(59, 65, r, 0, Math.PI * 2);
      ctx.stroke();
    }
    // Glowing red waveform CRT window right
    ctx.fillStyle = '#1f0406';
    ctx.fillRect(114, 22, 124, 68);
    ctx.strokeStyle = '#ef4444';
    ctx.lineWidth = 2.5;
    ctx.beginPath();
    ctx.moveTo(116, 56);
    for (let x = 0; x <= 120; x += 6) {
      const amp = Math.abs(x - 60) < 28 ? (Math.sin(x * 0.9) * 24) : (Math.sin(x * 0.4) * 5);
      ctx.lineTo(116 + x, 56 + amp);
    }
    ctx.stroke();
    // Knobs bottom
    [52, 118, 174, 218].forEach((kx) => {
      ctx.fillStyle = '#29221d';
      ctx.beginPath();
      ctx.arc(kx, 126, 13, 0, Math.PI * 2);
      ctx.fill();
    });
  });

  // 14. Desk Blood-Handprint Map & Polaroids (Reference Image 3!)
  const ritualMapCanvas = makeCanvas(256, 256, (ctx) => {
    ctx.fillStyle = '#9e8b6e';
    ctx.fillRect(0, 0, 256, 256);
    ctx.strokeStyle = 'rgba(42, 32, 22, 0.65)';
    ctx.lineWidth = 2;
    for (let r = 28; r <= 96; r += 22) {
      ctx.beginPath();
      ctx.arc(128, 128, r, 0, Math.PI * 2);
      ctx.stroke();
    }
    ctx.beginPath();
    ctx.moveTo(20, 128);
    ctx.lineTo(236, 128);
    ctx.moveTo(128, 20);
    ctx.lineTo(128, 236);
    ctx.stroke();
    // Large crimson blood handprint across map
    ctx.fillStyle = 'rgba(130, 8, 12, 0.88)';
    ctx.beginPath();
    ctx.ellipse(158, 148, 26, 30, -0.2, 0, Math.PI * 2);
    ctx.fill();
    for (let f = -2; f <= 2; f++) {
      ctx.fillRect(154 + f * 10, 92 + Math.abs(f) * 6, 6, 34);
    }
  });

  // 15. Moonlit Rain Window with Pale Ghost Silhouette Pressed Outside (Reference Image 3!)
  const windowGhostCanvas = makeCanvas(256, 320, (ctx) => {
    const sky = ctx.createLinearGradient(0, 0, 0, 320);
    sky.addColorStop(0, '#0f2238');
    sky.addColorStop(1, '#040912');
    ctx.fillStyle = sky;
    ctx.fillRect(0, 0, 256, 320);

    // Full eerie moon top-right
    const moon = ctx.createRadialGradient(204, 48, 8, 204, 48, 48);
    moon.addColorStop(0, '#e0f2fe');
    moon.addColorStop(0.45, 'rgba(125, 211, 252, 0.35)');
    moon.addColorStop(1, 'rgba(0,0,0,0)');
    ctx.fillStyle = moon;
    ctx.beginPath();
    ctx.arc(204, 48, 48, 0, Math.PI * 2);
    ctx.fill();

    // Pale female ghost silhouette + hand pressed on glass
    ctx.fillStyle = 'rgba(148, 175, 205, 0.42)';
    ctx.beginPath();
    ctx.ellipse(134, 152, 26, 36, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = 'rgba(110, 140, 175, 0.34)';
    ctx.beginPath();
    ctx.moveTo(92, 320);
    ctx.lineTo(106, 186);
    ctx.lineTo(164, 186);
    ctx.lineTo(178, 320);
    ctx.closePath();
    ctx.fill();
    // Hollow dark eyes & pressed palm
    ctx.fillStyle = '#04080f';
    ctx.beginPath();
    ctx.arc(124, 148, 5, 0, Math.PI * 2);
    ctx.arc(144, 148, 5, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = 'rgba(186, 215, 240, 0.52)';
    ctx.beginPath();
    ctx.arc(192, 182, 10, 0, Math.PI * 2);
    ctx.fill();
    for (let f = -2; f <= 2; f++) {
      ctx.fillRect(190 + f * 5, 158 + Math.abs(f) * 3, 3, 18);
    }

    // Window pane wooden crossbars
    ctx.strokeStyle = '#0a0b0e';
    ctx.lineWidth = 10;
    ctx.strokeRect(5, 5, 246, 310);
    ctx.lineWidth = 6;
    for (let x = 85; x < 256; x += 85) {
      ctx.beginPath();
      ctx.moveTo(x, 0);
      ctx.lineTo(x, 320);
      ctx.stroke();
    }
    for (let y = 80; y < 320; y += 80) {
      ctx.beginPath();
      ctx.moveTo(0, y);
      ctx.lineTo(256, y);
      ctx.stroke();
    }
  });

  const wallpaperMap = prepColor(wallpaperCanvas, 2, 1);
  const woodFloorMap = prepColor(floorCanvas, 10, 10);
  const ceilingMap = prepColor(ceilCanvas, 8, 8);
  const paintingMap = prepColor(paintCanvas, 1, 1);
  const shojiMap = prepColor(shojiCanvas, 2, 1);
  const ropeGirlFaceMap = prepColor(ropeGirlCanvas, 1, 1);
  const sailorUniformMap = prepColor(sailorCanvas, 1, 1);
  const burlapMaskMap = prepColor(burlapCanvas, 1, 1);
  const plaidBloodMap = prepColor(plaidCanvas, 1, 1);
  const ropeMap = prepColor(ropeCanvas, 2, 2);
  const humanFaceMap = prepColor(humanFaceCanvas, 1, 1);
  const missingPosterMap = prepColor(missingCanvas, 1, 1);
  const radioOscMap = prepColor(radioCanvas, 1, 1);
  const ritualMapTex = prepColor(ritualMapCanvas, 1, 1);
  const windowGhostMap = prepColor(windowGhostCanvas, 1, 1);

  return {
    wallpaperMap,
    woodFloorMap,
    ceilingMap,
    paintingMap,
    shojiMap,
    ropeGirlFaceMap,
    sailorUniformMap,
    burlapMaskMap,
    plaidBloodMap,
    ropeMap,
    humanFaceMap,
    missingPosterMap,
    radioOscMap,
    ritualMapTex,
    windowGhostMap,
    dispose: () => {
      wallpaperMap.dispose();
      woodFloorMap.dispose();
      ceilingMap.dispose();
      paintingMap.dispose();
      shojiMap.dispose();
      ropeGirlFaceMap.dispose();
      sailorUniformMap.dispose();
      burlapMaskMap.dispose();
      plaidBloodMap.dispose();
      ropeMap.dispose();
      humanFaceMap.dispose();
      missingPosterMap.dispose();
      radioOscMap.dispose();
      ritualMapTex.dispose();
      windowGhostMap.dispose();
    },
  };
}
