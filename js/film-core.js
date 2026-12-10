/* =========================================================================
   Shared cinematic engine for the invitation collection.
   Renderer, HDRI sky, asset loading, bloom, camera rig, rose & petal
   systems, HUD choreography. Each experience supplies its own set and
   its own GSAP timeline.
   ========================================================================= */

import * as THREE from "three";
import { RGBELoader } from "three/addons/loaders/RGBELoader.js";
import { EffectComposer } from "three/addons/postprocessing/EffectComposer.js";
import { RenderPass } from "three/addons/postprocessing/RenderPass.js";
import { UnrealBloomPass } from "three/addons/postprocessing/UnrealBloomPass.js";
import { OutputPass } from "three/addons/postprocessing/OutputPass.js";

export { THREE };

export const A = "../public/assets/";
export const reduceMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
export const LOW =
  window.matchMedia("(pointer: coarse)").matches ||
  window.matchMedia("(max-width: 820px)").matches;

export function rand(a, b) { return a + Math.random() * (b - a); }

export function gradeTexture(tex, { srgb = true, repeat = 1, aniso = 8 } = {}) {
  if (srgb) tex.colorSpace = THREE.SRGBColorSpace;
  if (repeat !== 1) {
    tex.wrapS = tex.wrapT = THREE.RepeatWrapping;
    tex.repeat.set(repeat, repeat);
  }
  tex.anisotropy = Math.min(aniso, 8);
  return tex;
}

/* ------------------------------------------------------------- rose system */

export function makePetalGeometry() {
  const seg = LOW ? 4 : 6;
  const g = new THREE.PlaneGeometry(1, 1, seg, seg);
  const pos = g.attributes.position;
  for (let i = 0; i < pos.count; i++) {
    const x = pos.getX(i);
    const y = pos.getY(i) + 0.5;
    const w = 0.52 + 0.48 * y;
    pos.setX(i, x * w);
    pos.setY(i, y);
    pos.setZ(i, 0.34 * x * x + 0.26 * y * y - 0.06);
  }
  g.computeVertexNormals();
  return g;
}

const RINGS = [
  { count: 4, r: 0.03, tilt: 0.32, scale: 0.33, y: 0.03 },
  { count: 5, r: 0.072, tilt: 0.6, scale: 0.45, y: 0.02 },
  { count: 6, r: 0.112, tilt: 0.95, scale: 0.57, y: 0.01 },
  { count: 7, r: 0.15, tilt: 1.3, scale: 0.66, y: 0 },
];

/**
 * Builds instanced roses from a list of {x,y,z,size,yaw}.
 * Two instanced meshes (alternating petals) keep it to two draw calls.
 */
export function buildRoseMeshes(list, petalGeo, matA, matB) {
  const petals = [];
  list.forEach((rose) => {
    RINGS.forEach((ring, ringIndex) => {
      for (let i = 0; i < ring.count; i++) petals.push({ rose, ring, ringIndex, i });
    });
  });

  const cap = Math.ceil(petals.length * 0.55);
  const groupA = new THREE.InstancedMesh(petalGeo, matA, cap);
  const groupB = new THREE.InstancedMesh(petalGeo, matB, cap);
  let a = 0, b = 0;

  const m = new THREE.Matrix4();
  const q = new THREE.Quaternion();
  const e = new THREE.Euler();
  const v = new THREE.Vector3();
  const s = new THREE.Vector3();

  petals.forEach((item, index) => {
    const { rose, ring, ringIndex, i } = item;
    const angle = (i / ring.count) * Math.PI * 2 + ringIndex * 0.55 + (rose.yaw || 0);
    const lean = ring.tilt + (Math.random() - 0.5) * 0.12;
    v.set(
      rose.x + Math.sin(angle) * ring.r * rose.size,
      rose.y + ring.y * rose.size,
      rose.z + Math.cos(angle) * ring.r * rose.size
    );
    e.set(lean, angle, 0, "YXZ");
    q.setFromEuler(e);
    const sc = ring.scale * rose.size * 0.62;
    s.set(sc, sc, sc);
    m.compose(v, q, s);
    if (index % 2 === 0) { if (a < cap) groupA.setMatrixAt(a++, m); }
    else if (b < cap) groupB.setMatrixAt(b++, m);
  });

  groupA.count = a;
  groupB.count = b;
  groupA.instanceMatrix.needsUpdate = true;
  groupB.instanceMatrix.needsUpdate = true;
  groupA.castShadow = !LOW;
  groupB.castShadow = !LOW;
  return [groupA, groupB];
}

/* ---------------------------------------------------------- petals / dust */

export function buildPetalField(geo, mat, count, bounds) {
  const mesh = new THREE.InstancedMesh(geo, mat, count);
  mesh.frustumCulled = false;
  const data = [];
  for (let i = 0; i < count; i++) {
    data.push({
      x: rand(bounds.x0, bounds.x1),
      y: rand(bounds.y0, bounds.y1),
      z: rand(bounds.z0, bounds.z1),
      vy: rand(0.22, 0.65),
      swing: rand(0.4, 1.5),
      phase: rand(0, Math.PI * 2),
      spin: rand(-1.3, 1.3),
      tilt: rand(0, Math.PI),
      size: rand(0.4, 0.95),
    });
  }
  mesh.userData.data = data;
  mesh.userData.m = new THREE.Matrix4();
  mesh.userData.q = new THREE.Quaternion();
  mesh.userData.e = new THREE.Euler();
  mesh.userData.v = new THREE.Vector3();
  mesh.userData.s = new THREE.Vector3();
  mesh.userData.sizeScale = 1;
  return mesh;
}

export function animatePetalField(mesh, dt, t, bounds, camera) {
  const data = mesh.userData.data;
  const { m, q, e, v, s } = mesh.userData;
  const drift = reduceMotion ? 0.2 : 1;
  for (let i = 0; i < data.length; i++) {
    const p = data[i];
    p.y -= p.vy * dt * drift;
    if (p.y < bounds.resetY) {
      p.y = bounds.y1;
      p.x = rand(bounds.x0, bounds.x1);
      p.z = rand(bounds.z0, bounds.z1);
    }
    v.set(
      p.x + Math.sin(t * 0.7 + p.phase) * p.swing,
      p.y,
      p.z + Math.cos(t * 0.5 + p.phase) * 0.5
    );
    e.set(p.tilt + t * p.spin * 0.35, t * p.spin + p.phase, Math.sin(t + p.phase) * 0.9, "XYZ");
    q.setFromEuler(e);
    s.setScalar(p.size * mesh.userData.sizeScale);
    /* never let a petal drift onto the lens: a 1-unit petal half a metre
       from the camera fills the frame and reads as a red sheet */
    if (camera) {
      const dx = v.x - camera.position.x;
      const dy = v.y - camera.position.y;
      const dz = v.z - camera.position.z;
      if (dx * dx + dy * dy + dz * dz < 7.2) s.setScalar(0);
    }
    m.compose(v, q, s);
    mesh.setMatrixAt(i, m);
  }
  mesh.instanceMatrix.needsUpdate = true;
}

/**
 * A photographic backdrop with a feathered alpha edge and fog-matched tint.
 * A hard-edged rectangle sitting in the haze is the clearest tell that a
 * scene is a set; this dissolves it into the atmosphere.
 */
export function softPlate(texture, w, h, { color = 0xffffff, feather = 0.55, blur = 0 } = {}) {
  const c = document.createElement("canvas");
  c.width = 640;
  c.height = Math.round((640 * h) / w);
  const g = c.getContext("2d");
  const img = texture.image;
  if (blur) g.filter = `blur(${blur}px)`;
  if (img) g.drawImage(img, 0, 0, c.width, c.height);
  g.filter = "none";

  g.globalCompositeOperation = "destination-in";
  g.save();
  g.translate(c.width / 2, c.height / 2);
  g.scale(1, c.height / c.width);
  const r = c.width * 0.62;
  const grad = g.createRadialGradient(0, 0, r * feather, 0, 0, r);
  grad.addColorStop(0, "rgba(255,255,255,1)");
  grad.addColorStop(0.7, "rgba(255,255,255,0.92)");
  grad.addColorStop(1, "rgba(255,255,255,0)");
  g.fillStyle = grad;
  g.fillRect(-c.width, -c.width, c.width * 2, c.width * 2);
  g.restore();

  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  return new THREE.Mesh(
    new THREE.PlaneGeometry(w, h),
    new THREE.MeshBasicMaterial({
      map: tex,
      color,
      transparent: true,
      depthWrite: false,
      fog: true,
    })
  );
}

export function glowTexture(inner = "rgba(255,240,210,1)", mid = "rgba(255,206,150,0.5)") {
  const c = document.createElement("canvas");
  c.width = c.height = 64;
  const ctx = c.getContext("2d");
  const grad = ctx.createRadialGradient(32, 32, 0, 32, 32, 32);
  grad.addColorStop(0, inner);
  grad.addColorStop(0.4, mid);
  grad.addColorStop(1, "rgba(255,200,140,0)");
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, 64, 64);
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

export function buildDust(count, bounds, size = 0.14, opacity = 0.5, color = 0xffe3bd) {
  const geo = new THREE.BufferGeometry();
  const positions = new Float32Array(count * 3);
  for (let i = 0; i < count; i++) {
    positions[i * 3] = rand(bounds.x0, bounds.x1);
    positions[i * 3 + 1] = rand(bounds.y0, bounds.y1);
    positions[i * 3 + 2] = rand(bounds.z0, bounds.z1);
  }
  geo.setAttribute("position", new THREE.BufferAttribute(positions, 3));
  const mat = new THREE.PointsMaterial({
    size,
    map: glowTexture(),
    color,
    transparent: true,
    opacity,
    depthWrite: false,
    blending: THREE.AdditiveBlending,
    sizeAttenuation: true,
    fog: false,
  });
  const points = new THREE.Points(geo, mat);
  points.frustumCulled = false;
  return points;
}

/* ------------------------------------------------------- lighting helpers */

/**
 * A tiny procedural "studio" baked into a PMREM cube. The HDRI skies are the
 * only environment the scenes had, and a night sky makes gold and brass read
 * as black. This gives metal and polished stone something to reflect: a warm
 * key panel, a cool fill, a bright horizon strip and a soft bounce.
 *
 * Returns a texture for scene.environment (the sky stays as the background).
 */
export function studioEnvironment(renderer, palette = {}) {
  const {
    key = 0xffe0b4,
    fill = 0xc7d6e8,
    bounce = 0xffcf9e,
    horizon = 0xffd9b0,
    sky = 0x8a9aae,
    keyPower = 7.5,
    fillPower = 2.4,
  } = palette;

  const env = new THREE.Scene();
  const panel = (w, h, color, power, x, y, z, rx = 0, ry = 0) => {
    const mat = new THREE.MeshBasicMaterial({ color: new THREE.Color(color), side: THREE.DoubleSide });
    mat.color.multiplyScalar(power);
    const mesh = new THREE.Mesh(new THREE.PlaneGeometry(w, h), mat);
    mesh.position.set(x, y, z);
    mesh.rotation.set(rx, ry, 0);
    env.add(mesh);
  };

  /* warm key high on one side, cool fill opposite */
  panel(9, 9, key, keyPower, 8, 9.5, 3, 0, -Math.PI / 3.4);
  panel(7, 11, fill, fillPower, -9, 6, -2, 0, Math.PI / 3.0);
  /* bright horizon ring — the long soft highlight that sells polished stone */
  panel(30, 2.6, horizon, 3.4, 0, 2.2, -11, 0, 0);
  panel(24, 2.0, horizon, 2.2, 5, 2.0, 11, 0, Math.PI);
  /* warm floor bounce and a dim ceiling */
  panel(20, 20, bounce, 1.15, 0, -0.2, 0, -Math.PI / 2, 0);
  panel(16, 16, sky, 0.5, 0, 13, 0, Math.PI / 2, 0);

  const pmrem = new THREE.PMREMGenerator(renderer);
  pmrem.compileEquirectangularShader();
  const target = pmrem.fromScene(env, 0.035);
  pmrem.dispose();
  env.traverse((o) => {
    if (o.geometry) o.geometry.dispose();
    if (o.material) o.material.dispose();
  });
  return target.texture;
}

/**
 * Soft contact shadow decal. Real scenes darken where a wall meets the floor;
 * without it everything floats. Cheap: one plane, one canvas gradient.
 */
export function groundContact(w, d, { opacity = 0.55, softness = 0.55, color = 0x000000 } = {}) {
  const c = document.createElement("canvas");
  c.width = c.height = 128;
  const g = c.getContext("2d");
  const grad = g.createRadialGradient(64, 64, 4, 64, 64, 64);
  grad.addColorStop(0, "rgba(255,255,255,1)");
  grad.addColorStop(softness, "rgba(255,255,255,0.55)");
  grad.addColorStop(0.82, "rgba(255,255,255,0.12)");
  grad.addColorStop(1, "rgba(255,255,255,0)");
  g.fillStyle = grad;
  g.fillRect(0, 0, 128, 128);
  const tex = new THREE.CanvasTexture(c);
  const mat = new THREE.MeshBasicMaterial({
    map: tex,
    color,
    transparent: true,
    opacity,
    depthWrite: false,
    fog: true,
  });
  const mesh = new THREE.Mesh(new THREE.PlaneGeometry(w, d), mat);
  mesh.rotation.x = -Math.PI / 2;
  mesh.renderOrder = 1;
  return mesh;
}

/** Vertical light shaft: additive gradient quad, drawn after the set. */
export function lightShaft(w, h, { color = 0xffd9a0, opacity = 0.1 } = {}) {
  const c = document.createElement("canvas");
  c.width = 32;
  c.height = 256;
  const g = c.getContext("2d");
  const grad = g.createLinearGradient(0, 0, 0, 256);
  grad.addColorStop(0, "rgba(255,255,255,0.95)");
  grad.addColorStop(0.45, "rgba(255,255,255,0.42)");
  grad.addColorStop(1, "rgba(255,255,255,0)");
  g.fillStyle = grad;
  g.fillRect(0, 0, 32, 256);
  /* taper the sides so the shaft has no hard vertical edges */
  g.globalCompositeOperation = "destination-in";
  const side = g.createLinearGradient(0, 0, 32, 0);
  side.addColorStop(0, "rgba(255,255,255,0)");
  side.addColorStop(0.5, "rgba(255,255,255,1)");
  side.addColorStop(1, "rgba(255,255,255,0)");
  g.fillStyle = side;
  g.fillRect(0, 0, 32, 256);

  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  const mesh = new THREE.Mesh(
    new THREE.PlaneGeometry(w, h),
    new THREE.MeshBasicMaterial({
      map: tex,
      color,
      transparent: true,
      opacity,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
      fog: false,
      side: THREE.DoubleSide,
    })
  );
  mesh.renderOrder = 2;
  return mesh;
}

/** Additive billboard glow — candle flames, lanterns, chips of light. */
export function glowSprite(size = 1, color = 0xffc07a, opacity = 0.9) {
  const mat = new THREE.SpriteMaterial({
    map: glowTexture(),
    color,
    transparent: true,
    opacity,
    depthWrite: false,
    blending: THREE.AdditiveBlending,
    fog: false,
  });
  const sprite = new THREE.Sprite(mat);
  sprite.scale.setScalar(size);
  return sprite;
}

/* ------------------------------------------------------------------- boot */

export function boot(cfg) {
  const canvas = document.getElementById("film-canvas");
  const loaderEl = document.getElementById("loader");
  const loaderBar = document.querySelector(".loader-bar i");
  const loaderStatus = document.querySelector(".loader-status");
  const cover = document.getElementById("cover");
  const enterBtn = document.getElementById("enterBtn");
  const skipBtn = document.getElementById("skipBtn");
  const filmTop = document.querySelector(".film-top");
  const endcard = document.getElementById("endcard");
  const details = document.getElementById("details");
  const namesReveal = document.querySelector(".names-reveal");
  const captionEls = [...document.querySelectorAll(".caption")];
  const gsap = window.gsap;

  /* ---- scroll-driven stage: the film is pinned while the page scrolls ---- */
  const spacer = document.createElement("div");
  spacer.id = "film-scroll";
  spacer.setAttribute("aria-hidden", "true");
  details.parentNode.insertBefore(spacer, details);
  document.body.classList.add("is-scroll");
  const scrub = { target: 0, shown: 0, started: false, ready: false };

  let renderer;
  try {
    renderer = new THREE.WebGLRenderer({ canvas, antialias: true, powerPreference: "high-performance" });
  } catch (e) { renderer = null; }

  if (!renderer) {
    spacer.remove();
    document.getElementById("fallback")?.classList.add("is-on");
    loaderEl.classList.add("is-done");
    canvas.style.display = "none";
    enterBtn.addEventListener("click", () => {
      cover.classList.add("is-hidden");
      endcard.classList.remove("is-on");
      details.scrollIntoView({ behavior: "auto" });
    });
    return;
  }

  renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, LOW ? 1.6 : 2));
  renderer.setSize(window.innerWidth, window.innerHeight, false);
  renderer.outputColorSpace = THREE.SRGBColorSpace;
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.toneMappingExposure = cfg.exposure ?? 1;
  renderer.shadowMap.enabled = !LOW && cfg.shadows !== false;
  renderer.shadowMap.type = THREE.PCFSoftShadowMap;

  const scene = new THREE.Scene();
  const fog = new THREE.FogExp2(cfg.fog.color, cfg.fog.density);
  scene.fog = fog;

  const camera = new THREE.PerspectiveCamera(46, window.innerWidth / window.innerHeight, 0.1, 1600);
  const rig = { ...cfg.rig };
  const camTarget = new THREE.Vector3(0, 0, 0);

  const TX = {};
  const manager = new THREE.LoadingManager();
  manager.onProgress = (_u, loaded, total) => {
    if (loaderBar) loaderBar.style.width = Math.round((loaded / total) * 100) + "%";
  };
  manager.onError = () => {
    if (loaderStatus) loaderStatus.textContent = "Some scenery could not be loaded";
  };

  const texLoader = new THREE.TextureLoader(manager);
  const hdrLoader = new RGBELoader(manager);

  const jobs = [];

  (cfg.textures || []).forEach((t) => {
    jobs.push(new Promise((resolve) => {
      texLoader.load(
        A + "textures/" + t.file,
        (tex) => { TX[t.key] = gradeTexture(tex, t); resolve(tex); },
        undefined,
        () => { TX[t.key] = null; resolve(null); }
      );
    }));
  });

  (cfg.plates || []).forEach((p) => {
    jobs.push(new Promise((resolve) => {
      texLoader.load(
        A + "images/" + p.file,
        (tex) => { TX[p.key] = gradeTexture(tex, { aniso: 8 }); resolve(tex); },
        undefined,
        () => { TX[p.key] = null; resolve(null); }
      );
    }));
  });

  jobs.push(new Promise((resolve) => {
    hdrLoader.load(
      A + "environments/" + cfg.hdri,
      (hdr) => {
        hdr.mapping = THREE.EquirectangularReflectionMapping;
        TX.sky = hdr;
        const pmrem = new THREE.PMREMGenerator(renderer);
        pmrem.compileEquirectangularShader();
        TX.env = pmrem.fromEquirectangular(hdr).texture;
        pmrem.dispose();
        resolve(hdr);
      },
      undefined,
      () => resolve(null)
    );
  }));

  let composer = null;
  let petalField = null;
  let started = false;
  let ended = false;
  let timeline = null;
  let elapsed = 0;
  let visible = true;

  const ctx = {
    THREE, scene, camera, rig, fog, TX,
    renderer,
    actors: {},
    api: {
      caption(i) {
        captionEls.forEach((el, idx) => el.classList.toggle("is-on", idx === i));
      },
      captionsOff() { captionEls.forEach((el) => el.classList.remove("is-on")); },
      names(show) { namesReveal.classList.toggle("is-on", Boolean(show)); },
      end: () => endFilm(),
      addPetals(geo, mat, count, bounds, resetY, sizeScale = 1) {
        petalField = { mesh: buildPetalField(geo, mat, count, bounds), bounds: { ...bounds, resetY } };
        petalField.mesh.userData.sizeScale = sizeScale;
        scene.add(petalField.mesh);
        return petalField.mesh;
      },
    },
  };

  function applyCamera(t) {
    const shake = reduceMotion ? 0 : 1;
    camera.position.set(
      rig.px + Math.sin(t * 0.23) * (cfg.sway ?? 0.16) * shake,
      rig.py + Math.sin(t * 0.31 + 1.2) * (cfg.sway ?? 0.16) * 0.6 * shake,
      rig.pz
    );
    camTarget.set(
      rig.tx + Math.sin(t * 0.19) * 0.26 * shake,
      rig.ty + Math.cos(t * 0.17) * 0.12 * shake,
      rig.tz
    );
    camera.lookAt(camTarget);
    if (Math.abs(camera.fov - rig.fov) > 0.01) {
      camera.fov = rig.fov;
      camera.updateProjectionMatrix();
    }
  }
  applyCamera(0);

  function endFilm() {
    if (ended) return;
    ended = true;
    ctx.api.captionsOff();
    filmTop.classList.remove("is-on");
    if (typeof cfg.onEnd === "function") cfg.onEnd(ctx);
    else endcard.classList.remove("is-on");
  }

  /* the timeline is built paused; scroll position is its playhead */
  function buildFilm() {
    if (reduceMotion || !gsap) {
      if (cfg.finalState) cfg.finalState(ctx);
      if (ctx.actors.finalState) ctx.actors.finalState();
      scrub.ready = true;
      return;
    }
    timeline = gsap.timeline({ paused: true, defaults: { ease: "sine.inOut" } });
    cfg.timeline(ctx, timeline);
    if (!isFinite(timeline.duration()) || timeline.duration() < 0.2) {
      timeline.to({}, { duration: 0.3 });
    }
    timeline.progress(0);
    scrub.ready = true;
  }

  function begin() {
    if (scrub.started) return;
    scrub.started = true;
    cover.classList.add("is-hidden");
    filmTop.classList.add("is-on");
  }

  function filmDistance() {
    return Math.max(1, spacer.offsetHeight - window.innerHeight);
  }
  function readScroll() {
    scrub.target = Math.min(1, Math.max(0, window.scrollY / filmDistance()));
    if (window.scrollY > 10) begin();
  }
  window.addEventListener("scroll", readScroll, { passive: true });
  window.addEventListener("resize", readScroll);

  enterBtn.addEventListener("click", () => {
    begin();
    window.scrollTo({ top: Math.round(filmDistance() * 0.05), behavior: reduceMotion ? "auto" : "smooth" });
  });
  cover.addEventListener("keydown", (e) => {
    if (e.key === "Enter" || e.key === " ") {
      begin();
      window.scrollTo({ top: Math.round(filmDistance() * 0.05), behavior: reduceMotion ? "auto" : "smooth" });
    }
  });

  skipBtn.addEventListener("click", () => {
    begin();
    window.scrollTo({ top: filmDistance(), behavior: reduceMotion ? "auto" : "smooth" });
  });

  document.getElementById("toDetails").addEventListener("click", () => {
    endcard.classList.remove("is-on");
    window.scrollTo({ top: spacer.offsetHeight, behavior: reduceMotion ? "auto" : "smooth" });
  });

  document.getElementById("replayBtn").addEventListener("click", () => {
    if (cfg.reset) cfg.reset(ctx);
    if (ctx.actors.reset) ctx.actors.reset();
    ended = false;
    endcard.classList.remove("is-on");
    cover.classList.add("is-hidden");
    filmTop.classList.add("is-on");
    scrub.started = true;
    scrub.target = 0;
    scrub.shown = 0;
    /* Seeking back to zero fires the timeline's calls in reverse; clear the
       overlay state afterwards so captions and names do not stay on screen. */
    if (timeline) timeline.progress(0);
    ctx.api.names(false);
    ctx.api.captionsOff();
    window.scrollTo({ top: 0, behavior: "auto" });
  });

  readScroll();
  scrub.shown = scrub.target;

  const clock = new THREE.Clock();
  document.addEventListener("visibilitychange", () => {
    visible = !document.hidden;
    if (visible) clock.getDelta();
  });

  function render() {
    if (!visible) return;
    const dt = Math.min(clock.getDelta(), 0.05);
    elapsed += dt;

    if (scrub.ready && timeline && scrub.started) {
      scrub.shown += (scrub.target - scrub.shown) * Math.min(1, dt * 9);
      if (Math.abs(scrub.shown - timeline.progress()) > 0.0004) timeline.progress(scrub.shown);
      if (scrub.shown > 0.997) endFilm();
      else if (ended && scrub.target < 0.96) {
        ended = false;
        filmTop.classList.add("is-on");
      }
    }

    applyCamera(elapsed);

    if (petalField) animatePetalField(petalField.mesh, dt, elapsed, petalField.bounds, camera);
    if (ctx.actors.update) ctx.actors.update(dt, elapsed);
    if (ctx.actors.sky && !reduceMotion) ctx.actors.sky.rotation.y += dt * (cfg.skySpin ?? 0.004);

    if (composer) composer.render();
    else renderer.render(scene, camera);
  }

  function onResize() {
    const w = window.innerWidth, h = window.innerHeight;
    renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, LOW ? 1.6 : 2));
    renderer.setSize(w, h, false);
    camera.aspect = w / h;
    camera.updateProjectionMatrix();
    if (composer) composer.setSize(w, h);
  }
  window.addEventListener("resize", onResize);

  /* ------------------------------------------------------------- load */

  Promise.all(jobs).then(() => {
    if (TX.env) scene.environment = TX.env;

    if (TX.sky) {
      const skyMat = new THREE.MeshBasicMaterial({
        map: TX.sky,
        color: cfg.skyTint ?? 0xffffff,
        side: THREE.BackSide,
        fog: false,
        depthWrite: false,
      });
      const sky = new THREE.Mesh(new THREE.SphereGeometry(760, 48, 32), skyMat);
      sky.rotation.y = cfg.skyRotation ?? 0;
      scene.add(sky);
      ctx.actors.sky = sky;
    } else {
      scene.background = new THREE.Color(cfg.fog.color);
    }

    try {
      const built = cfg.build(ctx);
      if (built) ctx.actors = Object.assign(ctx.actors, built);
    } catch (err) {
      console.error("Scene build failed", err);
    }

    composer = new EffectComposer(renderer);
    composer.addPass(new RenderPass(scene, camera));
    composer.addPass(new UnrealBloomPass(
      new THREE.Vector2(window.innerWidth, window.innerHeight),
      cfg.bloom?.strength ?? 0.35,
      cfg.bloom?.radius ?? 0.7,
      cfg.bloom?.threshold ?? 0.85
    ));
    composer.addPass(new OutputPass());

    buildFilm();

    if (loaderBar) loaderBar.style.width = "100%";
    if (loaderStatus) loaderStatus.textContent = cfg.readyText || "Ready";

    setTimeout(() => {
      loaderEl.classList.add("is-done");
      renderer.setAnimationLoop(render);
    }, 380);
  });

  /* ----------------------------------------------------------- reveals */

  const revealEls = document.querySelectorAll(".event, .reveal");
  if ("IntersectionObserver" in window) {
    const io = new IntersectionObserver((entries) => {
      entries.forEach((entry, i) => {
        if (!entry.isIntersecting) return;
        const el = entry.target;
        setTimeout(() => el.classList.add("is-in"), i * 90);
        io.unobserve(el);
      });
    }, { threshold: 0.2 });
    revealEls.forEach((el) => io.observe(el));
  } else {
    revealEls.forEach((el) => el.classList.add("is-in"));
  }

  /* -------------------------------------------------------- diagnostics */

  window.__filmReady = () => Boolean(composer);
  window.__probe = () => {
    renderer.render(scene, camera);
    const gl = renderer.getContext();
    const W = renderer.domElement.width, H = renderer.domElement.height, S = 18;
    const px = new Uint8Array(S * S * 4);
    let sum = 0, n = 0, min = 255, max = 0;
    for (let gy = 0; gy < 5; gy++) {
      for (let gx = 0; gx < 7; gx++) {
        gl.readPixels(Math.floor((gx + 0.5) * (W / 7) - S / 2), Math.floor((gy + 0.5) * (H / 5) - S / 2), S, S, gl.RGBA, gl.UNSIGNED_BYTE, px);
        for (let i = 0; i < px.length; i += 4) {
          const l = (px[i] + px[i + 1] + px[i + 2]) / 3;
          sum += l; n++;
          if (l < min) min = l;
          if (l > max) max = l;
        }
      }
    }
    return { mean: +(sum / n).toFixed(1), min, max, spread: max - min };
  };
  window.__filmSeek = (p) => {
    if (timeline) timeline.progress(p);
    applyCamera(elapsed);
    renderer.render(scene, camera);
    return window.__filmDebug();
  };
  window.__filmScene = scene;
  window.__filmScroll = () => ({
    y: window.scrollY,
    dist: filmDistance(),
    target: +scrub.target.toFixed(3),
    shown: +scrub.shown.toFixed(3),
    p: timeline ? +timeline.progress().toFixed(3) : null,
    started: scrub.started,
    ready: scrub.ready,
  });
  window.__filmDebug = () => ({
    ready: Boolean(composer),
    camera: camera.position.toArray().map((v) => +v.toFixed(2)),
    target: [rig.tx, rig.ty, rig.tz],
    fog: +fog.density.toFixed(4),
    triangles: renderer.info.render.triangles,
    calls: renderer.info.render.calls,
    actors: Object.keys(ctx.actors).filter((k) => k !== "update" && k !== "sky"),
  });
}
