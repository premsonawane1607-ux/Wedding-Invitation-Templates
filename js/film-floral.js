/* =========================================================================
   Ahmed & Sara — Floral Romance
   A photographic garden film: ceremony aisle, flower pavilion, roses and the
   bride, closing on the garden at golden hour. The shared film-core engine
   supplies the load, scroll scrub, camera rig, petals and details reveals.
   ========================================================================= */

import {
  boot, THREE, LOW, makePetalGeometry, buildDust, softPlate, glowSprite,
} from "./film-core.js?v=photographic-film-3";

const FOV = 42;
const MAX_DISTANCE = 32;
const MARGIN = 1.18;

const SCENES = [
  {
    key: "garden",
    file: "garden_ceremony.jpg",
    tint: 0xf4e7d8,
    pan: { x: -1.35, y: -0.45 },
  },
  {
    key: "pavilion",
    file: "floral_plate.jpg",
    tint: 0xf0e2d1,
    pan: { x: 0.85, y: -0.55 },
  },
  {
    key: "roses",
    file: "roses.jpg",
    tint: 0xf3dbd5,
    pan: { x: -0.7, y: 0.5 },
  },
  {
    key: "bride",
    file: "bride_bouquet.jpg",
    tint: 0xf4ded2,
    pan: { x: 0.35, y: -0.45 },
  },
  {
    /* The garden again, from a different crop, for the closing names. */
    key: "vows",
    file: "garden_ceremony.jpg",
    tint: 0xf0dcc4,
    pan: { x: 1.15, y: 0.35 },
  },
];

/* Scale a photo plane to cover the view at the furthest camera distance. */
function coverSize(texture, distance, aspect, fov) {
  const viewH = 2 * distance * Math.tan((fov * Math.PI) / 360);
  const viewW = viewH * aspect;
  const image = texture.image || {};
  const imageAspect = (image.width || 1600) / (image.height || 1067);

  if (imageAspect > aspect) return { w: viewH * imageAspect, h: viewH };
  return { w: viewW, h: viewW / imageAspect };
}

boot({
  hdri: "dawn_sky_1k.hdr",
  skyTint: 0xf1d9b8,
  exposure: 0.88,
  fog: { color: 0xf2e3d1, density: 0.0028 },
  bloom: { strength: 0.16, radius: 0.7, threshold: 0.95 },
  shadows: false,
  sway: 0.06,
  skySpin: 0,
  readyText: "The garden is ready",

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
    /* Only used for the soft floral bokeh in the foreground. */
    { key: "petals", file: "rose_petals.jpg" },
  ],

  build(ctx) {
    const { scene, TX, camera, api } = ctx;

    /* Cream behind the plates; visible only for a breath during a cut. */
    scene.background = new THREE.Color(0xf2e3d1);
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

    /* Foreground bokeh made from the real rose and petal photographs. */
    const bokeh = [];
    const addBokeh = (texture, x, y, w, h, rotation, tint, opacity) => {
      if (!texture) return;
      const plate = softPlate(texture, w, h, { color: tint, feather: 0.52, blur: 16 });
      plate.position.set(x, y, -3.2);
      plate.rotation.z = rotation;
      plate.material.opacity = opacity;
      plate.material.depthTest = false;
      plate.renderOrder = 30;
      camera.add(plate);
      bokeh.push({
        plate,
        baseRotation: rotation,
        baseOpacity: opacity,
        phase: Math.random() * Math.PI * 2,
      });
    };
    addBokeh(TX.roses, -2.45, -1.15, 4.4, 3.0, -0.4, 0x9a6a5f, 0.15);
    addBokeh(TX.petals, 2.65, 1.25, 3.8, 4.6, 0.28, 0x9d5b60, 0.1);
    scene.add(camera);

    /* A little warm light at the edges, like sun through the leaves. */
    const glows = [];
    const addGlow = (size, color, opacity, x, y, z = -5) => {
      const sprite = glowSprite(size, color, opacity);
      sprite.position.set(x, y, z);
      sprite.material.depthTest = false;
      sprite.renderOrder = 31;
      camera.add(sprite);
      glows.push({ sprite, baseOpacity: opacity, phase: Math.random() * Math.PI * 2 });
    };
    addGlow(7.0, 0xffe4bf, 0.1, -3.4, 2.5);
    addGlow(5.2, 0xffd9c4, 0.07, 3.8, -2.1, -5.5);

    const dust = buildDust(
      LOW ? 50 : 120,
      { x0: -8, x1: 8, y0: -1, y1: 8, z0: -4, z1: 8 },
      0.08, 0.38, 0xffefd7
    );
    dust.renderOrder = 21;
    scene.add(dust);

    const petalGeo = makePetalGeometry();
    const petalMat = new THREE.MeshBasicMaterial({
      map: TX.petalBlush || null,
      color: 0xe5b5b0,
      transparent: true,
      opacity: 0.78,
      alphaTest: 0.35,
      side: THREE.DoubleSide,
      depthWrite: false,
    });
    const petals = api.addPetals(
      petalGeo,
      petalMat,
      LOW ? 46 : 90,
      { x0: -7, x1: 7, y0: 1, y1: 11, z0: -3, z1: 6 },
      0.4,
      0.3
    );
    petals.renderOrder = 22;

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
          item.plate.rotation.z = item.baseRotation + Math.sin(t * 0.16 + item.phase) * 0.028;
          item.plate.material.opacity = item.baseOpacity + Math.sin(t * 0.3 + item.phase) * 0.014;
        });
        glows.forEach((item) => {
          item.sprite.material.opacity = item.baseOpacity + Math.sin(t * 0.24 + item.phase) * 0.012;
        });
        if (dust) dust.rotation.y = Math.sin(t * 0.035) * 0.04;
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

    /* A soft cut through cream paper. A long dissolve would ghost two
       real photographs together; this reads like a page turning. */
    const crossfade = (index, at, duration = 1.25) => {
      if (!plates[index]) return;
      if (index > 0 && plates[index - 1]) {
        tl.to(plates[index - 1].mesh.material, {
          opacity: 0, duration: duration * 0.42, ease: "sine.in",
        }, at);
      }
      tl.to(plates[index].mesh.material, {
        opacity: 1, duration: duration * 0.86, ease: "sine.out",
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

    /* 1 — the garden gate */
    tl.call(() => api.caption(0), null, 0.4);
    tl.to(rig, { pz: 27.4, py: 1.36, ty: 1.5, duration: 6.4, ease: "sine.inOut" }, 0);
    pan(0, 0, 6.4);

    /* 2 — the flower aisle */
    crossfade(1, 5.6);
    tl.call(() => api.caption(1), null, 6.5);
    tl.to(rig, { pz: 24.3, px: 0.22, py: 1.44, ty: 1.56, duration: 6.6, ease: "sine.inOut" }, 5.8);
    pan(1, 5.8, 6.6);

    /* 3 — the roses */
    crossfade(2, 11.4);
    tl.call(() => api.caption(2), null, 12.3);
    tl.to(rig, { pz: 21.8, px: -0.1, py: 1.5, ty: 1.63, duration: 6.4, ease: "sine.inOut" }, 11.6);
    pan(2, 11.6, 6.4);

    /* 4 — the bride */
    crossfade(3, 17.2);
    tl.call(() => api.caption(3), null, 18.1);
    tl.to(rig, { pz: 19.5, px: 0.16, py: 1.56, ty: 1.72, duration: 6.2, ease: "sine.inOut" }, 17.4);
    pan(3, 17.4, 6.2);

    /* 5 — the garden at golden hour */
    crossfade(4, 22.8);
    tl.call(() => api.caption(4), null, 23.7);
    tl.to(rig, { pz: 18.4, px: -0.14, py: 1.6, ty: 1.8, duration: 4.8, ease: "sine.inOut" }, 23);
    pan(4, 23, 4.8);

    /* Names over the garden, then the date line. */
    tl.to(rig, { pz: 16.8, px: 0, py: 1.64, ty: 1.9, duration: 6.2, ease: "sine.inOut" }, 27.2);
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
/* The invitation card is DOM, so it can tilt on pointer and open on click
   without adding another WebGL scene. */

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
