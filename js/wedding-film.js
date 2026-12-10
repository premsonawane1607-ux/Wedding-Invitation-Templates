/* =========================================================================
   Ayesha & Armaan — Cinematic Palace
   A photographic film cut from real Jaipur palace, mandap and rose plates.
   The shared film-core engine supplies the scroll scrub, loader, camera rig,
   petals, bloom and details reveals. This module supplies the photographic
   set and its camera choreography.
   ========================================================================= */

import {
  boot, THREE, LOW, makePetalGeometry, buildDust, softPlate, glowSprite,
} from "./film-core.js?v=photographic-film-3";

const FOV = 42;
const MAX_DISTANCE = 32;   /* camera z at the opening frame */
const MARGIN = 1.18;       /* overscan so pans never expose an edge */

const SCENES = [
  {
    key: "courtyard",
    file: "cinematic/palace-courtyard.jpg",
    tint: 0xd6c3a8,
    pan: { x: -1.35, y: -0.45 },
  },
  {
    key: "hall",
    file: "floral_hall.jpg",
    tint: 0xcdb99e,
    pan: { x: 0.8, y: -0.6 },
  },
  {
    key: "mandap",
    file: "mandap.jpg",
    tint: 0xffe0ca,
    pan: { x: 0.6, y: -0.85 },
  },
  {
    key: "roses",
    file: "cinematic/roses.jpg",
    tint: 0xe4bdb0,
    pan: { x: -0.75, y: 0.55 },
  },
  {
    key: "bride",
    file: "bride_bouquet.jpg",
    tint: 0xf0d0bc,
    pan: { x: 0.35, y: -0.5 },
  },
];

/* Scale a photo plane so it exactly covers the view at its farthest camera
   distance. The camera then moves closer for the push-in. */
function coverSize(texture, distance, aspect, fov) {
  const viewH = 2 * distance * Math.tan((fov * Math.PI) / 360);
  const viewW = viewH * aspect;
  const image = texture.image || {};
  const imageAspect = (image.width || 1600) / (image.height || 1067);

  if (imageAspect > aspect) return { w: viewH * imageAspect, h: viewH };
  return { w: viewW, h: viewW / imageAspect };
}

boot({
  hdri: "dusk_sky_1k.hdr",
  skyTint: 0x263a30,
  exposure: 1,
  fog: { color: 0x03120c, density: 0.0032 },
  bloom: { strength: 0.22, radius: 0.72, threshold: 0.9 },
  shadows: false,
  sway: 0.055,
  skySpin: 0,
  readyText: "The palace is ready",

  rig: {
    px: 0, py: 1.3, pz: MAX_DISTANCE,
    tx: 0, ty: 1.55, tz: 0,
    fov: FOV,
  },

  textures: [
    { key: "petalBlush", file: "petal_blush.png" },
  ],

  plates: [
    ...SCENES.map((scene) => ({ key: scene.key, file: scene.file })),
    /* Used only for the soft floral bokeh in the foreground. */
    { key: "bouquet", file: "cinematic/bouquet.jpg" },
  ],

  build(ctx) {
    const { scene, TX, camera, api } = ctx;

    /* The photographic plates supply the background; a HDRI sky behind them
       would only leak through while the film is crossfading. */
    scene.background = new THREE.Color(0x03120c);
    if (ctx.actors.sky) ctx.actors.sky.visible = false;

    const aspect = window.innerWidth / Math.max(1, window.innerHeight);
    const plates = [];

    SCENES.forEach((def, index) => {
      const texture = TX[def.key];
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
      mesh.renderOrder = 10 - index;
      scene.add(mesh);

      plates.push({ mesh, texture, def });
    });

    /* Foreground floral bokeh, parented to the lens. These are the same real
       flower plates, blurred hard and kept almost transparent. */
    const bokeh = [];
    const addBokeh = (texture, x, y, w, h, rotation, tint, opacity) => {
      if (!texture) return;
      const plate = softPlate(texture, w, h, { color: tint, feather: 0.5, blur: 14 });
      plate.position.set(x, y, -3.2);
      plate.rotation.z = rotation;
      plate.material.opacity = opacity;
      plate.material.depthTest = false;
      plate.renderOrder = 30;
      camera.add(plate);
      bokeh.push({ plate, baseRotation: rotation, baseOpacity: opacity, phase: Math.random() * Math.PI * 2 });
    };
    addBokeh(TX.roses, -2.35, -1.15, 4.4, 3.0, -0.4, 0x8e4038, 0.18);
    addBokeh(TX.bouquet, 2.6, 1.3, 3.8, 5.0, 0.28, 0x6d2e2a, 0.12);
    scene.add(camera);

    /* Warm lens leaks at the corners. */
    const glows = [];
    const addGlow = (size, color, opacity, x, y, z = -5) => {
      const sprite = glowSprite(size, color, opacity);
      sprite.position.set(x, y, z);
      sprite.material.depthTest = false;
      sprite.renderOrder = 31;
      camera.add(sprite);
      glows.push({ sprite, baseOpacity: opacity, phase: Math.random() * Math.PI * 2 });
    };
    addGlow(7.2, 0xffc98a, 0.13, -3.4, 2.5);
    addGlow(5.4, 0xffd7a8, 0.08, 3.8, -2.1, -5.5);

    const dust = buildDust(
      LOW ? 60 : 140,
      { x0: -8, x1: 8, y0: -1, y1: 8, z0: -4, z1: 8 },
      0.09, 0.42, 0xffd7a0
    );
    dust.renderOrder = 21;
    scene.add(dust);

    const petalGeo = makePetalGeometry();
    const petalMat = new THREE.MeshBasicMaterial({
      map: TX.petalBlush || null,
      color: 0xe0a49c,
      transparent: true,
      opacity: 0.9,
      alphaTest: 0.35,
      side: THREE.DoubleSide,
      depthWrite: false,
    });
    const petals = api.addPetals(
      petalGeo,
      petalMat,
      LOW ? 70 : 140,
      { x0: -7, x1: 7, y0: 1, y1: 11, z0: -3, z1: 6 },
      0.4,
      0.34
    );
    petals.renderOrder = 22;

    /* Re-fit the plates if the viewport changes; the timeline only animates
       camera distance and lateral pan, so direct resizing is safe. */
    window.addEventListener("resize", () => {
      const nextAspect = window.innerWidth / Math.max(1, window.innerHeight);
      plates.forEach(({ mesh, texture }) => {
        const size = coverSize(texture, MAX_DISTANCE, nextAspect, FOV);
        mesh.scale.set(size.w * MARGIN, size.h * MARGIN, 1);
      });
    });

    return {
      plates,
      bokeh,
      glows,
      dust,
      update(_dt, t) {
        bokeh.forEach((item) => {
          item.plate.rotation.z = item.baseRotation + Math.sin(t * 0.18 + item.phase) * 0.03;
          item.plate.material.opacity = item.baseOpacity + Math.sin(t * 0.36 + item.phase) * 0.018;
        });
        glows.forEach((item) => {
          item.sprite.material.opacity = item.baseOpacity + Math.sin(t * 0.28 + item.phase) * 0.015;
        });
        if (dust) dust.rotation.y = Math.sin(t * 0.04) * 0.05;
      },
      finalState() {
        plates.forEach((plate, index) => {
          plate.mesh.material.opacity = index === 0 ? 1 : 0;
        });
      },
    };
  },

  timeline(ctx, tl) {
    const { rig, api, actors } = ctx;
    const plates = actors.plates;

    /* Dip through shadow between plates. A long dissolve would ghost two
       different courtyards on top of each other; a brief black breath is
       cleaner and reads like a cut in a film. */
    const crossfade = (index, at, duration = 1.2) => {
      if (!plates[index]) return;
      if (index > 0 && plates[index - 1]) {
        tl.to(plates[index - 1].mesh.material, {
          opacity: 0, duration: duration * 0.45, ease: "sine.in",
        }, at);
      }
      tl.to(plates[index].mesh.material, {
        opacity: 1, duration: duration * 0.85, ease: "sine.out",
      }, at + duration * 0.5);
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

    /* 1 — the courtyard at first light */
    tl.call(() => api.caption(0), null, 0.4);
    tl.to(rig, { pz: 27.6, py: 1.38, ty: 1.5, duration: 6.4, ease: "sine.inOut" }, 0);
    pan(0, 0, 6.4);

    /* 2 — the Durbar Hall */
    crossfade(1, 5.6);
    tl.call(() => api.caption(1), null, 6.5);
    tl.to(rig, { pz: 24.4, px: 0.26, py: 1.46, ty: 1.56, duration: 6.6, ease: "sine.inOut" }, 5.8);
    pan(1, 5.8, 6.6);

    /* 3 — the rose mandap */
    crossfade(2, 11.4);
    tl.call(() => api.caption(2), null, 12.3);
    tl.to(rig, { pz: 22, px: 0, py: 1.52, ty: 1.62, duration: 6.4, ease: "sine.inOut" }, 11.6);
    pan(2, 11.6, 6.4);

    /* 4 — roses, close enough to touch */
    crossfade(3, 17.2);
    tl.call(() => api.caption(3), null, 18.1);
    tl.to(rig, { pz: 19.8, px: -0.18, py: 1.58, ty: 1.72, duration: 6.2, ease: "sine.inOut" }, 17.4);
    pan(3, 17.4, 6.2);

    /* 5 — the bride and the names */
    crossfade(4, 22.8);
    tl.call(() => api.caption(4), null, 23.7);
    tl.to(rig, { pz: 18.1, px: 0.12, py: 1.62, ty: 1.8, duration: 4.8, ease: "sine.inOut" }, 23);
    pan(4, 23, 4.8);

    tl.to(rig, { pz: 16.8, px: 0, py: 1.66, ty: 1.92, duration: 6.2, ease: "sine.inOut" }, 27.2);
    tl.call(() => { api.captionsOff(); api.names(true); }, null, 27.6);
    tl.call(() => { api.names(false); api.caption(5); }, null, 30.8);
    tl.to({}, { duration: 3 }, 30.8);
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
/* The invitation card is DOM, so it can be animated on load and on click
   without adding another WebGL scene. Pointer tilt is desktop-only. */

const cover = document.getElementById("cover");
const card = document.getElementById("invitationCard");

if (cover && card && !window.matchMedia("(prefers-reduced-motion: reduce)").matches) {
  const canHover = window.matchMedia("(hover: hover) and (pointer: fine)").matches;

  if (canHover) {
    cover.addEventListener("pointermove", (event) => {
      const rect = cover.getBoundingClientRect();
      const x = (event.clientX - rect.left) / rect.width - 0.5;
      const y = (event.clientY - rect.top) / rect.height - 0.5;

      card.style.setProperty("--ry", `${(x * 11).toFixed(2)}deg`);
      card.style.setProperty("--rx", `${(-y * 8).toFixed(2)}deg`);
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

/* When the visitor scrolls back up out of the film, put the end card away so
   the film chrome can return cleanly. */
const endcard = document.getElementById("endcard");
if (endcard) {
  window.addEventListener("scroll", () => {
    const spacer = document.getElementById("film-scroll");
    if (!spacer) return;
    const distance = Math.max(1, spacer.offsetHeight - window.innerHeight);
    if (window.scrollY < distance * 0.965) endcard.classList.remove("is-on");
  }, { passive: true });
}
