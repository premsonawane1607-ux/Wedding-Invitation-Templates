/* =========================================================================
   Ayesha & Armaan — cinematic palace invitation
   Three.js set (HDRI sky, photographic plates, carved doors, 3D roses),
   GSAP camera choreography, falling petals, bloom.
   ========================================================================= */

import * as THREE from "three";
import { RGBELoader } from "three/addons/loaders/RGBELoader.js";
import { EffectComposer } from "three/addons/postprocessing/EffectComposer.js";
import { RenderPass } from "three/addons/postprocessing/RenderPass.js";
import { UnrealBloomPass } from "three/addons/postprocessing/UnrealBloomPass.js";
import { OutputPass } from "three/addons/postprocessing/OutputPass.js";

import { studioEnvironment, groundContact, glowSprite, lightShaft, softPlate } from "./scene-fx.js";

const A = "../public/assets/";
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

const reduceMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
const coarse = window.matchMedia("(pointer: coarse)").matches;
const small = window.matchMedia("(max-width: 820px)").matches;
const LOW = small || coarse;
const gsap = window.gsap;

/* ---- scroll-driven stage: the film is pinned while the page scrolls ---- */
const spacer = document.createElement("div");
spacer.id = "film-scroll";
spacer.setAttribute("aria-hidden", "true");
details.parentNode.insertBefore(spacer, details);
document.body.classList.add("is-scroll");
const scrub = { target: 0, shown: 0, started: false, ready: false };

/* --------------------------------------------------------------- helpers */

function rand(a, b) { return a + Math.random() * (b - a); }

function gradeTexture(tex, { srgb = true, repeat = 1, aniso = 8 } = {}) {
  if (srgb) tex.colorSpace = THREE.SRGBColorSpace;
  if (repeat !== 1) {
    tex.wrapS = tex.wrapT = THREE.RepeatWrapping;
    tex.repeat.set(repeat, repeat);
  }
  tex.anisotropy = Math.min(aniso, 8);
  return tex;
}

/* ------------------------------------------------------------- renderer */

let renderer;
try {
  renderer = new THREE.WebGLRenderer({
    canvas,
    antialias: true,
    powerPreference: "high-performance",
    alpha: false,
  });
} catch (err) {
  renderer = null;
}

if (!renderer) {
  spacer.remove();
  document.getElementById("fallback").classList.add("is-on");
  loaderEl.classList.add("is-done");
  canvas.style.display = "none";
  enterBtn.addEventListener("click", () => {
    cover.classList.add("is-hidden");
    endcard.classList.remove("is-on");
    details.scrollIntoView({ behavior: "smooth" });
  });
} else {
  start();
}

function start() {
  renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, LOW ? 1.6 : 2));
  renderer.setSize(window.innerWidth, window.innerHeight, false);
  renderer.outputColorSpace = THREE.SRGBColorSpace;
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 0.98;
  renderer.shadowMap.enabled = !LOW;
  renderer.shadowMap.type = THREE.PCFSoftShadowMap;

  const scene = new THREE.Scene();
  const fog = new THREE.FogExp2(0x0a2b21, 0.009);
  scene.fog = fog;

  const camera = new THREE.PerspectiveCamera(
    46,
    window.innerWidth / window.innerHeight,
    0.1,
    1400
  );
  camera.position.set(0, 15, 46);

  const camTarget = new THREE.Vector3(0, 16, 0);

  /* ---------------------------------------------------------- loading */

  const manager = new THREE.LoadingManager();
  manager.onProgress = (_url, loaded, total) => {
    const pct = Math.round((loaded / total) * 100);
    if (loaderBar) loaderBar.style.width = pct + "%";
  };
  manager.onError = () => {
    if (loaderStatus) loaderStatus.textContent = "Some scenery could not be loaded";
  };

  const texLoader = new THREE.TextureLoader(manager);
  const hdrLoader = new RGBELoader(manager);

  const TX = {};
  const loadTex = (name, file, opts) =>
    new Promise((resolve) => {
      texLoader.load(
        A + "textures/" + file,
        (t) => { TX[name] = gradeTexture(t, opts); resolve(t); },
        undefined,
        () => { TX[name] = null; resolve(null); }
      );
    });

  const textureJobs = [
    loadTex("marble", "marble_diff.jpg", { repeat: 16 }),
    loadTex("marbleNor", "marble_nor.jpg", { srgb: false, repeat: 16 }),
    loadTex("marbleRough", "marble_rough.jpg", { srgb: false, repeat: 16 }),
    loadTex("stoneRough", "palace_stone_rough.jpg", { srgb: false, repeat: 3 }),
    loadTex("sandstone", "palace_stone_diff.jpg", { repeat: 3 }),
    loadTex("sandstoneNor", "palace_stone_nor.jpg", { srgb: false, repeat: 3 }),
    loadTex("wood", "wood_diff.jpg", { repeat: 1 }),
    loadTex("woodNor", "wood_nor.jpg", { srgb: false, repeat: 1 }),
    loadTex("teak", "teak_diff.jpg", { repeat: 1 }),
    loadTex("petalIvory", "petal_ivory.png", {}),
    loadTex("petalRose", "petal_blush.png", {}),
    loadTex("cloud1", "cloud_1.webp", {}),
    loadTex("cloud2", "cloud_2.webp", {}),
    loadTex("cloud4", "cloud_4.webp", {}),
  ];

  const plateJob = new Promise((resolve) => {
    texLoader.load(
      A + "images/mandap_plate.jpg",
      (t) => { TX.mandapPlate = gradeTexture(t, { aniso: 8 }); resolve(t); },
      undefined,
      () => resolve(null)
    );
  });

  const envJob = new Promise((resolve) => {
    hdrLoader.load(
      A + "environments/golden_clouds_2k.hdr",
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
  });

  let set = null;
  let composer = null;
  let petals = null;
  let roseGroups = null;

  Promise.all([...textureJobs, plateJob, envJob]).then(() => {
    build();
    if (loaderBar) loaderBar.style.width = "100%";
    if (loaderStatus) loaderStatus.textContent = "The palace is ready";
    setTimeout(() => {
      loaderEl.classList.add("is-done");
      attract();
      buildFilm();
      renderer.setAnimationLoop(render);
    }, 420);
  });

  /* ------------------------------------------------------------- build */

  function build() {
    if (TX.env) scene.environment = TX.env;

    /* the golden HDRI gives the sky its colour, but a sky alone leaves gold
       and polished marble with nothing to mirror — this adds a warm studio */
    scene.environment = studioEnvironment(renderer, {
      key: 0xffd9a4,
      fill: 0xf0d8c0,
      bounce: 0x2a1d12,
      horizon: 0xffcf94,
      sky: 0x4a3a28,
      keyPower: 2.8,
      fillPower: 1.2,
    });

    /* sky dome from the CC0 HDRI photograph */
    if (TX.sky) {
      const skyGeo = new THREE.SphereGeometry(700, 64, 40);
      const skyMat = new THREE.MeshBasicMaterial({
        map: TX.sky,
        /* tame the HDRI sun so the sky keeps its gold instead of clipping white */
        color: 0xd6c3a4,
        side: THREE.BackSide,
        fog: false,
        depthWrite: false,
      });
      const sky = new THREE.Mesh(skyGeo, skyMat);
      sky.rotation.y = 2.1;
      scene.add(sky);
      set = set || {};
      set.sky = sky;
    } else {
      scene.background = new THREE.Color(0x123a2c);
    }

    if (!set) set = {};

    /* lights */
    scene.add(new THREE.HemisphereLight(0xffe0b8, 0x1a3325, 1.0));

    const sun = new THREE.DirectionalLight(0xffd2a2, 2.9);
    sun.position.set(26, 38, 22);
    sun.castShadow = !LOW;
    if (!LOW) {
      sun.shadow.mapSize.set(1024, 1024);
      sun.shadow.camera.left = -34;
      sun.shadow.camera.right = 34;
      sun.shadow.camera.top = 34;
      sun.shadow.camera.bottom = -12;
      sun.shadow.camera.near = 1;
      sun.shadow.camera.far = 120;
      sun.shadow.bias = -0.0006;
      sun.shadow.normalBias = 0.03;
    }
    scene.add(sun);

    /* soft warm bounce so the facade facing the camera is never flat-dark */
    const fill = new THREE.DirectionalLight(0xffdcb4, 0.7);
    fill.position.set(-10, 12, 30);
    scene.add(fill);

    const doorGlow = new THREE.PointLight(0xffab5e, 900, 70, 2);
    doorGlow.position.set(0, 7.5, -26);
    scene.add(doorGlow);

    const candleA = new THREE.PointLight(0xff9d4d, 130, 22, 2);
    candleA.position.set(-6.5, 2.2, -24);
    scene.add(candleA);
    const candleB = candleA.clone();
    candleB.position.set(6.5, 2.2, -24);
    scene.add(candleB);

    /* marble terrace */
    const marbleMat = new THREE.MeshStandardMaterial({
      color: 0xffffff,
      map: TX.marble || null,
      normalMap: TX.marbleNor || null,
      roughnessMap: TX.marbleRough || null,
      normalScale: new THREE.Vector2(0.4, 0.4),
      roughness: 0.36,
      metalness: 0.06,
      envMapIntensity: 1.15,
    });
    if (!TX.marble) marbleMat.color.set(0xd9cfbb);
    const floor = new THREE.Mesh(new THREE.PlaneGeometry(200, 240), marbleMat);
    floor.rotation.x = -Math.PI / 2;
    floor.position.set(0, 0, -40);
    floor.receiveShadow = true;
    scene.add(floor);

    /* -------------------------------------------------- palace facade */
    const W = 44, H = 21, OW = 8.6, OH = 11.6;

    /* the wall starts below the floor so the doorway hole never touches
       the outline — degenerate holes break triangulation */
    const shape = new THREE.Shape();
    shape.moveTo(-W / 2, -1);
    shape.lineTo(W / 2, -1);
    shape.lineTo(W / 2, H);
    shape.lineTo(-W / 2, H);
    shape.closePath();

    const hole = new THREE.Path();
    hole.moveTo(-OW / 2, -0.9);
    hole.lineTo(-OW / 2, OH - 2.6);
    hole.quadraticCurveTo(-OW / 2, OH - 0.9, -OW / 2 + 1.5, OH - 0.5);
    hole.quadraticCurveTo(-1.35, OH + 1.15, 0, OH + 1.75);
    hole.quadraticCurveTo(1.35, OH + 1.15, OW / 2 - 1.5, OH - 0.5);
    hole.quadraticCurveTo(OW / 2, OH - 0.9, OW / 2, OH - 2.6);
    hole.lineTo(OW / 2, -0.9);
    hole.closePath();
    shape.holes.push(hole);

    const facadeGeo = new THREE.ExtrudeGeometry(shape, {
      depth: 1.6,
      bevelEnabled: false,
      curveSegments: 20,
    });
    facadeGeo.translate(0, 0, -0.8);

    const stoneMat = new THREE.MeshStandardMaterial({
      color: 0xffffff,
      map: TX.sandstone || null,
      normalMap: TX.sandstoneNor || null,
      roughnessMap: TX.stoneRough || null,
      normalScale: new THREE.Vector2(0.8, 0.8),
      roughness: 0.8,
      metalness: 0.02,
      envMapIntensity: 0.9,
    });
    if (!TX.sandstone) stoneMat.color.set(0xc8a577);

    /* the extruded wall uses world-unit UVs, so it needs its own tiling */
    let facadeMat = stoneMat;
    if (TX.sandstone) {
      const ft = TX.sandstone.clone();
      ft.needsUpdate = true;
      ft.wrapS = ft.wrapT = THREE.RepeatWrapping;
      ft.repeat.set(0.17, 0.17);
      facadeMat = stoneMat.clone();
      facadeMat.map = ft;
    }

    const facade = new THREE.Mesh(facadeGeo, facadeMat);
    facade.position.set(0, 0, -18);
    facade.castShadow = !LOW;
    facade.receiveShadow = !LOW;
    scene.add(facade);

    /* gold string courses on the facade */
    const goldMat = new THREE.MeshStandardMaterial({
      color: 0xc9a45c,
      roughness: 0.3,
      metalness: 1,
      envMapIntensity: 1.5,
    });

    const addGoldBar = (w, h, d, x, y, z) => {
      const m = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), goldMat);
      m.position.set(x, y, z);
      scene.add(m);
      return m;
    };
    addGoldBar(W + 1.4, 0.5, 1.9, 0, H + 0.1, -18);
    addGoldBar(W + 0.6, 0.18, 1.75, 0, 3.4, -18);
    addGoldBar(OW + 1.5, 0.42, 1.9, 0, OH + 2.2, -18);

    /* carved pilasters either side of the doorway */
    [-1, 1].forEach((side) => {
      const pil = new THREE.Mesh(new THREE.BoxGeometry(2.4, H, 2.2), stoneMat);
      pil.position.set(side * (OW / 2 + 1.9), H / 2, -17.2);
      pil.castShadow = !LOW;
      scene.add(pil);

      const capital = new THREE.Mesh(new THREE.BoxGeometry(3.1, 1.0, 2.8), goldMat);
      capital.position.set(side * (OW / 2 + 1.9), H - 0.6, -17.2);
      scene.add(capital);

      /* warm-lit jali windows on the flanking walls */
      for (let i = 0; i < 3; i++) {
        const x = side * (OW / 2 + 6.4 + i * 5.2);

        const glow = new THREE.Mesh(
          new THREE.PlaneGeometry(2.3, 3.6),
          new THREE.MeshBasicMaterial({ color: 0xffb877, fog: false })
        );
        glow.position.set(x, 7.4, -17.15);
        scene.add(glow);

        /* carved gold grille in front of the glow */
        for (let b = -1; b <= 1; b++) {
          const bar = new THREE.Mesh(new THREE.BoxGeometry(0.09, 3.5, 0.06), goldMat);
          bar.position.set(x + b * 0.78, 7.4, -17.04);
          scene.add(bar);
        }
        [6.3, 7.4, 8.5].forEach((gy) => {
          const bar = new THREE.Mesh(new THREE.BoxGeometry(2.3, 0.09, 0.06), goldMat);
          bar.position.set(x, gy, -17.04);
          scene.add(bar);
        });
      }
    });

    /* chhatri domes on the roofline */
    for (let i = -1; i <= 1; i++) {
      const x = i * 15;
      const base = new THREE.Mesh(new THREE.CylinderGeometry(2.1, 2.3, 1.5, 16), stoneMat);
      base.position.set(x, H + 1.2, -18);
      scene.add(base);

      const dome = new THREE.Mesh(new THREE.SphereGeometry(1.9, 24, 14, 0, Math.PI * 2, 0, Math.PI / 2), goldMat);
      dome.position.set(x, H + 1.9, -18);
      scene.add(dome);

      const finial = new THREE.Mesh(new THREE.ConeGeometry(0.16, 1.1, 10), goldMat);
      finial.position.set(x, H + 3.6, -18);
      scene.add(finial);
    }

    /* ------------------------------------------------------------ doors */

    const doorMat = new THREE.MeshStandardMaterial({
      color: 0xffffff,
      map: TX.wood || null,
      normalMap: TX.woodNor || null,
      roughness: 0.55,
      metalness: 0.12,
      envMapIntensity: 0.9,
    });
    if (!TX.wood) doorMat.color.set(0x3a2418);

    const teakMat = new THREE.MeshStandardMaterial({
      color: 0xd9b483,
      map: TX.teak || null,
      roughness: 0.5,
      metalness: 0.1,
    });

    function makeDoor(side) {
      const pivot = new THREE.Group();
      pivot.position.set(side * (OW / 2), 0, -18.6);
      scene.add(pivot);

      const leafW = OW / 2 - 0.06;
      /* doors stop beneath the arch spring so they never pierce the wall */
      const leafH = OH - 2.8;
      const leaf = new THREE.Mesh(new THREE.BoxGeometry(leafW, leafH, 0.34), doorMat);
      leaf.position.set(-side * leafW / 2, leafH / 2, 0);
      leaf.castShadow = !LOW;
      leaf.receiveShadow = !LOW;
      pivot.add(leaf);

      /* gold border */
      const border = new THREE.Group();
      const bw = 0.14;
      const addTrim = (w, h, x, y) => {
        const m = new THREE.Mesh(new THREE.BoxGeometry(w, h, 0.1), goldMat);
        m.position.set(x, y, 0.2);
        border.add(m);
      };
      addTrim(leafW, bw, -side * leafW / 2, 0.3);
      addTrim(leafW, bw, -side * leafW / 2, leafH - 0.32);
      addTrim(bw, leafH, -side * 0.12, leafH / 2);
      addTrim(bw, leafH, -side * (leafW - 0.1), leafH / 2);
      pivot.add(border);

      /* carved inset panels */
      for (let row = 0; row < 3; row++) {
        for (let col = 0; col < 2; col++) {
          const pw = leafW * 0.36;
          const ph = leafH * 0.24;
          const px = -side * (leafW * (0.3 + col * 0.4));
          const py = leafH * (0.19 + row * 0.28);

          const panel = new THREE.Mesh(new THREE.BoxGeometry(pw, ph, 0.1), teakMat);
          panel.position.set(px, py, 0.22);
          pivot.add(panel);

          const inner = new THREE.Mesh(new THREE.BoxGeometry(pw * 0.74, ph * 0.74, 0.06), goldMat);
          inner.position.set(px, py, 0.27);
          pivot.add(inner);

          const core = new THREE.Mesh(new THREE.BoxGeometry(pw * 0.68, ph * 0.68, 0.07), teakMat);
          core.position.set(px, py, 0.31);
          pivot.add(core);
        }
      }

      /* brass ring handles */
      const plate = new THREE.Mesh(new THREE.BoxGeometry(0.34, 0.95, 0.07), goldMat);
      plate.position.set(-side * (leafW - 0.55), leafH * 0.52, 0.24);
      pivot.add(plate);

      const ring = new THREE.Mesh(new THREE.TorusGeometry(0.24, 0.045, 10, 26), goldMat);
      ring.position.set(-side * (leafW - 0.55), leafH * 0.5, 0.36);
      ring.rotation.x = Math.PI / 2;
      ring.rotation.z = Math.PI / 2;
      pivot.add(ring);

      /* brass studs in a grid, one instanced mesh per leaf */
      const studGeo = new THREE.SphereGeometry(0.045, 8, 6);
      const studs = new THREE.InstancedMesh(studGeo, goldMat, 56);
      const m4 = new THREE.Matrix4();
      let n = 0;
      for (let r = 0; r < 7; r++) {
        for (let c = 0; c < 8; c++) {
          const x = -side * (leafW * 0.12 + c * leafW * 0.11);
          const y = leafH * 0.08 + r * leafH * 0.13;
          m4.makeTranslation(x, y, 0.2);
          studs.setMatrixAt(n++, m4);
        }
      }
      studs.instanceMatrix.needsUpdate = true;
      pivot.add(studs);

      return pivot;
    }

    const leftDoor = makeDoor(-1);
    const rightDoor = makeDoor(1);
    set.leftDoor = leftDoor;
    set.rightDoor = rightDoor;

    /* door threshold + steps */
    const step = new THREE.Mesh(new THREE.BoxGeometry(OW + 2.4, 0.42, 2.2), marbleMat);
    step.position.set(0, 0.21, -17.5);
    step.receiveShadow = true;
    scene.add(step);

    /* ------------------------------------------- grounding + atmosphere */

    /* contact shadows: the wall, the pilasters and the threshold all meet the
       terrace, and without this the set floats */
    const addContact = (w, d, x, y, z, opacity) => {
      const contact = groundContact(w, d, { opacity });
      contact.position.set(x, y, z);
      scene.add(contact);
    };
    addContact(W + 6, 8, 0, 0.018, -16.2, 0.5);
    addContact(6, 5, -(OW / 2 + 1.9), 0.02, -17.0, 0.42);
    addContact(6, 5, OW / 2 + 1.9, 0.02, -17.0, 0.42);
    addContact(11, 5, 0, 0.43, -17.4, 0.4);

    /* a chandelier hanging inside the doorway — seen through the opening it
       gives the interior a real depth cue instead of a flat plate */
    const chandelier = new THREE.Group();
    chandelier.position.set(0, 9.2, -29);
    scene.add(chandelier);

    const chandCandleMat = new THREE.MeshStandardMaterial({
      color: 0xfff0d6, roughness: 0.55, metalness: 0.02, envMapIntensity: 1.0,
    });

    const chain = new THREE.Mesh(new THREE.CylinderGeometry(0.03, 0.03, 3.4, 6), goldMat);
    chain.position.y = 1.7;
    chandelier.add(chain);

    [1.15, 0.72].forEach((radius, ring) => {
      const hoop = new THREE.Mesh(new THREE.TorusGeometry(radius, 0.045, 8, 40), goldMat);
      hoop.rotation.x = Math.PI / 2;
      hoop.position.y = -ring * 0.5;
      chandelier.add(hoop);

      const count = ring ? 6 : 9;
      for (let i = 0; i < count; i++) {
        const a = (i / count) * Math.PI * 2;
        const x = Math.cos(a) * radius;
        const z = Math.sin(a) * radius;
        const candle = new THREE.Mesh(new THREE.CylinderGeometry(0.05, 0.05, 0.3, 6), chandCandleMat);
        candle.position.set(x, -ring * 0.5 + 0.2, z);
        chandelier.add(candle);

        const flame = glowSprite(0.3, 0xffc27a, 0.45);
        flame.position.set(x, -ring * 0.5 + 0.42, z);
        chandelier.add(flame);
      }
    });

    const chandelierLight = new THREE.PointLight(0xffbe86, 30, 30, 2);
    chandelierLight.position.set(0, 8.6, -29);
    scene.add(chandelierLight);

    /* low sun coming across the terrace, brushed into two soft shafts so the
       air in the opening shot reads as air and not as empty gradient */
    [
      { x: 11, z: -14, w: 5.0, o: 0.055, ry: 0.5, rz: 0.22 },
      { x: 5.5, z: -22, w: 3.4, o: 0.045, ry: 0.34, rz: 0.3 },
    ].forEach((s) => {
      const shaft = lightShaft(s.w, 26, { color: 0xffd7a0, opacity: LOW ? s.o * 0.6 : s.o });
      shaft.position.set(s.x, 12, s.z);
      shaft.rotation.set(-0.18, s.ry, s.rz);
      scene.add(shaft);
    });

    /* ------------------------------------------------------- the mandap */

    if (TX.mandapPlate) {
      /* feathered edge so the photograph dissolves into the haze instead of
         showing its rectangle once the camera is inside the doorway */
      const plate = softPlate(TX.mandapPlate, 52, 30, {
        color: 0xfff1dc, feather: 0.34, blur: 2,
      });
      plate.position.set(0, 7.2, -52);
      scene.add(plate);
      set.mandapPlate = plate;

      /* warm glow just in front of the plate so it sits in the light */
      const haze = new THREE.Mesh(
        new THREE.PlaneGeometry(46, 22),
        new THREE.MeshBasicMaterial({
          color: 0xffb877,
          transparent: true,
          opacity: 0.14,
          blending: THREE.AdditiveBlending,
          depthWrite: false,
          fog: false,
        })
      );
      haze.position.set(0, 6.2, -50.5);
      scene.add(haze);
    }

    /* mandap pillars framing the view */
    [-1, 1].forEach((side) => {
      const col = new THREE.Mesh(
        new THREE.CylinderGeometry(0.55, 0.68, 10, 20),
        stoneMat
      );
      col.position.set(side * 6.9, 5, -32);
      col.castShadow = !LOW;
      scene.add(col);

      const cap = new THREE.Mesh(new THREE.BoxGeometry(1.8, 0.6, 1.8), goldMat);
      cap.position.set(side * 6.9, 9.9, -32);
      scene.add(cap);

      const base = new THREE.Mesh(new THREE.CylinderGeometry(0.95, 1.1, 0.7, 20), goldMat);
      base.position.set(side * 6.9, 0.35, -32);
      scene.add(base);
    });

    /* hanging crystal strands inside the doorway */
    const crystalMat = new THREE.MeshStandardMaterial({
      color: 0xfff2cf,
      emissive: 0xffcf94,
      emissiveIntensity: 1.4,
      roughness: 0.18,
      metalness: 0.2,
    });
    [-1, 1].forEach((side) => {
      for (let i = 0; i < 5; i++) {
        const z = -21 - i * 1.4;
        const bead = new THREE.Mesh(new THREE.SphereGeometry(0.09, 10, 8), crystalMat);
        bead.position.set(side * (2.6 + i * 0.55), 10.4 - i * 0.32, z);
        scene.add(bead);
      }
    });

    /* --------------------------------------------------------- flowers */

    const petalGeo = makePetalGeometry();

    const petalMatIvory = new THREE.MeshStandardMaterial({
      map: TX.petalIvory || null,
      color: 0xfff4e2,
      roughness: 0.72,
      metalness: 0,
      side: THREE.DoubleSide,
      transparent: true,
      alphaTest: 0.42,
      envMapIntensity: 0.7,
    });
    const petalMatRose = new THREE.MeshStandardMaterial({
      map: TX.petalRose || null,
      color: 0xffd9cd,
      roughness: 0.68,
      metalness: 0,
      side: THREE.DoubleSide,
      transparent: true,
      alphaTest: 0.42,
      envMapIntensity: 0.7,
    });
    if (!TX.petalIvory) petalMatIvory.color.set(0xf4e4cf);
    if (!TX.petalRose) petalMatRose.color.set(0xd86a63);

    const roses = [];
    const addRose = (x, y, z, size = 1, yaw = Math.random() * Math.PI * 2) =>
      roses.push({ x, y, z, size, yaw });

    /* garland along the arch over the doors */
    for (let i = 0; i <= 44; i++) {
      const t = i / 44;
      const x = -5.9 + t * 11.8;
      const archY = OH + 1.55 - Math.pow(Math.abs(x) / 5.9, 2) * 2.4;
      addRose(x, archY + rand(-0.16, 0.16), -16.65 + rand(-0.16, 0.16), rand(0.85, 1.15));
    }

    /* hanging garlands at the door jambs */
    [-1, 1].forEach((side) => {
      for (let i = 0; i < 16; i++) {
        addRose(
          side * (OW / 2 + 0.55),
          OH - 0.4 - i * 0.52,
          -16.55,
          rand(0.65, 0.92)
        );
      }
    });

    /* climbing roses up the mandap pillars */
    [-1, 1].forEach((side) => {
      for (let i = 0; i < 34; i++) {
        const t = i / 34;
        const a = t * Math.PI * 5.5;
        addRose(
          side * 6.9 + Math.cos(a) * 0.72,
          0.5 + t * 9.2,
          -32 + Math.sin(a) * 0.72,
          rand(0.55, 0.8)
        );
      }
    });

    /* swags hanging between the mandap columns */
    for (let i = 0; i <= 26; i++) {
      const t = i / 26;
      const x = -6.2 + t * 12.4;
      const sag = Math.cos((t - 0.5) * Math.PI) * 1.5;
      addRose(x, 8.6 + sag, -31.6, rand(0.6, 0.85));
    }

    /* clusters at the foot of the doorway */
    [-1, 1].forEach((side) => {
      for (let i = 0; i < 12; i++) {
        addRose(
          side * rand(4.9, 6.6),
          rand(0.12, 0.7),
          rand(-17.6, -15.9),
          rand(0.7, 1.05)
        );
      }
    });

    /* halve the floral density on phones — the set is already dense */
    const flowerList = LOW ? roses.filter((_, i) => i % 2 === 0) : roses;
    roseGroups = buildRoses(flowerList, petalGeo, petalMatIvory, petalMatRose);
    roseGroups.forEach((g) => scene.add(g));

    /* ------------------------------------------------ falling petals */

    petals = buildPetals(petalGeo, petalMatRose, LOW ? 120 : 260);
    scene.add(petals.mesh);

    /* ------------------------------------------------------ cloud layers */

    const cloudTextures = [TX.cloud1, TX.cloud2, TX.cloud3, TX.cloud4].filter(Boolean);
    set.clouds = [];
    if (cloudTextures.length) {
      const layerCount = LOW ? 6 : 10;
      for (let i = 0; i < layerCount; i++) {
        const tex = cloudTextures[i % cloudTextures.length];
        const w = rand(38, 74);
        const mat = new THREE.MeshBasicMaterial({
          map: tex,
          transparent: true,
          opacity: rand(0.22, 0.42),
          depthWrite: false,
          fog: false,
          color: 0xffe6c4,
        });
        const cloud = new THREE.Mesh(new THREE.PlaneGeometry(w, w * 0.5), mat);
        cloud.position.set(
          rand(-70, 70),
          rand(10, 34),
          rand(-90, 24)
        );
        cloud.userData.speed = rand(0.18, 0.5) * (Math.random() > 0.5 ? 1 : -1);
        scene.add(cloud);
        set.clouds.push(cloud);
      }
    }

    /* --------------------------------------------------------- dust */

    set.dust = buildDust();

    /* ------------------------------------------------------- composer */

    composer = new EffectComposer(renderer);
    composer.addPass(new RenderPass(scene, camera));
    const bloom = new UnrealBloomPass(
      new THREE.Vector2(window.innerWidth, window.innerHeight),
      LOW ? 0.28 : 0.42,
      0.75,
      0.86
    );
    composer.addPass(bloom);
    composer.addPass(new OutputPass());

    set.camera = camera;
    set.scene = scene;
    set.fog = fog;
  }

  /* ------------------------------------------------------- geometry ---- */

  function makePetalGeometry() {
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

  function buildRoses(list, petalGeo, matA, matB) {
    const perRose = RINGS.reduce((n, r) => n + r.count, 0);
    const all = [];
    list.forEach((rose) => {
      RINGS.forEach((ring, ringIndex) => {
        for (let i = 0; i < ring.count; i++) {
          all.push({ rose, ring, ringIndex, i });
        }
      });
    });

    const groupA = new THREE.InstancedMesh(petalGeo, matA, Math.ceil(all.length * 0.55));
    const groupB = new THREE.InstancedMesh(petalGeo, matB, Math.ceil(all.length * 0.55));
    let a = 0, b = 0;

    const m = new THREE.Matrix4();
    const q = new THREE.Quaternion();
    const e = new THREE.Euler();
    const v = new THREE.Vector3();
    const s = new THREE.Vector3();

    all.forEach((item, index) => {
      const { rose, ring, ringIndex, i } = item;
      const angle = (i / ring.count) * Math.PI * 2 + ringIndex * 0.55 + rose.yaw;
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

      if (index % 2 === 0) {
        if (a < groupA.count) groupA.setMatrixAt(a++, m);
      } else if (b < groupB.count) groupB.setMatrixAt(b++, m);
    });

    groupA.count = a;
    groupB.count = b;
    groupA.instanceMatrix.needsUpdate = true;
    groupB.instanceMatrix.needsUpdate = true;
    groupA.castShadow = !LOW;
    groupB.castShadow = !LOW;
    return [groupA, groupB];
  }

  function buildPetals(geo, mat, count) {
    const mesh = new THREE.InstancedMesh(geo, mat, count);
    mesh.frustumCulled = false;
    const data = [];
    for (let i = 0; i < count; i++) {
      data.push({
        x: rand(-20, 20),
        y: rand(0.5, 20),
        z: rand(-50, 10),
        vy: rand(0.28, 0.75),
        swing: rand(0.5, 1.6),
        phase: rand(0, Math.PI * 2),
        spin: rand(-1.4, 1.4),
        tilt: rand(0, Math.PI),
        size: rand(0.14, 0.34),
      });
    }
    const m = new THREE.Matrix4();
    const q = new THREE.Quaternion();
    const e = new THREE.Euler();
    const v = new THREE.Vector3();
    const s = new THREE.Vector3();

    mesh.userData.data = data;
    mesh.userData.matrix = m;
    mesh.userData.quat = q;
    mesh.userData.euler = e;
    mesh.userData.vec = v;
    mesh.userData.scale = s;
    mesh.userData.count = count;
    return { mesh, data };
  }

  function buildDust() {
    const count = LOW ? 140 : 320;
    const geo = new THREE.BufferGeometry();
    const positions = new Float32Array(count * 3);
    for (let i = 0; i < count; i++) {
      positions[i * 3] = rand(-24, 24);
      positions[i * 3 + 1] = rand(0.5, 18);
      positions[i * 3 + 2] = rand(-55, 8);
    }
    geo.setAttribute("position", new THREE.BufferAttribute(positions, 3));

    const c = document.createElement("canvas");
    c.width = c.height = 64;
    const ctx = c.getContext("2d");
    const grad = ctx.createRadialGradient(32, 32, 0, 32, 32, 32);
    grad.addColorStop(0, "rgba(255,236,200,1)");
    grad.addColorStop(0.35, "rgba(255,214,150,0.55)");
    grad.addColorStop(1, "rgba(255,200,130,0)");
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, 64, 64);

    const tex = new THREE.CanvasTexture(c);
    tex.colorSpace = THREE.SRGBColorSpace;

    const mat = new THREE.PointsMaterial({
      size: 0.14,
      map: tex,
      transparent: true,
      opacity: 0.55,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
      sizeAttenuation: true,
      fog: false,
    });

    const points = new THREE.Points(geo, mat);
    points.frustumCulled = false;
    return points;
  }

  /* ------------------------------------------------------------ camera */

  const rig = {
    px: 0, py: 16, pz: 48,
    tx: 0, ty: 17, tz: 0,
    fov: 46,
  };

  let elapsed = 0;
  let timeline = null;
  let started = false;
  let ended = false;

  function applyCamera(t) {
    const shake = reduceMotion ? 0 : 1;
    camera.position.set(
      rig.px + Math.sin(t * 0.23) * 0.16 * shake,
      rig.py + Math.sin(t * 0.31 + 1.2) * 0.1 * shake,
      rig.pz
    );
    camTarget.set(
      rig.tx + Math.sin(t * 0.19) * 0.28 * shake,
      rig.ty + Math.cos(t * 0.17) * 0.14 * shake,
      rig.tz
    );
    camera.lookAt(camTarget);
    if (Math.abs(camera.fov - rig.fov) > 0.01) {
      camera.fov = rig.fov;
      camera.updateProjectionMatrix();
    }
  }

  function attract() {
    if (!set || started) return;
    rig.px = 0; rig.py = 16; rig.pz = 48;
    rig.tx = 0; rig.ty = 17; rig.tz = -10;
    if (reduceMotion) {
      rig.py = 7; rig.pz = 8; rig.ty = 7; rig.tz = -40;
    }
  }

  /* ------------------------------------------------------------ render */

  function animatePetals(dt, t) {
    if (!petals) return;
    const { mesh } = petals;
    const data = petals.data;
    const m = mesh.userData.matrix;
    const q = mesh.userData.quat;
    const e = mesh.userData.euler;
    const v = mesh.userData.vec;
    const s = mesh.userData.scale;
    const drift = reduceMotion ? 0.15 : 1;

    for (let i = 0; i < data.length; i++) {
      const p = data[i];
      p.y -= p.vy * dt * drift;
      if (p.y < 0.2) {
        p.y = rand(14, 21);
        p.x = rand(-20, 20);
        p.z = rand(-50, 10);
      }
      const sway = Math.sin(t * 0.7 + p.phase) * p.swing;
      v.set(p.x + sway, p.y, p.z + Math.cos(t * 0.5 + p.phase) * 0.5);
      e.set(p.tilt + t * p.spin * 0.35, t * p.spin + p.phase, Math.sin(t + p.phase) * 0.9, "XYZ");
      q.setFromEuler(e);
      s.setScalar(p.size);
      /* cull petals that drift onto the lens */
      if (camera.position.distanceToSquared(v) < 7.2) s.setScalar(0);
      m.compose(v, q, s);
      mesh.setMatrixAt(i, m);
    }
    mesh.instanceMatrix.needsUpdate = true;
  }

  function animateClouds(dt) {
    if (!set || !set.clouds) return;
    set.clouds.forEach((cloud) => {
      cloud.position.x += cloud.userData.speed * dt;
      if (cloud.position.x > 95) cloud.position.x = -95;
      if (cloud.position.x < -95) cloud.position.x = 95;
    });
  }

  const clock = new THREE.Clock();
  let visible = true;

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

    if (set && set.sky && !reduceMotion) {
      set.sky.rotation.y += dt * 0.0045;
    }
    if (set && set.dust && !reduceMotion) {
      set.dust.rotation.y = Math.sin(elapsed * 0.05) * 0.05;
    }

    animateClouds(dt);
    animatePetals(dt, elapsed);
    applyCamera(elapsed);

    if (composer) composer.render();
    else renderer.render(scene, camera);
  }

  /* --------------------------------------------------------- timeline */

  function caption(index, show = true) {
    captionEls.forEach((el, i) => {
      if (show) el.classList.toggle("is-on", i === index);
      else if (i === index) el.classList.remove("is-on");
    });
  }

  function clearCaptions() {
    captionEls.forEach((el) => el.classList.remove("is-on"));
  }

  function endFilm() {
    if (ended) return;
    ended = true;
    clearCaptions();
    filmTop.classList.remove("is-on");
    endcard.classList.remove("is-on");
  }

  /* the timeline is built paused; scroll position is its playhead */
  function buildFilm() {
    if (!set) return;
    if (reduceMotion) {
      rig.px = 0; rig.py = 5.6; rig.pz = -20; rig.tx = 0; rig.ty = 5.4; rig.tz = -46;
      rig.fov = 44;
      set.leftDoor.rotation.y = 2.1;
      set.rightDoor.rotation.y = -2.1;
      scrub.ready = true;
      return;
    }

    if (!gsap) { scrub.ready = true; return; }

    /* opening position: high above the terrace, looking into the sky */
    rig.px = 0; rig.py = 16; rig.pz = 48;
    rig.tx = 0; rig.ty = 18; rig.tz = 0;
    rig.fov = 46;

    const tl = gsap.timeline({ paused: true, defaults: { ease: "sine.inOut" } });
    timeline = tl;

    tl.call(() => caption(0), null, 0.6);
    tl.to(rig, { py: 11, pz: 30, ty: 12, tz: -8, duration: 6.2 }, 0);
    tl.to(fog, { density: 0.0115, duration: 6.2 }, 0);

    tl.call(() => caption(1), null, 4.2);
    tl.to(rig, { py: 7.4, pz: 8, ty: 7.6, tz: -18, fov: 44, duration: 5.4 }, 6.2);

    tl.call(() => caption(2), null, 8.0);
    tl.to(rig, { py: 6.3, pz: 1.6, ty: 6.7, duration: 3.4 }, 11.2);

    /* doors */
    tl.to(set.leftDoor.rotation, { y: 2.12, duration: 3.8, ease: "power2.inOut" }, 11.6);
    tl.to(set.rightDoor.rotation, { y: -2.12, duration: 3.8, ease: "power2.inOut" }, 11.6);
    tl.to(fog, { density: 0.018, duration: 8 }, 11.6);

    tl.call(() => caption(3), null, 13.0);
    tl.to(rig, { pz: -10, py: 6.0, ty: 6.2, tz: -40, duration: 5.6 }, 14.6);

    tl.to(rig, { pz: -23, py: 5.5, tx: 0.5, ty: 5.2, duration: 5.6 }, 20.2);
    tl.call(() => {
      clearCaptions();
      namesReveal.classList.add("is-on");
    }, null, 21.0);

    tl.to(rig, { px: -1.7, pz: -19.5, ty: 5.7, duration: 9.5 }, 25.8);
    tl.call(() => namesReveal.classList.remove("is-on"), null, 28.4);
    tl.call(() => caption(4), null, 28.6);
    tl.to({}, { duration: 3 }, 28.6);

    tl.progress(0);
    scrub.ready = true;
  }

  /* --------------------------------------------------------- controls */

  function filmDistance() {
    return Math.max(1, spacer.offsetHeight - window.innerHeight);
  }

  function begin() {
    if (scrub.started) return;
    scrub.started = true;
    cover.classList.add("is-hidden");
    filmTop.classList.add("is-on");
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
    if (!set) return;
    ended = false;
    namesReveal.classList.remove("is-on");
    endcard.classList.remove("is-on");
    clearCaptions();
    set.leftDoor.rotation.y = 0;
    set.rightDoor.rotation.y = 0;
    fog.density = 0.0115;
    scrub.started = true;
    scrub.target = 0;
    scrub.shown = 0;
    if (timeline) timeline.progress(0);
    window.scrollTo({ top: 0, behavior: "auto" });
    filmTop.classList.add("is-on");
  });

  readScroll();
  scrub.shown = scrub.target;

  /* -------------------------------------------------------- responsive */

  function resize() {
    const w = window.innerWidth;
    const h = window.innerHeight;
    renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, LOW ? 1.6 : 2));
    renderer.setSize(w, h, false);
    camera.aspect = w / h;
    camera.updateProjectionMatrix();
    if (composer) composer.setSize(w, h);
  }
  window.addEventListener("resize", resize);

  /* ----------------------------------------------------------- reveals */

  const revealEls = document.querySelectorAll(".event");
  if ("IntersectionObserver" in window) {
    const io = new IntersectionObserver(
      (entries) => {
        entries.forEach((entry, i) => {
          if (entry.isIntersecting) {
            const el = entry.target;
            setTimeout(() => el.classList.add("is-in"), i * 90);
            io.unobserve(el);
          }
        });
      },
      { threshold: 0.25 }
    );
    revealEls.forEach((el) => io.observe(el));
  } else {
    revealEls.forEach((el) => el.classList.add("is-in"));
  }

  /* small read-only diagnostics hook (used to check the render loop) */
  window.__filmReady = () => Boolean(set && composer);
  window.__probe = () => {
    renderer.render(scene, camera);
    const gl = renderer.getContext();
    const W = renderer.domElement.width;
    const H = renderer.domElement.height;
    const S = 24;
    const px = new Uint8Array(S * S * 4);
    let sum = 0, n = 0, min = 255, max = 0;
    const bucket = {};
    for (let gy = 0; gy < 5; gy++) {
      for (let gx = 0; gx < 7; gx++) {
        const x = Math.floor((gx + 0.5) * (W / 7) - S / 2);
        const y = Math.floor((gy + 0.5) * (H / 5) - S / 2);
        gl.readPixels(x, y, S, S, gl.RGBA, gl.UNSIGNED_BYTE, px);
        for (let i = 0; i < px.length; i += 4) {
          const l = (px[i] + px[i + 1] + px[i + 2]) / 3;
          sum += l; n++;
          if (l < min) min = l;
          if (l > max) max = l;
          const key = `${px[i] >> 5}-${px[i + 1] >> 5}-${px[i + 2] >> 5}`;
          bucket[key] = (bucket[key] || 0) + 1;
        }
      }
    }
    const top = Object.entries(bucket).sort((a, b) => b[1] - a[1]).slice(0, 5);
    return { mean: +(sum / n).toFixed(1), min, max, spread: max - min, top };
  };

  window.__filmScroll = () => ({
    y: window.scrollY,
    dist: filmDistance(),
    target: +scrub.target.toFixed(3),
    shown: +scrub.shown.toFixed(3),
    p: timeline ? +timeline.progress().toFixed(3) : null,
    started: scrub.started,
    ready: scrub.ready,
  });

  window.__filmSeek = (p) => {
    if (timeline) timeline.progress(p);
    applyCamera(elapsed);
    renderer.render(scene, camera);
    return window.__filmDebug();
  };

  window.__filmDebug = () => ({
    ready: Boolean(set && composer),
    camera: camera.position.toArray().map((n) => +n.toFixed(2)),
    target: [rig.tx, rig.ty, rig.tz].map((n) => +n.toFixed(2)),
    doors: set ? [+set.leftDoor.rotation.y.toFixed(2), +set.rightDoor.rotation.y.toFixed(2)] : null,
    triangles: renderer.info.render.triangles,
    calls: renderer.info.render.calls,
    petals: petals ? petals.mesh.count : 0,
    roses: roseGroups ? roseGroups.reduce((n, g) => n + g.count, 0) : 0,
    fog: +fog.density.toFixed(4),
  });
}
