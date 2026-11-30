import React, { useCallback, useEffect, useRef, useState } from 'react';
import * as THREE from 'three';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';
import {
  Aperture,
  Camera,
  ChevronDown,
  ChevronUp,
  Compass,
  Eye,
  Film,
  Flashlight,
  HeartPulse,
  RotateCcw,
  Shield,
} from 'lucide-react';
import { horrorAudio } from '../audio/horrorAudio';
import { createProceduralTextures } from '../game3d/textures';
import {
  BrokenNeckGhost3D,
  BurlapButcher3D,
  createBrokenNeckGhost,
  createBurlapButcher,
  createHangingShrineDoll,
  createHumanSurvivor,
  createPaperLantern,
  createRopeGhost,
  RopeGhost3D,
} from '../game3d/models';

interface AshenFogGameProps {
  soundEnabled: boolean;
  onEnableSound: () => void;
  onExitTo404: () => void;
  reducedMotion: boolean;
}

type GamePhase = 'TITLE' | 'PLAYING' | 'DEAD' | 'ESCAPED';
type CamMode = 'third_person' | 'first_person';

// 16x16 Cursed Manor Floorplan (Cell size = 2.8m)
// 0 = wood floor, 1 = peeling floral wallpaper wall, 2 = shoji screen wall, 4 = sealed north exit gate
const CELL_SIZE = 2.8;
const GRID_N = 16;

const MANOR_MAP: number[][] = [
  [1, 1, 1, 1, 1, 1, 1, 4, 1, 1, 1, 1, 1, 1, 1, 1],
  [1, 0, 0, 0, 1, 0, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1],
  [1, 0, 1, 0, 2, 0, 1, 1, 1, 0, 2, 0, 1, 1, 0, 1],
  [1, 0, 1, 0, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1, 0, 1],
  [1, 0, 1, 1, 1, 2, 1, 0, 1, 1, 1, 1, 0, 1, 0, 1],
  [1, 0, 0, 0, 0, 0, 1, 0, 0, 0, 0, 0, 0, 2, 0, 1],
  [1, 2, 1, 1, 0, 1, 1, 0, 1, 1, 2, 1, 0, 1, 0, 1],
  [1, 0, 0, 1, 0, 0, 0, 0, 0, 0, 0, 1, 0, 1, 0, 1],
  [1, 0, 1, 1, 0, 1, 1, 0, 1, 1, 0, 1, 0, 0, 0, 1],
  [1, 0, 0, 0, 0, 0, 2, 0, 0, 1, 0, 0, 0, 1, 0, 1],
  [1, 1, 1, 0, 1, 0, 1, 1, 0, 1, 1, 2, 1, 1, 0, 1],
  [1, 0, 0, 0, 1, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 1],
  [1, 0, 1, 2, 1, 1, 0, 1, 1, 1, 0, 1, 1, 1, 0, 1],
  [1, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 1],
  [1, 0, 0, 0, 1, 0, 0, 0, 0, 0, 0, 1, 0, 0, 0, 1],
  [1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1],
];

const toWorld = (gx: number, gz: number) => ({
  x: (gx - GRID_N / 2 + 0.5) * CELL_SIZE,
  z: (gz - GRID_N / 2 + 0.5) * CELL_SIZE,
});

interface PickupItem {
  id: string;
  kind: 'crest' | 'key' | 'film' | 'herb';
  label: string;
  mesh: THREE.Group;
  x: number;
  z: number;
  collected: boolean;
}

const _v1 = new THREE.Vector3();
const _v2 = new THREE.Vector3();
const _targetPos = new THREE.Vector3();
const _lookTarget = new THREE.Vector3();

export const AshenFogGame: React.FC<AshenFogGameProps> = ({
  soundEnabled,
  onEnableSound,
  onExitTo404,
  reducedMotion,
}) => {
  const mountRef = useRef<HTMLDivElement | null>(null);
  const minimapRef = useRef<HTMLCanvasElement | null>(null);

  const [phase, setPhase] = useState<GamePhase>('TITLE');
  const [camMode, setCamMode] = useState<CamMode>('third_person');
  const [viewfinder, setViewfinder] = useState(false);
  const [hp, setHp] = useState(100);
  const [film, setFilm] = useState(18);
  const [herbs, setHerbs] = useState(2);
  const [spiritPoints, setSpiritPoints] = useState(0);
  const [photosTaken, setPhotosTaken] = useState(0);
  const [spiritCharge, setSpiritCharge] = useState(0);
  const [fatalReady, setFatalReady] = useState(false);
  const [filamentColor, setFilamentColor] = useState<'none' | 'blue' | 'crimson'>('none');
  const [flashlightOn, setFlashlightOn] = useState(true);
  const [hasCrest, setHasCrest] = useState(false);
  const [hasKey, setHasKey] = useState(false);
  const [dockCollapsed, setDockCollapsed] = useState(false);
  const [cameraFlash, setCameraFlash] = useState(false);
  const [fatalBanner, setFatalBanner] = useState<string | null>(null);
  const [microScare, setMicroScare] = useState<string | null>(null);
  const [damageFlash, setDamageFlash] = useState(false);
  const [shakeScreen, setShakeScreen] = useState(false);
  const [blackoutActive, setBlackoutActive] = useState(false);
  const [dangerLevel, setDangerLevel] = useState(0);
  const [showMovePad, setShowMovePad] = useState(() =>
    typeof window !== 'undefined' ? window.innerWidth < 820 : false
  );
  const [objectiveGuide, setObjectiveGuide] = useState({
    label: 'Butterfly Crest',
    dist: 24,
    angleDeg: 0,
  });
  const [deathCause, setDeathCause] = useState('The Rope-Bound Girl claimed your soul.');
  const [message, setMessage] = useState(
    'Trapped inside Minakami House. Hold/Toggle Viewfinder (Right-Click / F) & Snap Ghost Photos (Click / Space)!'
  );

  const startPos = toWorld(7.5, 13.5);
  const simRef = useRef({
    camMode: 'third_person' as CamMode,
    viewfinder: false,
    flashlightOn: true,
    film: 18,
    herbs: 2,
    hp: 100,
    hasCrest: false,
    hasKey: false,
    reducedMotion,
    wantSnap: false,
    playerX: startPos.x,
    playerZ: startPos.z,
    yaw: 0,
    pitch: -0.04,
  });

  const keysRef = useRef<Record<string, boolean>>({});
  const draggingLookRef = useRef(false);

  useEffect(() => {
    simRef.current.camMode = camMode;
    simRef.current.viewfinder = viewfinder;
    simRef.current.flashlightOn = flashlightOn;
    simRef.current.film = film;
    simRef.current.herbs = herbs;
    simRef.current.hp = hp;
    simRef.current.hasCrest = hasCrest;
    simRef.current.hasKey = hasKey;
    simRef.current.reducedMotion = reducedMotion;
  }, [camMode, viewfinder, flashlightOn, film, herbs, hp, hasCrest, hasKey, reducedMotion]);

  const triggerMicroScare = useCallback((caption: string) => {
    horrorAudio.playMicroJumpscare();
    setTimeout(() => horrorAudio.playGirlGhostLaugh(0, 1.02), 85);
    setMicroScare(caption);
    if (!simRef.current.reducedMotion) {
      setShakeScreen(true);
      setTimeout(() => setShakeScreen(false), 520);
    }
    setTimeout(() => setMicroScare(null), 340);
  }, []);

  const useHerb = useCallback(() => {
    if (phase !== 'PLAYING' || simRef.current.herbs <= 0 || simRef.current.hp >= 100) return;
    setHerbs((h) => h - 1);
    setHp((h) => Math.min(100, h + 50));
    horrorAudio.playItemPickup();
    setMessage('Used Herbal Medicine (+50% Vitality).');
  }, [phase]);

  const setVirtualKey = useCallback((key: string, pressed: boolean) => {
    keysRef.current[key] = pressed;
  }, []);

  const startGame = useCallback(() => {
    if (!soundEnabled) {
      onEnableSound();
    }
    const sp = toWorld(7.5, 13.5);
    simRef.current.playerX = sp.x;
    simRef.current.playerZ = sp.z;
    simRef.current.yaw = 0;
    simRef.current.pitch = -0.04;
    simRef.current.wantSnap = false;
    setViewfinder(false);
    setCamMode('third_person');
    setHp(100);
    setFilm(18);
    setHerbs(2);
    setSpiritPoints(0);
    setPhotosTaken(0);
    setSpiritCharge(0);
    setFatalReady(false);
    setFilamentColor('none');
    setHasCrest(false);
    setHasKey(false);
    setFlashlightOn(true);
    setBlackoutActive(false);
    setDangerLevel(0);
    setMessage('Explore the decaying manor. Raise Camera Obscura (Right-Click or F) to exorcise spirits!');
    setPhase('PLAYING');
    setTimeout(() => horrorAudio.playAkiraChord(), 350);
  }, [soundEnabled, onEnableSound]);

  // Keyboard Controls
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      const k = e.key.toLowerCase();
      keysRef.current[k] = true;
      if (phase !== 'PLAYING') return;

      if (k === 'f') {
        setViewfinder((v) => {
          horrorAudio.playSwitchClick(false);
          return !v;
        });
      } else if (k === 'v') {
        setCamMode((m) => (m === 'third_person' ? 'first_person' : 'third_person'));
        horrorAudio.playSwitchClick(false);
      } else if (k === 'l') {
        setFlashlightOn((l) => {
          horrorAudio.playSwitchClick(false);
          return !l;
        });
      } else if (k === 'r') {
        useHerb();
      } else if (k === 'h') {
        setDockCollapsed((d) => !d);
      } else if (e.code === 'Space') {
        e.preventDefault();
        if (simRef.current.viewfinder) {
          simRef.current.wantSnap = true;
        } else {
          setViewfinder(true);
          horrorAudio.playSwitchClick(false);
        }
      }
    };

    const onKeyUp = (e: KeyboardEvent) => {
      keysRef.current[e.key.toLowerCase()] = false;
    };

    window.addEventListener('keydown', onKeyDown);
    window.addEventListener('keyup', onKeyUp);
    return () => {
      window.removeEventListener('keydown', onKeyDown);
      window.removeEventListener('keyup', onKeyUp);
    };
  }, [phase, useHerb]);

  // Main Three.js Cursed Manor Engine
  useEffect(() => {
    if (phase !== 'PLAYING') {
      horrorAudio.setPocketRadioProximity(0);
      return;
    }

    const container = mountRef.current;
    if (!container) return;

    const isSoftwareGl = (() => {
      const gl = document.createElement('canvas').getContext('webgl2');
      if (!gl) return true;
      const ext = gl.getExtension('WEBGL_debug_renderer_info');
      const param = ext ? ext.UNMASKED_RENDERER_WEBGL : gl.RENDERER;
      const gpu = String(gl.getParameter(param));
      gl.getExtension('WEBGL_lose_context')?.loseContext();
      return /SwiftShader|llvmpipe|softpipe|Software|Basic Render/i.test(gpu);
    })();

    const renderer = new THREE.WebGLRenderer({
      antialias: !isSoftwareGl,
      powerPreference: 'high-performance',
    });
    renderer.outputColorSpace = THREE.SRGBColorSpace;
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 1.05;
    renderer.setPixelRatio(isSoftwareGl ? 1 : Math.min(window.devicePixelRatio, 2));
    renderer.shadowMap.enabled = !isSoftwareGl;
    renderer.shadowMap.type = THREE.PCFSoftShadowMap;
    renderer.setSize(container.clientWidth || 860, container.clientHeight || 484);
    container.innerHTML = '';
    container.appendChild(renderer.domElement);

    const scene = new THREE.Scene();
    scene.background = new THREE.Color(0x030305);
    scene.fog = new THREE.FogExp2(0x040406, 0.092);

    const pmremGenerator = new THREE.PMREMGenerator(renderer);
    const roomEnv = new RoomEnvironment();
    const envRT = pmremGenerator.fromScene(roomEnv, 0.04);
    scene.environment = envRT.texture;
    roomEnv.dispose();
    pmremGenerator.dispose();

    const camera = new THREE.PerspectiveCamera(
      62,
      (container.clientWidth || 860) / (container.clientHeight || 484),
      0.1,
      65
    );

    const tex = createProceduralTextures(renderer.capabilities.getMaxAnisotropy());

    // Subtle cold manor ambient + shadow key
    const hemi = new THREE.HemisphereLight(0x3a404f, 0x16110e, 0.28);
    scene.add(hemi);

    // Floorboards + Ceiling
    const span = GRID_N * CELL_SIZE;
    const floorMat = new THREE.MeshStandardMaterial({
      map: tex.woodFloorMap,
      roughness: 0.84,
      metalness: 0.04,
    });
    const floor = new THREE.Mesh(new THREE.PlaneGeometry(span, span), floorMat);
    floor.rotation.x = -Math.PI / 2;
    floor.receiveShadow = true;
    scene.add(floor);

    const ceilMat = new THREE.MeshStandardMaterial({
      map: tex.ceilingMap,
      roughness: 0.92,
      metalness: 0.02,
    });
    const ceiling = new THREE.Mesh(new THREE.PlaneGeometry(span, span), ceilMat);
    ceiling.rotation.x = Math.PI / 2;
    ceiling.position.y = 3.25;
    scene.add(ceiling);

    // Build Manor Walls, Shoji Screens, Crooked Paintings, Ceiling Beams, and Foyer Stairwell!
    const wallMat = new THREE.MeshStandardMaterial({
      map: tex.wallpaperMap,
      roughness: 0.88,
      metalness: 0.03,
    });
    const shojiMat = new THREE.MeshStandardMaterial({
      map: tex.shojiMap,
      roughness: 0.82,
      metalness: 0.02,
    });
    const sealGateMat = new THREE.MeshStandardMaterial({
      color: 0x4c090e,
      roughness: 0.55,
      metalness: 0.45,
      emissive: 0x7f1d1d,
      emissiveIntensity: 0.45,
    });
    const paintMat = new THREE.MeshStandardMaterial({
      map: tex.paintingMap,
      roughness: 0.72,
    });
    const beamMat = new THREE.MeshStandardMaterial({
      color: 0x1a120d,
      roughness: 0.9,
    });

    const wallGeo = new THREE.BoxGeometry(CELL_SIZE, 3.3, CELL_SIZE);
    for (let gz = 0; gz < GRID_N; gz++) {
      for (let gx = 0; gx < GRID_N; gx++) {
        const cell = MANOR_MAP[gz][gx];
        const pos = toWorld(gx, gz);
        if (cell > 0) {
          const mat = cell === 2 ? shojiMat : cell === 4 ? sealGateMat : wallMat;
          const wall = new THREE.Mesh(wallGeo, mat);
          wall.position.set(pos.x, 1.65, pos.z);
          wall.castShadow = true;
          wall.receiveShadow = true;
          scene.add(wall);

          // Add Crooked Haunted Oil Paintings facing open hallways
          if (cell === 1 && gz > 0 && gz < GRID_N - 1 && (gx + gz) % 4 === 0) {
            if (MANOR_MAP[gz][gx + 1] === 0) {
              const pMesh = new THREE.Mesh(new THREE.PlaneGeometry(1.15, 1.45), paintMat);
              pMesh.position.set(pos.x + CELL_SIZE / 2 + 0.02, 1.75, pos.z);
              pMesh.rotation.y = Math.PI / 2;
              pMesh.rotation.z = (gx % 2 === 0 ? 1 : -1) * 0.07; // Eerie crooked tilt
              scene.add(pMesh);
            } else if (MANOR_MAP[gz + 1][gx] === 0) {
              const pMesh = new THREE.Mesh(new THREE.PlaneGeometry(1.15, 1.45), paintMat);
              pMesh.position.set(pos.x, 1.75, pos.z + CELL_SIZE / 2 + 0.02);
              pMesh.rotation.z = (gz % 2 === 0 ? 1 : -1) * 0.07;
              scene.add(pMesh);
            }
          }
        } else {
          // Dark wooden ceiling rafters along open rooms
          if (gz % 2 === 0) {
            const beam = new THREE.Mesh(new THREE.BoxGeometry(CELL_SIZE, 0.16, 0.24), beamMat);
            beam.position.set(pos.x, 3.16, pos.z);
            scene.add(beam);
          }
        }
      }
    }

    // Foyer Wooden Staircase & Banister (Reference Image 2 Hallway Vibe!)
    const stairPos = toWorld(8, 12.2);
    const stairGroup = new THREE.Group();
    stairGroup.position.set(stairPos.x, 0, stairPos.z);
    for (let st = 0; st < 7; st++) {
      const step = new THREE.Mesh(new THREE.BoxGeometry(1.8, 0.24, 0.42), beamMat);
      step.position.set(0, 0.12 + st * 0.24, -st * 0.36);
      step.receiveShadow = true;
      stairGroup.add(step);
    }
    const banister = new THREE.Mesh(new THREE.BoxGeometry(0.08, 0.12, 2.8), shojiMat);
    banister.position.set(-0.88, 1.35, -1.1);
    banister.rotation.x = 0.56;
    stairGroup.add(banister);
    for (let p = 0; p < 5; p++) {
      const post = new THREE.Mesh(new THREE.BoxGeometry(0.06, 0.85, 0.06), shojiMat);
      post.position.set(-0.88, 0.48 + p * 0.34, -p * 0.55);
      stairGroup.add(post);
    }
    scene.add(stairGroup);

    // Flickering Japanese Paper Lanterns along halls
    const lanterns: Array<{ light: THREE.PointLight; seed: number }> = [];
    [
      [7.5, 11.5],
      [7.5, 5.5],
      [1.5, 5.5],
      [13.5, 5.5],
      [7.5, 1.5],
    ].forEach(([gx, gz], idx) => {
      const p = toWorld(gx, gz);
      const lan = createPaperLantern(idx === 4 ? 0xdc2626 : 0xff7b3b);
      lan.group.position.set(p.x + 0.85, 0, p.z);
      scene.add(lan.group);
      lanterns.push({ light: lan.light, seed: idx * 2.1 });
    });

    // Hanging Rope Shrine Dolls suspended from dark ceiling rafters
    const shrineDolls: THREE.Group[] = [];
    [
      [7.5, 9.5],
      [4.5, 5.5],
      [11.5, 5.5],
      [7.5, 3.5],
      [1.5, 9.5],
    ].forEach(([gx, gz], idx) => {
      const p = toWorld(gx, gz);
      const doll = createHangingShrineDoll(tex);
      doll.position.set(p.x + (idx % 2 === 0 ? -0.35 : 0.35), 3.22, p.z);
      doll.rotation.y = idx * 1.1;
      scene.add(doll);
      shrineDolls.push(doll);
    });

    // Floating Glowing Crimson Butterflies!
    const bCount = 65;
    const bPos = new Float32Array(bCount * 3);
    for (let i = 0; i < bCount; i++) {
      bPos[i * 3] = (Math.random() - 0.5) * 34;
      bPos[i * 3 + 1] = 0.6 + Math.random() * 2.1;
      bPos[i * 3 + 2] = (Math.random() - 0.5) * 34;
    }
    const bGeo = new THREE.BufferGeometry();
    bGeo.setAttribute('position', new THREE.BufferAttribute(bPos, 3));
    const bMat = new THREE.PointsMaterial({
      color: 0xff2a4b,
      size: 0.18,
      transparent: true,
      opacity: 0.85,
    });
    const butterflies = new THREE.Points(bGeo, bMat);
    scene.add(butterflies);

    // Human Survivor + Shadow-Casting Flashlight + Camera Obscura Flash Light
    const human = createHumanSurvivor(tex);
    human.group.position.set(simRef.current.playerX, 0, simRef.current.playerZ);
    scene.add(human.group);

    const flashlight = new THREE.SpotLight(0xfff1d6, 22, 24, Math.PI / 5.5, 0.58, 1.6);
    flashlight.castShadow = !isSoftwareGl;
    flashlight.shadow.mapSize.width = 512;
    flashlight.shadow.mapSize.height = 512;
    const flashTarget = new THREE.Object3D();
    scene.add(flashlight);
    scene.add(flashTarget);
    flashlight.target = flashTarget;

    const cameraObscuraFlash = new THREE.PointLight(0xffffff, 0, 20, 1.5);
    scene.add(cameraObscuraFlash);

    // Terror #1: Rope-Bound Cracked-Porcelain Schoolgirl Ghost (Reference Image 1)
    const ropeStart = toWorld(7.5, 7.5);
    const ropeGhost: RopeGhost3D = createRopeGhost(tex);
    ropeGhost.group.position.set(ropeStart.x, 0, ropeStart.z);
    scene.add(ropeGhost.group);
    let ghostState = {
      x: ropeStart.x,
      z: ropeStart.z,
      hp: 260,
      stunUntil: 0,
      lastLaugh: 0,
      lastAttack: 0,
    };

    // Terror #2: Burlap-Sack Masked Butcher in Blood-Stained Plaid (Reference Image 2)
    const butcherStart = toWorld(2.5, 5.5);
    const butcher: BurlapButcher3D = createBurlapButcher(tex);
    butcher.group.position.set(butcherStart.x, 0, butcherStart.z);
    scene.add(butcher.group);
    let butcherState = {
      x: butcherStart.x,
      z: butcherStart.z,
      hp: 300,
      alive: true,
      stunUntil: 0,
      lastStep: 0,
      lastAttack: 0,
    };

    // Terror #3: Broken-Neck Shrine Woman (Head snapped sideways 85 degrees, erratic twitching stalk)
    const neckStart = toWorld(11.5, 4.5);
    const brokenNeck: BrokenNeckGhost3D = createBrokenNeckGhost(tex);
    brokenNeck.group.position.set(neckStart.x, 0, neckStart.z);
    scene.add(brokenNeck.group);
    let neckState = {
      x: neckStart.x,
      z: neckStart.z,
      hp: 240,
      stunUntil: 0,
      lastWhisper: 0,
      lastAttack: 0,
    };

    // Relics & Spirit Film Pickups
    const makeRelicMesh = (color: number, x: number, z: number) => {
      const g = new THREE.Group();
      const orb = new THREE.Mesh(
        new THREE.OctahedronGeometry(0.24, 0),
        new THREE.MeshStandardMaterial({
          color,
          emissive: color,
          emissiveIntensity: 2.2,
          roughness: 0.25,
          metalness: 0.7,
        })
      );
      orb.position.y = 0.85;
      g.add(orb);
      const pl = new THREE.PointLight(color, 4.5, 6, 1.8);
      pl.position.y = 0.9;
      g.add(pl);
      g.position.set(x, 0, z);
      scene.add(g);
      return g;
    };

    const crestPos = toWorld(13.5, 1.5);
    const keyPos = toWorld(1.5, 1.5);
    const film1Pos = toWorld(1.5, 13.5);
    const film2Pos = toWorld(13.5, 9.5);
    const herbPos = toWorld(5.5, 5.5);

    const pickups: PickupItem[] = [
      { id: 'crest', kind: 'crest', label: 'Crimson Butterfly Crest', mesh: makeRelicMesh(0xf43f5e, crestPos.x, crestPos.z), x: crestPos.x, z: crestPos.z, collected: false },
      { id: 'key', kind: 'key', label: 'Seal Gate Key', mesh: makeRelicMesh(0xfbbf24, keyPos.x, keyPos.z), x: keyPos.x, z: keyPos.z, collected: false },
      { id: 'film1', kind: 'film', label: 'Type-Zero Spirit Film', mesh: makeRelicMesh(0x38bdf8, film1Pos.x, film1Pos.z), x: film1Pos.x, z: film1Pos.z, collected: false },
      { id: 'film2', kind: 'film', label: 'Type-Zero Spirit Film', mesh: makeRelicMesh(0x38bdf8, film2Pos.x, film2Pos.z), x: film2Pos.x, z: film2Pos.z, collected: false },
      { id: 'herb1', kind: 'herb', label: 'Herbal Medicine', mesh: makeRelicMesh(0x10b981, herbPos.x, herbPos.z), x: herbPos.x, z: herbPos.z, collected: false },
    ];

    if (!isSoftwareGl) {
      renderer.compile(scene, camera);
    }

    // Pointer Handlers
    const domEl = renderer.domElement;
    const onMouseDown = (e: MouseEvent) => {
      if (e.button === 2) {
        e.preventDefault();
        setViewfinder((v) => {
          horrorAudio.playSwitchClick(false);
          return !v;
        });
        return;
      }
      if (e.button === 0) {
        if (document.pointerLockElement !== domEl && domEl.requestPointerLock) {
          try {
            domEl.requestPointerLock();
          } catch {
            // Iframe fallback via drag
          }
        }
        draggingLookRef.current = true;
        if (simRef.current.viewfinder) {
          simRef.current.wantSnap = true;
        }
      }
    };
    const onMouseUp = () => {
      draggingLookRef.current = false;
    };
    const onContextMenu = (e: MouseEvent) => e.preventDefault();
    const onMouseMove = (e: MouseEvent) => {
      if (document.pointerLockElement === domEl || draggingLookRef.current) {
        simRef.current.yaw -= e.movementX * 0.003;
        simRef.current.pitch = THREE.MathUtils.clamp(
          simRef.current.pitch - e.movementY * 0.0024,
          -0.48,
          0.42
        );
      }
    };

    let touchLastX = 0;
    let touchLastY = 0;
    const onTouchStart = (e: TouchEvent) => {
      if (e.touches.length > 0) {
        touchLastX = e.touches[0].clientX;
        touchLastY = e.touches[0].clientY;
      }
    };
    const onTouchMove = (e: TouchEvent) => {
      if (e.touches.length > 0) {
        const dx = e.touches[0].clientX - touchLastX;
        const dy = e.touches[0].clientY - touchLastY;
        touchLastX = e.touches[0].clientX;
        touchLastY = e.touches[0].clientY;
        simRef.current.yaw -= dx * 0.0065;
        simRef.current.pitch = THREE.MathUtils.clamp(
          simRef.current.pitch - dy * 0.0045,
          -0.48,
          0.42
        );
      }
    };

    domEl.addEventListener('mousedown', onMouseDown);
    domEl.addEventListener('contextmenu', onContextMenu);
    domEl.addEventListener('touchstart', onTouchStart, { passive: true });
    domEl.addEventListener('touchmove', onTouchMove, { passive: true });
    window.addEventListener('mouseup', onMouseUp);
    window.addEventListener('mousemove', onMouseMove);

    const onResize = () => {
      if (!container) return;
      const cw = container.clientWidth || 860;
      const ch = container.clientHeight || 484;
      camera.aspect = cw / ch;
      camera.updateProjectionMatrix();
      renderer.setSize(cw, ch);
    };
    window.addEventListener('resize', onResize);

    const canWalk = (wx: number, wz: number, pad = 0.42) => {
      const checks = [
        [wx - pad, wz - pad],
        [wx + pad, wz - pad],
        [wx - pad, wz + pad],
        [wx + pad, wz + pad],
      ];
      return checks.every(([cx, cz]) => {
        const gx = Math.floor(cx / CELL_SIZE + GRID_N / 2);
        const gz = Math.floor(cz / CELL_SIZE + GRID_N / 2);
        if (gx < 0 || gx >= GRID_N || gz < 0 || gz >= GRID_N) return false;
        return MANOR_MAP[gz][gx] === 0;
      });
    };

    let frameId = 0;
    let disposed = false;
    let lastTime = performance.now();
    let walkPhase = 0;
    let lastFootstep = 0;
    let lastHeartbeat = 0;
    let lastFatalPing = 0;
    let chargeVal = 0;
    let lastHallucination = performance.now();
    let blackoutUntil = 0;
    let nextBlackoutAt = performance.now() + 14500;
    let wasInBlackout = false;
    let lastDangerUpdate = 0;
    let lastDangerBucket = -1;

    function afterDraw(cb: () => void) {
      const gl = renderer.getContext() as WebGL2RenderingContext;
      const sync = gl.fenceSync(gl.SYNC_GPU_COMMANDS_COMPLETE, 0);
      gl.flush();
      const poll = () => {
        if (disposed) return;
        const state = sync && gl.getSyncParameter(sync, gl.SYNC_STATUS);
        if (state === gl.UNSIGNALED) {
          frameId = window.setTimeout(poll, 5);
        } else {
          if (sync) gl.deleteSync(sync);
          frameId = window.setTimeout(cb, 80);
        }
      };
      frameId = window.setTimeout(poll, 5);
    }

    const tick = () => {
      if (disposed) return;
      const now = performance.now();
      const dt = Math.min(0.05, (now - lastTime) / 1000);
      lastTime = now;

      const s = simRef.current;
      const keys = keysRef.current;

      // Keyboard Yaw
      if (keys['q'] || keys['arrowleft']) s.yaw += 2.1 * dt;
      if (keys['e'] || keys['arrowright']) s.yaw -= 2.1 * dt;

      // Human Survivor Movement (slower & steadier while aiming Camera Obscura!)
      let fwd = 0;
      let strafe = 0;
      if (keys['w'] || keys['arrowup']) fwd += 1;
      if (keys['s'] || keys['arrowdown']) fwd -= 1;
      if (keys['a']) strafe -= 1;
      if (keys['d']) strafe += 1;

      const moving = fwd !== 0 || strafe !== 0;
      const baseSpd = s.viewfinder ? 1.85 : keys['shift'] ? 4.35 : 2.9;
      if (moving) {
        const sinY = Math.sin(s.yaw);
        const cosY = Math.cos(s.yaw);
        let dx = -sinY * fwd + cosY * strafe;
        let dz = -cosY * fwd - sinY * strafe;
        const len = Math.hypot(dx, dz) || 1;
        dx = (dx / len) * baseSpd * dt;
        dz = (dz / len) * baseSpd * dt;

        if (canWalk(s.playerX + dx, s.playerZ)) s.playerX += dx;
        if (canWalk(s.playerX, s.playerZ + dz)) s.playerZ += dz;

        walkPhase += dt * (keys['shift'] ? 10.5 : 7.5);
        if (now - lastFootstep > (keys['shift'] ? 330 : 480)) {
          lastFootstep = now;
          horrorAudio.playSquishScare((Math.random() - 0.5) * 0.25);
        }
      } else {
        walkPhase *= Math.pow(0.05, dt);
      }

      // Articulated Human Pose
      const swing = moving ? Math.sin(walkPhase) * 0.48 : 0;
      human.leftLeg.rotation.x = swing;
      human.rightLeg.rotation.x = -swing;
      human.leftArm.rotation.x = -0.15 - swing * 0.2;
      human.rightArm.rotation.x = s.viewfinder ? -1.15 + s.pitch * 0.6 : -0.25;
      human.torso.position.y = 0.92 + Math.abs(Math.sin(walkPhase)) * 0.03;
      human.head.rotation.x = s.pitch * 0.55;
      human.group.visible = !(s.viewfinder || s.camMode === 'first_person');
      human.group.position.set(s.playerX, 0, s.playerZ);
      human.group.rotation.y = s.yaw + Math.PI;

      // Sudden Manor Blackout & Behind-You Ambush Horror Event
      if (now > nextBlackoutAt) {
        blackoutUntil = now + 1850;
        nextBlackoutAt = now + 17000 + Math.random() * 8000;
        horrorAudio.playSwitchClick(true);
        setBlackoutActive(true);
        setMessage('FLASHLIGHT FAILED — SOMETHING IS BREATHING BEHIND YOU...');
        setTimeout(() => horrorAudio.playGhostWhisper(0), 260);
        // Ambush teleport behind player if Rope Ghost is distant
        const curGDist = Math.hypot(s.playerX - ghostState.x, s.playerZ - ghostState.z);
        if (curGDist > 6.5) {
          const bx = s.playerX + Math.sin(s.yaw) * 2.45;
          const bz = s.playerZ + Math.cos(s.yaw) * 2.45;
          if (canWalk(bx, bz, 0.35)) {
            ghostState.x = bx;
            ghostState.z = bz;
            ghostState.stunUntil = now + 1250;
            horrorAudio.playGirlGhostLaugh(0, 1.05);
          }
        }
      }

      const inBlackout = now < blackoutUntil;
      if (wasInBlackout && !inBlackout) {
        setBlackoutActive(false);
        horrorAudio.playSwitchClick(false);
        if (Math.hypot(s.playerX - ghostState.x, s.playerZ - ghostState.z) < 3.6) {
          triggerMicroScare("DON'T TURN AROUND");
        }
      }
      wasInBlackout = inBlackout;

      hemi.intensity = inBlackout ? 0.04 : 0.28;

      // Flashlight Placement
      if (s.flashlightOn && !inBlackout) {
        flashlight.intensity = 22 + Math.sin(now * 0.037) * 1.6;
        if (s.viewfinder || s.camMode === 'first_person') {
          flashlight.position.set(s.playerX, 1.52, s.playerZ);
        } else {
          human.flashlightMount.getWorldPosition(_v1);
          flashlight.position.copy(_v1);
        }
        _v2.set(
          flashlight.position.x - Math.sin(s.yaw) * 14,
          flashlight.position.y + Math.sin(s.pitch) * 12 - 0.15,
          flashlight.position.z - Math.cos(s.yaw) * 14
        );
        flashTarget.position.copy(_v2);
      } else {
        flashlight.intensity = 0;
      }

      // Rope Ghost AI (Phases through walls, stalks from behind!)
      const gdx = s.playerX - ghostState.x;
      const gdz = s.playerZ - ghostState.z;
      const gDist = Math.hypot(gdx, gdz);

      if (now > ghostState.stunUntil && gDist > 1.0) {
        const gSpd = (gDist < 6 ? 1.85 : 1.35) * dt;
        ghostState.x += (gdx / gDist) * gSpd;
        ghostState.z += (gdz / gDist) * gSpd;
      }

      ropeGhost.group.position.set(ghostState.x, 0.08 + Math.sin(now * 0.003) * 0.1, ghostState.z);
      ropeGhost.group.rotation.y = Math.atan2(gdx, gdz);
      ropeGhost.head.rotation.z = Math.sin(now * 0.0035) * 0.22;
      ropeGhost.leftArm.rotation.y = Math.sin(now * 0.004) * 0.08;
      ropeGhost.rightArm.rotation.y = -Math.sin(now * 0.004) * 0.08;
      ropeGhost.danglingRopes.forEach((r, idx) => {
        r.rotation.z = Math.sin(now * 0.005 + idx) * 0.14;
      });
      ropeGhost.auraLight.intensity = 2.0 + Math.sin(now * 0.014) * 0.6;

      if (gDist < 10 && now - ghostState.lastLaugh > 8200) {
        ghostState.lastLaugh = now;
        horrorAudio.playGirlGhostLaugh(Math.max(-0.8, Math.min(0.8, gdx * 0.15)), 0.96);
      }
      if (gDist < 1.15 && now > ghostState.stunUntil && now - ghostState.lastAttack > 2100) {
        ghostState.lastAttack = now;
        triggerMicroScare('LOOK AT ME');
        setDamageFlash(true);
        setTimeout(() => setDamageFlash(false), 240);
        setHp((prev) => {
          const nxt = Math.max(0, prev - 24);
          if (nxt <= 0) {
            horrorAudio.playWastedBoom();
            setDeathCause('The Rope-Bound Girl choked the life out of you in the dark.');
            setPhase('DEAD');
          }
          return nxt;
        });
      }

      // Burlap Sack Butcher AI (Patrols & hunts hallways with cleaver)
      let bDist = 99;
      if (butcherState.alive) {
        const bdx = s.playerX - butcherState.x;
        const bdz = s.playerZ - butcherState.z;
        bDist = Math.hypot(bdx, bdz);

        if (now > butcherState.stunUntil && bDist < 18 && bDist > 1.05) {
          const bSpd = 1.65 * dt;
          const nx = butcherState.x + (bdx / bDist) * bSpd;
          const nz = butcherState.z + (bdz / bDist) * bSpd;
          if (canWalk(nx, butcherState.z, 0.38)) butcherState.x = nx;
          if (canWalk(butcherState.x, nz, 0.38)) butcherState.z = nz;

          const sw = Math.sin(now * 0.007) * 0.42;
          butcher.leftLeg.rotation.x = sw;
          butcher.rightLeg.rotation.x = -sw;
          butcher.rightArm.rotation.x = -0.9 + Math.sin(now * 0.01) * 0.2;
        }
        butcher.head.rotation.z = Math.sin(now * 0.008) * 0.14;
        butcher.group.position.set(butcherState.x, 0, butcherState.z);
        butcher.group.rotation.y = Math.atan2(bdx, bdz);

        if (bDist < 9 && now - butcherState.lastStep > 3600) {
          butcherState.lastStep = now;
          horrorAudio.playHeavyMetalDrag(Math.max(-0.8, Math.min(0.8, bdx * 0.15)));
        }

        if (bDist < 1.18 && now > butcherState.stunUntil && now - butcherState.lastAttack > 1850) {
          butcherState.lastAttack = now;
          horrorAudio.playSquishScare(0);
          setDamageFlash(true);
          if (!s.reducedMotion) {
            setShakeScreen(true);
            setTimeout(() => setShakeScreen(false), 450);
          }
          setTimeout(() => setDamageFlash(false), 240);
          setHp((prev) => {
            const nxt = Math.max(0, prev - 28);
            if (nxt <= 0) {
              horrorAudio.playWastedBoom();
              setDeathCause('Cornered on the stairwell by the Sack-Masked Butcher.');
              setPhase('DEAD');
            }
            return nxt;
          });
        }
      }

      // Terror #3: Broken-Neck Shrine Woman AI (Erratic lunging pauses + violent neck spasms)
      const ndx = s.playerX - neckState.x;
      const ndz = s.playerZ - neckState.z;
      const nDist = Math.hypot(ndx, ndz);
      const neckSpasm = Math.sin(now * 0.005) > -0.35;
      if (now > neckState.stunUntil && nDist < 17 && nDist > 1.0 && neckSpasm) {
        const nSpd = (nDist < 5.5 ? 2.25 : 1.5) * dt;
        neckState.x += (ndx / nDist) * nSpd;
        neckState.z += (ndz / nDist) * nSpd;
      }
      brokenNeck.group.position.set(neckState.x, 0.04 + Math.abs(Math.sin(now * 0.009)) * 0.06, neckState.z);
      brokenNeck.group.rotation.y = Math.atan2(ndx, ndz);
      brokenNeck.head.rotation.z = 1.38 + Math.sin(now * 0.031) * 0.28;
      brokenNeck.leftArm.rotation.x = Math.sin(now * 0.012) * 0.22;
      brokenNeck.rightArm.rotation.x = -Math.sin(now * 0.012) * 0.22;
      brokenNeck.auraLight.intensity = 1.9 + Math.sin(now * 0.021) * 0.7;

      if (nDist < 8.5 && now - neckState.lastWhisper > 6800) {
        neckState.lastWhisper = now;
        horrorAudio.playGhostWhisper(Math.max(-0.8, Math.min(0.8, ndx * 0.16)));
      }
      if (nDist < 1.12 && now > neckState.stunUntil && now - neckState.lastAttack > 2200) {
        neckState.lastAttack = now;
        triggerMicroScare('MY NECK HURTS');
        setDamageFlash(true);
        setTimeout(() => setDamageFlash(false), 260);
        setHp((prev) => {
          const nxt = Math.max(0, prev - 25);
          if (nxt <= 0) {
            horrorAudio.playWastedBoom();
            setDeathCause('The Broken-Neck Shrine Woman snapped onto your spine.');
            setPhase('DEAD');
          }
          return nxt;
        });
      }

      // Camera Obscura Lock-On & Fatal Frame Detection!
      const lookDirX = -Math.sin(s.yaw);
      const lookDirZ = -Math.cos(s.yaw);

      const evaluateTarget = (tx: number, tz: number) => {
        const dx = tx - s.playerX;
        const dz = tz - s.playerZ;
        const dist = Math.hypot(dx, dz);
        if (dist < 0.4 || dist > 14) return { dist, aimScore: 0 };
        const dot = (dx / dist) * lookDirX + (dz / dist) * lookDirZ;
        return { dist, aimScore: dot };
      };

      const gEval = evaluateTarget(ghostState.x, ghostState.z);
      const bEval = butcherState.alive ? evaluateTarget(butcherState.x, butcherState.z) : { dist: 99, aimScore: 0 };
      const nEval = evaluateTarget(neckState.x, neckState.z);

      const candidates = [
        { kind: 'ghost' as const, ...gEval },
        { kind: 'butcher' as const, ...bEval },
        { kind: 'brokenNeck' as const, ...nEval },
      ];
      const primaryTarget = candidates.reduce((best, cur) =>
        cur.aimScore > best.aimScore ? cur : best
      );

      if (s.viewfinder && primaryTarget.aimScore > 0.88) {
        chargeVal = Math.min(100, chargeVal + dt * 55);
      } else {
        chargeVal = Math.max(0, chargeVal - dt * 65);
      }
      setSpiritCharge(Math.round(chargeVal));

      const isFatal =
        s.viewfinder &&
        primaryTarget.aimScore > 0.9 &&
        primaryTarget.dist < 5.6;
      setFatalReady(isFatal);
      if (isFatal && now - lastFatalPing > 900) {
        lastFatalPing = now;
        horrorAudio.playFatalLockChime();
      }

      // Snap Spirit Photo!
      if (s.wantSnap) {
        s.wantSnap = false;
        if (s.film > 0) {
          setFilm((f) => f - 1);
          setPhotosTaken((p) => p + 1);
          horrorAudio.playCameraShutter(isFatal);

          cameraObscuraFlash.position.set(s.playerX, 1.6, s.playerZ);
          cameraObscuraFlash.intensity = isFatal ? 48 : 26;
          setCameraFlash(true);
          setTimeout(() => {
            cameraObscuraFlash.intensity = 0;
            setCameraFlash(false);
          }, 130);

          if (primaryTarget.aimScore > 0.85) {
            const dmg = Math.round((isFatal ? 135 : 55) + chargeVal * 0.65);
            if (isFatal) {
              setFatalBanner('FATAL FRAME!');
              setTimeout(() => setFatalBanner(null), 950);
              if (!s.reducedMotion) {
                setShakeScreen(true);
                setTimeout(() => setShakeScreen(false), 320);
              }
            }

            if (primaryTarget.kind === 'ghost') {
              ghostState.hp -= dmg;
              ghostState.stunUntil = now + (isFatal ? 3200 : 1400);
              ghostState.x -= (gdx / (gDist || 1)) * (isFatal ? 4.2 : 1.8);
              ghostState.z -= (gdz / (gDist || 1)) * (isFatal ? 4.2 : 1.8);
              setSpiritPoints((sp) => sp + dmg * 4);
              if (ghostState.hp <= 0) {
                ghostState.hp = 260;
                const respawn = toWorld(13.5, 1.5);
                ghostState.x = respawn.x;
                ghostState.z = respawn.z;
                horrorAudio.playGirlGhostLaugh(0, 1.08);
                setMessage('EXORCISED! Kurosawa shrieks and retreats deeper into the manor (+800 pts)!');
              } else {
                setMessage(
                  isFatal
                    ? `FATAL FRAME! Blasted Rope Ghost for ${dmg} Spirit Damage!`
                    : `Spirit Photo hit Rope Ghost (${dmg} dmg). Wait for Crimson Ring for Fatal Frame!`
                );
              }
            } else if (primaryTarget.kind === 'brokenNeck') {
              neckState.hp -= dmg;
              neckState.stunUntil = now + (isFatal ? 3400 : 1500);
              neckState.x -= (ndx / (nDist || 1)) * (isFatal ? 4.0 : 1.8);
              neckState.z -= (ndz / (nDist || 1)) * (isFatal ? 4.0 : 1.8);
              setSpiritPoints((sp) => sp + dmg * 4);
              if (neckState.hp <= 0) {
                neckState.hp = 240;
                const respawn = toWorld(1.5, 3.5);
                neckState.x = respawn.x;
                neckState.z = respawn.z;
                setSpiritPoints((sp) => sp + 950);
                horrorAudio.playGhostWhisper(0);
                setMessage('BROKEN-NECK WOMAN EXORCISED! She vanishes into the dark (+950 pts)!');
              } else {
                setMessage(
                  isFatal
                    ? `FATAL FRAME! Shattered Broken-Neck Ghost for ${dmg} Spirit Damage!`
                    : `Captured Broken-Neck Ghost on film (${dmg} dmg)!`
                );
              }
            } else if (butcherState.alive) {
              butcherState.hp -= dmg;
              butcherState.stunUntil = now + (isFatal ? 3400 : 1500);
              setSpiritPoints((sp) => sp + dmg * 4);
              if (butcherState.hp <= 0) {
                butcherState.alive = false;
                butcher.group.visible = false;
                setSpiritPoints((sp) => sp + 1200);
                setMessage('BUTCHER BANISHED ON FILM! (+1,200 Spirit Points)');
              } else {
                setMessage(
                  isFatal
                    ? `FATAL FRAME! Stunned the Sack-Masked Butcher (${dmg} dmg)!`
                    : `Captured Butcher on film (${dmg} dmg)!`
                );
              }
            }
            chargeVal = 0;
          } else {
            setMessage('Snapped photo into the dark... nothing materialized in the lens.');
          }
        } else {
          horrorAudio.playLockedDoor();
          setMessage('OUT OF SPIRIT FILM! Search the manor corners for glowing blue canisters!');
        }
      }

      // Filament Sensor & Heartbeat Proximity
      const closestThreat = Math.min(gDist, bDist, nDist);
      let closestRelic = 99;
      pickups.forEach((pk) => {
        if (pk.collected) return;
        pk.mesh.rotation.y += dt * 1.6;
        const d = Math.hypot(pk.x - s.playerX, pk.z - s.playerZ);
        if (d < closestRelic) closestRelic = d;
        if (d < 1.35) {
          pk.collected = true;
          pk.mesh.visible = false;
          horrorAudio.playItemPickup();
          if (pk.kind === 'crest') {
            setHasCrest(true);
            triggerMicroScare('THE BUTTERFLIES');
            setMessage('Found CRIMSON BUTTERFLY CREST! Find the Seal Gate Key (NW room)!');
          } else if (pk.kind === 'key') {
            setHasKey(true);
            setMessage('Found SEAL GATE KEY! Head to the North Crimson Gate to escape!');
          } else if (pk.kind === 'film') {
            setFilm((f) => f + 10);
            setMessage('Picked up TYPE-ZERO SPIRIT FILM (+10 shots).');
          } else if (pk.kind === 'herb') {
            setHerbs((h) => h + 1);
            setMessage('Picked up HERBAL MEDICINE (Press R to heal).');
          }
        }
      });

      if (closestThreat < 9.5) {
        setFilamentColor('crimson');
        horrorAudio.setPocketRadioProximity(Math.max(0, 1 - closestThreat / 9.5));
        if (closestThreat < 5.5 && now - lastHeartbeat > Math.max(480, closestThreat * 140)) {
          lastHeartbeat = now;
          horrorAudio.playHeartbeat(0.95);
        }
      } else if (closestRelic < 8.5) {
        setFilamentColor('blue');
        horrorAudio.setPocketRadioProximity(0);
      } else {
        setFilamentColor('none');
        horrorAudio.setPocketRadioProximity(0);
      }

      const exitPos = toWorld(7.5, 0.8);

      if (now - lastDangerUpdate > 120) {
        lastDangerUpdate = now;
        const proxDanger = Math.max(0, Math.min(1, 1 - (closestThreat - 1.2) / 5.2));
        const hpDanger = s.hp < 45 ? (45 - s.hp) / 45 : 0;
        const bucket = Math.round(Math.max(proxDanger, hpDanger) * 10);
        if (bucket !== lastDangerBucket) {
          lastDangerBucket = bucket;
          setDangerLevel(bucket / 10);
        }

        // Update Live Wayfinder Compass to Current Objective
        const goal = !s.hasCrest
          ? { label: 'Butterfly Crest', x: crestPos.x, z: crestPos.z }
          : !s.hasKey
          ? { label: 'Seal Gate Key', x: keyPos.x, z: keyPos.z }
          : { label: 'North Escape Gate', x: exitPos.x, z: exitPos.z };
        const gxDiff = goal.x - s.playerX;
        const gzDiff = goal.z - s.playerZ;
        const gDistMeters = Math.round(Math.hypot(gxDiff, gzDiff));
        const targetYaw = Math.atan2(-gxDiff, -gzDiff);
        let rel = ((s.yaw - targetYaw) * 180) / Math.PI;
        rel = ((rel + 540) % 360) - 180;
        setObjectiveGuide({ label: goal.label, dist: gDistMeters, angleDeg: Math.round(rel) });
      }

      // Exit Gate Check
      if (Math.hypot(s.playerX - exitPos.x, s.playerZ - exitPos.z) < 2.1) {
        if (s.hasCrest && s.hasKey) {
          horrorAudio.playAkiraChord();
          horrorAudio.setPocketRadioProximity(0);
          setPhase('ESCAPED');
          return;
        } else {
          setMessage('NORTH SEAL GATE LOCKED: Requires Crimson Butterfly Crest & Seal Key!');
        }
      }

      // Lantern Flickers (extinguished during blackout), Swaying Rope Shrine Dolls & Butterfly Float
      lanterns.forEach((ln) => {
        if (inBlackout) {
          ln.light.intensity = 0;
        } else {
          const fl = Math.sin(now * 0.015 + ln.seed) * Math.sin(now * 0.039 + ln.seed);
          ln.light.intensity = fl > 0.72 ? 1.0 : 6.2;
        }
      });

      shrineDolls.forEach((doll, idx) => {
        doll.rotation.z = Math.sin(now * 0.002 + idx * 1.4) * 0.12;
        doll.rotation.x = Math.cos(now * 0.0017 + idx) * 0.06;
        doll.rotation.y += dt * 0.28;
      });

      const bArr = bGeo.attributes.position.array as Float32Array;
      for (let i = 0; i < bCount; i++) {
        bArr[i * 3] += Math.sin(now * 0.002 + i) * 0.25 * dt;
        bArr[i * 3 + 1] += Math.cos(now * 0.003 + i * 2) * 0.18 * dt;
      }
      bGeo.attributes.position.needsUpdate = true;

      if (now - lastHallucination > 15000 && Math.random() < 0.045) {
        lastHallucination = now;
        horrorAudio.playGhostWhisper((Math.random() - 0.5) * 1.6);
      }

      // Camera Rig: Viewfinder Lens vs Over-the-Shoulder vs 1st-Person
      const targetFov = s.viewfinder ? 46 : 64;
      if (Math.abs(camera.fov - targetFov) > 0.2) {
        camera.fov = THREE.MathUtils.damp(camera.fov, targetFov, 14, dt);
        camera.updateProjectionMatrix();
      }

      const sinY = Math.sin(s.yaw);
      const cosY = Math.cos(s.yaw);
      if (s.viewfinder || s.camMode === 'first_person') {
        _targetPos.set(s.playerX, 1.56, s.playerZ);
        _lookTarget.set(
          s.playerX - sinY * 8,
          1.56 + Math.sin(s.pitch) * 8,
          s.playerZ - cosY * 8
        );
      } else {
        const rightX = cosY * 0.45;
        const rightZ = -sinY * 0.45;
        _targetPos.set(
          s.playerX + sinY * 1.95 + rightX,
          1.78 - s.pitch * 0.75,
          s.playerZ + cosY * 1.95 + rightZ
        );
        _lookTarget.set(
          s.playerX - sinY * 7 + rightX * 0.4,
          1.42 + Math.sin(s.pitch) * 5,
          s.playerZ - cosY * 7 + rightZ * 0.4
        );
      }

      camera.position.x = THREE.MathUtils.damp(camera.position.x, _targetPos.x, 14, dt);
      camera.position.y = THREE.MathUtils.damp(camera.position.y, _targetPos.y, 14, dt);
      camera.position.z = THREE.MathUtils.damp(camera.position.z, _targetPos.z, 14, dt);
      camera.lookAt(_lookTarget);
      if (!s.reducedMotion && closestThreat < 5.5) {
        const terrorRoll = Math.max(0, 1 - closestThreat / 5.5);
        camera.rotation.z += Math.sin(now * 0.0045) * terrorRoll * 0.05;
      }

      renderer.render(scene, camera);

      // Update Manor Floorplan Corner Radar
      const mini = minimapRef.current;
      if (mini) {
        const mCtx = mini.getContext('2d');
        if (mCtx) {
          const mw = mini.width;
          const mh = mini.height;
          mCtx.fillStyle = '#070608';
          mCtx.fillRect(0, 0, mw, mh);

          const cs = mw / GRID_N;
          for (let gz = 0; gz < GRID_N; gz++) {
            for (let gx = 0; gx < GRID_N; gx++) {
              const c = MANOR_MAP[gz][gx];
              mCtx.fillStyle = c === 4 ? '#b91c1c' : c > 0 ? '#3f3b36' : '#181412';
              mCtx.fillRect(gx * cs, gz * cs, cs - 0.5, cs - 0.5);
            }
          }

          const toMap = (wx: number, wz: number) => ({
            mx: (wx / CELL_SIZE + GRID_N / 2) * cs,
            my: (wz / CELL_SIZE + GRID_N / 2) * cs,
          });

          pickups.forEach((pk) => {
            if (pk.collected) return;
            const pt = toMap(pk.x, pk.z);
            mCtx.fillStyle = pk.kind === 'crest' || pk.kind === 'key' ? '#fbbf24' : '#38bdf8';
            mCtx.beginPath();
            mCtx.arc(pt.mx, pt.my, 2.5, 0, Math.PI * 2);
            mCtx.fill();
          });

          const gp = toMap(ghostState.x, ghostState.z);
          mCtx.fillStyle = '#f43f5e';
          mCtx.beginPath();
          mCtx.arc(gp.mx, gp.my, 3, 0, Math.PI * 2);
          mCtx.fill();

          const np = toMap(neckState.x, neckState.z);
          mCtx.fillStyle = '#fb7185';
          mCtx.beginPath();
          mCtx.arc(np.mx, np.my, 2.8, 0, Math.PI * 2);
          mCtx.fill();

          if (butcherState.alive) {
            const bp = toMap(butcherState.x, butcherState.z);
            mCtx.fillStyle = '#ef4444';
            mCtx.fillRect(bp.mx - 2.5, bp.my - 2.5, 5, 5);
          }

          const pp = toMap(s.playerX, s.playerZ);
          // Facing Flashlight Cone on Minimap
          const fwdAngle = Math.atan2(-Math.cos(s.yaw), -Math.sin(s.yaw));
          mCtx.fillStyle = 'rgba(253, 224, 71, 0.25)';
          mCtx.beginPath();
          mCtx.moveTo(pp.mx, pp.my);
          mCtx.arc(pp.mx, pp.my, 16, fwdAngle - 0.45, fwdAngle + 0.45);
          mCtx.closePath();
          mCtx.fill();

          mCtx.fillStyle = '#ffffff';
          mCtx.beginPath();
          mCtx.arc(pp.mx, pp.my, 3, 0, Math.PI * 2);
          mCtx.fill();
        }
      }

      if (isSoftwareGl) afterDraw(tick);
      else frameId = requestAnimationFrame(tick);
    };

    if (isSoftwareGl) frameId = window.setTimeout(tick, 16);
    else frameId = requestAnimationFrame(tick);

    return () => {
      disposed = true;
      cancelAnimationFrame(frameId);
      clearTimeout(frameId);
      domEl.removeEventListener('mousedown', onMouseDown);
      domEl.removeEventListener('contextmenu', onContextMenu);
      domEl.removeEventListener('touchstart', onTouchStart);
      domEl.removeEventListener('touchmove', onTouchMove);
      window.removeEventListener('mouseup', onMouseUp);
      window.removeEventListener('mousemove', onMouseMove);
      window.removeEventListener('resize', onResize);
      if (document.pointerLockElement === domEl) {
        document.exitPointerLock?.();
      }
      tex.dispose();
      envRT.dispose();
      floorMat.dispose();
      ceilMat.dispose();
      wallMat.dispose();
      shojiMat.dispose();
      sealGateMat.dispose();
      paintMat.dispose();
      beamMat.dispose();
      wallGeo.dispose();
      bGeo.dispose();
      bMat.dispose();
      renderer.dispose();
    };
  }, [phase, triggerMicroScare]);

  if (phase === 'TITLE') {
    return (
      <section className="relative z-20 mx-auto max-w-4xl px-4 py-10">
        <div className="border border-red-950/70 bg-[#070609]/95 p-7 md:p-10 shadow-[0_0_95px_rgba(0,0,0,0.95)]">
          <div className="flex flex-wrap items-center justify-between gap-4 border-b border-stone-800 pb-5">
            <div>
              <p className="font-mono-tabular text-xs tracking-[0.24em] text-red-400 uppercase">
                Camera Obscura 3D Survival Horror · Minakami House 404
              </p>
              <h2 className="font-display text-3xl md:text-5xl font-bold text-stone-100 mt-1">
                CRIMSON BUTTERFLY: HOUSE 404
              </h2>
            </div>
            <button
              type="button"
              onClick={onExitTo404}
              className="px-4 py-2 text-xs border border-stone-700 text-stone-300 hover:text-white transition-colors whitespace-nowrap shrink-0"
            >
              Return to Signal 404
            </button>
          </div>

          <p className="mt-5 text-sm text-stone-300 leading-relaxed max-w-2xl">
            Trapped inside a decaying, mold-stained mansion with <strong className="text-stone-100">no guns</strong>.
            Your only defense is the antique <strong className="text-red-400">Camera Obscura (Right-Click / F)</strong>.
            Survive the <strong className="text-rose-300">Rope-Bound Girl Ghost</strong>, the{' '}
            <strong className="text-red-400">Broken-Neck Shrine Woman</strong>, and the{' '}
            <strong className="text-amber-300">Burlap-Masked Butcher</strong> through sudden blackouts and ambushes—snap
            a <strong className="text-red-400">FATAL FRAME (Left-Click / Space)</strong> when they lunge into the lens.
          </p>

          <div className="grid grid-cols-2 md:grid-cols-4 gap-3 mt-6 text-xs font-mono-tabular">
            <div className="border border-stone-800 bg-stone-950 p-3">
              <div className="text-red-400 font-bold">RIGHT-CLICK / F</div>
              <div className="text-stone-400 mt-1">Raise Camera Obscura</div>
            </div>
            <div className="border border-stone-800 bg-stone-950 p-3">
              <div className="text-amber-300 font-bold">LEFT-CLICK / SPACE</div>
              <div className="text-stone-400 mt-1">Snap Spirit Photo</div>
            </div>
            <div className="border border-stone-800 bg-stone-950 p-3">
              <div className="text-cyan-400 font-bold">W A S D + MOUSE</div>
              <div className="text-stone-400 mt-1">Explore & Aim Flashlight</div>
            </div>
            <div className="border border-stone-800 bg-stone-950 p-3">
              <div className="text-emerald-400 font-bold">V · L · R</div>
              <div className="text-stone-400 mt-1">Cam · Light · Herbal Heal</div>
            </div>
          </div>

          <div className="mt-7 flex flex-wrap items-center justify-between gap-4 pt-5 border-t border-stone-800">
            <span className="text-xs text-stone-400">
              Features swaying rope shrine dolls, sudden flashlight blackouts, behind-you ambushes &amp; Fatal Frame exorcisms.
            </span>
            <button
              type="button"
              onClick={startGame}
              className="px-8 py-3.5 bg-red-800 hover:bg-red-700 text-white text-sm font-bold tracking-widest uppercase shadow-[0_0_32px_rgba(185,28,28,0.6)] transition-colors whitespace-nowrap shrink-0"
            >
              Enter The Manor
            </button>
          </div>
        </div>
      </section>
    );
  }

  if (phase === 'DEAD' || phase === 'ESCAPED') {
    const won = phase === 'ESCAPED';
    return (
      <section className="relative z-30 mx-auto max-w-2xl px-4 py-12">
        <div className="border border-red-950/70 bg-[#070608]/95 p-8 md:p-10 text-center shadow-[0_0_100px_rgba(0,0,0,0.95)]">
          <p className="font-mono-tabular text-xs tracking-[0.28em] uppercase text-red-400">
            {won ? 'Crimson Seal Broken · Survived Minakami House' : 'Spirit Consumed'}
          </p>
          <h2 className={`font-display text-4xl md:text-5xl font-black mt-2 ${won ? 'text-amber-300' : 'text-red-500'}`}>
            {won ? 'ESCAPED THE CURSED MANOR' : 'YOU DIED'}
          </h2>
          <p className="text-sm text-stone-300 mt-4 leading-relaxed max-w-md mx-auto">
            {won
              ? 'You unlocked the North Crimson Gate with the Butterfly Crest and Seal Key before dawn.'
              : deathCause}
          </p>
          <div className="grid grid-cols-3 gap-3 mt-7 border-y border-stone-800 py-4 font-mono-tabular text-xs">
            <div>
              <div className="text-stone-500">SPIRIT POINTS</div>
              <div className="text-amber-300 text-base font-bold mt-1">{spiritPoints}</div>
            </div>
            <div>
              <div className="text-stone-500">PHOTOS SNAPPED</div>
              <div className="text-cyan-300 text-base font-bold mt-1">{photosTaken}</div>
            </div>
            <div>
              <div className="text-stone-500">VITALITY</div>
              <div className="text-emerald-400 text-base font-bold mt-1">{hp}%</div>
            </div>
          </div>
          <div className="mt-7 flex flex-wrap items-center justify-center gap-4">
            <button
              type="button"
              onClick={startGame}
              className="inline-flex items-center gap-2 px-6 py-3 bg-red-800 hover:bg-red-700 text-white text-sm font-semibold transition-colors whitespace-nowrap shrink-0"
            >
              <RotateCcw className="w-4 h-4" />
              Re-enter Manor
            </button>
            <button
              type="button"
              onClick={onExitTo404}
              className="px-6 py-3 border border-stone-700 text-stone-300 hover:text-white text-sm font-medium transition-colors whitespace-nowrap shrink-0"
            >
              Return to Signal 404
            </button>
          </div>
        </div>
      </section>
    );
  }

  return (
    <section
      className={`relative z-20 mx-auto max-w-6xl w-full px-3 md:px-5 py-2 ${
        shakeScreen ? 'animate-camera-shake' : ''
      }`}
    >
      <div className="relative w-full min-h-[390px] aspect-[4/3] sm:aspect-[16/9] max-h-[78vh] border border-stone-800 bg-black overflow-hidden shadow-[0_0_85px_rgba(0,0,0,0.95)]">
        <div ref={mountRef} className="w-full h-full cursor-crosshair touch-none" />

        {/* Fatal Frame Camera Obscura Viewfinder HUD */}
        {viewfinder && (
          <div aria-hidden="true" className="absolute inset-0 z-10 pointer-events-none">
            {/* Warm Sepia Lens Tint */}
            <div className="absolute inset-0 bg-amber-950/15" />

            {/* Outer Corner Exposure Brackets */}
            <div className="absolute inset-6 border border-amber-200/25" />

            {/* Center Spirit Capture Circle */}
            <div className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 flex items-center justify-center">
              <div
                className={`w-44 h-44 rounded-full border-2 flex items-center justify-center transition-colors ${
                  fatalReady
                    ? 'border-red-500 shadow-[0_0_35px_rgba(239,68,68,0.85)]'
                    : spiritCharge > 15
                    ? 'border-amber-400 shadow-[0_0_20px_rgba(245,158,11,0.55)]'
                    : 'border-stone-300/45'
                }`}
              >
                <div
                  className={`w-16 h-16 rounded-full border ${
                    fatalReady ? 'border-red-400' : 'border-stone-400/50'
                  }`}
                />
                <div className="absolute w-6 h-[1px] bg-stone-200/60" />
                <div className="absolute h-6 w-[1px] bg-stone-200/60" />
              </div>
            </div>

            {/* Spirit Charge Meter */}
            <div className="absolute bottom-24 left-1/2 -translate-x-1/2 w-56">
              <div className="flex justify-between text-[10px] font-mono-tabular text-amber-200 mb-1">
                <span>{fatalReady ? 'FATAL FRAME LOCK!' : 'SPIRIT CHARGE'}</span>
                <span>{spiritCharge}%</span>
              </div>
              <div className="h-1.5 bg-black/80 border border-stone-700 overflow-hidden">
                <div
                  className={`h-full transition-all ${fatalReady ? 'bg-red-500' : 'bg-amber-400'}`}
                  style={{ width: `${spiritCharge}%` }}
                />
              </div>
            </div>
          </div>
        )}

        {/* Fatal Frame Impact Callout */}
        {fatalBanner && (
          <div
            aria-hidden="true"
            className="absolute top-16 left-1/2 -translate-x-1/2 z-30 pointer-events-none"
          >
            <p className="font-display text-3xl md:text-5xl font-black tracking-[0.22em] text-red-500">
              {fatalBanner}
            </p>
          </div>
        )}

        {/* Top-Left Spec, Filament Sensor & Live Objective Wayfinder */}
        <div className="absolute top-3 left-3 z-20 flex flex-wrap items-center gap-1.5 pointer-events-none max-w-[65%]">
          <div className="px-2.5 py-1 bg-black/80 border border-stone-800 text-[11px] font-mono-tabular text-stone-200">
            <span className="text-red-400 font-bold">MINAKAMI HOUSE</span>
            <span className="text-stone-600 mx-1.5">·</span>
            <span>{viewfinder ? 'CAMERA OBSCURA' : camMode === 'third_person' ? '3RD-PERSON' : '1ST-PERSON'}</span>
          </div>
          <div
            className={`px-2 py-1 border text-[10px] font-mono-tabular uppercase ${
              filamentColor === 'crimson'
                ? 'border-red-600 bg-red-950/85 text-red-200'
                : filamentColor === 'blue'
                ? 'border-cyan-600 bg-cyan-950/80 text-cyan-200'
                : 'border-stone-800 bg-black/75 text-stone-500'
            }`}
          >
            {filamentColor === 'crimson' ? 'HOSTILE NEAR' : filamentColor === 'blue' ? 'RELIC NEAR' : 'CALM'}
          </div>
          <div className="inline-flex items-center gap-1.5 px-2.5 py-1 bg-black/85 border border-amber-800/70 text-[10px] font-mono-tabular text-amber-200">
            <span
              className="inline-block font-bold text-amber-300"
              style={{ transform: `rotate(${objectiveGuide.angleDeg}deg)` }}
            >
              ↑
            </span>
            <span>
              Next: {objectiveGuide.label} · {objectiveGuide.dist}m
            </span>
          </div>
        </div>

        {/* Top-Right Compact Stats */}
        <div className="absolute top-3 right-3 z-20 flex items-center gap-2 font-mono-tabular text-xs pointer-events-none">
          <div className="flex items-center gap-1.5 px-2.5 py-1 bg-black/80 border border-stone-800 text-emerald-400">
            <HeartPulse className="w-3.5 h-3.5" /> {hp}%
          </div>
          <div className="flex items-center gap-1.5 px-2.5 py-1 bg-black/80 border border-stone-800 text-cyan-300">
            <Film className="w-3.5 h-3.5" /> {film}
          </div>
          <div className="px-2.5 py-1 bg-black/80 border border-stone-800 text-amber-300">
            {spiritPoints} PTS
          </div>
        </div>

        {/* Bottom-Left Compact Manor Floorplan */}
        {!dockCollapsed && (
          <div className="absolute bottom-20 left-3 z-20 border border-stone-700 bg-black/85 pointer-events-none">
            <canvas ref={minimapRef} width={104} height={104} className="block" />
          </div>
        )}

        {/* Touch / Trackpad On-Screen Move & Turn Pad */}
        {showMovePad && (
          <div className="absolute bottom-20 right-3 z-20 grid grid-cols-3 gap-1 w-36 select-none">
            <button
              type="button"
              onPointerDown={() => setVirtualKey('q', true)}
              onPointerUp={() => setVirtualKey('q', false)}
              onPointerLeave={() => setVirtualKey('q', false)}
              onPointerCancel={() => setVirtualKey('q', false)}
              className="h-10 bg-black/85 border border-stone-700 text-stone-200 text-xs font-bold active:bg-red-900/70"
            >
              ↶
            </button>
            <button
              type="button"
              onPointerDown={() => setVirtualKey('w', true)}
              onPointerUp={() => setVirtualKey('w', false)}
              onPointerLeave={() => setVirtualKey('w', false)}
              onPointerCancel={() => setVirtualKey('w', false)}
              className="h-10 bg-black/85 border border-stone-600 text-white text-xs font-bold active:bg-red-900/70"
            >
              ↑
            </button>
            <button
              type="button"
              onPointerDown={() => setVirtualKey('e', true)}
              onPointerUp={() => setVirtualKey('e', false)}
              onPointerLeave={() => setVirtualKey('e', false)}
              onPointerCancel={() => setVirtualKey('e', false)}
              className="h-10 bg-black/85 border border-stone-700 text-stone-200 text-xs font-bold active:bg-red-900/70"
            >
              ↷
            </button>
            <button
              type="button"
              onPointerDown={() => setVirtualKey('a', true)}
              onPointerUp={() => setVirtualKey('a', false)}
              onPointerLeave={() => setVirtualKey('a', false)}
              onPointerCancel={() => setVirtualKey('a', false)}
              className="h-10 bg-black/85 border border-stone-700 text-stone-200 text-xs font-bold active:bg-red-900/70"
            >
              ←
            </button>
            <button
              type="button"
              onPointerDown={() => setVirtualKey('s', true)}
              onPointerUp={() => setVirtualKey('s', false)}
              onPointerLeave={() => setVirtualKey('s', false)}
              onPointerCancel={() => setVirtualKey('s', false)}
              className="h-10 bg-black/85 border border-stone-700 text-stone-200 text-xs font-bold active:bg-red-900/70"
            >
              ↓
            </button>
            <button
              type="button"
              onPointerDown={() => setVirtualKey('d', true)}
              onPointerUp={() => setVirtualKey('d', false)}
              onPointerLeave={() => setVirtualKey('d', false)}
              onPointerCancel={() => setVirtualKey('d', false)}
              className="h-10 bg-black/85 border border-stone-700 text-stone-200 text-xs font-bold active:bg-red-900/70"
            >
              →
            </button>
          </div>
        )}

        {dangerLevel > 0.05 && (
          <div
            aria-hidden="true"
            className="absolute inset-0 z-10 pointer-events-none transition-opacity duration-150"
            style={{
              opacity: Math.min(0.88, dangerLevel * 0.9),
              background:
                'radial-gradient(ellipse at center, rgba(0,0,0,0) 42%, rgba(127,29,29,0.52) 78%, rgba(69,10,10,0.95) 100%)',
            }}
          />
        )}

        {blackoutActive && (
          <div
            aria-hidden="true"
            className="absolute top-14 left-1/2 -translate-x-1/2 z-20 px-4 py-1 bg-red-950/90 border border-red-600/80 pointer-events-none"
          >
            <span className="font-mono-tabular text-[11px] tracking-[0.22em] text-red-200 uppercase animate-pulse">
              POWER OUTAGE · DO NOT TURN AROUND
            </span>
          </div>
        )}

        {cameraFlash && <div aria-hidden="true" className="absolute inset-0 z-30 bg-white/80 pointer-events-none" />}
        {damageFlash && <div aria-hidden="true" className="absolute inset-0 z-30 bg-red-800/45 pointer-events-none" />}
        {microScare && (
          <div
            aria-hidden="true"
            className="absolute inset-0 z-30 bg-black/95 flex flex-col items-center justify-center pointer-events-none overflow-hidden"
            style={{
              background:
                'radial-gradient(circle at center, rgba(127,29,29,0.42) 0%, rgba(10,4,6,0.96) 55%, #000000 100%)',
            }}
          >
            {/* Terrifying Close-Up Cracked Porcelain Ghost Visage */}
            <svg
              viewBox="0 0 240 280"
              className="w-64 h-72 md:w-80 md:h-96 drop-shadow-[0_0_45px_rgba(220,38,38,0.65)] scale-110"
            >
              {/* Hanging wet dark hair silhouette */}
              <path
                d="M35 265 L24 92 C24 34 65 8 120 8 C175 8 216 34 216 92 L205 265 L182 230 L175 268 L156 218 L84 218 L65 268 L58 230 Z"
                fill="#070709"
              />
              {/* Gaunt porcelain skull */}
              <ellipse cx="120" cy="138" rx="64" ry="86" fill="#d5d1ca" />
              <ellipse cx="120" cy="144" rx="58" ry="78" fill="#bfb9af" opacity="0.55" />
              {/* Deep porcelain fracture cracks */}
              <path
                d="M72 78 L92 104 L85 128 L101 154 M168 82 L152 109 L160 132 L144 166 M119 52 L114 82 L124 98"
                stroke="#262120"
                strokeWidth="2.2"
                fill="none"
              />
              {/* Sunken pitch-black eye hollows + glowing crimson pinpoints */}
              <ellipse cx="92" cy="126" rx="18" ry="15" fill="#050507" />
              <ellipse cx="148" cy="126" rx="18" ry="15" fill="#050507" />
              <circle cx="92" cy="126" r="3.4" fill="#ef4444" />
              <circle cx="148" cy="126" r="3.4" fill="#ef4444" />
              <circle cx="92" cy="126" r="1.2" fill="#ffffff" />
              <circle cx="148" cy="126" r="1.2" fill="#ffffff" />
              {/* Jagged wide screaming slit mouth & blood trails */}
              <path
                d="M84 178 Q120 205 156 178 Q120 226 84 178 Z"
                fill="#090305"
                stroke="#5c0a0e"
                strokeWidth="3"
              />
              <path
                d="M90 186 L90 218 M150 185 L150 224 M118 197 L118 232"
                stroke="#7f1d1d"
                strokeWidth="3"
                strokeLinecap="round"
              />
              {/* Choppy wet forehead bangs */}
              <path
                d="M54 98 L74 52 L82 106 L102 48 L112 114 L126 48 L138 112 L154 50 L166 108 L184 58 L190 105"
                fill="#050507"
              />
            </svg>
            <p className="-mt-6 font-display text-3xl md:text-5xl font-black tracking-[0.26em] text-red-500 drop-shadow-[0_0_24px_rgba(239,68,68,0.9)]">
              {microScare}
            </p>
          </div>
        )}

        {/* Collapsible Unified Bottom Control Dock */}
        <div
          className={`absolute left-1/2 -translate-x-1/2 z-20 transition-transform duration-300 w-[94%] max-w-[920px] ${
            dockCollapsed ? 'bottom-0 translate-y-[calc(100%-28px)]' : 'bottom-3 translate-y-0'
          }`}
        >
          <div className="flex justify-center">
            <button
              type="button"
              onClick={() => setDockCollapsed((d) => !d)}
              className="inline-flex items-center gap-1.5 px-3 py-1 bg-black/85 border border-b-0 border-stone-700 text-[10px] font-mono-tabular text-stone-300 hover:text-white"
            >
              {dockCollapsed ? <ChevronUp className="w-3 h-3" /> : <ChevronDown className="w-3 h-3" />}
              {dockCollapsed ? 'Show Controls (H)' : 'Hide Controls (H)'}
            </button>
          </div>
          <div className="bg-[#08070a]/92 border border-stone-800 px-3 py-2 flex flex-wrap items-center justify-between gap-2">
            <p className="text-[11px] font-mono-tabular text-stone-300 truncate max-w-xs md:max-w-sm">
              {message}
            </p>
            <div className="flex flex-wrap items-center gap-1.5">
              <button
                type="button"
                onClick={() => {
                  setViewfinder((v) => !v);
                  horrorAudio.playSwitchClick(false);
                }}
                className={`inline-flex items-center gap-1 px-2.5 py-1.5 text-[11px] font-semibold border whitespace-nowrap ${
                  viewfinder
                    ? 'border-red-500 bg-red-950/85 text-red-100'
                    : 'border-amber-700/70 bg-amber-950/50 text-amber-200'
                }`}
              >
                <Aperture className="w-3 h-3" />
                {viewfinder ? 'Lower Lens (F)' : 'Camera Obscura (F)'}
              </button>
              <button
                type="button"
                onClick={() => {
                  if (!viewfinder) setViewfinder(true);
                  simRef.current.wantSnap = true;
                }}
                className="inline-flex items-center gap-1 px-2.5 py-1.5 text-[11px] font-semibold border border-red-700 bg-red-950/75 text-red-100 whitespace-nowrap"
              >
                <Eye className="w-3 h-3" />
                Snap (Space)
              </button>
              <button
                type="button"
                onClick={() => setCamMode((m) => (m === 'third_person' ? 'first_person' : 'third_person'))}
                className="inline-flex items-center gap-1 px-2.5 py-1.5 text-[11px] border border-stone-700 bg-stone-950 text-stone-200 whitespace-nowrap"
              >
                <Camera className="w-3 h-3" />
                Cam (V)
              </button>
              <button
                type="button"
                onClick={() => setFlashlightOn((f) => !f)}
                className="inline-flex items-center gap-1 px-2.5 py-1.5 text-[11px] border border-stone-700 bg-stone-950 text-stone-200 whitespace-nowrap"
              >
                <Flashlight className="w-3 h-3" />
                Light (L)
              </button>
              <button
                type="button"
                onClick={useHerb}
                disabled={herbs <= 0 || hp >= 100}
                className="inline-flex items-center gap-1 px-2.5 py-1.5 text-[11px] border border-emerald-800/80 bg-emerald-950/50 text-emerald-200 disabled:opacity-40 whitespace-nowrap"
              >
                <Shield className="w-3 h-3" />
                Herb x{herbs} (R)
              </button>
              <span className={`text-[10px] font-mono-tabular px-1 ${hasCrest ? 'text-rose-400' : 'text-stone-600'}`}>
                [Crest {hasCrest ? '✓' : '·'}]
              </span>
              <span className={`text-[10px] font-mono-tabular px-1 ${hasKey ? 'text-amber-300' : 'text-stone-600'}`}>
                [Key {hasKey ? '✓' : '·'}]
              </span>
              <button
                type="button"
                onClick={() => setShowMovePad((p) => !p)}
                className={`inline-flex items-center gap-1 px-2.5 py-1.5 text-[11px] border whitespace-nowrap ${
                  showMovePad
                    ? 'border-cyan-600 bg-cyan-950/60 text-cyan-200'
                    : 'border-stone-700 bg-stone-950 text-stone-200'
                }`}
              >
                Pad
              </button>
              <button
                type="button"
                onClick={() => {
                  horrorAudio.setPocketRadioProximity(0);
                  onExitTo404();
                }}
                className="inline-flex items-center gap-1 px-2 py-1.5 text-[11px] text-stone-400 hover:text-white"
              >
                <Compass className="w-3 h-3" />
                Exit
              </button>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
};
