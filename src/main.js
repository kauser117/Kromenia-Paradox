import * as THREE from 'three';

const scene = new THREE.Scene();
scene.background = new THREE.Color(0x101420);
scene.fog = new THREE.FogExp2(0x101420, 0.011);

const camera = new THREE.PerspectiveCamera(
  56,
  window.innerWidth / window.innerHeight,
  0.1,
  240
);

const renderer = new THREE.WebGLRenderer({ antialias: true });
renderer.setSize(window.innerWidth, window.innerHeight);
renderer.shadowMap.enabled = true;
renderer.shadowMap.type = THREE.PCFSoftShadowMap;
renderer.toneMapping = THREE.ACESFilmicToneMapping;
renderer.toneMappingExposure = 1.08;

document.body.innerHTML = '';
document.body.style.margin = '0';
document.body.style.overflow = 'hidden';
document.body.appendChild(renderer.domElement);

// HUD
const hud = document.createElement('div');
hud.style.position = 'fixed';
hud.style.top = '16px';
hud.style.left = '16px';
hud.style.padding = '12px 16px';
hud.style.borderRadius = '12px';
hud.style.background = 'rgba(13, 17, 28, 0.86)';
hud.style.color = '#f5f7ff';
hud.style.fontFamily = 'sans-serif';
hud.style.fontSize = '13.5px';
hud.style.lineHeight = '1.55';
hud.style.border = '1px solid rgba(255, 133, 179, 0.35)';
hud.style.pointerEvents = 'none';
hud.style.zIndex = '10';
document.body.appendChild(hud);

// Center End / Victory Box
const endBox = document.createElement('div');
endBox.style.position = 'fixed';
endBox.style.inset = '0';
endBox.style.display = 'none';
endBox.style.flexDirection = 'column';
endBox.style.alignItems = 'center';
endBox.style.justifyContent = 'center';
endBox.style.background = 'rgba(10, 7, 18, 0.82)';
endBox.style.color = '#ffffff';
endBox.style.fontFamily = 'sans-serif';
endBox.style.zIndex = '30';
document.body.appendChild(endBox);

// Lights
const hemiLight = new THREE.HemisphereLight(0xa7c5ff, 0x261c18, 0.85);
scene.add(hemiLight);

const dirLight = new THREE.DirectionalLight(0xfff1dc, 1.65);
dirLight.position.set(18, 30, 16);
dirLight.castShadow = true;
dirLight.shadow.mapSize.width = 2048;
dirLight.shadow.mapSize.height = 2048;
dirLight.shadow.camera.near = 2;
dirLight.shadow.camera.far = 150;
const d = 60;
dirLight.shadow.camera.left = -d;
dirLight.shadow.camera.right = d;
dirLight.shadow.camera.top = d;
dirLight.shadow.camera.bottom = -d;
dirLight.shadow.bias = -0.0005;
scene.add(dirLight);

const rimLight = new THREE.DirectionalLight(0xff85b3, 0.45);
rimLight.position.set(-18, 12, -50);
scene.add(rimLight);

// ==========================================
// Ground & Atmosphere
// ==========================================
function createTileTexture(bgHex, lineHex, accentHex) {
  const canvas = document.createElement('canvas');
  canvas.width = 256;
  canvas.height = 256;
  const ctx = canvas.getContext('2d');

  ctx.fillStyle = bgHex;
  ctx.fillRect(0, 0, 256, 256);

  for (let i = 0; i < 450; i++) {
    const gx = (i * 73) % 256;
    const gy = (i * 137) % 256;
    ctx.fillStyle = i % 2 === 0 ? 'rgba(255,255,255,0.025)' : 'rgba(0,0,0,0.04)';
    ctx.fillRect(gx, gy, 2, 2);
  }

  ctx.strokeStyle = lineHex;
  ctx.lineWidth = 4;
  ctx.strokeRect(2, 2, 252, 252);

  ctx.strokeStyle = accentHex;
  ctx.lineWidth = 1.2;
  ctx.beginPath();
  ctx.moveTo(128, 0);
  ctx.lineTo(128, 256);
  ctx.moveTo(0, 128);
  ctx.lineTo(256, 128);
  ctx.stroke();

  ctx.fillStyle = accentHex;
  const corners = [
    [16, 16],
    [240, 16],
    [16, 240],
    [240, 240],
  ];
  for (const [cx, cy] of corners) {
    ctx.beginPath();
    ctx.arc(cx, cy, 3.5, 0, Math.PI * 2);
    ctx.fill();
  }

  const tex = new THREE.CanvasTexture(canvas);
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(44, 44);
  return tex;
}

const presentTileTex = createTileTexture('#1f2638', '#333f5e', '#6c8cff');
const paradoxTileTex = createTileTexture('#27193d', '#4c2f75', '#d8b4fe');

const groundMat = new THREE.MeshStandardMaterial({
  map: presentTileTex,
  roughness: 0.78,
  metalness: 0.14,
});
const ground = new THREE.Mesh(new THREE.PlaneGeometry(240, 240), groundMat);
ground.rotation.x = -Math.PI / 2;
ground.receiveShadow = true;
scene.add(ground);

// Floating Dust / Embers
const starGeo = new THREE.BufferGeometry();
const starCount = 420;
const starPositions = new Float32Array(starCount * 3);
for (let i = 0; i < starCount; i++) {
  starPositions[i * 3] = (Math.random() - 0.5) * 120;
  starPositions[i * 3 + 1] = 1.2 + Math.random() * 20;
  starPositions[i * 3 + 2] = -48 + (Math.random() - 0.5) * 120;
}
starGeo.setAttribute('position', new THREE.BufferAttribute(starPositions, 3));
const starMat = new THREE.PointsMaterial({
  color: 0xffd599,
  size: 0.2,
  transparent: true,
  opacity: 0.75,
});
const stars = new THREE.Points(starGeo, starMat);
scene.add(stars);

// ==========================================
// 1. Lead Character (Jacket + Pants + Boots)
// ==========================================
const player = new THREE.Group();

const skinMat = new THREE.MeshStandardMaterial({ color: 0xffd5c2, roughness: 0.52 });
const hairMat = new THREE.MeshStandardMaterial({ color: 0x2b1e34, roughness: 0.62 });
const jacketMat = new THREE.MeshStandardMaterial({ color: 0xff85b3, roughness: 0.42 });
const pantsMat = new THREE.MeshStandardMaterial({ color: 0x2a3147, roughness: 0.65 });
const bootMat = new THREE.MeshStandardMaterial({ color: 0xfff3a8, roughness: 0.42 });

const torso = new THREE.Mesh(new THREE.CapsuleGeometry(0.32, 0.55, 8, 16), jacketMat);
torso.position.y = 1.25;
torso.castShadow = true;
player.add(torso);

const head = new THREE.Mesh(new THREE.SphereGeometry(0.28, 20, 20), skinMat);
head.position.y = 1.92;
head.castShadow = true;
player.add(head);

const hairCap = new THREE.Mesh(
  new THREE.SphereGeometry(0.3, 20, 20, 0, Math.PI * 2, 0, Math.PI * 0.62),
  hairMat
);
hairCap.position.set(0, 1.96, -0.02);
player.add(hairCap);

const ponytail = new THREE.Mesh(new THREE.ConeGeometry(0.14, 0.55, 14), hairMat);
ponytail.position.set(0, 1.82, -0.32);
ponytail.rotation.x = -0.45;
player.add(ponytail);

const leftArm = new THREE.Mesh(new THREE.CapsuleGeometry(0.09, 0.45, 6, 12), jacketMat);
leftArm.position.set(-0.44, 1.25, 0);
leftArm.rotation.z = 0.15;
player.add(leftArm);

const rightArm = new THREE.Mesh(new THREE.CapsuleGeometry(0.09, 0.45, 6, 12), jacketMat);
rightArm.position.set(0.44, 1.25, 0);
rightArm.rotation.z = -0.15;
player.add(rightArm);

const leftLeg = new THREE.Group();
leftLeg.position.set(-0.16, 0.85, 0);
const leftLegMesh = new THREE.Mesh(new THREE.CapsuleGeometry(0.1, 0.5, 6, 12), pantsMat);
leftLegMesh.position.y = -0.3;
const leftBoot = new THREE.Mesh(new THREE.BoxGeometry(0.22, 0.14, 0.3), bootMat);
leftBoot.position.set(0, -0.62, 0.05);
leftLeg.add(leftLegMesh, leftBoot);
player.add(leftLeg);

const rightLeg = new THREE.Group();
rightLeg.position.set(0.16, 0.85, 0);
const rightLegMesh = new THREE.Mesh(new THREE.CapsuleGeometry(0.1, 0.5, 6, 12), pantsMat);
rightLegMesh.position.y = -0.3;
const rightBoot = new THREE.Mesh(new THREE.BoxGeometry(0.22, 0.14, 0.3), bootMat);
rightBoot.position.set(0, -0.62, 0.05);
rightLeg.add(rightLegMesh, rightBoot);
player.add(rightLeg);

// Fire Aura
const fireAuraMat = new THREE.MeshStandardMaterial({
  color: 0xff5a1f,
  emissive: 0xff3b00,
  emissiveIntensity: 1.9,
  transparent: true,
  opacity: 0.82,
});
const fireAura = new THREE.Mesh(new THREE.ConeGeometry(0.75, 1.85, 14), fireAuraMat);
fireAura.position.set(0, 1.05, 0);
fireAura.visible = false;
player.add(fireAura);

scene.add(player);

// ==========================================
// 2. Solid Walls & Stage Gaps
// ==========================================
const wallBoxes = [];
const wallMat = new THREE.MeshStandardMaterial({
  color: 0x353f5e,
  roughness: 0.72,
  metalness: 0.18,
});
const mazeWallMat = new THREE.MeshStandardMaterial({
  color: 0x435078,
  emissive: 0x12182e,
  roughness: 0.65,
  metalness: 0.2,
});

function addWall(x, z, w, d, h = 3.2, mat = wallMat) {
  const mesh = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), mat);
  mesh.position.set(x, h / 2, z);
  mesh.castShadow = true;
  mesh.receiveShadow = true;
  scene.add(mesh);

  wallBoxes.push({
    minX: x - w / 2,
    maxX: x + w / 2,
    minZ: z - d / 2,
    maxZ: z + d / 2,
  });
  return mesh;
}

// ==========================================
// 3. Level 1: Lava Parkour + `T` Pad + Gap
// ==========================================
const lavaMat = new THREE.MeshStandardMaterial({
  color: 0xff4d00,
  emissive: 0xd92600,
  emissiveIntensity: 1.25,
  roughness: 0.24,
  metalness: 0.15,
});
const lavaPit = new THREE.Mesh(new THREE.BoxGeometry(11.0, 0.22, 14.6), lavaMat);
lavaPit.position.set(0, 0.11, -10.8);
scene.add(lavaPit);

const pillarMat = new THREE.MeshStandardMaterial({ color: 0x465278, roughness: 0.7 });
for (const pz of [-4.2, -10.8, -17.4]) {
  for (const px of [-5.85, 5.85]) {
    const pillar = new THREE.Mesh(new THREE.CylinderGeometry(0.32, 0.4, 1.35, 8), pillarMat);
    pillar.position.set(px, 0.675, pz);
    pillar.castShadow = true;
    pillar.receiveShadow = true;
    scene.add(pillar);
  }
}

const stepStoneMat = new THREE.MeshStandardMaterial({
  color: 0x4e5b82,
  roughness: 0.56,
  metalness: 0.22,
});
const parkourStones = [
  { x: 0, z: -5.0, w: 2.9, d: 2.0, h: 0.45 },
  { x: -1.9, z: -7.75, w: 2.8, d: 2.0, h: 0.5 },
  { x: 1.9, z: -10.5, w: 2.8, d: 2.0, h: 0.5 },
  { x: -1.5, z: -13.25, w: 2.8, d: 2.0, h: 0.5 },
  { x: 0, z: -16.0, w: 3.1, d: 2.1, h: 0.45 },
];
for (const st of parkourStones) {
  const stoneMesh = new THREE.Mesh(new THREE.BoxGeometry(st.w, st.h, st.d), stepStoneMat);
  stoneMesh.position.set(st.x, st.h / 2, st.z);
  stoneMesh.castShadow = true;
  stoneMesh.receiveShadow = true;
  scene.add(stoneMesh);
}

const padPos = { x: 0, z: -19.5 };
const pad = new THREE.Mesh(
  new THREE.CylinderGeometry(1.85, 2.05, 0.22, 28),
  new THREE.MeshStandardMaterial({
    color: 0x9be7c4,
    emissive: 0x1c4d38,
    roughness: 0.3,
  })
);
pad.position.set(padPos.x, 0.11, padPos.z);
scene.add(pad);

// ==========================================
// 4. Level 2 & Level 3 (Wider Gap + Maze + End Boy)
// ==========================================
addWall(-8.5, -25, 11, 1);
addWall(8.5, -25, 11, 1);
addWall(-14.2, -31.5, 1, 14);
addWall(14.2, -31.5, 1, 14);
addWall(-8.5, -38.5, 11.4, 1);
addWall(8.5, -38.5, 11.4, 1);

const gate = new THREE.Mesh(
  new THREE.BoxGeometry(6, 3.6, 0.9),
  new THREE.MeshStandardMaterial({
    color: 0xffb86c,
    transparent: true,
    opacity: 0.9,
  })
);
gate.position.set(0, 1.8, -25);
scene.add(gate);

const crystal1Pos = { x: 0, z: -31.5 };
const crystal1 = new THREE.Mesh(
  new THREE.OctahedronGeometry(1.05, 0),
  new THREE.MeshStandardMaterial({
    color: 0xfff3a8,
    emissive: 0x886600,
    roughness: 0.2,
  })
);
crystal1.position.set(crystal1Pos.x, 1.5, crystal1Pos.z);
scene.add(crystal1);

const bridgeMat = new THREE.MeshStandardMaterial({
  color: 0xd8b4fe,
  emissive: 0x3b1d5e,
  transparent: true,
  opacity: 0.24,
});
const bridge = new THREE.Mesh(new THREE.BoxGeometry(6.8, 0.3, 10.5), bridgeMat);
bridge.position.set(0, 0.15, -44.5);
scene.add(bridge);

addWall(-14.2, -56.5, 1, 13);
addWall(14.2, -56.5, 1, 13);
addWall(-8.5, -63.0, 11.4, 1);
addWall(8.5, -63.0, 11.4, 1);

const crystal2Pos = { x: 0, z: -56.0 };
const crystal2 = new THREE.Mesh(
  new THREE.OctahedronGeometry(1.1, 0),
  new THREE.MeshStandardMaterial({
    color: 0x9be7c4,
    emissive: 0x1f6e4c,
    roughness: 0.2,
  })
);
crystal2.position.set(crystal2Pos.x, 1.5, crystal2Pos.z);
scene.add(crystal2);

// ==========================================
// Level 3 -> Maze Gap + Maze Zone (3 Star Gems Inside)
// ==========================================
addWall(-6.8, -65.5, 8.4, 1.0, 3.2, mazeWallMat);
addWall(6.8, -65.5, 8.4, 1.0, 3.2, mazeWallMat);
addWall(-11.0, -76.5, 1.0, 23.0, 3.2, mazeWallMat);
addWall(11.0, -76.5, 1.0, 23.0, 3.2, mazeWallMat);
addWall(-6.8, -87.5, 8.4, 1.0, 3.2, mazeWallMat);
addWall(6.8, -87.5, 8.4, 1.0, 3.2, mazeWallMat);

addWall(-5.5, -70.0, 6.5, 1.0, 3.0, mazeWallMat);
addWall(5.5, -70.0, 6.5, 1.0, 3.0, mazeWallMat);

addWall(-5.5, -74.5, 1.0, 8.0, 3.0, mazeWallMat);
addWall(0.0, -75.5, 5.5, 1.0, 3.0, mazeWallMat);
addWall(5.5, -74.5, 1.0, 8.0, 3.0, mazeWallMat);

addWall(-4.5, -80.5, 6.5, 1.0, 3.0, mazeWallMat);
addWall(4.5, -80.5, 6.5, 1.0, 3.0, mazeWallMat);

addWall(0.0, -84.0, 1.0, 5.5, 3.0, mazeWallMat);

const starGems = [
  { x: -8.2, z: -68.0, color: 0xff85b3, emissive: 0x66143a, collected: false },
  { x: 8.2, z: -77.5, color: 0x9be7c4, emissive: 0x1a5c3f, collected: false },
  { x: -8.0, z: -84.8, color: 0xffe066, emissive: 0x775500, collected: false },
];
const gemMeshes = starGems.map((g) => {
  const gemGroup = new THREE.Group();
  gemGroup.position.set(g.x, 1.4, g.z);

  const core = new THREE.Mesh(
    new THREE.OctahedronGeometry(0.75, 0),
    new THREE.MeshStandardMaterial({
      color: g.color,
      emissive: g.emissive,
      roughness: 0.2,
      metalness: 0.3,
    })
  );
  const halo = new THREE.Mesh(
    new THREE.ConeGeometry(0.95, 0.35, 6),
    new THREE.MeshStandardMaterial({
      color: g.color,
      emissive: g.emissive,
      wireframe: true,
    })
  );
  halo.position.y = 0.85;
  gemGroup.add(core, halo);
  scene.add(gemGroup);
  return gemGroup;
});

const endBoyPos = { x: 0, z: -93.0 };
const endBoy = new THREE.Group();
endBoy.position.set(endBoyPos.x, 0, endBoyPos.z);

const boyShirtMat = new THREE.MeshStandardMaterial({ color: 0x5c8aff, roughness: 0.45 });
const boyPantsMat = new THREE.MeshStandardMaterial({ color: 0x22293d, roughness: 0.6 });
const boyCrownMat = new THREE.MeshStandardMaterial({
  color: 0xffe066,
  emissive: 0x775500,
  metalness: 0.6,
  roughness: 0.25,
});

const boyTorso = new THREE.Mesh(new THREE.CapsuleGeometry(0.32, 0.56, 8, 16), boyShirtMat);
boyTorso.position.y = 1.25;
boyTorso.castShadow = true;
endBoy.add(boyTorso);

const boyHead = new THREE.Mesh(new THREE.SphereGeometry(0.28, 20, 20), skinMat);
boyHead.position.y = 1.92;
boyHead.castShadow = true;
endBoy.add(boyHead);

const boyHair = new THREE.Mesh(
  new THREE.SphereGeometry(0.3, 20, 20, 0, Math.PI * 2, 0, Math.PI * 0.58),
  hairMat
);
boyHair.position.set(0, 1.97, -0.02);
endBoy.add(boyHair);

const boyCrown = new THREE.Mesh(new THREE.CylinderGeometry(0.22, 0.18, 0.2, 8), boyCrownMat);
boyCrown.position.set(0, 2.28, 0);
endBoy.add(boyCrown);

const boyLeftLeg = new THREE.Mesh(new THREE.CapsuleGeometry(0.1, 0.5, 6, 12), boyPantsMat);
boyLeftLeg.position.set(-0.16, 0.55, 0);
const boyRightLeg = new THREE.Mesh(new THREE.CapsuleGeometry(0.1, 0.5, 6, 12), boyPantsMat);
boyRightLeg.position.set(0.16, 0.55, 0);
endBoy.add(boyLeftLeg, boyRightLeg);

scene.add(endBoy);

// ==========================================
// 5. 3 Rakshas (Step Out -> Chase -> Return -> Turn)
// ==========================================
function createRakshasWithSword({
  homeX,
  homeZ,
  stepOutX,
  stepOutZ,
  maxChaseDistFromHome,
  detectRadius,
  patrolSpeed,
  chaseSpeed,
  armorHex = 0xd91e36,
  armorEmissiveHex = 0x590913,
  eyeHex = 0xffe66d,
  eyeEmissiveHex = 0xffaa00,
}) {
  const group = new THREE.Group();
  group.position.set(homeX, 0, homeZ);

  const armorMat = new THREE.MeshStandardMaterial({
    color: armorHex,
    emissive: armorEmissiveHex,
    roughness: 0.35,
    metalness: 0.28,
  });
  const darkHornMat = new THREE.MeshStandardMaterial({
    color: 0x171b2b,
    emissive: 0x0b0e1a,
    roughness: 0.3,
  });
  const eyeGlowMat = new THREE.MeshStandardMaterial({
    color: eyeHex,
    emissive: eyeEmissiveHex,
    emissiveIntensity: 1.8,
  });
  const bladeMat = new THREE.MeshStandardMaterial({
    color: 0xf1f5ff,
    emissive: 0x4b5563,
    metalness: 0.75,
    roughness: 0.2,
  });
  const hiltMat = new THREE.MeshStandardMaterial({
    color: 0xffb86c,
    emissive: 0x552a00,
    roughness: 0.35,
  });

  const rTorso = new THREE.Mesh(new THREE.BoxGeometry(1.35, 1.55, 0.9), armorMat);
  rTorso.position.y = 1.45;
  rTorso.castShadow = true;
  group.add(rTorso);

  const leftShoulder = new THREE.Mesh(new THREE.BoxGeometry(0.55, 0.45, 0.95), armorMat);
  leftShoulder.position.set(-0.92, 2.05, 0);
  leftShoulder.rotation.z = 0.25;
  group.add(leftShoulder);

  const rightShoulder = new THREE.Mesh(new THREE.BoxGeometry(0.55, 0.45, 0.95), armorMat);
  rightShoulder.position.set(0.92, 2.05, 0);
  rightShoulder.rotation.z = -0.25;
  group.add(rightShoulder);

  const rHead = new THREE.Mesh(new THREE.BoxGeometry(0.92, 0.82, 0.92), armorMat);
  rHead.position.y = 2.62;
  rHead.castShadow = true;
  group.add(rHead);

  const leftHornBase = new THREE.Mesh(new THREE.ConeGeometry(0.2, 0.85, 12), darkHornMat);
  leftHornBase.position.set(-0.48, 3.22, -0.05);
  leftHornBase.rotation.set(-0.28, 0, 0.42);
  group.add(leftHornBase);

  const leftHornTip = new THREE.Mesh(new THREE.ConeGeometry(0.11, 0.55, 12), darkHornMat);
  leftHornTip.position.set(-0.72, 3.62, -0.22);
  leftHornTip.rotation.set(-0.55, 0, 0.68);
  group.add(leftHornTip);

  const rightHornBase = new THREE.Mesh(new THREE.ConeGeometry(0.2, 0.85, 12), darkHornMat);
  rightHornBase.position.set(0.48, 3.22, -0.05);
  rightHornBase.rotation.set(-0.28, 0, -0.42);
  group.add(rightHornBase);

  const rightHornTip = new THREE.Mesh(new THREE.ConeGeometry(0.11, 0.55, 12), darkHornMat);
  rightHornTip.position.set(0.72, 3.62, -0.22);
  rightHornTip.rotation.set(-0.55, 0, -0.68);
  group.add(rightHornTip);

  const leftEye = new THREE.Mesh(new THREE.BoxGeometry(0.22, 0.12, 0.08), eyeGlowMat);
  leftEye.position.set(-0.22, 2.66, 0.47);
  group.add(leftEye);

  const rightEye = new THREE.Mesh(new THREE.BoxGeometry(0.22, 0.12, 0.08), eyeGlowMat);
  rightEye.position.set(0.22, 2.66, 0.47);
  group.add(rightEye);

  const rLeftArm = new THREE.Group();
  rLeftArm.position.set(-0.95, 1.85, 0);
  const rLeftArmMesh = new THREE.Mesh(new THREE.BoxGeometry(0.38, 1.15, 0.42), armorMat);
  rLeftArmMesh.position.y = -0.45;
  rLeftArm.add(rLeftArmMesh);
  group.add(rLeftArm);

  const rRightArm = new THREE.Group();
  rRightArm.position.set(0.95, 1.85, 0);
  const rRightArmMesh = new THREE.Mesh(new THREE.BoxGeometry(0.38, 1.15, 0.42), armorMat);
  rRightArmMesh.position.y = -0.45;
  rRightArm.add(rRightArmMesh);

  const sword = new THREE.Group();
  sword.position.set(0, -0.95, 0.25);
  sword.rotation.x = Math.PI / 2.6;

  const guard = new THREE.Mesh(new THREE.BoxGeometry(0.55, 0.12, 0.16), hiltMat);
  sword.add(guard);

  const blade = new THREE.Mesh(new THREE.BoxGeometry(0.14, 1.65, 0.05), bladeMat);
  blade.position.y = 0.85;
  blade.castShadow = true;
  sword.add(blade);

  const tip = new THREE.Mesh(new THREE.ConeGeometry(0.09, 0.28, 4), bladeMat);
  tip.position.y = 1.8;
  tip.rotation.y = Math.PI / 4;
  sword.add(tip);

  rRightArm.add(sword);
  group.add(rRightArm);

  const rLeftLeg = new THREE.Group();
  rLeftLeg.position.set(-0.35, 0.72, 0);
  const rLeftLegMesh = new THREE.Mesh(new THREE.BoxGeometry(0.42, 0.72, 0.45), darkHornMat);
  rLeftLegMesh.position.y = -0.36;
  rLeftLeg.add(rLeftLegMesh);
  group.add(rLeftLeg);

  const rRightLeg = new THREE.Group();
  rRightLeg.position.set(0.35, 0.72, 0);
  const rRightLegMesh = new THREE.Mesh(new THREE.BoxGeometry(0.42, 0.72, 0.45), darkHornMat);
  rRightLegMesh.position.y = -0.36;
  rRightLeg.add(rRightLegMesh);
  group.add(rRightLeg);

  scene.add(group);

  return {
    group,
    eyeGlowMat,
    rLeftArm,
    rRightArm,
    rLeftLeg,
    rRightLeg,
    homeX,
    homeZ,
    stepOutX,
    stepOutZ,
    maxChaseDistFromHome,
    detectRadius,
    patrolSpeed,
    chaseSpeed,
    state: 'STEP_OUT',
    scanTimer: 0,
    scanStartYaw: 0,
  };
}

const rakshasList = [
  createRakshasWithSword({
    homeX: 0,
    homeZ: -31.5,
    stepOutX: 5.5,
    stepOutZ: -30.5,
    maxChaseDistFromHome: 11.5,
    detectRadius: 11.5,
    patrolSpeed: 4.8,
    chaseSpeed: 6.5,
    armorHex: 0xd91e36,
    armorEmissiveHex: 0x590913,
    eyeHex: 0xffe66d,
    eyeEmissiveHex: 0xffaa00,
  }),
  createRakshasWithSword({
    homeX: 0,
    homeZ: -44.5,
    stepOutX: 2.2,
    stepOutZ: -43.5,
    maxChaseDistFromHome: 6.0,
    detectRadius: 10.0,
    patrolSpeed: 5.0,
    chaseSpeed: 6.7,
    armorHex: 0x13295e,
    armorEmissiveHex: 0x081330,
    eyeHex: 0xffffff,
    eyeEmissiveHex: 0xeaf4ff,
  }),
  createRakshasWithSword({
    homeX: 0,
    homeZ: -56.5,
    stepOutX: -5.5,
    stepOutZ: -55.5,
    maxChaseDistFromHome: 11.5,
    detectRadius: 11.5,
    patrolSpeed: 5.2,
    chaseSpeed: 7.0,
    armorHex: 0xd91e36,
    armorEmissiveHex: 0x590913,
    eyeHex: 0xffe66d,
    eyeEmissiveHex: 0xffaa00,
  }),
];

function moveRakshasToward(rk, targetX, targetZ, moveSpeed, dt) {
  const prevX = rk.group.position.x;
  const prevZ = rk.group.position.z;
  const dx = targetX - rk.group.position.x;
  const dz = targetZ - rk.group.position.z;
  const dist = Math.hypot(dx, dz);

  if (dist > 0.04) {
    const step = Math.min(dist, moveSpeed * dt);
    rk.group.position.x += (dx / dist) * step;
    rk.group.position.z += (dz / dist) * step;
  }

  const vx = rk.group.position.x - prevX;
  const vz = rk.group.position.z - prevZ;
  if (Math.hypot(vx, vz) > 0.0001) {
    rk.group.rotation.y = Math.atan2(vx, vz);
  }
  return dist;
}

// ==========================================
// 6. Game State & Stage Respawn Points
// ==========================================
const START_POS = { x: 0, y: 0, z: 0 };
const MAX_HEALTH = 3;

let checkpointPos = { ...START_POS };
let checkpointLabel = 'Start (Level 1)';
let reachedLevel2Outside = false;
let reachedMazeOutside = false;
let reachedBoyOutside = false;

let health = MAX_HEALTH;
let invulnTimer = 0;
let fireTimer = 0;
let isGameOver = false;
let gameWon = false;

let velY = 0;
const GRAVITY = -25;
const JUMP_SPEED = 9.8;

let isParadoxTime = false;
let gateUnlocked = false;
let crystal1Collected = false;
let crystal2Collected = false;
let alertMessage = '';
let alertTimer = 0;

function setCheckpoint(x, y, z, label) {
  checkpointPos = { x, y, z };
  checkpointLabel = label;
}

function showEndBox({ title, subtitle, accentColor, showCrown = false }) {
  endBox.innerHTML = `
    <div style="
      width:min(450px, 88vw);
      padding:32px 26px;
      border-radius:20px;
      text-align:center;
      background:rgba(24, 18, 36, 0.94);
      border:2px solid ${accentColor};
      box-shadow:0 0 36px rgba(255, 182, 213, 0.25);
    ">
      ${showCrown ? `<div style="font-size:56px;margin-bottom:8px;">👑</div>` : ''}
      <div style="font-size:38px;font-weight:800;letter-spacing:2px;color:${accentColor};margin-bottom:10px;">
        ${title}
      </div>
      <div style="font-size:15px;color:#f3e8ff;line-height:1.5;margin-bottom:22px;">
        ${subtitle}
      </div>
      <button id="restartBtn" style="padding:12px 28px;font-size:15px;font-weight:700;border:none;border-radius:10px;background:#ff85b3;color:#17101d;cursor:pointer;">
        Play Again (R)
      </button>
    </div>
  `;
  endBox.style.display = 'flex';
  const btn = document.getElementById('restartBtn');
  if (btn) btn.addEventListener('click', restartGame);
}

function getGroundHeightAt(x, z) {
  for (const st of parkourStones) {
    if (
      Math.abs(x - st.x) <= st.w / 2 + 0.2 &&
      Math.abs(z - st.z) <= st.d / 2 + 0.2
    ) {
      return st.h;
    }
  }
  return 0;
}

function resetRakshasCycle() {
  for (const rk of rakshasList) {
    rk.group.position.set(rk.homeX, 0, rk.homeZ);
    rk.state = 'STEP_OUT';
    rk.scanTimer = 0;
  }
}

function restartGame() {
  health = MAX_HEALTH;
  invulnTimer = 0;
  fireTimer = 0;
  fireAura.visible = false;
  isGameOver = false;
  gameWon = false;
  endBox.style.display = 'none';

  checkpointPos = { ...START_POS };
  checkpointLabel = 'Start (Level 1)';
  reachedLevel2Outside = false;
  reachedMazeOutside = false;
  reachedBoyOutside = false;

  velY = 0;
  isParadoxTime = false;
  gateUnlocked = false;
  crystal1Collected = false;
  crystal2Collected = false;
  alertMessage = '';
  alertTimer = 0;

  starGems.forEach((g, idx) => {
    g.collected = false;
    gemMeshes[idx].visible = true;
  });

  player.position.set(START_POS.x, START_POS.y, START_POS.z);
  player.rotation.set(0, 0, 0);
  player.visible = true;
  gate.position.y = 1.8;
  crystal1.visible = true;
  crystal2.visible = true;

  resetRakshasCycle();

  scene.background.setHex(0x101420);
  scene.fog.color.setHex(0x101420);
  groundMat.map = presentTileTex;
  groundMat.needsUpdate = true;
  dirLight.color.setHex(0xfff1dc);
  bridgeMat.opacity = 0.24;
}

function clampWithinPath(x, z) {
  let maxHalfWidth = 5.4;
  if (z < -22.0 && z > -39.0) maxHalfWidth = 13.4;
  else if (z <= -39.0 && z > -50.0) maxHalfWidth = 3.35;
  else if (z <= -50.0 && z > -65.0) maxHalfWidth = 13.4;
  else if (z <= -65.0 && z > -88.0) maxHalfWidth = 10.3;
  else if (z <= -88.0) maxHalfWidth = 4.6;

  const clampedX = Math.max(-maxHalfWidth, Math.min(maxHalfWidth, x));
  const clampedZ = Math.max(-96.0, Math.min(14.0, z));
  return { x: clampedX, z: clampedZ };
}

function canMoveTo(nx, nz) {
  const r = 0.45;

  for (const b of wallBoxes) {
    if (nx + r > b.minX && nx - r < b.maxX && nz + r > b.minZ && nz - r < b.maxZ) {
      return false;
    }
  }

  if (!gateUnlocked) {
    if (nx + r > -3.0 && nx - r < 3.0 && nz + r > -25.45 && nz - r < -24.55) {
      return false;
    }
  }

  if (nz < -39.5 && nz > -49.5) {
    if (!isParadoxTime || Math.abs(nx) > 3.25) {
      return false;
    }
  }

  return true;
}

function loseHeartAndRespawn(reasonMsg, setFire = false) {
  if (invulnTimer > 0 || isGameOver || gameWon) return;

  health -= 1;
  invulnTimer = 1.25;
  velY = 0;
  if (setFire) {
    fireTimer = 1.4;
  }

  for (const rk of rakshasList) {
    rk.state = 'RETURN';
  }

  if (health <= 0) {
    health = 0;
    isGameOver = true;
    showEndBox({
      title: 'GAME OVER',
      subtitle: 'All 3 health hearts were lost!',
      accentColor: '#ff3b5c',
    });
    return;
  }

  player.position.set(checkpointPos.x, checkpointPos.y, checkpointPos.z);
  player.rotation.set(0, 0, 0);
  alertMessage = `${reasonMsg} — Respawned at ${checkpointLabel} (${health}/3 ❤️)`;
  alertTimer = 2.8;
}

function toggleTimeMode() {
  if (isGameOver || gameWon) return;
  isParadoxTime = !isParadoxTime;

  const distToPad = Math.hypot(player.position.x - padPos.x, player.position.z - padPos.z);
  if (distToPad < 3.0 && isParadoxTime) {
    gateUnlocked = true;
    setCheckpoint(0, 0, -23.8, 'Outside Level 2');
  }

  if (isParadoxTime) {
    scene.background.setHex(0x211436);
    scene.fog.color.setHex(0x211436);
    groundMat.map = paradoxTileTex;
    groundMat.needsUpdate = true;
    dirLight.color.setHex(0xd8b4fe);
    bridgeMat.opacity = 0.95;
  } else {
    scene.background.setHex(0x101420);
    scene.fog.color.setHex(0x101420);
    groundMat.map = presentTileTex;
    groundMat.needsUpdate = true;
    dirLight.color.setHex(0xfff1dc);
    bridgeMat.opacity = 0.24;
  }
}

// ==========================================
// 7. Camera & Input
// ==========================================
let camYaw = 0;
let camPitch = 0.55;
let camDist = 11.0;
let isDragging = false;
let prevMouseX = 0;
let prevMouseY = 0;

window.addEventListener('mousedown', (e) => {
  if (e.target && e.target.id === 'restartBtn') return;
  isDragging = true;
  prevMouseX = e.clientX;
  prevMouseY = e.clientY;
});
window.addEventListener('mouseup', () => {
  isDragging = false;
});
window.addEventListener('mousemove', (e) => {
  if (!isDragging) return;
  const dx = e.clientX - prevMouseX;
  const dy = e.clientY - prevMouseY;
  prevMouseX = e.clientX;
  prevMouseY = e.clientY;

  camYaw -= dx * 0.007;
  camPitch = Math.max(0.15, Math.min(1.42, camPitch + dy * 0.007));
});
window.addEventListener('wheel', (e) => {
  camDist = Math.max(5, Math.min(24, camDist + e.deltaY * 0.01));
});

const keys = {};
window.addEventListener('keydown', (e) => {
  const k = e.key.toLowerCase();
  if (k === 'r' && (isGameOver || gameWon)) {
    restartGame();
    return;
  }
  if (k === ' ' && !keys[' '] && !isGameOver && !gameWon) {
    const floorY = getGroundHeightAt(player.position.x, player.position.z);
    if (player.position.y <= floorY + 0.05) {
      velY = JUMP_SPEED;
    }
  }
  if (k === 't' && !keys['t']) {
    toggleTimeMode();
  }
  keys[k] = true;
});
window.addEventListener('keyup', (e) => {
  keys[e.key.toLowerCase()] = false;
});

window.addEventListener('resize', () => {
  camera.aspect = window.innerWidth / window.innerHeight;
  camera.updateProjectionMatrix();
  renderer.setSize(window.innerWidth, window.innerHeight);
});

// ==========================================
// 8. Main Loop
// ==========================================
let lastTime = performance.now();

function animate(now) {
  requestAnimationFrame(animate);
  const dt = Math.min((now - lastTime) / 1000, 0.05);
  lastTime = now;
  const elapsed = now / 1000;

  lavaMat.emissiveIntensity = 1.15 + Math.sin(elapsed * 3.5) * 0.25;

  if (invulnTimer > 0) invulnTimer -= dt;
  if (fireTimer > 0) {
    fireTimer -= dt;
    fireAura.visible = true;
    fireAura.rotation.y += 12 * dt;
    fireAura.scale.setScalar(0.95 + Math.sin(elapsed * 25) * 0.15);
  } else {
    fireAura.visible = false;
  }

  if (alertTimer > 0) {
    alertTimer -= dt;
    if (alertTimer <= 0) alertMessage = '';
  }

  player.visible = invulnTimer <= 0 || Math.floor(invulnTimer * 16) % 2 === 0;

  if (!isGameOver && !gameWon) {
    const speed = keys['shift'] ? 10.2 : 6.0;
    let forwardInput = 0;
    let rightInput = 0;

    if (keys['w'] || keys['arrowup']) forwardInput += 1;
    if (keys['s'] || keys['arrowdown']) forwardInput -= 1;
    if (keys['d'] || keys['arrowright']) rightInput += 1;
    if (keys['a'] || keys['arrowleft']) rightInput -= 1;

    const isMoving = forwardInput !== 0 || rightInput !== 0;

    if (isMoving) {
      const forwardX = -Math.sin(camYaw);
      const forwardZ = -Math.cos(camYaw);
      const rightX = Math.cos(camYaw);
      const rightZ = -Math.sin(camYaw);

      let moveX = forwardX * forwardInput + rightX * rightInput;
      let moveZ = forwardZ * forwardInput + rightZ * rightInput;
      const len = Math.hypot(moveX, moveZ) || 1;
      moveX /= len;
      moveZ /= len;

      let nextX = player.position.x + moveX * speed * dt;
      let nextZ = player.position.z + moveZ * speed * dt;

      const bounded = clampWithinPath(nextX, nextZ);
      nextX = bounded.x;
      nextZ = bounded.z;

      if (canMoveTo(nextX, player.position.z)) player.position.x = nextX;
      if (canMoveTo(player.position.x, nextZ)) player.position.z = nextZ;

      player.rotation.y = Math.atan2(moveX, moveZ);

      const swing = Math.sin(elapsed * (keys['shift'] ? 16 : 10)) * 0.55;
      leftLeg.rotation.x = swing;
      rightLeg.rotation.x = -swing;
      leftArm.rotation.x = -swing * 0.6;
      rightArm.rotation.x = swing * 0.6;
      torso.position.y = 1.25 + Math.abs(Math.sin(elapsed * 10)) * 0.05;
    } else {
      leftLeg.rotation.x *= 0.85;
      rightLeg.rotation.x *= 0.85;
      leftArm.rotation.x *= 0.85;
      rightArm.rotation.x *= 0.85;
    }

    const floorY = getGroundHeightAt(player.position.x, player.position.z);
    velY += GRAVITY * dt;
    player.position.y += velY * dt;
    if (player.position.y <= floorY) {
      player.position.y = floorY;
      velY = 0;
    }

    if (!reachedLevel2Outside && player.position.z < -22.5) {
      reachedLevel2Outside = true;
      setCheckpoint(0, 0, -23.8, 'Outside Level 2');
    }

    if (!reachedMazeOutside && player.position.z < -62.5 && crystal1Collected && crystal2Collected) {
      reachedMazeOutside = true;
      setCheckpoint(0, 0, -63.8, 'Outside Maze');
    }

    const gemsCollectedNow = starGems.filter((g) => g.collected).length;
    if (!reachedBoyOutside && gemsCollectedNow === 3 && player.position.z < -85.0) {
      reachedBoyOutside = true;
      setCheckpoint(0, 0, -88.5, 'Maze Exit');
    }

    if (
      player.position.z < -3.7 &&
      player.position.z > -18.0 &&
      Math.abs(player.position.x) < 5.3 &&
      floorY === 0 &&
      player.position.y <= 0.14
    ) {
      loseHeartAndRespawn('🔥 Fire! You fell into the lava!', true);
    }

    // Rakshas AI State Machine:
    // Only chases/catches inside its zone past the gate (z < -25.0), never ambushes outside before T/gate
    for (const rk of rakshasList) {
      const distPlayerToHome = Math.hypot(
        player.position.x - rk.homeX,
        player.position.z - rk.homeZ
      );

      const playerInZone =
        player.position.z < -25.0 &&
        invulnTimer <= 0 &&
        distPlayerToHome <= rk.detectRadius;

      if (playerInZone && rk.state !== 'RETURN') {
        rk.state = 'CHASE';
      } else if (!playerInZone && rk.state === 'CHASE') {
        rk.state = 'RETURN';
      }

      if (rk.state === 'STEP_OUT') {
        rk.eyeGlowMat.emissiveIntensity = 1.6;
        const dStep = moveRakshasToward(rk, rk.stepOutX, rk.stepOutZ, rk.patrolSpeed, dt);
        if (dStep <= 0.15) {
          rk.state = 'RETURN';
        }
      } else if (rk.state === 'CHASE') {
        rk.eyeGlowMat.emissiveIntensity = 2.7;
        const distRkToHome = Math.hypot(
          rk.group.position.x - rk.homeX,
          rk.group.position.z - rk.homeZ
        );
        if (distRkToHome >= rk.maxChaseDistFromHome || !playerInZone) {
          rk.state = 'RETURN';
        } else {
          moveRakshasToward(rk, player.position.x, player.position.z, rk.chaseSpeed, dt);
        }
      } else if (rk.state === 'RETURN') {
        rk.eyeGlowMat.emissiveIntensity = 1.5;
        const dHome = moveRakshasToward(rk, rk.homeX, rk.homeZ, rk.patrolSpeed, dt);
        if (dHome <= 0.15) {
          rk.state = 'SCAN';
          rk.scanTimer = 0.85;
          rk.scanStartYaw = rk.group.rotation.y;
        }
      } else if (rk.state === 'SCAN') {
        rk.eyeGlowMat.emissiveIntensity = 1.8;
        rk.scanTimer -= dt;
        const progress = 1 - Math.max(0, rk.scanTimer / 0.85);
        rk.group.rotation.y = rk.scanStartYaw + progress * Math.PI * 2;
        if (rk.scanTimer <= 0) {
          rk.state = 'STEP_OUT';
        }
      }

      const animRate = rk.state === 'CHASE' ? 14.0 : 9.0;
      const slash = Math.sin(elapsed * animRate);
      rk.rRightArm.rotation.x = -0.75 + slash * 0.85;
      rk.rLeftArm.rotation.x = slash * 0.65;
      rk.rLeftLeg.rotation.x = slash * 0.65;
      rk.rRightLeg.rotation.x = -slash * 0.65;

      const distToPlayer = Math.hypot(
        player.position.x - rk.group.position.x,
        player.position.z - rk.group.position.z
      );
      if (player.position.z < -25.0 && distToPlayer < 2.25 && invulnTimer <= 0) {
        loseHeartAndRespawn('⚔️ Caught by Rakshas!', false);
      }
    }

    if (gateUnlocked && gate.position.y > -2.5) {
      gate.position.y -= 3.5 * dt;
    }

    if (!crystal1Collected) {
      crystal1.rotation.y += 1.6 * dt;
      crystal1.position.y = 1.5 + Math.sin(elapsed * 3) * 0.2;
      if (Math.hypot(player.position.x - crystal1Pos.x, player.position.z - crystal1Pos.z) < 1.65) {
        crystal1Collected = true;
        crystal1.visible = false;
        setCheckpoint(0, 0, -38.8, 'Outside Bridge / Level 3');
      }
    }

    if (!crystal2Collected) {
      crystal2.rotation.y += 1.8 * dt;
      crystal2.position.y = 1.5 + Math.cos(elapsed * 3) * 0.2;
      if (Math.hypot(player.position.x - crystal2Pos.x, player.position.z - crystal2Pos.z) < 1.65) {
        crystal2Collected = true;
        crystal2.visible = false;
        setCheckpoint(0, 0, -63.8, 'Outside Maze');
      }
    }

    starGems.forEach((g, idx) => {
      gemMeshes[idx].rotation.y += 2.1 * dt;
      gemMeshes[idx].position.y = 1.4 + Math.sin(elapsed * 3.2 + idx) * 0.18;
      if (
        !g.collected &&
        Math.hypot(player.position.x - g.x, player.position.z - g.z) < 1.7
      ) {
        g.collected = true;
        gemMeshes[idx].visible = false;
      }
    });

    boyCrown.rotation.y += 2.0 * dt;
    endBoy.rotation.y = Math.atan2(
      player.position.x - endBoy.position.x,
      player.position.z - endBoy.position.z
    );

    const allGemsCollected = starGems.every((g) => g.collected);
    const distToBoy = Math.hypot(
      player.position.x - endBoyPos.x,
      player.position.z - endBoyPos.z
    );

    if (allGemsCollected && crystal1Collected && crystal2Collected && distToBoy < 2.2) {
      gameWon = true;
      showEndBox({
        title: 'WO WON THE CROWN',
        subtitle: `You found all 3 Star Gems inside the Maze, grabbed both Shards, and met the boy at the end (${health}/3 Health left)!`,
        accentColor: '#ffe066',
        showCrown: true,
      });
    }
  }

  stars.rotation.y += 0.02 * dt;

  const offsetX = Math.sin(camYaw) * Math.cos(camPitch) * camDist;
  const offsetY = Math.sin(camPitch) * camDist;
  const offsetZ = Math.cos(camYaw) * Math.cos(camPitch) * camDist;

  camera.position.set(
    player.position.x + offsetX,
    player.position.y + 1.2 + offsetY,
    player.position.z + offsetZ
  );
  camera.lookAt(player.position.x, player.position.y + 1.3, player.position.z);

  const hearts = '❤️'.repeat(health) + '🖤'.repeat(MAX_HEALTH - health);
  const shardsCount = (crystal1Collected ? 1 : 0) + (crystal2Collected ? 1 : 0);
  const gemsCollectedCount = starGems.filter((g) => g.collected).length;
  const distToPad = Math.hypot(player.position.x - padPos.x, player.position.z - padPos.z);

  let statusText = '';
  if (alertMessage) {
    statusText = `<span style="color:#ff85a1"><b>${alertMessage}</b></span>`;
  } else if (crystal1Collected && crystal2Collected && gemsCollectedCount === 3) {
    statusText = '👑 All 3 Maze Gems found! Exit the maze & meet the <b>Boy with the Crown</b>!';
  } else if (crystal1Collected && crystal2Collected) {
    statusText = `🧭 Enter the <b>Maze</b> & find all <b>3 Star Gems (${gemsCollectedCount}/3)</b>, then meet the boy at the end!`;
  } else if (crystal1Collected) {
    statusText = '🔵 Fast Dark Blue Rakshas ahead! Sprint (<b>Shift</b>) across the bridge & grab Shard 2.';
  } else if (gateUnlocked) {
    statusText = '🔓 Gate unlocked! Rakshas will chase fast—dodge & grab <b>Shard 1</b>!';
  } else if (distToPad < 3.0) {
    statusText = '⚡ Press <b>T</b> on the green pad to shift the floor & open the gate!';
  } else {
    statusText = '🦘 Jump (<b>Space</b>) across the <b>Lava Pool</b> gaps to reach the <b>T</b> pad!';
  }

  hud.innerHTML = `
    <strong>PARADOX</strong> — Health: <b>${hearts} (${health}/3)</b> | Respawn: <b>${checkpointLabel}</b> | Shards: <b>${shardsCount}/2</b> | Maze Gems: <b>${gemsCollectedCount}/3</b><br>
    Move: <b>WASD</b> | Jump: <b>Space</b> | Run: <b>Shift</b> | Time Shift: <b>T</b> | Camera: <b>Mouse Drag + Scroll</b><br>
    ${statusText}
  `;

  renderer.render(scene, camera);
}

requestAnimationFrame(animate);