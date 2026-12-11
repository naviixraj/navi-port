import * as THREE from 'three';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import { DRACOLoader } from 'three/addons/loaders/DRACOLoader.js';

(function initRoom3D() {
  const heroEl = document.getElementById('hero');
  const canvas = document.getElementById('room-3d-canvas');
  if (!heroEl || !canvas) return;

  const renderer = new THREE.WebGLRenderer({
    canvas,
    alpha: true,
    antialias: true,
    powerPreference: 'high-performance',
  });
  renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
  renderer.setSize(heroEl.clientWidth, heroEl.clientHeight, false);
  renderer.outputColorSpace = THREE.SRGBColorSpace;
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 1.08;
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = THREE.PCFSoftShadowMap;

  const scene = new THREE.Scene();
  scene.fog = new THREE.FogExp2(0x121010, 0.028);

  const camera = new THREE.PerspectiveCamera(
    46,
    heroEl.clientWidth / Math.max(heroEl.clientHeight, 1),
    0.1,
    100
  );

  // Studio lighting: warm tungsten key + subtle cool shadow fill + soft bounce
  const hemiLight = new THREE.HemisphereLight(0xfff1e0, 0x18181b, 0.85);
  scene.add(hemiLight);

  const keyLight = new THREE.DirectionalLight(0xffe4c4, 1.5);
  keyLight.position.set(4.5, 6.5, 4.0);
  keyLight.castShadow = true;
  keyLight.shadow.mapSize.set(1024, 1024);
  keyLight.shadow.camera.near = 0.5;
  keyLight.shadow.camera.far = 25;
  keyLight.shadow.bias = -0.0005;
  scene.add(keyLight);

  const warmCoveLight = new THREE.PointLight(0xffbe7b, 3.2, 16, 1.5);
  warmCoveLight.position.set(-2.2, 2.8, -1.6);
  scene.add(warmCoveLight);

  const rightSlatLight = new THREE.PointLight(0xffcb92, 2.8, 16, 1.5);
  rightSlatLight.position.set(3.2, 2.6, -1.2);
  scene.add(rightSlatLight);

  const coolFillLight = new THREE.PointLight(0x94a3b8, 0.55, 18, 1.4);
  coolFillLight.position.set(-3.5, 1.8, 3.2);
  scene.add(coolFillLight);

  const baseCamPos = new THREE.Vector3(0, 1.65, 4.2);
  const baseLookAt = new THREE.Vector3(0, 1.35, -1.8);
  camera.position.copy(baseCamPos);
  camera.lookAt(baseLookAt);

  const loader = new GLTFLoader();
  const dracoLoader = new DRACOLoader();
  dracoLoader.setDecoderPath('https://www.gstatic.com/draco/versioned/decoders/1.5.7/');
  loader.setDRACOLoader(dracoLoader);

  let isModelLoaded = false;

  loader.load(
    'modern_wood_office_room.glb',
    (gltf) => {
      const model = gltf.scene;

      // Normalize scale & center room cleanly around the camera frustum
      const rawBox = new THREE.Box3().setFromObject(model);
      const rawSize = new THREE.Vector3();
      const rawCenter = new THREE.Vector3();
      rawBox.getSize(rawSize);
      rawBox.getCenter(rawCenter);

      const maxDim = Math.max(rawSize.x, rawSize.y, rawSize.z) || 1;
      const targetScale = 12 / maxDim;
      model.scale.setScalar(targetScale);

      model.position.set(
        -rawCenter.x * targetScale,
        -rawBox.min.y * targetScale,
        -rawCenter.z * targetScale
      );

      model.traverse((node) => {
        if (node.isMesh) {
          node.castShadow = true;
          node.receiveShadow = true;
        }
        if (node.isLight) {
          node.castShadow = true;
        }
      });

      scene.add(model);

      // Re-compute normalized bounds to frame the room naturally
      const fitBox = new THREE.Box3().setFromObject(model);
      const fitSize = new THREE.Vector3();
      fitBox.getSize(fitSize);

      baseCamPos.set(0, fitSize.y * 0.42, fitSize.z * 0.44);
      baseLookAt.set(0, fitSize.y * 0.34, -fitSize.z * 0.25);
      camera.position.copy(baseCamPos);
      camera.lookAt(baseLookAt);

      isModelLoaded = true;
      canvas.classList.add('is-ready');
      heroEl.classList.add('has-3d-room');
    },
    undefined,
    (err) => {
      console.warn('Could not load modern_wood_office_room.glb (using 2D studio fallback):', err);
    }
  );

  // Smooth mouse-driven 3D camera parallax
  let targetNx = 0;
  let targetNy = 0;
  let curNx = 0;
  let curNy = 0;
  let isHeroVisible = true;

  heroEl.addEventListener('mousemove', (e) => {
    const rect = heroEl.getBoundingClientRect();
    targetNx = (e.clientX - rect.left) / rect.width - 0.5;
    targetNy = (e.clientY - rect.top) / rect.height - 0.5;
  });

  heroEl.addEventListener('mouseleave', () => {
    targetNx = 0;
    targetNy = 0;
  });

  if ('IntersectionObserver' in window) {
    const observer = new IntersectionObserver(
      (entries) => {
        isHeroVisible = entries[0]?.isIntersecting ?? true;
      },
      { threshold: 0.05 }
    );
    observer.observe(heroEl);
  }

  function onResize() {
    const w = heroEl.clientWidth;
    const h = Math.max(heroEl.clientHeight, 1);
    camera.aspect = w / h;
    camera.updateProjectionMatrix();
    renderer.setSize(w, h, false);
  }
  window.addEventListener('resize', onResize, { passive: true });

  const clock = new THREE.Clock();

  function renderLoop() {
    window.requestAnimationFrame(renderLoop);
    if (!isHeroVisible || !isModelLoaded) return;

    const t = clock.getElapsedTime();
    curNx += (targetNx - curNx) * 0.055;
    curNy += (targetNy - curNy) * 0.055;

    camera.position.x = baseCamPos.x + curNx * 0.75 + Math.sin(t * 0.35) * 0.06;
    camera.position.y = baseCamPos.y - curNy * 0.35 + Math.cos(t * 0.28) * 0.03;
    camera.position.z = baseCamPos.z;
    camera.lookAt(baseLookAt.x + curNx * 0.25, baseLookAt.y - curNy * 0.15, baseLookAt.z);

    renderer.render(scene, camera);
  }

  window.requestAnimationFrame(renderLoop);
})();
