/* =========================================================================
   Modern Elegance — "Reflections at Dusk"
   A dark stone terrace, a black reflecting pool, floating candles and two
   monoliths that slide apart. No flowers, no gold arches: geometry, water
   and light. Cool, architectural, editorial.
   ========================================================================= */

import { Reflector } from "three/addons/objects/Reflector.js";
import {
  boot, THREE, LOW, rand, buildDust, makePetalGeometry,
} from "./film-core.js";

boot({
  hdri: "dusk_sky_1k.hdr",
  skyTint: 0xb9b0c8,
  exposure: 0.86,
  fog: { color: 0x0a0d14, density: 0.009 },
  bloom: { strength: 0.3, radius: 0.55, threshold: 1.0 },
  shadows: !LOW,
  sway: 0.07,
  readyText: "The terrace is ready",
  skyRotation: 1.4,
  rig: { px: 0, py: 1.35, pz: 22, tx: 0, ty: 3.4, tz: -18, fov: 45 },

  textures: [
    { key: "stone", file: "dark_stone_diff.jpg", repeat: 6 },
    { key: "marble", file: "marble_diff.jpg", repeat: 10 },
    { key: "petalIvory", file: "petal_sprite_ivory.webp" },
  ],
  plates: [{ key: "city", file: "city_plate.jpg" }],

  build(ctx) {
    const { scene, TX } = ctx;

    scene.add(new THREE.HemisphereLight(0x9fb0c8, 0x090b10, 0.55));
    const moon = new THREE.DirectionalLight(0xb9c8e6, 0.9);
    moon.position.set(-18, 26, 16);
    moon.castShadow = !LOW;
    if (!LOW) {
      moon.shadow.mapSize.set(1024, 1024);
      moon.shadow.camera.left = -24;
      moon.shadow.camera.right = 24;
      moon.shadow.camera.top = 26;
      moon.shadow.camera.bottom = -8;
      moon.shadow.camera.far = 120;
      moon.shadow.bias = -0.0005;
    }
    scene.add(moon);

    /* stone terrace */
    const stoneMat = new THREE.MeshStandardMaterial({
      map: TX.stone || null,
      color: 0x8d8f92,
      roughness: 0.62,
      metalness: 0.12,
      envMapIntensity: 0.8,
    });
    if (!TX.stone) stoneMat.color.set(0x3a3d42);
    const terrace = new THREE.Mesh(new THREE.PlaneGeometry(300, 300), stoneMat);
    terrace.rotation.x = -Math.PI / 2;
    terrace.receiveShadow = true;
    scene.add(terrace);

    /* the reflecting pool */
    const poolGeo = new THREE.PlaneGeometry(30, 52);
    let pool;
    if (!LOW) {
      pool = new Reflector(poolGeo, {
        clipBias: 0.003,
        textureWidth: LOW ? 512 : 1024,
        textureHeight: LOW ? 512 : 1024,
        color: 0x3b4250,
      });
    } else {
      pool = new THREE.Mesh(poolGeo, new THREE.MeshStandardMaterial({
        color: 0x11151c, metalness: 0.9, roughness: 0.08, envMapIntensity: 1.6,
      }));
    }
    pool.rotation.x = -Math.PI / 2;
    pool.position.set(0, 0.04, -10);
    scene.add(pool);

    /* dark water body beneath, so edges never show sky */
    const waterBody = new THREE.Mesh(
      new THREE.PlaneGeometry(30, 52),
      new THREE.MeshStandardMaterial({ color: 0x070a0e, roughness: 0.25, metalness: 0.5 })
    );
    waterBody.rotation.x = -Math.PI / 2;
    waterBody.position.set(0, 0.02, -10);
    scene.add(waterBody);

    /* champagne coping around the pool */
    const brass = new THREE.MeshStandardMaterial({
      color: 0xc9b79a, metalness: 1, roughness: 0.34, envMapIntensity: 1.5,
    });
    const edge = (w, d, x, z) => {
      const m = new THREE.Mesh(new THREE.BoxGeometry(w, 0.12, d), brass);
      m.position.set(x, 0.06, z);
      scene.add(m);
    };
    edge(30.5, 0.22, 0, 16.1);
    edge(30.5, 0.22, 0, -36.1);
    edge(0.22, 52.4, -15.2, -10);
    edge(0.22, 52.4, 15.2, -10);

    /* two monoliths that part */
    const monolithMat = new THREE.MeshStandardMaterial({
      map: TX.stone || null,
      color: 0x53555a,
      roughness: 0.58,
      metalness: 0.2,
      envMapIntensity: 0.42,
    });
    const slabs = [];
    [-1, 1].forEach((side) => {
      const slab = new THREE.Mesh(new THREE.BoxGeometry(2.9, 10.4, 1.35), monolithMat);
      slab.position.set(side * 2.55, 5.2, -18);
      slab.castShadow = !LOW;
      scene.add(slab);
      slabs.push(slab);

      const inner = new THREE.Mesh(new THREE.BoxGeometry(0.08, 10.2, 1.4), brass);
      inner.position.set(side * 1.12, 5.2, -18);
      scene.add(inner);
    });
    const lintel = new THREE.Mesh(new THREE.BoxGeometry(8.4, 0.34, 1.5), brass);
    lintel.position.set(0, 10.6, -18);
    scene.add(lintel);

    /* glass panels along the terrace */
    const glassMat = new THREE.MeshPhysicalMaterial({
      color: 0xdfe8f2,
      metalness: 0,
      roughness: 0.06,
      transparent: true,
      opacity: 0.1,
      envMapIntensity: 2.2,
      side: THREE.DoubleSide,
      depthWrite: false,
    });
    for (let i = 0; i < 8; i++) {
      const side = i % 2 ? 1 : -1;
      const panel = new THREE.Mesh(new THREE.PlaneGeometry(2.6, 5.2), glassMat);
      panel.position.set(side * 9.4, 2.6, 10 - Math.floor(i / 2) * 8);
      panel.rotation.y = side * 0.35;
      scene.add(panel);
    }

    /* the city, far off in the mist */
    if (TX.city) {
      const city = new THREE.Mesh(
        new THREE.PlaneGeometry(110, 62),
        new THREE.MeshBasicMaterial({ map: TX.city, fog: true })
      );
      /* the photo is 16:9: sit the skyline on the terrace horizon and let the
         terrace hide the lower part of the frame */
      city.position.set(0, 3, -95);
      scene.add(city);
    }

    /* floating candles */
    const candleMat = new THREE.MeshStandardMaterial({
      color: 0xf6eddc, roughness: 0.6, metalness: 0,
    });
    const flameMat = new THREE.MeshBasicMaterial({ color: 0xffc178, fog: false });
    const flames = [];
    const flicker = [];
    for (let i = 0; i < 18; i++) {
      const side = i % 2 ? 1 : -1;
      const z = 12 - Math.floor(i / 2) * 5.4;
      const x = side * (3.4 + rand(-0.5, 0.5));

      const jar = new THREE.Mesh(new THREE.CylinderGeometry(0.16, 0.19, 0.34, 12), candleMat);
      jar.position.set(x, 0.17, z);
      scene.add(jar);

      const flame = new THREE.Mesh(new THREE.ConeGeometry(0.055, 0.2, 8), flameMat);
      flame.position.set(x, 0.46, z);
      scene.add(flame);
      flames.push(flame);
      flicker.push({ base: rand(0.85, 1.25), speed: rand(4, 9), phase: rand(0, 6.28) });
    }

    const poolLight = new THREE.PointLight(0xffb877, 16, 30, 2);
    poolLight.position.set(0, 1.6, -4);
    scene.add(poolLight);
    const poolLight2 = new THREE.PointLight(0xffc98e, 20, 28, 2);
    poolLight2.position.set(0, 1.4, -22);
    scene.add(poolLight2);

    /* thin light lines along the pool */
    const lineMat = new THREE.MeshBasicMaterial({ color: 0xffd7a6, fog: false });
    [-1, 1].forEach((side) => {
      const line = new THREE.Mesh(new THREE.BoxGeometry(0.035, 0.02, 50), lineMat);
      line.position.set(side * 15, 0.03, -10);
      scene.add(line);
    });

    /* a few ivory petals on the water, the only soft thing here */
    const petalGeo = makePetalGeometry();
    const petalMat = new THREE.MeshStandardMaterial({
      map: TX.petalIvory || null,
      color: 0xfff3e6,
      roughness: 0.6,
      side: THREE.DoubleSide,
      transparent: true,
      alphaTest: 0.32,
    });
    ctx.api.addPetals(
      petalGeo, petalMat, LOW ? 60 : 130,
      { x0: -12, x1: 12, y0: 0.4, y1: 11, z0: -30, z1: 10 },
      0.05,
      0.42
    );

    scene.add(buildDust(LOW ? 60 : 130, { x0: -14, x1: 14, y0: 0.5, y1: 10, z0: -40, z1: 14 }, 0.1, 0.35, 0xcfe0ff));

    return {
      slabs,
      finalState() {
        slabs[0].position.x = -6.6;
        slabs[1].position.x = 6.6;
      },
      reset() {
        slabs[0].position.x = -2.55;
        slabs[1].position.x = 2.55;
      },
      update(dt, t) {
        flames.forEach((f, i) => {
          const fl = flicker[i];
          const s = 0.85 + Math.sin(t * fl.speed + fl.phase) * 0.12 + Math.sin(t * fl.speed * 2.3) * 0.05;
          f.scale.set(1, s, 1);
          f.position.y = 0.46 + Math.sin(t * 1.6 + fl.phase) * 0.008;
        });
        poolLight.intensity = 24 + Math.sin(t * 2.1) * 3;
        poolLight2.intensity = 18 + Math.sin(t * 1.7 + 1) * 2.5;
      },
    };
  },

  timeline(ctx, tl) {
    const { rig, api, actors } = ctx;
    const [left, right] = actors.slabs;

    tl.call(() => api.caption(0), null, 0.5);
    tl.to(rig, { py: 1.55, pz: 15, ty: 3.2, duration: 6.0 }, 0);
    tl.to(rig, { py: 1.7, pz: 5, ty: 3.6, fov: 43, duration: 4.6 }, 6.0);

    tl.call(() => api.caption(1), null, 8.0);
    tl.to(left.position, { x: -6.6, duration: 4.2, ease: "power2.inOut" }, 9.4);
    tl.to(right.position, { x: 6.6, duration: 4.2, ease: "power2.inOut" }, 9.4);

    tl.call(() => api.caption(2), null, 12.2);
    tl.to(rig, { py: 2.05, pz: -6, ty: 3.4, duration: 5.8 }, 12.6);

    /* through the gap and out over the city */
    tl.to(rig, { px: 0.4, py: 2.35, pz: -27, ty: 4.2, tz: -62, duration: 6.4 }, 18.4);
    tl.call(() => { api.captionsOff(); api.names(true); }, null, 22.4);

    tl.to(rig, { px: -1.6, pz: -21, py: 2.6, ty: 5.0, duration: 9.0 }, 27.0);
    tl.call(() => api.names(false), null, 28.6);
    tl.call(() => api.caption(3), null, 29.0);
    tl.to({}, { duration: 3.6 }, 29.0);
  },
});
