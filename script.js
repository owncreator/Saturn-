const CONFIG = {
  nearDistance: 20,
  farDistance: 40,
  asteroidOpacityNear: 1.0,
  asteroidOpacityFar: 0.0,
  solidRingOpacityNear: 0.0,
  solidRingOpacityFar: 1.0,
  saturnRotationSpeed: 0.0001,
  baseRingRotationSpeed: 0.0003,
  ringThickness: 0.1,
  particleScaleRange: {
    min: 0.01,
    max: 0.08
  },
  ringsTiltX: Math.PI / 1,
  ringsTiltY: 0,
  ringsTiltZ: 0,
  ringShimmer: 0.02,
  colorVariation: 0.15
};

const container = document.getElementById('container');
const scene = new THREE.Scene();
scene.background = new THREE.Color(0x000000);

const camera = new THREE.PerspectiveCamera(
  75,
  window.innerWidth / window.innerHeight,
  0.1,
  1000
);
camera.position.set(0, 15, 30);

const renderer = new THREE.WebGLRenderer({ antialias: true });
renderer.setSize(window.innerWidth, window.innerHeight);
renderer.setPixelRatio(window.devicePixelRatio);
container.appendChild(renderer.domElement);

const controls = new THREE.TrackballControls(camera, renderer.domElement);
controls.minDistance = 6;
controls.maxDistance = 100;
controls.rotateSpeed = 1.5;
controls.zoomSpeed = 1.2;
controls.panSpeed = 0.8;
controls.noZoom = false;
controls.noPan = false;
controls.staticMoving = false;
controls.dynamicDampingFactor = 0.2;

const sunLight = new THREE.DirectionalLight(0xffffff, 2);
sunLight.position.set(100, 50, 100);

const atmosphereLight = new THREE.PointLight(0xffbb55, 0.3);
atmosphereLight.position.set(0, 0, 0);

const sunSphere = new THREE.Mesh(
  new THREE.SphereGeometry(10, 32, 32),
  new THREE.MeshBasicMaterial({
    color: 0xffdd88,
    transparent: true,
    opacity: 0.8
  })
);
sunSphere.position.copy(sunLight.position);

const sunGlowSphere = new THREE.Mesh(
  new THREE.SphereGeometry(15, 32, 32),
  new THREE.MeshBasicMaterial({
    color: 0xffdd88,
    transparent: true,
    opacity: 0.1,
    side: THREE.BackSide,
    blending: THREE.AdditiveBlending
  })
);
sunSphere.add(sunGlowSphere);

scene.add(sunLight);
scene.add(new THREE.AmbientLight(0x404040, 0.5));
scene.add(atmosphereLight);
scene.add(sunSphere);

const textureLoader = new THREE.TextureLoader();
const saturnTextureUrl = 'https://i.imgur.com/t8KAbm3.jpg';
const saturnMap = textureLoader.load(saturnTextureUrl);

const saturn = new THREE.Mesh(
  new THREE.SphereGeometry(5, 64, 64),
  new THREE.MeshStandardMaterial({
    map: saturnMap,
    roughness: 0.8
  })
);

function createAtmosphereLayer(radius, opacity) {
  return new THREE.Mesh(
    new THREE.SphereGeometry(radius, 64, 64),
    new THREE.MeshBasicMaterial({
      color: 0xffedcc,
      transparent: true,
      opacity: opacity,
      side: THREE.BackSide,
      blending: THREE.AdditiveBlending,
      depthWrite: false
    })
  );
}

const atmosphereLayers = [
  { radius: 5.05, opacity: 0.03 },
  { radius: 5.1, opacity: 0.025 },
  { radius: 5.15, opacity: 0.02 },
  { radius: 5.2, opacity: 0.015 },
  { radius: 5.25, opacity: 0.01 },
  { radius: 5.3, opacity: 0.008 }
].map(layer => createAtmosphereLayer(layer.radius, layer.opacity));

atmosphereLayers.forEach(layer => {
  saturn.add(layer);
  layer.renderOrder = 0;
});

scene.add(saturn);

const ringsGroup = new THREE.Group();
ringsGroup.rotation.x = CONFIG.ringsTiltX;
ringsGroup.rotation.y = CONFIG.ringsTiltY;
ringsGroup.rotation.z = CONFIG.ringsTiltZ;

const rings = [
  { inner: 6.7, outer: 7.45, count: 300, density: 0.15 },
  { inner: 7.45, outer: 9.2, count: 2000, density: 0.3 },
  { inner: 9.2, outer: 11.75, count: 12000, density: 0.95 },
  { inner: 11.75, outer: 12.2, count: 100, density: 0.05 },
  { inner: 12.2, outer: 13.67, count: 6000, density: 0.7 },
  { inner: 13.67, outer: 14.02, count: 200, density: 0.2 },
];

const asteroidGeo = new THREE.DodecahedronGeometry(1, 0);
const asteroidMeshes = [];
const solidRingMeshes = [];

rings.forEach(ring => {
  const asteroidMaterial = new THREE.MeshStandardMaterial({
    color: 0xcccccc,
    roughness: 0.9,
    transparent: true,
    opacity: 1.0,
    depthWrite: true,
    emissive: 0x444444,
    emissiveIntensity: 0.3
  });

  const asteroidMesh = new THREE.InstancedMesh(
    asteroidGeo,
    asteroidMaterial,
    ring.count
  );
  asteroidMesh.castShadow = false;
  asteroidMesh.receiveShadow = false;
  asteroidMesh.renderOrder = 1;

  const dummy = new THREE.Object3D();
  const color = new THREE.Color();

  for (let i = 0; i < ring.count; i++) {
    const angle = Math.random() * Math.PI * 2;
    const radius = ring.inner + Math.random() * (ring.outer - ring.inner);
    const heightVariation = (1 - ring.density) * CONFIG.ringThickness;
    const verticalPosition = (Math.random() - 0.5) * heightVariation;

    dummy.position.set(
      Math.cos(angle) * radius,
      verticalPosition,
      Math.sin(angle) * radius
    );

    const alignmentFactor = ring.density * 0.8;
    dummy.rotation.set(
      Math.random() * Math.PI * (1 - alignmentFactor),
      Math.random() * Math.PI * 2,
      Math.random() * Math.PI * (1 - alignmentFactor)
    );

    const minScale = CONFIG.particleScaleRange.min;
    const maxScale = CONFIG.particleScaleRange.max;
    const scale = minScale + (Math.random() * (maxScale - minScale) * ring.density);
    dummy.scale.setScalar(scale);

    dummy.updateMatrix();
    asteroidMesh.setMatrixAt(i, dummy.matrix);

    const baseGray = 0.7 + (Math.random() * 0.3);
    const redness = Math.random() * 0.1;
    const blueness = Math.random() * 0.15;
    color.setRGB(
      baseGray + redness,
      baseGray,
      baseGray + blueness
    );
    asteroidMesh.setColorAt(i, color);
  }

  asteroidMesh.instanceMatrix.needsUpdate = true;
  asteroidMesh.instanceColor.needsUpdate = true;
  asteroidMeshes.push(asteroidMesh);
  ringsGroup.add(asteroidMesh);

  const ringBrightness = 0.5 + (ring.density * 0.5);
  const ringColor = new THREE.Color(ringBrightness, ringBrightness, ringBrightness);

  const solidRing = new THREE.Mesh(
    new THREE.RingGeometry(ring.inner, ring.outer, 128),
    new THREE.MeshStandardMaterial({
      color: ringColor,
      roughness: 0.9,
      transparent: true,
      opacity: 0,
      side: THREE.DoubleSide,
      depthWrite: false,
      emissive: ringColor,
      emissiveIntensity: 0.2 + (ring.density * 0.3),
      alphaTest: 0.01
    })
  );

  solidRing.rotation.x = Math.PI / 2;
  solidRing.castShadow = false;
  solidRing.receiveShadow = false;
  solidRing.renderOrder = 2;

  solidRingMeshes.push({ mesh: solidRing, density: ring.density });
  ringsGroup.add(solidRing);
});

scene.add(ringsGroup);

const starsGeo = new THREE.BufferGeometry();
const starsPos = [];
for (let i = 0; i < 10000; i++) {
  starsPos.push(
    (Math.random() - 0.5) * 2000,
    (Math.random() - 0.5) * 2000,
    (Math.random() - 0.5) * 2000
  );
}
starsGeo.setAttribute('position', new THREE.Float32BufferAttribute(starsPos, 3));
scene.add(new THREE.Points(starsGeo, new THREE.PointsMaterial({
  color: 0xffffff,
  size: 0.1
})));

function animate() {
  requestAnimationFrame(animate);

  saturn.rotation.y += CONFIG.saturnRotationSpeed;

  rings.forEach((ring, index) => {
    const averageRadius = (ring.inner + ring.outer) / 2;
    const speedFactor = 6.5 / averageRadius;
    const ringSpeed = CONFIG.baseRingRotationSpeed * speedFactor;

    if (asteroidMeshes[index]) {
      asteroidMeshes[index].rotation.y += ringSpeed;
    }
  });

  ringsGroup.rotation.y += CONFIG.baseRingRotationSpeed;

  const distance = camera.position.length();

  let fade;
  if (distance <= CONFIG.nearDistance) {
    fade = 0;
  } else if (distance >= CONFIG.farDistance) {
    fade = 1;
  } else {
    const linearFade = (distance - CONFIG.nearDistance) / (CONFIG.farDistance - CONFIG.nearDistance);
    fade = Math.pow(linearFade, 2.5);
  }

  const globalFadeAsteroids = CONFIG.asteroidOpacityNear * (1 - fade);
  const globalFadeSolids = CONFIG.solidRingOpacityFar * fade;

  asteroidMeshes.forEach(m => {
    m.material.opacity = globalFadeAsteroids;
    m.material.transparent = true;
    m.material.depthWrite = globalFadeAsteroids > 0.9;
  });

  solidRingMeshes.forEach(ring => {
    const finalOpacity = globalFadeSolids * ring.density;
    ring.mesh.material.opacity = finalOpacity;
    ring.mesh.material.transparent = true;
    ring.mesh.material.depthWrite = false;
  });

  controls.update();
  renderer.render(scene, camera);
}
animate();

function onResize() {
  camera.aspect = window.innerWidth / window.innerHeight;
  camera.updateProjectionMatrix();
  renderer.setSize(window.innerWidth, window.innerHeight);
}
window.addEventListener('resize', onResize);