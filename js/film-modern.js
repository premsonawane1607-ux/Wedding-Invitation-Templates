/* =========================================================================
   Modern Elegance — "Reflections at Dusk"
   A dark stone terrace, a black reflecting pool, floating candles and two
   monoliths that slide apart. No flowers, no gold arches: geometry, water
   and light. Cool, architectural, editorial.
   ========================================================================= */

import { Reflector } from "three/addons/objects/Reflector.js";
import {
  boot, THREE, LOW, rand, buildDust, makePetalGeometry,
  studioEnvironment, groundContact, glowSprite, softPlate,
} from "./film-core.js";

boot({
  hdri: "dusk_sky_1k.hdr",
  skyTint: 0xb9b0c8,
  exposure: 0.8,
  fog: { color: 0x0a0d14, density: 0.0068 },
  bloom: { strength: 0.22, radius: 0.5, threshold: 1.0 },
  shadows: !LOW,
  sway: 0.07,
  readyText: "The terrace is ready",
  skyRotation: 1.4,
  rig: { px: 0, py: 1.35, pz: 22, tx: 0, ty: 3.4, tz: -18, fov: 45 },

  textures: [
    { key: "stone", file: "dark_stone_diff.jpg", repeat: 6 },
    { key: "stoneNor", file: "dark_stone_nor.jpg", srgb: false, repeat: 6 },
    { key: "stoneRough", file: "dark_stone_rough.jpg", srgb: false, repeat: 6 },
    { key: "marble", file: "marble_diff.jpg", repeat: 10 },
    { key: "marbleRough", file: "marble_rough.jpg", srgb: false, repeat: 10 },
    { key: "waterNor", file: "water_nor.jpg", srgb: false, repeat: 6 },
    { key: "petalIvory", file: "petal_ivory.png" },
  ],
  plates: [{ key: "city", file: "city_plate.jpg" }],

  build(ctx) {
    const { scene, TX, renderer } = ctx;

    /* studio reflections: champagne key, cool dusk fill — without this the
       brass was only ever lit by a darkening sky and read as flat brown */
    scene.environment = studioEnvironment(renderer, {
      key: 0xffdcb0,
      fill: 0x9fb8dd,
      bounce: 0x2a2f38,
      horizon: 0xffc98e,
      sky: 0x2b3546,
      keyPower: 2.4,
      fillPower: 1.2,
    });

    scene.add(new THREE.HemisphereLight(0x9fb0c8, 0x090b10, 0.5));
    const moon = new THREE.DirectionalLight(0xb9c8e6, 0.9);
    moon.position.set(-18, 26, 16);
    moon.castShadow = !LOW;
    if (!LOW) {
      moon.shadow.mapSize.set(2048, 2048);
      moon.shadow.camera.left = -24;
      moon.shadow.camera.right = 24;
      moon.shadow.camera.top = 26;
      moon.shadow.camera.bottom = -8;
      moon.shadow.camera.far = 120;
      moon.shadow.bias = -0.0005;
      moon.shadow.radius = 2.2;
    }
    scene.add(moon);

    /* warm champagne rim from the pool side keeps the monoliths from
       merging into the night */
    const rim = new THREE.DirectionalLight(0xffcf9e, 0.55);
    rim.position.set(10, 8, -30);
    scene.add(rim);

    /* stone terrace */
    const stoneMat = new THREE.MeshStandardMaterial({
      map: TX.stone || null,
      normalMap: TX.stoneNor || null,
      roughnessMap: TX.stoneRough || null,
      normalScale: new THREE.Vector2(0.7, 0.7),
      color: TX.stone ? 0xffffff : 0x3a3d42,
      roughness: 0.58,
      metalness: 0.16,
      envMapIntensity: 0.7,
    });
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
        textureWidth: 1024,
        textureHeight: 1024,
        color: 0x22282f,
      });
    } else {
      pool = new THREE.Mesh(poolGeo, new THREE.MeshStandardMaterial({
        color: 0x11151c, metalness: 0.9, roughness: 0.08, envMapIntensity: 1.6,
      }));
    }
    pool.rotation.x = -Math.PI / 2;
    pool.position.set(0, 0.04, -10);
    scene.add(pool);

    /* a thin shimmer plane over the mirror so the water is never a perfect
       sheet of glass — this is what makes it read as water rather than chrome */
    const shimmerMat = new THREE.MeshStandardMaterial({
      normalMap: TX.waterNor || null,
      normalScale: new THREE.Vector2(0.55, 0.55),
      color: 0x0b1017,
      metalness: 0.95,
      roughness: 0.06,
      transparent: true,
      opacity: TX.waterNor ? 0.16 : 0,
      envMapIntensity: 0.9,
      depthWrite: false,
    });
    const shimmer = new THREE.Mesh(poolGeo, shimmerMat);
    shimmer.rotation.x = -Math.PI / 2;
    shimmer.position.set(0, 0.055, -10);
    scene.add(shimmer);
    if (TX.waterNor) {
      TX.waterNor.wrapS = TX.waterNor.wrapT = THREE.RepeatWrapping;
      TX.waterNor.repeat.set(6, 10);
    }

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
      color: 0xc9b79a, metalness: 1, roughness: 0.36, envMapIntensity: 1.35,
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
      normalMap: TX.stoneNor || null,
      roughnessMap: TX.stoneRough || null,
      color: TX.stone ? 0x64676c : 0x4a4c51,
      roughness: 0.5,
      metalness: 0.22,
      envMapIntensity: 0.55,
    });
    const slabs = [];
    [-1, 1].forEach((side) => {
      const slab = new THREE.Mesh(new THREE.BoxGeometry(2.9, 10.4, 1.35), monolithMat);
      slab.position.set(side * 2.55, 5.2, -18);
      slab.castShadow = !LOW;
      slab.receiveShadow = !LOW;
      scene.add(slab);
      slabs.push(slab);

      const inner = new THREE.Mesh(new THREE.BoxGeometry(0.08, 10.2, 1.4), brass);
      inner.position.set(side * 1.12, 5.2, -18);
      scene.add(inner);

      const contact = groundContact(6, 4.2, { opacity: 0.7 });
      contact.position.set(side * 2.55, 0.07, -18);
      scene.add(contact);
    });
    const lintel = new THREE.Mesh(new THREE.BoxGeometry(8.4, 0.34, 1.5), brass);
    lintel.position.set(0, 10.6, -18);
    scene.add(lintel);

    /* glass panels along the terrace, brass framed */
    const glassMat = new THREE.MeshPhysicalMaterial({
      color: 0xdfe8f2,
      metalness: 0,
      roughness: 0.05,
      transparent: true,
      opacity: 0.12,
      envMapIntensity: 1.6,
      side: THREE.DoubleSide,
      depthWrite: false,
    });
    const panelGeo = new THREE.PlaneGeometry(2.6, 5.2);
    const panelData = [];
    for (let i = 0; i < 8; i++) {
      const side = i % 2 ? 1 : -1;
      const z = 10 - Math.floor(i / 2) * 8;
      const ry = side * 0.35;
      const panel = new THREE.Mesh(panelGeo, glassMat);
      panel.position.set(side * 9.4, 2.6, z);
      panel.rotation.y = ry;
      scene.add(panel);
      panelData.push({ x: side * 9.4, z, ry });
    }

    /* mullions: one instanced unit box, scaled per bar */
    const mullionGeo = new THREE.BoxGeometry(1, 1, 1);
    const mullions = new THREE.InstancedMesh(mullionGeo, brass, panelData.length * 3);
    const mm = new THREE.Matrix4();
    const mq = new THREE.Quaternion();
    const me = new THREE.Euler();
    const mv = new THREE.Vector3();
    const ms = new THREE.Vector3();
    let mi = 0;
    panelData.forEach((p) => {
      me.set(0, p.ry, 0);
      mq.setFromEuler(me);
      [-1.3, 1.3].forEach((offset) => {
        mv.set(p.x + Math.cos(p.ry) * offset, 2.6, p.z - Math.sin(p.ry) * offset);
        ms.set(0.05, 5.2, 0.05);
        mm.compose(mv, mq, ms);
        mullions.setMatrixAt(mi++, mm);
      });
      mv.set(p.x, 5.2, p.z);
      ms.set(2.6, 0.05, 0.05);
      mm.compose(mv, mq, ms);
      mullions.setMatrixAt(mi++, mm);
    });
    mullions.instanceMatrix.needsUpdate = true;
    scene.add(mullions);

    /* the city, far off in the mist */
    if (TX.city) {
      /* feathered top edge: a city cut off by a hard rectangle is the most
         obvious "backdrop" tell at dusk */
      const city = softPlate(TX.city, 118, 66, { color: 0x9aa3b5, feather: 0.62 });
      city.position.set(0, 2, -95);
      scene.add(city);
    }

    /* floating candles */
    const candleMat = new THREE.MeshStandardMaterial({
      color: 0xf6eddc, roughness: 0.55, metalness: 0.02, envMapIntensity: 1.1,
    });
    const flameMat = new THREE.MeshBasicMaterial({ color: 0xffc178, fog: false });
    const flames = [];
    const glows = [];
    const flicker = [];
    for (let i = 0; i < 18; i++) {
      const side = i % 2 ? 1 : -1;
      const z = 12 - Math.floor(i / 2) * 5.4;
      const x = side * (3.4 + rand(-0.5, 0.5));

      const jar = new THREE.Mesh(new THREE.CylinderGeometry(0.16, 0.19, 0.34, 14), candleMat);
      jar.position.set(x, 0.17, z);
      scene.add(jar);

      const flame = new THREE.Mesh(new THREE.ConeGeometry(0.055, 0.2, 8), flameMat);
      flame.position.set(x, 0.46, z);
      scene.add(flame);
      flames.push(flame);

      const glow = glowSprite(0.62, 0xffb469, 0.75);
      glow.position.set(x, 0.47, z);
      scene.add(glow);
      glows.push(glow);

      flicker.push({ base: rand(0.85, 1.25), speed: rand(4, 9), phase: rand(0, 6.28) });
    }

    const poolLight = new THREE.PointLight(0xffb877, 7, 26, 2);
    poolLight.position.set(0, 1.6, -4);
    scene.add(poolLight);
    const poolLight2 = new THREE.PointLight(0xffc98e, 8, 26, 2);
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
      alphaTest: 0.42,
      envMapIntensity: 0.9,
    });
    ctx.api.addPetals(
      petalGeo, petalMat, LOW ? 60 : 130,
      { x0: -12, x1: 12, y0: 0.4, y1: 11, z0: -30, z1: 2 },
      0.05,
      0.3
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
          glows[i].material.opacity = 0.62 + Math.sin(t * fl.speed * 1.7 + fl.phase) * 0.12;
        });
        if (TX.waterNor) {
          TX.waterNor.offset.x += dt * 0.012;
          TX.waterNor.offset.y += dt * 0.02;
        }
        poolLight.intensity = 7 + Math.sin(t * 2.1) * 1.2;
        poolLight2.intensity = 8 + Math.sin(t * 1.7 + 1) * 1.2;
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
