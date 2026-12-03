/* =========================================================================
   Floral Romance — "The Garden at First Light"
   Dawn garden aisle, ivory runner, a rose-covered arch, sheer curtains
   parting, petals in the air. Light, airy, pastel — deliberately the
   opposite of the palace film.
   ========================================================================= */

import {
  boot, THREE, LOW, rand, makePetalGeometry, buildRoseMeshes, buildDust,
} from "./film-core.js";

boot({
  hdri: "dawn_sky_1k.hdr",
  skyTint: 0xdfc6a4,
  exposure: 0.62,
  fog: { color: 0xe8d6bb, density: 0.0095 },
  bloom: { strength: 0.24, radius: 0.75, threshold: 0.9 },
  shadows: true,
  sway: 0.1,
  readyText: "The garden is ready",
  rig: { px: 0, py: 1.15, pz: 20, tx: 0, ty: 2.3, tz: -16, fov: 47 },
  skyRotation: 0.6,

  textures: [
    { key: "linen", file: "linen_diff.jpg", repeat: 1 },
    { key: "marble", file: "marble_diff.jpg", repeat: 2 },
    { key: "petalIvory", file: "petal_sprite_ivory.webp" },
    { key: "petalRose", file: "petal_sprite.webp" },
  ],
  plates: [{ key: "plate", file: "floral_plate.jpg" }],

  build(ctx) {
    const { scene, TX } = ctx;

    scene.add(new THREE.HemisphereLight(0xfff3e2, 0x6f7f55, 0.6));
    const sun = new THREE.DirectionalLight(0xffd0a0, 1.95);
    sun.position.set(24, 22, 26);
    sun.castShadow = !LOW;
    if (!LOW) {
      sun.shadow.mapSize.set(1024, 1024);
      sun.shadow.camera.left = -22;
      sun.shadow.camera.right = 22;
      sun.shadow.camera.top = 24;
      sun.shadow.camera.bottom = -10;
      sun.shadow.camera.far = 110;
      sun.shadow.bias = -0.0006;
      sun.shadow.normalBias = 0.02;
    }
    scene.add(sun);

    const front = new THREE.DirectionalLight(0xfff0dc, 0.7);
    front.position.set(-8, 10, 34);
    scene.add(front);

    /* lawn */
    const lawn = new THREE.Mesh(
      new THREE.PlaneGeometry(320, 320),
      new THREE.MeshStandardMaterial({ color: 0x4f5f3d, roughness: 0.95, metalness: 0 })
    );
    lawn.rotation.x = -Math.PI / 2;
    lawn.receiveShadow = true;
    scene.add(lawn);

    /* ivory aisle runner */
    const runnerMat = new THREE.MeshStandardMaterial({
      map: TX.linen || null,
      color: 0xe6d8c2,
      roughness: 0.82,
      metalness: 0,
    });
    const runner = new THREE.Mesh(new THREE.PlaneGeometry(5.2, 52), runnerMat);
    runner.rotation.x = -Math.PI / 2;
    runner.position.set(0, 0.02, -8);
    runner.receiveShadow = true;
    scene.add(runner);

    /* clipped hedge walls and cypress */
    const hedgeMat = new THREE.MeshStandardMaterial({ color: 0x33482c, roughness: 1 });
    [-1, 1].forEach((side) => {
      const hedge = new THREE.Mesh(new THREE.BoxGeometry(1.4, 2.5, 44), hedgeMat);
      hedge.position.set(side * 7.6, 1.25, -8);
      hedge.castShadow = !LOW;
      scene.add(hedge);
    });
    for (let i = 0; i < 10; i++) {
      const cyp = new THREE.Mesh(new THREE.ConeGeometry(1.1, rand(7, 10), 8), hedgeMat);
      cyp.position.set((i % 2 ? 1 : -1) * rand(11, 15), 4.4, 6 - i * 4.2);
      scene.add(cyp);
    }

    /* the rose arch */
    const ivoryMat = new THREE.MeshStandardMaterial({
      color: 0xf3e7d4,
      map: TX.marble || null,
      roughness: 0.6,
      metalness: 0.04,
    });

    const archPoints = [
      new THREE.Vector3(-3.5, 0, 0),
      new THREE.Vector3(-3.5, 4.6, 0),
      new THREE.Vector3(-3.2, 6.3, 0),
      new THREE.Vector3(-1.7, 7.4, 0),
      new THREE.Vector3(0, 7.7, 0),
      new THREE.Vector3(1.7, 7.4, 0),
      new THREE.Vector3(3.2, 6.3, 0),
      new THREE.Vector3(3.5, 4.6, 0),
      new THREE.Vector3(3.5, 0, 0),
    ];
    const archCurve = new THREE.CatmullRomCurve3(archPoints.map((p) => p.clone()));
    archCurve.curveType = "catmullrom";
    archCurve.tension = 0.35;

    const archTube = new THREE.Mesh(
      new THREE.TubeGeometry(archCurve, 90, 0.19, 8, false),
      ivoryMat
    );
    archTube.position.z = -18;
    archTube.castShadow = !LOW;
    scene.add(archTube);

    /* sheer curtains that part */
    const curtainMat = new THREE.MeshStandardMaterial({
      map: TX.linen || null,
      color: 0xfffaf0,
      transparent: true,
      opacity: 0.44,
      roughness: 0.9,
      side: THREE.DoubleSide,
      depthWrite: false,
    });
    const curtains = [];
    [-1, 1].forEach((side) => {
      const curtain = new THREE.Mesh(new THREE.PlaneGeometry(3.6, 7.4, 12, 1), curtainMat.clone());
      const pos = curtain.geometry.attributes.position;
      for (let i = 0; i < pos.count; i++) {
        pos.setZ(i, Math.sin(pos.getX(i) * 2.2) * 0.13);
      }
      curtain.geometry.computeVertexNormals();
      curtain.position.set(side * 1.85, 3.7, -17.6);
      scene.add(curtain);
      curtains.push(curtain);
    });

    /* rose placement */
    const roses = [];
    const addRose = (x, y, z, size = 1) => roses.push({ x, y, z, size, yaw: rand(0, 6.28) });

    /* densely cover the arch */
    const tmp = new THREE.Vector3();
    for (let i = 0; i < 120; i++) {
      archCurve.getPoint(i / 120, tmp);
      addRose(
        tmp.x + rand(-0.3, 0.3),
        tmp.y + rand(-0.3, 0.3),
        -18 + rand(-0.34, 0.34),
        rand(0.8, 1.25)
      );
    }

    /* wisteria falls from the arch */
    for (let s = 0; s < 9; s++) {
      const x = -3.1 + s * 0.78;
      const top = 7.3 - Math.pow(Math.abs(x) / 3.4, 2) * 2.2;
      for (let i = 0; i < 7; i++) {
        addRose(x + rand(-0.14, 0.14), top - 0.28 - i * 0.34, -17.55 + rand(-0.2, 0.2), rand(0.35, 0.55));
      }
    }

    /* pedestals along the aisle */
    for (let i = 0; i < 8; i++) {
      const side = i % 2 ? 1 : -1;
      const z = 9 - Math.floor(i / 2) * 4.4;
      const ped = new THREE.Mesh(new THREE.CylinderGeometry(0.42, 0.5, 1.0, 18), ivoryMat);
      ped.position.set(side * 4.3, 0.5, z);
      ped.castShadow = !LOW;
      scene.add(ped);

      for (let r = 0; r < 9; r++) {
        const a = (r / 9) * Math.PI * 2;
        addRose(side * 4.3 + Math.cos(a) * 0.34, 1.06 + rand(0, 0.22), z + Math.sin(a) * 0.34, rand(0.5, 0.75));
      }
      addRose(side * 4.3, 1.22, z, rand(0.7, 0.9));

      /* candle jar */
      const jar = new THREE.Mesh(
        new THREE.CylinderGeometry(0.13, 0.13, 0.34, 12),
        new THREE.MeshStandardMaterial({
          color: 0xfff0d2,
          emissive: 0xffb768,
          emissiveIntensity: 1.4,
          roughness: 0.4,
        })
      );
      jar.position.set(side * 4.3, 1.5, z);
      scene.add(jar);
    }

    /* rose domes at the foot of the arch */
    [-1, 1].forEach((side) => {
      for (let i = 0; i < 18; i++) {
        addRose(side * rand(4.6, 5.6), rand(0.15, 0.9), rand(-18.4, -16.4), rand(0.7, 1.1));
      }
    });

    const petalGeo = makePetalGeometry();
    const matIvory = new THREE.MeshStandardMaterial({
      map: TX.petalIvory || null,
      color: 0xfff6ea,
      roughness: 0.72,
      side: THREE.DoubleSide,
      transparent: true,
      alphaTest: 0.32,
    });
    const matBlush = new THREE.MeshStandardMaterial({
      map: TX.petalRose || null,
      color: 0xffd3cd,
      roughness: 0.7,
      side: THREE.DoubleSide,
      transparent: true,
      alphaTest: 0.32,
    });

    const flowerList = LOW ? roses.filter((_, i) => i % 2 === 0) : roses;
    const groups = buildRoseMeshes(flowerList, petalGeo, matIvory, matBlush);
    groups.forEach((g) => scene.add(g));

    /* the hall beyond, softly out of focus behind the arch */
    if (TX.plate) {
      const plate = new THREE.Mesh(
        new THREE.PlaneGeometry(38, 21),
        new THREE.MeshBasicMaterial({ map: TX.plate, color: 0xbdb09a, fog: true })
      );
      plate.position.set(0, 6.4, -46);
      scene.add(plate);
    }

    /* warm haze in the doorway */
    const haze = new THREE.Mesh(
      new THREE.PlaneGeometry(12, 9),
      new THREE.MeshBasicMaterial({
        color: 0xffdfb4, transparent: true, opacity: 0.16,
        blending: THREE.AdditiveBlending, depthWrite: false, fog: false,
      })
    );
    haze.position.set(0, 4, -24);
    scene.add(haze);

    /* petals in the air + dust */
    ctx.api.addPetals(
      petalGeo, matBlush, LOW ? 100 : 200,
      { x0: -8, x1: 8, y0: 1, y1: 12, z0: -24, z1: 12 },
      0.15
    );
    scene.add(buildDust(LOW ? 90 : 180, { x0: -9, x1: 9, y0: 1, y1: 9, z0: -26, z1: 12 }, 0.09, 0.45, 0xfff0d6));

    return {
      curtains,
      update(dt, t) {
        const sway = Math.sin(t * 0.6) * 0.02;
        curtains.forEach((c, i) => { c.rotation.y = sway * (i ? 1 : -1); });
      },
      finalState() {
        curtains[0].position.x = -5.9;
        curtains[1].position.x = 5.9;
        curtains.forEach((c) => { c.material.opacity = 0.14; });
      },
    };
  },

  timeline(ctx, tl) {
    const { rig, api, actors } = ctx;
    const [left, right] = actors.curtains;

    tl.call(() => api.caption(0), null, 0.5);
    tl.to(rig, { py: 2.6, pz: 12, ty: 3.0, duration: 5.4 }, 0);
    tl.to(rig, { py: 3.2, pz: 4, ty: 3.5, duration: 5.0 }, 5.4);

    tl.call(() => api.caption(1), null, 7.0);
    tl.to(left.position, { x: -5.9, duration: 4.2, ease: "power2.inOut" }, 8.4);
    tl.to(right.position, { x: 5.9, duration: 4.2, ease: "power2.inOut" }, 8.4);
    tl.to(left.material, { opacity: 0.14, duration: 4.2 }, 8.4);
    tl.to(right.material, { opacity: 0.14, duration: 4.2 }, 8.4);

    tl.call(() => api.caption(2), null, 11.4);
    tl.to(rig, { py: 3.1, pz: -12, ty: 3.4, duration: 6.0 }, 12.0);

    tl.to(rig, { pz: -23, py: 3.2, tx: 0.4, ty: 3.5, duration: 6.0 }, 18.0);
    tl.call(() => { api.captionsOff(); api.names(true); }, null, 19.4);

    tl.to(rig, { px: -1.3, pz: -19, ty: 3.8, duration: 7.5 }, 24.2);
    tl.call(() => api.names(false), null, 25.8);
    tl.call(() => api.caption(3), null, 26.2);
    tl.to({}, { duration: 3.2 }, 26.2);
  },
});
