/* =========================================================================
   Floral Romance — "The Garden at First Light"
   Dawn garden aisle, ivory runner, a rose-covered arch, sheer curtains
   parting, petals in the air. Light, airy, pastel — deliberately the
   opposite of the palace film.
   ========================================================================= */

import {
  boot, THREE, LOW, rand, makePetalGeometry, buildRoseMeshes, buildDust,
  studioEnvironment, groundContact, lightShaft, softPlate,
} from "./film-core.js";

boot({
  hdri: "dawn_sky_1k.hdr",
  skyTint: 0xdfc6a4,
  exposure: 0.58,
  fog: { color: 0xe8d6bb, density: 0.0054 },
  bloom: { strength: 0.24, radius: 0.75, threshold: 0.9 },
  shadows: true,
  sway: 0.1,
  readyText: "The garden is ready",
  rig: { px: 0, py: 1.15, pz: 20, tx: 0, ty: 2.3, tz: -16, fov: 47 },
  skyRotation: 0.6,

  textures: [
    { key: "linen", file: "linen_diff.jpg", repeat: 1 },
    { key: "linenNor", file: "linen_nor.jpg", srgb: false, repeat: 1 },
    { key: "linenRough", file: "linen_rough.jpg", srgb: false, repeat: 1 },
    { key: "marble", file: "marble_diff.jpg", repeat: 2 },
    { key: "marbleRough", file: "marble_rough.jpg", srgb: false, repeat: 2 },
    { key: "lawn", file: "lawn_diff.jpg", repeat: 26 },
    { key: "lawnNor", file: "lawn_nor.jpg", srgb: false, repeat: 26 },
    { key: "petalIvory", file: "petal_ivory.png" },
    { key: "petalBlush", file: "petal_blush.png" },
  ],
  plates: [{ key: "plate", file: "floral_plate.jpg" }],

  build(ctx) {
    const { scene, TX, renderer } = ctx;

    /* a bright, soft studio reflection so the ivory stone and the linen
       have something to catch the light with */
    scene.environment = studioEnvironment(renderer, {
      key: 0xfff1da,
      fill: 0xdfe8f2,
      bounce: 0xf3e3c8,
      horizon: 0xfff4e2,
      sky: 0xc9d8e6,
      keyPower: 2.2,
      fillPower: 1.1,
    });

    scene.add(new THREE.HemisphereLight(0xfff3e2, 0x6f7f55, 0.42));
    const sun = new THREE.DirectionalLight(0xffd0a0, 1.7);
    sun.position.set(24, 22, 26);
    sun.castShadow = !LOW;
    if (!LOW) {
      sun.shadow.mapSize.set(2048, 2048);
      sun.shadow.camera.left = -22;
      sun.shadow.camera.right = 22;
      sun.shadow.camera.top = 24;
      sun.shadow.camera.bottom = -10;
      sun.shadow.camera.far = 110;
      sun.shadow.bias = -0.0005;
      sun.shadow.normalBias = 0.02;
      sun.shadow.radius = 2.4;
    }
    scene.add(sun);

    const front = new THREE.DirectionalLight(0xfff0dc, 0.45);
    front.position.set(-8, 10, 34);
    scene.add(front);

    /* a cool rim from behind the arch separates the flowers from the haze */
    const rim = new THREE.DirectionalLight(0xd6e4f5, 0.32);
    rim.position.set(-14, 9, -34);
    scene.add(rim);

    /* lawn — photographed-scale grass, lit at a grazing angle */
    const lawn = new THREE.Mesh(
      new THREE.PlaneGeometry(320, 320),
      new THREE.MeshStandardMaterial({
        map: TX.lawn || null,
        normalMap: TX.lawnNor || null,
        normalScale: new THREE.Vector2(0.55, 0.55),
        color: TX.lawn ? 0xffffff : 0x4f5f3d,
        roughness: 0.92,
        metalness: 0,
        envMapIntensity: 0.5,
      })
    );
    lawn.rotation.x = -Math.PI / 2;
    lawn.receiveShadow = true;
    scene.add(lawn);

    /* ivory aisle runner */
    /* the linen needs its own tiling: one repeat across a 52 m runner would
       smear the weave into flat grey */
    let runnerTex = TX.linen || null;
    if (runnerTex) {
      runnerTex = runnerTex.clone();
      runnerTex.needsUpdate = true;
      runnerTex.wrapS = runnerTex.wrapT = THREE.RepeatWrapping;
      runnerTex.repeat.set(2, 16);
    }
    const runnerMat = new THREE.MeshStandardMaterial({
      map: runnerTex,
      normalMap: TX.linenNor || null,
      roughnessMap: TX.linenRough || null,
      normalScale: new THREE.Vector2(0.35, 0.35),
      color: 0xf2e6cf,
      roughness: 0.9,
      metalness: 0,
      envMapIntensity: 0.5,
    });
    const runner = new THREE.Mesh(new THREE.PlaneGeometry(5.2, 52, 1, 24), runnerMat);
    runner.rotation.x = -Math.PI / 2;
    runner.position.set(0, 0.02, -8);
    runner.receiveShadow = true;
    scene.add(runner);

    /* ------------------------------------------------ clipped garden walls */
    /* real boxwood reads as thousands of small leaves, so build each hedge
       out of instanced leaf clusters instead of a single green box */
    const leafMat = new THREE.MeshStandardMaterial({
      color: 0xffffff,
      roughness: 0.88,
      metalness: 0,
      flatShading: true,
      envMapIntensity: 0.35,
    });
    const leafGeo = new THREE.IcosahedronGeometry(1, 1);
    const clusters = [];
    [-1, 1].forEach((side) => {
      for (let z = 16; z > -22; z -= 0.5) {
        for (let y = 0.4; y < 2.6; y += 0.4) {
          clusters.push({
            x: side * 7.6 + rand(-0.34, 0.34),
            y: y + rand(-0.12, 0.12),
            z: z + rand(-0.26, 0.26),
            s: rand(0.24, 0.42),
          });
        }
      }
    });
    /* a second, taller hedge line further back for depth */
    [-1, 1].forEach((side) => {
      for (let z = -4; z > -34; z -= 1.1) {
        clusters.push({
          x: side * rand(11.5, 13.5),
          y: rand(1.6, 3.2),
          z,
          s: rand(0.8, 1.5),
        });
      }
    });

    const list = LOW ? clusters.filter((_, i) => i % 5 !== 0) : clusters;
    const hedge = new THREE.InstancedMesh(leafGeo, leafMat, list.length);
    hedge.castShadow = !LOW;
    hedge.receiveShadow = !LOW;
    const m4 = new THREE.Matrix4();
    const q4 = new THREE.Quaternion();
    const e4 = new THREE.Euler();
    const v4 = new THREE.Vector3();
    const s4 = new THREE.Vector3();
    const tint = new THREE.Color();
    list.forEach((c, i) => {
      e4.set(rand(0, 3.14), rand(0, 3.14), rand(0, 3.14));
      q4.setFromEuler(e4);
      v4.set(c.x, c.y, c.z);
      s4.set(c.s * rand(0.85, 1.15), c.s * rand(0.7, 1.0), c.s * rand(0.85, 1.15));
      m4.compose(v4, q4, s4);
      hedge.setMatrixAt(i, m4);
      tint.setHSL(0.26 + rand(-0.03, 0.03), rand(0.24, 0.42), rand(0.13, 0.24));
      hedge.setColorAt(i, tint);
    });
    hedge.instanceMatrix.needsUpdate = true;
    if (hedge.instanceColor) hedge.instanceColor.needsUpdate = true;
    scene.add(hedge);

    /* old garden trees behind the hedge, soft silhouettes in the haze */
    const trunkMat = new THREE.MeshStandardMaterial({ color: 0x4a4034, roughness: 0.95 });
    for (let i = 0; i < 9; i++) {
      const side = i % 2 ? 1 : -1;
      const x = side * rand(13, 21);
      const z = 6 - i * 3.4 - rand(0, 3);
      const h = rand(7, 11);
      const trunk = new THREE.Mesh(new THREE.CylinderGeometry(0.28, 0.42, h, 8), trunkMat);
      trunk.position.set(x, h / 2, z);
      scene.add(trunk);

      const canopy = new THREE.Mesh(new THREE.IcosahedronGeometry(1, 1), leafMat);
      canopy.position.set(x + rand(-1, 1), h + rand(0.4, 1.6), z + rand(-1, 1));
      canopy.scale.set(rand(3.4, 5.2), rand(2.4, 3.6), rand(3.4, 5.2));
      scene.add(canopy);
    }

    /* a wall of trees closing the garden, so the arch opens onto depth and
       not onto the haze */
    /* the rose arch */
    const ivoryMat = new THREE.MeshStandardMaterial({
      color: 0xf3e7d4,
      map: TX.marble || null,
      roughnessMap: TX.marbleRough || null,
      roughness: 0.62,
      metalness: 0.04,
      envMapIntensity: 0.9,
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
      normalMap: TX.linenNor || null,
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

    /* greenery first: a rose arch is a mass of leaves with flowers in it,
       not white tubes with blooms stuck on */
    const tmp = new THREE.Vector3();
    const archLeaves = [];
    for (let i = 0; i < 460; i++) {
      archCurve.getPoint(i / 460, tmp);
      archLeaves.push({
        x: tmp.x + rand(-0.5, 0.5),
        y: tmp.y + rand(-0.5, 0.5),
        z: -18 + rand(-0.62, 0.62),
        s: rand(0.09, 0.22),
      });
    }
    /* and the trailing greenery that softens the shoulders of the arch */
    for (let i = 0; i < 120; i++) {
      const t = rand(0, 1);
      archCurve.getPoint(t, tmp);
      const drop = rand(0.2, 1.6);
      archLeaves.push({
        x: tmp.x + rand(-0.22, 0.22),
        y: tmp.y - drop,
        z: -18 + rand(-0.45, 0.45),
        s: rand(0.06, 0.15),
      });
    }
    const archLeafMesh = new THREE.InstancedMesh(
      leafGeo, leafMat, LOW ? archLeaves.filter((_, i) => i % 3 !== 0).length : archLeaves.length
    );
    archLeafMesh.castShadow = !LOW;
    (LOW ? archLeaves.filter((_, i) => i % 3 !== 0) : archLeaves).forEach((c, i) => {
      e4.set(rand(0, 3.14), rand(0, 3.14), rand(0, 3.14));
      q4.setFromEuler(e4);
      v4.set(c.x, c.y, c.z);
      s4.setScalar(c.s);
      m4.compose(v4, q4, s4);
      archLeafMesh.setMatrixAt(i, m4);
      tint.setHSL(0.26 + rand(-0.02, 0.03), rand(0.2, 0.34), rand(0.16, 0.26));
      archLeafMesh.setColorAt(i, tint);
    });
    archLeafMesh.instanceMatrix.needsUpdate = true;
    if (archLeafMesh.instanceColor) archLeafMesh.instanceColor.needsUpdate = true;
    scene.add(archLeafMesh);

    /* densely cover the arch with roses, sitting in the greenery */
    for (let i = 0; i < 190; i++) {
      archCurve.getPoint(i / 190, tmp);
      addRose(
        tmp.x + rand(-0.34, 0.34),
        tmp.y + rand(-0.34, 0.34),
        -18 + rand(-0.5, 0.5),
        rand(0.85, 1.3)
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

    /* garden roses banked along the aisle, so the aisle is never bare */
    for (let i = 0; i < 26; i++) {
      const side = i % 2 ? 1 : -1;
      const z = 12 - Math.floor(i / 2) * 2.4;
      for (let r = 0; r < 7; r++) {
        const a = rand(0, Math.PI * 2);
        const rad = rand(0.2, 0.9);
        addRose(side * (6.5 + Math.cos(a) * rad), 0.75 + rand(0, 0.75),
          z + Math.sin(a) * rad, rand(0.45, 0.8));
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

      const shadow = groundContact(2.6, 2.6, { opacity: 0.34 });
      shadow.position.set(side * 4.3, 0.035, z);
      scene.add(shadow);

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
      for (let i = 0; i < 22; i++) {
        addRose(side * rand(4.6, 5.6), rand(0.15, 0.9), rand(-18.4, -16.4), rand(0.7, 1.1));
      }
      const shadow = groundContact(5.5, 5.5, { opacity: 0.42 });
      shadow.position.set(side * 5.0, 0.03, -17.4);
      scene.add(shadow);
    });

    const petalGeo = makePetalGeometry();
    const matIvory = new THREE.MeshStandardMaterial({
      map: TX.petalIvory || null,
      color: 0xfff8ee,
      roughness: 0.74,
      side: THREE.DoubleSide,
      transparent: true,
      alphaTest: 0.42,
      envMapIntensity: 0.55,
    });
    const matBlush = new THREE.MeshStandardMaterial({
      map: TX.petalBlush || null,
      color: 0xffe6de,
      roughness: 0.72,
      side: THREE.DoubleSide,
      transparent: true,
      alphaTest: 0.42,
      envMapIntensity: 0.55,
    });

    const flowerList = LOW ? roses.filter((_, i) => i % 2 === 0) : roses;
    const groups = buildRoseMeshes(flowerList, petalGeo, matIvory, matBlush);
    groups.forEach((g) => scene.add(g));

    /* Beyond the arch: the garden pavilion photograph, blurred to the depth
       of field the lens would have at that distance and framed by the arch,
       so the vista reads as the garden continuing rather than a flat set. */
    if (TX.plate) {
      const plate = softPlate(TX.plate, 52, 30, {
        color: 0xd9cebc, feather: 0.3, blur: 2.5,
      });
      plate.position.set(0, 6.6, -46);
      scene.add(plate);
    }

    /* warm haze in the doorway */
    const haze = new THREE.Mesh(
      new THREE.PlaneGeometry(9, 7),
      new THREE.MeshBasicMaterial({
        color: 0xffdfb4, transparent: true, opacity: 0.06,
        blending: THREE.AdditiveBlending, depthWrite: false, fog: false,
      })
    );
    haze.position.set(0, 4, -24);
    scene.add(haze);

    /* first light coming through the trees — soft, low-contrast shafts */
    const shafts = [];
    [
      { x: -5.2, z: -10, w: 3.2, o: 0.075, r: 0.16 },
      { x: -1.4, z: -12, w: 4.2, o: 0.06, r: 0.1 },
      { x: 3.6, z: -9, w: 2.6, o: 0.05, r: 0.2 },
    ].forEach((s) => {
      const beam = lightShaft(s.w, 16, { color: 0xffe6c2, opacity: LOW ? s.o * 0.7 : s.o });
      beam.position.set(s.x, 6.4, s.z);
      beam.rotation.set(-0.32, s.r, 0.18);
      scene.add(beam);
      shafts.push(beam);
    });

    /* petals in the air + dust */
    ctx.api.addPetals(
      petalGeo, matBlush, LOW ? 100 : 200,
      { x0: -8, x1: 8, y0: 1, y1: 12, z0: -24, z1: 2 },
      0.12,
      0.28
    );
    scene.add(buildDust(LOW ? 90 : 180, { x0: -9, x1: 9, y0: 1, y1: 9, z0: -26, z1: 12 }, 0.09, 0.45, 0xfff0d6));

    return {
      curtains,
      update(dt, t) {
        const sway = Math.sin(t * 0.6) * 0.02;
        curtains.forEach((c, i) => { c.rotation.y = sway * (i ? 1 : -1); });
        shafts.forEach((b, i) => {
          b.material.opacity = (0.05 + Math.sin(t * 0.35 + i * 1.7) * 0.012) * (LOW ? 0.7 : 1);
        });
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
