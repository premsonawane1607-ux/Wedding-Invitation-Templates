/* =========================================================================
   Ayesha & Armaan — Royal Mughal / "The Emerald Court"
   A night at a sandstone palace, told through four real photographs: the
   lantern-lit courtyard, the jali facade, the rose pavilion and the bride's
   henna. The shared film-core engine supplies loading, the scroll scrub,
   camera rig, dust, captions and details reveals.
   ========================================================================= */

import {
  boot, THREE, LOW, makePetalGeometry, buildDust, softPlate, glowSprite,
} from "./film-core.js?v=photographic-film-3";

const FOV = 42;
const MAX_DISTANCE = 35;
const MARGIN = 1.16;

/* Four source photographs are shared across five chapters. The courtyard
   returns for the closing blessing in a different crop, so the film has a
   full arc without repeating the same composition. */
const SCENES = [
  {
    key: "court",
    texture: "court",
    file: "mughal/courtyard.jpg",
    tint: 0xf3dfb5,
    pan: { x: -0.92, y: -0.18 },
  },
  {
    key: "jali",
    texture: "jali",
    file: "mughal/jali.jpg",
    tint: 0xf0d2aa,
    pan: { x: 0.82, y: -0.12 },
  },
  {
    key: "mandap",
    texture: "mandap",
    file: "mughal/mandap.jpg",
    tint: 0xf2c9b4,
    pan: { x: -0.36, y: 0.32 },
  },
  {
    key: "mehndi",
    texture: "mehndi",
    file: "mughal/mehndi.jpg",
    tint: 0xffd2c2,
    pan: { x: 0.56, y: -0.24 },
  },
  {
    key: "blessing",
    texture: "court",
    tint: 0xaab89d,
    pan: { x: 0.7, y: -4.6 },
  },
];

const CHAPTERS = ["The court", "The jali", "The rose pavilion", "The henna", "The blessing"];

function coverSize(texture, distance, aspect, fov) {
  const viewH = 2 * distance * Math.tan((fov * Math.PI) / 360);
  const viewW = viewH * aspect;
  const image = texture.image || {};
  const imageAspect = (image.width || 1600) / (image.height || 1000);

  if (imageAspect > aspect) return { w: viewH * imageAspect, h: viewH };
  return { w: viewW, h: viewW / imageAspect };
}

/* ------------------------------------------------------------- chrome state */

const chapterIndex = document.querySelector(".chapter-index");
const chapterName = document.querySelector(".chapter-name");
const chapterFill = document.querySelector(".chapter-rule i");

function setChapter(index) {
  const safe = Math.max(0, Math.min(CHAPTERS.length - 1, index));
  if (chapterIndex) chapterIndex.textContent = String(safe + 1).padStart(2, "0");
  if (chapterName) chapterName.textContent = CHAPTERS[safe];
  if (chapterFill) chapterFill.style.transform = `scaleX(${(safe + 1) / CHAPTERS.length})`;
}

boot({
  hdri: "dusk_sky_1k.hdr",
  skyTint: 0x8c9e88,
  exposure: 0.88,
  fog: { color: 0x03110c, density: 0.0026 },
  bloom: { strength: 0.16, radius: 0.68, threshold: 1.02 },
  shadows: false,
  sway: 0.05,
  skySpin: 0,
  readyText: "The lanterns are lit",

  rig: {
    px: 0,
    py: 0.18,
    pz: MAX_DISTANCE,
    tx: 0,
    ty: 0,
    tz: 0,
    fov: FOV,
  },

  textures: [],

  plates: [
    { key: "court", file: "mughal/courtyard.jpg" },
    { key: "jali", file: "mughal/jali.jpg" },
    { key: "mandap", file: "mughal/mandap.jpg" },
    { key: "mehndi", file: "mughal/mehndi.jpg" },
  ],

  build(ctx) {
    const { scene, TX, camera, api } = ctx;

    /* The photographs are the set; the sky is only there for the loader. */
    scene.background = new THREE.Color(0x03110c);
    if (ctx.actors.sky) ctx.actors.sky.visible = false;

    const aspect = window.innerWidth / Math.max(1, window.innerHeight);
    const plates = [];

    SCENES.forEach((def, index) => {
      const texture = TX[def.texture];
      if (!texture) return;

      const size = coverSize(texture, MAX_DISTANCE, aspect, FOV);
      const material = new THREE.MeshBasicMaterial({
        map: texture,
        color: def.tint,
        transparent: true,
        opacity: index === 0 ? 1 : 0,
        depthWrite: false,
        depthTest: false,
        fog: false,
        toneMapped: false,
      });

      const mesh = new THREE.Mesh(new THREE.PlaneGeometry(1, 1), material);
      mesh.position.set(0, 0, -index * 0.02);
      mesh.scale.set(size.w * MARGIN, size.h * MARGIN, 1);
      mesh.renderOrder = 20 - index;
      mesh.frustumCulled = false;
      scene.add(mesh);
      plates.push({ mesh, texture, def });
    });

    /* Foreground photographic bokeh: a real crop from each photograph, blurred
       and feathered, so the frame has depth rather than a flat caption band. */
    const bokeh = [];
    const addBokeh = (texture, x, y, w, h, rotation, tint, opacity, blur = 18) => {
      if (!texture) return;
      const plate = softPlate(texture, w, h, { color: tint, feather: 0.52, blur });
      plate.position.set(x, y, -3.4);
      plate.rotation.z = rotation;
      plate.material.opacity = opacity;
      plate.material.depthTest = false;
      plate.renderOrder = 40;
      camera.add(plate);
      bokeh.push({
        plate,
        baseRotation: rotation,
        baseOpacity: opacity,
        phase: Math.random() * Math.PI * 2,
      });
    };

    addBokeh(TX.mandap, 2.8, 1.3, 3.8, 5.0, 0.21, 0xd18d72, 0.07, 18);
    addBokeh(TX.mehndi, -2.9, -1.5, 4.5, 3.0, -0.14, 0xe2a68d, 0.055, 22);
    addBokeh(TX.court, 2.3, -1.7, 5.5, 3.2, 0.1, 0xd8b170, 0.05, 26);
    scene.add(camera);

    /* Warm lantern light and a cool emerald edge keep the photographs from
       reading as flat rectangles. Soft enough to sit under the typography. */
    const glows = [];
    const addGlow = (size, color, opacity, x, y, z = -5) => {
      const sprite = glowSprite(size, color, opacity);
      sprite.position.set(x, y, z);
      sprite.material.depthTest = false;
      sprite.renderOrder = 41;
      camera.add(sprite);
      glows.push({ sprite, baseOpacity: opacity, phase: Math.random() * Math.PI * 2 });
    };

    addGlow(9.2, 0xffc77e, 0.075, -4.1, 2.5);
    addGlow(7.2, 0xff9a72, 0.05, 4.4, -1.8, -5.5);

    const dust = buildDust(
      LOW ? 44 : 110,
      { x0: -9, x1: 9, y0: -1.5, y1: 8, z0: -4, z1: 8 },
      0.075,
      0.34,
      0xffd6a0
    );
    dust.renderOrder = 30;
    scene.add(dust);

    /* A light fall of rose petals across the palace film. Kept sparse and
       small so it reads as atmosphere, not a flower storm. */
    const petalGeometry = makePetalGeometry();
    const petalMaterial = new THREE.MeshBasicMaterial({
      color: 0x9e2f3f,
      transparent: true,
      opacity: 0.24,
      side: THREE.DoubleSide,
      depthWrite: false,
      fog: false,
    });
    api.addPetals(
      petalGeometry,
      petalMaterial,
      LOW ? 14 : 34,
      { x0: -9, x1: 9, y0: -2.5, y1: 8, z0: -4, z1: 7 },
      -2.5,
      0.16
    );

    const resize = () => {
      const nextAspect = window.innerWidth / Math.max(1, window.innerHeight);
      plates.forEach(({ mesh, texture }) => {
        const size = coverSize(texture, MAX_DISTANCE, nextAspect, FOV);
        mesh.scale.set(size.w * MARGIN, size.h * MARGIN, 1);
      });
    };
    window.addEventListener("resize", resize);

    setChapter(0);

    return {
      plates,
      bokeh,
      glows,
      dust,
      update(_dt, t) {
        bokeh.forEach((item) => {
          item.plate.rotation.z = item.baseRotation + Math.sin(t * 0.15 + item.phase) * 0.03;
          item.plate.material.opacity = item.baseOpacity + Math.sin(t * 0.28 + item.phase) * 0.012;
        });
        glows.forEach((item) => {
          item.sprite.material.opacity = item.baseOpacity + Math.sin(t * 0.22 + item.phase) * 0.01;
        });
        if (dust) dust.rotation.y = Math.sin(t * 0.03) * 0.04;
      },
      finalState() {
        plates.forEach((plate, index) => {
          plate.mesh.material.opacity = index === 0 ? 1 : 0;
          plate.mesh.position.set(0, 0, -index * 0.02);
        });
        setChapter(0);
      },
      reset() {
        plates.forEach((plate, index) => {
          plate.mesh.material.opacity = index === 0 ? 1 : 0;
          plate.mesh.position.set(0, 0, -index * 0.02);
        });
        setChapter(0);
      },
    };
  },

  timeline(ctx, tl) {
    const { rig, api, actors } = ctx;
    const plates = actors.plates || [];
    const sweep = document.querySelector(".fx-sweep");
    const flash = document.querySelector(".fx-flash");

    /* A narrow light band crosses the frame at each chapter change. It is a
       lighting cue rather than a dissolve, so the photographs keep their
       detail instead of ghosting into each other. */
    const lightCue = (at) => {
      if (sweep) {
        tl.fromTo(
          sweep,
          { xPercent: -210, opacity: 0 },
          { xPercent: 560, opacity: 0.54, duration: 1.75, ease: "power2.inOut" },
          at
        );
        tl.to(sweep, { opacity: 0, duration: 0.45, ease: "sine.out" }, at + 1.35);
      }
      if (flash) {
        tl.fromTo(
          flash,
          { opacity: 0 },
          { opacity: 0.13, duration: 0.18, ease: "sine.out" },
          at
        );
        tl.to(flash, { opacity: 0, duration: 0.72, ease: "sine.in" }, at + 0.18);
      }
    };

    const crossfade = (index, at, duration = 1.35) => {
      if (index > 0 && plates[index - 1]) {
        tl.to(plates[index - 1].mesh.material, {
          opacity: 0,
          duration: duration * 0.42,
          ease: "sine.in",
        }, at);
      }
      if (plates[index]) {
        tl.to(plates[index].mesh.material, {
          opacity: 1,
          duration: duration * 0.88,
          ease: "sine.out",
        }, at + duration * 0.42);
      }
    };

    const pan = (index, at, duration) => {
      const plate = plates[index];
      if (!plate) return;
      tl.to(plate.mesh.position, {
        x: plate.def.pan.x,
        y: plate.def.pan.y,
        duration,
        ease: "sine.inOut",
      }, at);
    };

    const chapter = (index, at) => {
      tl.call(() => setChapter(index), null, at);
    };

    /* 1 — the court, after the last light */
    chapter(0, 0);
    tl.call(() => api.caption(0), null, 0.35);
    tl.to(rig, { pz: 32.4, px: 0.2, py: 0.2, ty: 0.05, duration: 6.2, ease: "sine.inOut" }, 0);
    pan(0, 0, 6.2);

    /* 2 — the jali facade */
    lightCue(6.0);
    crossfade(1, 6.0);
    chapter(1, 6.6);
    tl.call(() => api.caption(1), null, 6.9);
    tl.to(rig, { pz: 28.2, px: -0.2, py: 0.22, ty: 0.04, duration: 6.2, ease: "sine.inOut" }, 6.2);
    pan(1, 6.2, 6.2);

    /* 3 — the rose pavilion */
    lightCue(12.3);
    crossfade(2, 12.3);
    chapter(2, 12.9);
    tl.call(() => api.caption(2), null, 13.2);
    tl.to(rig, { pz: 25.0, px: 0.16, py: 0.26, ty: 0.02, duration: 6.2, ease: "sine.inOut" }, 12.5);
    pan(2, 12.5, 6.2);

    /* 4 — the henna */
    lightCue(18.6);
    crossfade(3, 18.6);
    chapter(3, 19.2);
    tl.call(() => api.caption(3), null, 19.5);
    tl.to(rig, { pz: 21.8, px: -0.22, py: 0.26, ty: 0.03, duration: 6.0, ease: "sine.inOut" }, 18.8);
    pan(3, 18.8, 6.0);

    /* 5 — back to the courtyard for the blessing */
    lightCue(24.7);
    crossfade(4, 24.7);
    chapter(4, 25.3);
    tl.call(() => api.caption(4), null, 25.6);
    tl.to(rig, { pz: 26.2, px: 0.1, py: 0.28, ty: 0.05, duration: 5.8, ease: "sine.inOut" }, 24.9);
    pan(4, 24.9, 5.8);

    /* The court holds, the names arrive, then the final date line. */
    tl.to(rig, { pz: 22.0, px: 0, py: 0.3, ty: 0.06, duration: 6.0, ease: "sine.inOut" }, 28.7);
    tl.call(() => { api.captionsOff(); api.names(true); }, null, 29.5);
    tl.call(() => { api.names(false); api.caption(5); }, null, 32.8);
    tl.to({}, { duration: 3.5 }, 32.8);
  },

  onEnd() {
    document.getElementById("endcard")?.classList.add("is-on");
  },

  finalState(ctx) {
    (ctx.actors.plates || []).forEach((plate, index) => {
      plate.mesh.material.opacity = index === 0 ? 1 : 0;
    });
  },
});

/* ------------------------------------------------------------------ cover */
/* The invitation is DOM, not WebGL, so it can tilt on pointer and open on
   click without adding another 3D scene. */

const cover = document.getElementById("cover");
const card = document.getElementById("invitationCard");

if (cover && card && !window.matchMedia("(prefers-reduced-motion: reduce)").matches) {
  const canHover = window.matchMedia("(hover: hover) and (pointer: fine)").matches;

  if (canHover) {
    cover.addEventListener("pointermove", (event) => {
      const rect = cover.getBoundingClientRect();
      const x = (event.clientX - rect.left) / rect.width - 0.5;
      const y = (event.clientY - rect.top) / rect.height - 0.5;

      card.style.setProperty("--ry", `${(x * 9).toFixed(2)}deg`);
      card.style.setProperty("--rx", `${(-y * 6).toFixed(2)}deg`);
      card.style.setProperty("--glow-x", `${((x + 0.5) * 100).toFixed(1)}%`);
      card.style.setProperty("--glow-y", `${((y + 0.5) * 100).toFixed(1)}%`);
    });

    cover.addEventListener("pointerleave", () => {
      card.style.setProperty("--ry", "0deg");
      card.style.setProperty("--rx", "0deg");
    });
  }

  document.getElementById("enterBtn")?.addEventListener("click", () => {
    cover.classList.add("is-opening");
  });
}

/* Put the end card away when the visitor scrolls back up into the film. */
const endcard = document.getElementById("endcard");
if (endcard) {
  window.addEventListener("scroll", () => {
    const spacer = document.getElementById("film-scroll");
    if (!spacer) return;
    const distance = Math.max(1, spacer.offsetHeight - window.innerHeight);
    if (window.scrollY < distance * 0.965) endcard.classList.remove("is-on");
  }, { passive: true });
}
