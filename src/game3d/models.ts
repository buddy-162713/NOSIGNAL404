import * as THREE from 'three';
import { ProceduralTextures } from './textures';

export interface ArticulatedHuman {
  group: THREE.Group;
  torso: THREE.Group;
  head: THREE.Group;
  leftArm: THREE.Group;
  rightArm: THREE.Group;
  leftLeg: THREE.Group;
  rightLeg: THREE.Group;
  flashlightMount: THREE.Object3D;
  cameraProp: THREE.Group;
}

export interface RopeGhost3D {
  group: THREE.Group;
  body: THREE.Group;
  head: THREE.Group;
  leftArm: THREE.Group;
  rightArm: THREE.Group;
  danglingRopes: THREE.Object3D[];
  auraLight: THREE.PointLight;
}

export interface BurlapButcher3D {
  group: THREE.Group;
  head: THREE.Group;
  leftArm: THREE.Group;
  rightArm: THREE.Group;
  leftLeg: THREE.Group;
  rightLeg: THREE.Group;
}

export function createHumanSurvivor(tex: ProceduralTextures): ArticulatedHuman {
  const group = new THREE.Group();

  const skinMat = new THREE.MeshStandardMaterial({
    color: 0xcfa68d,
    roughness: 0.72,
    metalness: 0.03,
  });
  const faceMat = new THREE.MeshStandardMaterial({
    map: tex.humanFaceMap,
    roughness: 0.68,
    metalness: 0.03,
  });
  const coatMat = new THREE.MeshStandardMaterial({
    color: 0x261c1b,
    roughness: 0.76,
    metalness: 0.06,
  });
  const blouseMat = new THREE.MeshStandardMaterial({
    color: 0xb8b2a8,
    roughness: 0.85,
    metalness: 0.02,
  });
  const skirtMat = new THREE.MeshStandardMaterial({
    color: 0x16181f,
    roughness: 0.88,
    metalness: 0.02,
  });
  const bootMat = new THREE.MeshStandardMaterial({
    color: 0x0e0e11,
    roughness: 0.45,
    metalness: 0.16,
  });
  const hairMat = new THREE.MeshStandardMaterial({
    color: 0x120f0e,
    roughness: 0.85,
    metalness: 0.04,
  });
  const brassMat = new THREE.MeshStandardMaterial({
    color: 0xb48a48,
    roughness: 0.28,
    metalness: 0.86,
  });
  const lensMat = new THREE.MeshStandardMaterial({
    color: 0x1e293b,
    roughness: 0.08,
    metalness: 0.92,
    emissive: 0x0ea5e9,
    emissiveIntensity: 0.45,
  });

  const torso = new THREE.Group();
  torso.position.y = 0.92;
  group.add(torso);

  const waist = new THREE.Mesh(new THREE.CylinderGeometry(0.16, 0.22, 0.22, 12), skirtMat);
  waist.castShadow = true;
  torso.add(waist);

  const chest = new THREE.Mesh(new THREE.BoxGeometry(0.38, 0.48, 0.22), coatMat);
  chest.position.y = 0.31;
  chest.castShadow = true;
  torso.add(chest);

  const collar = new THREE.Mesh(new THREE.BoxGeometry(0.16, 0.16, 0.23), blouseMat);
  collar.position.set(0, 0.48, 0.01);
  torso.add(collar);

  const head = new THREE.Group();
  head.position.set(0, 0.68, 0);
  torso.add(head);

  const neck = new THREE.Mesh(new THREE.CylinderGeometry(0.055, 0.065, 0.12, 10), skinMat);
  neck.position.y = -0.06;
  head.add(neck);

  const skull = new THREE.Mesh(new THREE.SphereGeometry(0.135, 16, 16), faceMat);
  skull.rotation.y = -Math.PI / 2;
  skull.scale.set(0.94, 1.06, 0.9);
  skull.position.y = 0.06;
  skull.castShadow = true;
  head.add(skull);

  const hairCrown = new THREE.Mesh(
    new THREE.SphereGeometry(0.142, 14, 12, 0, Math.PI * 2, 0, Math.PI * 0.62),
    hairMat
  );
  hairCrown.position.set(0, 0.075, -0.015);
  head.add(hairCrown);

  const hairBack = new THREE.Mesh(new THREE.BoxGeometry(0.24, 0.34, 0.1), hairMat);
  hairBack.position.set(0, -0.06, -0.1);
  head.add(hairBack);

  // Left Arm (Warm Flashlight)
  const leftArm = new THREE.Group();
  leftArm.position.set(-0.23, 0.5, 0);
  torso.add(leftArm);

  const lUpper = new THREE.Mesh(new THREE.CylinderGeometry(0.05, 0.044, 0.26, 10), coatMat);
  lUpper.position.y = -0.12;
  leftArm.add(lUpper);

  const lFore = new THREE.Mesh(new THREE.CylinderGeometry(0.042, 0.036, 0.24, 10), coatMat);
  lFore.position.set(0, -0.24, 0.12);
  lFore.rotation.x = -Math.PI / 2.5;
  leftArm.add(lFore);

  const torch = new THREE.Mesh(new THREE.CylinderGeometry(0.025, 0.022, 0.16, 10), brassMat);
  torch.rotation.x = Math.PI / 2;
  torch.position.set(0, -0.25, 0.28);
  leftArm.add(torch);

  const flashlightMount = new THREE.Object3D();
  flashlightMount.position.set(0, -0.25, 0.38);
  leftArm.add(flashlightMount);

  // Right Arm (Antique Camera Obscura!)
  const rightArm = new THREE.Group();
  rightArm.position.set(0.23, 0.5, 0);
  torso.add(rightArm);

  const rUpper = new THREE.Mesh(new THREE.CylinderGeometry(0.05, 0.044, 0.26, 10), coatMat);
  rUpper.position.y = -0.12;
  rightArm.add(rUpper);

  const rFore = new THREE.Mesh(new THREE.CylinderGeometry(0.042, 0.036, 0.24, 10), coatMat);
  rFore.position.set(0, -0.2, 0.14);
  rFore.rotation.x = -Math.PI / 2.2;
  rightArm.add(rFore);

  const cameraProp = new THREE.Group();
  cameraProp.position.set(-0.04, -0.2, 0.3);
  const camBox = new THREE.Mesh(new THREE.BoxGeometry(0.16, 0.12, 0.11), coatMat);
  const camTrim = new THREE.Mesh(new THREE.BoxGeometry(0.17, 0.03, 0.12), brassMat);
  camTrim.position.y = 0.055;
  const camLens = new THREE.Mesh(new THREE.CylinderGeometry(0.042, 0.048, 0.08, 12), lensMat);
  camLens.rotation.x = Math.PI / 2;
  camLens.position.z = 0.075;
  cameraProp.add(camBox, camTrim, camLens);
  rightArm.add(cameraProp);

  const makeLeg = (xOff: number) => {
    const leg = new THREE.Group();
    leg.position.set(xOff, 0.84, 0);
    const thigh = new THREE.Mesh(new THREE.CylinderGeometry(0.072, 0.06, 0.42, 10), skinMat);
    thigh.position.y = -0.21;
    leg.add(thigh);
    const shin = new THREE.Mesh(new THREE.CylinderGeometry(0.058, 0.046, 0.38, 10), bootMat);
    shin.position.y = -0.6;
    leg.add(shin);
    const boot = new THREE.Mesh(new THREE.BoxGeometry(0.1, 0.1, 0.22), bootMat);
    boot.position.set(0, -0.78, 0.03);
    leg.add(boot);
    group.add(leg);
    return leg;
  };

  const leftLeg = makeLeg(-0.1);
  const rightLeg = makeLeg(0.1);

  return {
    group,
    torso,
    head,
    leftArm,
    rightArm,
    leftLeg,
    rightLeg,
    flashlightMount,
    cameraProp,
  };
}

// Reference Image 1: Cracked-Porcelain Rope-Bound Schoolgirl Ghost!
export function createRopeGhost(tex: ProceduralTextures): RopeGhost3D {
  const group = new THREE.Group();
  const body = new THREE.Group();
  group.add(body);

  const faceMat = new THREE.MeshStandardMaterial({
    map: tex.ropeGirlFaceMap,
    roughness: 0.48,
    metalness: 0.05,
    emissive: 0x262930,
    emissiveIntensity: 0.38,
  });
  const paleSkinMat = new THREE.MeshStandardMaterial({
    color: 0xa6adb4,
    roughness: 0.56,
    metalness: 0.04,
  });
  const uniformMat = new THREE.MeshStandardMaterial({
    map: tex.sailorUniformMap,
    roughness: 0.88,
    metalness: 0.04,
  });
  const ribbonMat = new THREE.MeshStandardMaterial({
    color: 0x8b1e24,
    roughness: 0.72,
    metalness: 0.05,
  });
  const ropeMat = new THREE.MeshStandardMaterial({
    map: tex.ropeMap,
    roughness: 0.94,
    metalness: 0.02,
  });
  const hairMat = new THREE.MeshStandardMaterial({
    color: 0x070709,
    roughness: 0.52,
    metalness: 0.12,
    side: THREE.DoubleSide,
  });

  // Pleated Skirt & Sailor Bodice
  const skirt = new THREE.Mesh(new THREE.CylinderGeometry(0.18, 0.34, 0.62, 16), uniformMat);
  skirt.position.y = 0.68;
  skirt.castShadow = true;
  body.add(skirt);

  const torso = new THREE.Mesh(new THREE.BoxGeometry(0.36, 0.46, 0.2), uniformMat);
  torso.position.y = 1.22;
  torso.castShadow = true;
  body.add(torso);

  // Sailor Collar + Crimson Neck Ribbon
  const collar = new THREE.Mesh(new THREE.BoxGeometry(0.4, 0.12, 0.24), uniformMat);
  collar.position.set(0, 1.42, -0.01);
  body.add(collar);

  const ribbon = new THREE.Mesh(new THREE.BoxGeometry(0.08, 0.22, 0.04), ribbonMat);
  ribbon.position.set(0, 1.26, 0.11);
  body.add(ribbon);

  // Bare pale legs below skirt
  [-0.09, 0.09].forEach((lx) => {
    const leg = new THREE.Mesh(new THREE.CylinderGeometry(0.052, 0.04, 0.46, 8), paleSkinMat);
    leg.position.set(lx, 0.26, 0);
    body.add(leg);
  });

  // Cracked Porcelain Head + Choppy Wet Bob Hair Strands
  const head = new THREE.Group();
  head.position.set(0, 1.62, 0.02);
  body.add(head);

  const neck = new THREE.Mesh(new THREE.CylinderGeometry(0.05, 0.06, 0.14, 10), paleSkinMat);
  neck.position.y = -0.09;
  head.add(neck);

  const skull = new THREE.Mesh(new THREE.SphereGeometry(0.142, 18, 18), faceMat);
  skull.rotation.y = -Math.PI / 2;
  skull.scale.set(0.92, 1.1, 0.9);
  skull.position.y = 0.05;
  head.add(skull);

  const hairCrown = new THREE.Mesh(
    new THREE.SphereGeometry(0.15, 14, 12, 0, Math.PI * 2, 0, Math.PI * 0.62),
    hairMat
  );
  hairCrown.position.set(0, 0.075, -0.015);
  head.add(hairCrown);

  // Choppy bangs & side hair strands framing her eerie eyes
  for (let i = 0; i < 9; i++) {
    const bang = new THREE.Mesh(new THREE.BoxGeometry(0.032, 0.26 + (i % 2) * 0.08, 0.02), hairMat);
    const ang = -Math.PI * 0.45 + (i / 8) * Math.PI * 0.9;
    bang.position.set(Math.sin(ang) * 0.135, 0.02, Math.cos(ang) * 0.135);
    bang.rotation.y = ang;
    head.add(bang);
  }

  // Outstretched Rope-Bound Arms + Dangling Rope Ends!
  const danglingRopes: THREE.Object3D[] = [];
  const makeBoundArm = (side: -1 | 1) => {
    const arm = new THREE.Group();
    arm.position.set(side * 0.22, 1.38, 0);

    const sleeve = new THREE.Mesh(new THREE.CylinderGeometry(0.055, 0.048, 0.56, 10), uniformMat);
    sleeve.rotation.z = side * Math.PI / 2.2;
    sleeve.position.set(side * 0.26, 0.02, 0.08);
    arm.add(sleeve);

    const hand = new THREE.Mesh(new THREE.SphereGeometry(0.048, 8, 8), paleSkinMat);
    hand.position.set(side * 0.56, 0.05, 0.12);
    arm.add(hand);

    // Coiled hemp ropes on upper arm & wrist
    [0.16, 0.48].forEach((offset, rIdx) => {
      const coil = new THREE.Mesh(new THREE.TorusGeometry(0.062, 0.018, 6, 12), ropeMat);
      coil.rotation.y = Math.PI / 2;
      coil.position.set(side * offset, 0.03, 0.09);
      arm.add(coil);

      // Vertical dangling rope tail
      const tail = new THREE.Mesh(new THREE.CylinderGeometry(0.014, 0.01, 0.34 + rIdx * 0.08, 6), ropeMat);
      tail.position.set(side * offset, -0.18, 0.09);
      arm.add(tail);
      danglingRopes.push(tail);
    });

    body.add(arm);
    return arm;
  };

  const leftArm = makeBoundArm(-1);
  const rightArm = makeBoundArm(1);

  const auraLight = new THREE.PointLight(0x94a3b8, 2.4, 7.5, 1.8);
  auraLight.position.set(0, 1.55, 0.6);
  body.add(auraLight);

  return { group, body, head, leftArm, rightArm, danglingRopes, auraLight };
}

// Reference Image 2: Burlap-Sack Masked Butcher in Blood-Stained Plaid Flannel!
export function createBurlapButcher(tex: ProceduralTextures): BurlapButcher3D {
  const group = new THREE.Group();

  const sackMat = new THREE.MeshStandardMaterial({
    map: tex.burlapMaskMap,
    roughness: 0.92,
    metalness: 0.02,
  });
  const plaidMat = new THREE.MeshStandardMaterial({
    map: tex.plaidBloodMap,
    roughness: 0.85,
    metalness: 0.03,
  });
  const apronMat = new THREE.MeshStandardMaterial({
    color: 0x181314,
    roughness: 0.52,
    metalness: 0.08,
  });
  const steelMat = new THREE.MeshStandardMaterial({
    color: 0x94a3b8,
    roughness: 0.25,
    metalness: 0.88,
  });
  const ropeMat = new THREE.MeshStandardMaterial({
    map: tex.ropeMap,
    roughness: 0.95,
  });

  // Heavy Torso & Bloodied Apron
  const chest = new THREE.Mesh(new THREE.BoxGeometry(0.54, 0.72, 0.32), plaidMat);
  chest.position.y = 1.32;
  chest.castShadow = true;
  group.add(chest);

  const apron = new THREE.Mesh(new THREE.BoxGeometry(0.46, 0.88, 0.34), apronMat);
  apron.position.set(0, 1.12, 0.01);
  group.add(apron);

  // Tall Burlap Sack Mask Head + Tied Rope Collar
  const head = new THREE.Group();
  head.position.set(0, 1.86, 0.02);
  group.add(head);

  const collar = new THREE.Mesh(new THREE.TorusGeometry(0.14, 0.035, 6, 12), ropeMat);
  collar.rotation.x = Math.PI / 2;
  collar.position.y = -0.15;
  head.add(collar);

  const sack = new THREE.Mesh(new THREE.CylinderGeometry(0.16, 0.18, 0.4, 14), sackMat);
  sack.rotation.y = Math.PI;
  sack.position.y = 0.04;
  sack.castShadow = true;
  head.add(sack);

  const makeArm = (side: -1 | 1, withCleaver: boolean) => {
    const arm = new THREE.Group();
    arm.position.set(side * 0.34, 1.58, 0);
    const sleeve = new THREE.Mesh(new THREE.CylinderGeometry(0.075, 0.062, 0.64, 10), plaidMat);
    sleeve.position.y = -0.3;
    sleeve.castShadow = true;
    arm.add(sleeve);

    if (withCleaver) {
      const blade = new THREE.Mesh(new THREE.BoxGeometry(0.02, 0.16, 0.38), steelMat);
      blade.position.set(0, -0.62, 0.22);
      arm.add(blade);
      const bloodEdge = new THREE.Mesh(
        new THREE.BoxGeometry(0.024, 0.05, 0.34),
        new THREE.MeshStandardMaterial({ color: 0x7f1d1d, roughness: 0.3 })
      );
      bloodEdge.position.set(0, -0.68, 0.22);
      arm.add(bloodEdge);
    }
    group.add(arm);
    return arm;
  };

  const leftArm = makeArm(-1, false);
  const rightArm = makeArm(1, true);

  const makeLeg = (xOff: number) => {
    const leg = new THREE.Group();
    leg.position.set(xOff, 0.94, 0);
    const pants = new THREE.Mesh(new THREE.CylinderGeometry(0.1, 0.08, 0.94, 10), apronMat);
    pants.position.y = -0.47;
    pants.castShadow = true;
    leg.add(pants);
    group.add(leg);
    return leg;
  };

  const leftLeg = makeLeg(-0.14);
  const rightLeg = makeLeg(0.14);

  return { group, head, leftArm, rightArm, leftLeg, rightLeg };
}

export function createPaperLantern(colorHex = 0xff7b3b): {
  group: THREE.Group;
  light: THREE.PointLight;
} {
  const group = new THREE.Group();
  const woodMat = new THREE.MeshStandardMaterial({ color: 0x1c1410, roughness: 0.9 });
  const paperMat = new THREE.MeshStandardMaterial({
    color: colorHex,
    emissive: colorHex,
    emissiveIntensity: 2.2,
    roughness: 0.8,
  });

  const base = new THREE.Mesh(new THREE.BoxGeometry(0.32, 0.06, 0.32), woodMat);
  base.position.y = 0.03;
  group.add(base);

  const shade = new THREE.Mesh(new THREE.CylinderGeometry(0.13, 0.13, 0.36, 8), paperMat);
  shade.position.y = 0.24;
  group.add(shade);

  const cap = new THREE.Mesh(new THREE.ConeGeometry(0.2, 0.12, 8), woodMat);
  cap.position.y = 0.46;
  group.add(cap);

  const light = new THREE.PointLight(colorHex, 6.5, 13, 1.7);
  light.position.y = 0.35;
  group.add(light);

  return { group, light };
}

export interface BrokenNeckGhost3D {
  group: THREE.Group;
  head: THREE.Group;
  leftArm: THREE.Group;
  rightArm: THREE.Group;
  auraLight: THREE.PointLight;
}

// Fatal Frame II Iconic Broken-Neck Woman (Head snapped sideways 85 degrees, bloodied burial kimono)
export function createBrokenNeckGhost(tex: ProceduralTextures): BrokenNeckGhost3D {
  const group = new THREE.Group();

  const kimonoMat = new THREE.MeshStandardMaterial({
    color: 0xc2c5cc,
    roughness: 0.88,
    metalness: 0.02,
    emissive: 0x1a0b0d,
    emissiveIntensity: 0.35,
  });
  const bloodCollarMat = new THREE.MeshStandardMaterial({
    color: 0x5c0a0e,
    roughness: 0.45,
    metalness: 0.06,
  });
  const faceMat = new THREE.MeshStandardMaterial({
    map: tex.ropeGirlFaceMap,
    roughness: 0.5,
    emissive: 0x221014,
    emissiveIntensity: 0.4,
  });
  const hairMat = new THREE.MeshStandardMaterial({
    color: 0x050507,
    roughness: 0.5,
    side: THREE.DoubleSide,
  });

  const robe = new THREE.Mesh(new THREE.CylinderGeometry(0.16, 0.34, 1.38, 14), kimonoMat);
  robe.position.y = 0.72;
  robe.castShadow = true;
  group.add(robe);

  const obi = new THREE.Mesh(new THREE.CylinderGeometry(0.19, 0.2, 0.22, 12), bloodCollarMat);
  obi.position.y = 0.96;
  group.add(obi);

  const neckStain = new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.14, 0.2, 10), bloodCollarMat);
  neckStain.position.y = 1.44;
  group.add(neckStain);

  const head = new THREE.Group();
  head.position.set(0.08, 1.54, 0.03);
  head.rotation.z = 1.38; // Unnatural snapped neck angle!
  group.add(head);

  const skull = new THREE.Mesh(new THREE.SphereGeometry(0.138, 16, 16), faceMat);
  skull.rotation.y = -Math.PI / 2;
  skull.scale.set(0.92, 1.12, 0.88);
  head.add(skull);

  for (let i = 0; i < 6; i++) {
    const strand = new THREE.Mesh(new THREE.BoxGeometry(0.04, 0.48, 0.02), hairMat);
    strand.position.set(-0.08 + i * 0.03, -0.18, (i % 2) * 0.05);
    head.add(strand);
  }

  const makeArm = (side: -1 | 1) => {
    const arm = new THREE.Group();
    arm.position.set(side * 0.22, 1.32, 0);
    const sleeve = new THREE.Mesh(new THREE.CylinderGeometry(0.055, 0.045, 0.58, 8), kimonoMat);
    sleeve.rotation.x = Math.PI / 2.2;
    sleeve.position.set(0, -0.05, 0.25);
    arm.add(sleeve);
    group.add(arm);
    return arm;
  };

  const leftArm = makeArm(-1);
  const rightArm = makeArm(1);

  const auraLight = new THREE.PointLight(0xef4444, 1.8, 6.5, 1.8);
  auraLight.position.set(0, 1.45, 0.55);
  group.add(auraLight);

  return { group, head, leftArm, rightArm, auraLight };
}

// Hanging Rope Shrine Doll suspended from ceiling rafters
export function createHangingShrineDoll(tex: ProceduralTextures): THREE.Group {
  const group = new THREE.Group();
  const ropeMat = new THREE.MeshStandardMaterial({ map: tex.ropeMap, roughness: 0.95 });
  const clothMat = new THREE.MeshStandardMaterial({ color: 0x9e9a90, roughness: 0.9 });
  const faceMat = new THREE.MeshStandardMaterial({ map: tex.ropeGirlFaceMap, roughness: 0.6 });

  const cord = new THREE.Mesh(new THREE.CylinderGeometry(0.015, 0.015, 1.25, 6), ropeMat);
  cord.position.y = -0.62;
  group.add(cord);

  const head = new THREE.Mesh(new THREE.SphereGeometry(0.11, 12, 12), faceMat);
  head.rotation.y = -Math.PI / 2;
  head.position.y = -1.25;
  group.add(head);

  const body = new THREE.Mesh(new THREE.ConeGeometry(0.14, 0.48, 8), clothMat);
  body.position.y = -1.52;
  group.add(body);

  return group;
}

