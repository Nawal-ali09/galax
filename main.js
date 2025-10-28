import * as THREE from 'three';
import { OrbitControls } from 'three/examples/jsm/controls/OrbitControls.js';
import { EffectComposer } from 'three/examples/jsm/postprocessing/EffectComposer.js';
import { RenderPass } from 'three/examples/jsm/postprocessing/RenderPass.js';
import { UnrealBloomPass } from 'three/examples/jsm/postprocessing/UnrealBloomPass.js';
// Scene setup
const scene = new THREE.Scene();
scene.background = new THREE.Color(0x000000);

const camera = new THREE.PerspectiveCamera(
  60,
  window.innerWidth / window.innerHeight,
  1.5,
  1000
);

const renderer = new THREE.WebGLRenderer({ antialias: true });
renderer.setSize(window.innerWidth, window.innerHeight);
document.body.appendChild(renderer.domElement);

// OrbitControls for mouse interaction
const controls = new OrbitControls(camera, renderer.domElement);
controls.enableDamping = true;       // smooth motion
controls.dampingFactor = 0.04;
controls.enableZoom = true;          // scroll to zoom
controls.enablePan = true;           // right-click to pan
controls.rotateSpeed = 0.6;

// Galaxy gradient background
const galaxyGeometry = new THREE.SphereGeometry(100, 64, 64);
const galaxyMaterial = new THREE.ShaderMaterial({
  side: THREE.BackSide,
  uniforms: {
    color1: { value: new THREE.Color(0x000000) },
    color2: { value: new THREE.Color(0x000428) },
    color3: { value: new THREE.Color(0x000000) },
  },
  vertexShader: `
    varying vec3 vPosition;
    void main() {
      vPosition = position;
      gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
    }
  `,
  fragmentShader: `
    varying vec3 vPosition;
    uniform vec3 color1;
    uniform vec3 color2;
    uniform vec3 color3;
    void main() {
      float intensity = length(vPosition) / 100.0;
      vec3 color = mix(color1, color2, intensity);
      color = mix(color, color3, intensity * 1.5);
      gl_FragColor = vec4(color, 1.0);
    }
  `,
});
const galaxyBackground = new THREE.Mesh(galaxyGeometry, galaxyMaterial);
scene.add(galaxyBackground);

// Stars
const starCount = 1000;
const starGeometry = new THREE.BufferGeometry();
const starPositions = new Float32Array(starCount * 3);
for (let i = 0; i < starCount; i++) {
  const x = (Math.random() - 0.5) * 200;
  const y = (Math.random() - 0.5) * 200;
  const z = (Math.random() - 0.5) * 200;
  starPositions.set([x, y, z], i * 3);
}
starGeometry.setAttribute('position', new THREE.BufferAttribute(starPositions, 3));
const starMaterial = new THREE.PointsMaterial({
  color: 0xffffff,
  size: 0.5,
  transparent: true,
  opacity: 1.2,
});
const stars = new THREE.Points(starGeometry, starMaterial);
scene.add(stars);

// Core particles
const particleCount = 30000;
const geometry = new THREE.BufferGeometry();
const positions = new Float32Array(particleCount * 3);
const colors = new Float32Array(particleCount * 3);

const colorInside = new THREE.Color(0xffeb00);
const colorOutside1 = new THREE.Color(0x577bc1);
const colorOutside2 = new THREE.Color(0x344cb7);
const colorOuter = new THREE.Color(0x000957);

for (let i = 0; i < particleCount; i++) {
  const radius = Math.random() * 6 + 0.2;
  const angle = Math.random() * Math.PI * 2;
  const height = (Math.random() - 0.5) * 3;

  const x = Math.cos(angle) * radius;
  const y = height * Math.cos(angle * 2);
  const z = Math.sin(angle) * radius;

  positions.set([x, y, z], i * 3);

  const mixRatio = radius / 6;
  const color = colorInside.clone()
    .lerp(colorOutside1, mixRatio * 0.4)
    .lerp(colorOutside2, mixRatio * 0.7)
    .lerp(colorOuter, mixRatio);

  colors.set([color.r, color.g, color.b], i * 3);
}

geometry.setAttribute('position', new THREE.BufferAttribute(positions, 3));
geometry.setAttribute('color', new THREE.BufferAttribute(colors, 3));
geometry.attributes.position.setUsage(THREE.DynamicDrawUsage);

const material = new THREE.PointsMaterial({
  vertexColors: true,
  size: 0.06,
  transparent: true,
  opacity: 0.9,
  blending: THREE.AdditiveBlending,
});

const particles = new THREE.Points(geometry, material);
scene.add(particles);

camera.position.z = 20;

// Post-processing setup for glow
const composer = new EffectComposer(renderer);
const renderPass = new RenderPass(scene, camera);
composer.addPass(renderPass);

// Unreal Bloom effect
const bloomPass = new UnrealBloomPass(
  new THREE.Vector2(window.innerWidth, window.innerHeight),
  1.5, // intensity
  0.4, // radius
  0.85 // threshold
);
bloomPass.strength = 1.2; // glow strength
bloomPass.radius = 0.8;
bloomPass.threshold = 0.2;
composer.addPass(bloomPass);

// Wave motion setup
const originalPositions = positions.slice();
let time = 0;

function animate() {
  requestAnimationFrame(animate);
  time += 0.005;

  const pos = geometry.attributes.position.array;

  for (let i = 0; i < particleCount; i++) {
    const idx = i * 3;
    const ox = originalPositions[idx];
    const oy = originalPositions[idx + 1];
    const oz = originalPositions[idx + 2];

    // Entity-like shimmer
    pos[idx] = ox + Math.sin(time + oy * 0.3 + oz * 0.5) * 1.9;
    pos[idx + 1] = oy + Math.cos(time * 0.8 + ox * 0.25) * 1.9;
    pos[idx + 2] = oz + Math.sin(time * 0.6 + oy * 0.2) * 1.9;
  }

  geometry.attributes.position.needsUpdate = true;

  stars.rotation.y += 0.0005;

  // Smooth orbit update
  controls.update();

  composer.render();
}

animate();

// Resize
window.addEventListener('resize', () => {
  camera.aspect = window.innerWidth / window.innerHeight;
  camera.updateProjectionMatrix();
  renderer.setSize(window.innerWidth, window.innerHeight);
});
