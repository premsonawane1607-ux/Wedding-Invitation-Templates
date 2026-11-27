import * as THREE from "three";

// ---------- Basic setup ----------
const canvas = document.getElementById("bg");
const renderer = new THREE.WebGLRenderer({ canvas, antialias: true, alpha: true });
renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
renderer.setSize(window.innerWidth, window.innerHeight);

const scene = new THREE.Scene();

const camera = new THREE.PerspectiveCamera(
  50,
  window.innerWidth / window.innerHeight,
  0.1,
  100
);
camera.position.z = 8;

// ---------- Lights ----------
scene.add(new THREE.AmbientLight(0xffffff, 0.6));

const keyLight = new THREE.DirectionalLight(0xfff2d6, 1.2);
keyLight.position.set(5, 5, 5);
scene.add(keyLight);

const warmLight = new THREE.PointLight(0xffd27a, 1.5, 30);
warmLight.position.set(-4, 2, 4);
scene.add(warmLight);

// ---------- Gold rings (3D object) ----------
const goldMaterial = new THREE.MeshStandardMaterial({
  color: 0xc9a227,
  metalness: 1,
  roughness: 0.25,
});

const ringA = new THREE.Mesh(new THREE.TorusGeometry(1.4, 0.12, 32, 120), goldMaterial);
const ringB = new THREE.Mesh(new THREE.TorusGeometry(1.4, 0.12, 32, 120), goldMaterial);
ringB.rotation.x = Math.PI / 2;
ringB.position.x = 0.9;

const rings = new THREE.Group();
rings.add(ringA, ringB);
rings.position.y = 0.5;
scene.add(rings);

// ---------- Falling petals (particles) ----------
const petalGeometry = new THREE.CircleGeometry(0.12, 12);
const petalMaterial = new THREE.MeshStandardMaterial({
  color: 0xf4b6c2,
  side: THREE.DoubleSide,
  roughness: 0.6,
});

const petals = [];
for (let i = 0; i < 80; i++) {
  const petal = new THREE.Mesh(petalGeometry, petalMaterial);
  resetPetal(petal, true);
  scene.add(petal);
  petals.push(petal);
}

function resetPetal(petal, randomY = false) {
  petal.position.set(
    (Math.random() - 0.5) * 16,
    randomY ? Math.random() * 14 - 7 : 8,
    (Math.random() - 0.5) * 4
  );
  petal.userData.speed = 0.01 + Math.random() * 0.02;
  petal.userData.spin = (Math.random() - 0.5) * 0.04;
  petal.userData.sway = Math.random() * Math.PI * 2;
}

// ---------- Mouse parallax ----------
const pointer = { x: 0, y: 0 };
window.addEventListener("pointermove", (e) => {
  pointer.x = (e.clientX / window.innerWidth - 0.5) * 2;
  pointer.y = (e.clientY / window.innerHeight - 0.5) * 2;
});

// ---------- Open invitation button ----------
let opened = false;
const card = document.getElementById("card");
const openBtn = document.getElementById("openBtn");

openBtn.addEventListener("click", () => {
  opened = true;
  card.classList.add("opened");
});

// ---------- Animation loop ----------
const clock = new THREE.Clock();

function animate() {
  const t = clock.getElapsedTime();
  const spinSpeed = opened ? 0.012 : 0.004;

  // Rings rotate and float
  rings.rotation.y += spinSpeed;
  rings.rotation.x = Math.sin(t * 0.5) * 0.2 + pointer.y * 0.2;
  rings.position.y = 0.5 + Math.sin(t) * 0.15;
  rings.rotation.z = pointer.x * 0.2;

  // Petals fall and sway
  for (const petal of petals) {
    petal.position.y -= petal.userData.speed;
    petal.position.x += Math.sin(t + petal.userData.sway) * 0.004;
    petal.rotation.z += petal.userData.spin;
    petal.rotation.x += petal.userData.spin;

    if (petal.position.y < -7) {
      resetPetal(petal);
    }
  }

  // Gentle camera movement following the pointer
  camera.position.x += (pointer.x * 0.5 - camera.position.x) * 0.05;
  camera.position.y += (-pointer.y * 0.5 - camera.position.y) * 0.05;
  camera.lookAt(0, 0, 0);

  renderer.render(scene, camera);
  requestAnimationFrame(animate);
}

animate();

// ---------- Handle window resize ----------
window.addEventListener("resize", () => {
  camera.aspect = window.innerWidth / window.innerHeight;
  camera.updateProjectionMatrix();
  renderer.setSize(window.innerWidth, window.innerHeight);
});
