/* =========================================================================
   Royal Mughal — "The Emerald Court at Night"
   Symmetrical courtyard under a star field: jali screens, marble, a water
   channel, hanging brass lanterns that light one by one, and a gold-domed
   pavilion at the axis. Camera descends from the stars, not through doors.
   ========================================================================= */

import {
  boot, THREE, LOW, rand, makePetalGeometry, buildRoseMeshes, buildDust,
} from "./film-core.js";

function jaliTexture() {
  const c = document.createElement("canvas");
  c.width = c.height = 256;
  const g = c.getContext("2d");
  g.clearRect(0, 0, 256, 256);
  g.strokeStyle = "rgba(214,178,104,0.95)";
  g.lineWidth = 7;
  // interlocking arches and diamonds
  for (let y = 0; y < 2; y++) {
    for (let x = 0; x < 2; x++) {
      const cx = 64 + x * 128, cy = 64 + y * 128;
      g.beginPath();
      g.arc(cx, cy, 42, 0, Math.PI * 2);
      g.stroke();
      g.beginPath();
      g.moveTo(cx, cy - 56);
      g.lineTo(cx + 56, cy);
      g.lineTo(cx, cy + 56);
      g.lineTo(cx - 56, cy);
      g.closePath();
      g.stroke();
    }
  }
  g.strokeRect(0, 0, 256, 256);
  const tex = new THREE.CanvasTexture(c);
  tex.wrapS = tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(3, 2);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

boot({
  hdri: "night_sky_1k.hdr",
  skyTint: 0x33403c,
  exposure: 0.98,
  fog: { color: 0x03130d, density: 0.018 },
  bloom: { strength: 0.55, radius: 0.8, threshold: 0.68 },
  shadows: !LOW,
  sway: 0.08,
  skySpin: 0.0025,
  readyText: "The court is ready",
  rig: { px: 0, py: 2.0, pz: 26, tx: 0, ty: 13, tz: -6, fov: 50 },

  textures: [
    { key: "marble", file: "marble_diff.jpg", repeat: 16 },
    { key: "marbleNor", file: "marble_nor.jpg", srgb: false, repeat: 16 },
    { key: "stone", file: "palace_stone_diff.jpg", repeat: 3 },
    { key: "petalIvory", file: "petal_sprite_ivory.webp" },
    { key: "petalRose", file: "petal_sprite.webp" },
  ],

  build(ctx) {
    const { scene, TX } = ctx;

    scene.add(new THREE.HemisphereLight(0x8fa9c4, 0x03120c, 0.3));
    const moon = new THREE.DirectionalLight(0xc4d8ea, 0.6);
    moon.position.set(-22, 34, 12);
    moon.castShadow = !LOW;
    if (!LOW) {
      moon.shadow.mapSize.set(1024, 1024);
      moon.shadow.camera.left = -26;
      moon.shadow.camera.right = 26;
      moon.shadow.camera.top = 30;
      moon.shadow.camera.bottom = -12;
      moon.shadow.camera.far = 140;
      moon.shadow.bias = -0.0006;
    }
    scene.add(moon);

    const marbleMat = new THREE.MeshStandardMaterial({
      map: TX.marble || null,
      normalMap: TX.marbleNor || null,
      color: 0xf2ece0,
      roughness: 0.34,
      metalness: 0.05,
      envMapIntensity: 0.9,
    });
    if (!TX.marble) marbleMat.color.set(0xd8cfbd);

    const floor = new THREE.Mesh(new THREE.PlaneGeometry(140, 170), marbleMat);
    floor.rotation.x = -Math.PI / 2;
    floor.receiveShadow = true;
    scene.add(floor);

    /* the water channel down the axis */
    const water = new THREE.Mesh(
      new THREE.PlaneGeometry(4.4, 58),
      new THREE.MeshStandardMaterial({
        color: 0x061a14,
        metalness: 0.75,
        roughness: 0.08,
        envMapIntensity: 2.0,
      })
    );
    water.rotation.x = -Math.PI / 2;
    water.position.set(0, 0.02, -14);
    scene.add(water);

    const goldMat = new THREE.MeshStandardMaterial({
      color: 0xd0aa60, metalness: 1, roughness: 0.28, envMapIntensity: 1.7,
    });
    const stoneMat = new THREE.MeshStandardMaterial({
      map: TX.stone || null,
      color: 0xcbbfa8,
      roughness: 0.8,
      metalness: 0.02,
    });

    [-1, 1].forEach((side) => {
      const kerb = new THREE.Mesh(new THREE.BoxGeometry(0.34, 0.18, 58), marbleMat);
      kerb.position.set(side * 2.35, 0.09, -14);
      scene.add(kerb);
      const line = new THREE.Mesh(new THREE.BoxGeometry(0.06, 0.03, 58), goldMat);
      line.position.set(side * 2.2, 0.02, -14);
      scene.add(line);
    });

    /* jali colonnade */
    const jali = jaliTexture();
    const glowMat = new THREE.MeshBasicMaterial({
      color: 0xffb877, transparent: true, opacity: 0.55, fog: true,
    });
    const jaliMat = new THREE.MeshBasicMaterial({
      map: jali, transparent: true, opacity: 0.85, side: THREE.DoubleSide, fog: true,
    });

    const bays = 9;
    const frameGeo = new THREE.BoxGeometry(0.6, 8.2, 4.6);
    const frames = new THREE.InstancedMesh(frameGeo, stoneMat, bays * 2);
    const glows = new THREE.InstancedMesh(new THREE.PlaneGeometry(3.6, 5.6), glowMat, bays * 2);
    const screens = new THREE.InstancedMesh(new THREE.PlaneGeometry(3.4, 5.4), jaliMat, bays * 2);

    const m = new THREE.Matrix4();
    const q = new THREE.Quaternion();
    const e = new THREE.Euler();
    const one = new THREE.Vector3(1, 1, 1);
    let n = 0;
    [-1, 1].forEach((side) => {
      for (let i = 0; i < bays; i++) {
        const z = 12 - i * 5.6;
        m.compose(new THREE.Vector3(side * 10.6, 4.1, z), new THREE.Quaternion(), one);
        frames.setMatrixAt(n, m);

        e.set(0, -side * Math.PI / 2, 0);
        q.setFromEuler(e);
        m.compose(new THREE.Vector3(side * 10.25, 4.1, z), q, one);
        glows.setMatrixAt(n, m);
        m.compose(new THREE.Vector3(side * 10.2, 4.1, z), q, one);
        screens.setMatrixAt(n, m);
        n++;
      }
    });
    frames.instanceMatrix.needsUpdate = true;
    glows.instanceMatrix.needsUpdate = true;
    screens.instanceMatrix.needsUpdate = true;
    scene.add(frames, glows, screens);

    /* columns */
    for (let i = 0; i < 4; i++) {
      const z = 8 - i * 9;
      [-1, 1].forEach((side) => {
        const col = new THREE.Mesh(new THREE.CylinderGeometry(0.46, 0.54, 9, 20), marbleMat);
        col.position.set(side * 7.4, 4.5, z);
        col.castShadow = !LOW;
        scene.add(col);

        const cap = new THREE.Mesh(new THREE.BoxGeometry(1.5, 0.42, 1.5), goldMat);
        cap.position.set(side * 7.4, 9.1, z);
        scene.add(cap);

        const base = new THREE.Mesh(new THREE.CylinderGeometry(0.85, 0.95, 0.4, 20), goldMat);
        base.position.set(side * 7.4, 0.2, z);
        scene.add(base);
      });
    }

    /* the pavilion and its gold dome */
    const platform = new THREE.Mesh(new THREE.BoxGeometry(17, 0.8, 13), marbleMat);
    platform.position.set(0, 0.4, -38);
    platform.receiveShadow = true;
    scene.add(platform);

    for (let i = 0; i < 4; i++) {
      const x = i < 2 ? -6 : 6;
      const z = i % 2 ? -34 : -42;
      const col = new THREE.Mesh(new THREE.CylinderGeometry(0.5, 0.6, 8.6, 20), marbleMat);
      col.position.set(x, 5.1, z);
      scene.add(col);

      const cap = new THREE.Mesh(new THREE.BoxGeometry(1.7, 0.46, 1.7), goldMat);
      cap.position.set(x, 9.4, z);
      scene.add(cap);
    }

    const dome = new THREE.Mesh(
      new THREE.SphereGeometry(3.1, 32, 20, 0, Math.PI * 2, 0, Math.PI / 2),
      goldMat
    );
    dome.position.set(0, 9.6, -38);
    dome.scale.set(1, 1.3, 1);
    scene.add(dome);

    const drum = new THREE.Mesh(new THREE.CylinderGeometry(3.15, 3.3, 1.1, 28), marbleMat);
    drum.position.set(0, 9.1, -38);
    scene.add(drum);

    const finial = new THREE.Mesh(new THREE.ConeGeometry(0.28, 2.2, 12), goldMat);
    finial.position.set(0, 14.2, -38);
    scene.add(finial);

    /* lanterns that ignite */
    const brass = goldMat;
    const cores = [];
    const lights = [];
    const lanterns = [];
    for (let i = 0; i < 6; i++) {
      const z = 10 - i * 6.6;
      [-1, 1].forEach((side) => {
        const g = new THREE.Group();
        g.position.set(side * 2.95, 6.4 - i * 0.12, z);

        const body = new THREE.Mesh(new THREE.CylinderGeometry(0.2, 0.26, 0.52, 8), brass);
        g.add(body);
        const cap = new THREE.Mesh(new THREE.ConeGeometry(0.32, 0.3, 8), brass);
        cap.position.y = 0.4;
        g.add(cap);

        const coreMat = new THREE.MeshStandardMaterial({
          color: 0xfff0cf,
          emissive: 0xffb257,
          emissiveIntensity: 0,
          roughness: 0.4,
        });
        const core = new THREE.Mesh(new THREE.SphereGeometry(0.13, 10, 8), coreMat);
        g.add(core);
        cores.push(coreMat);
        scene.add(g);
        lanterns.push(g);

        if (i < 3) {
          const light = new THREE.PointLight(0xffb163, 0, 26, 2);
          light.position.set(side * 2.95, 6.2 - i * 0.12, z);
          scene.add(light);
          lights.push(light);
        }

        /* wire */
        const wire = new THREE.Mesh(new THREE.CylinderGeometry(0.008, 0.008, 2.2, 4), brass);
        wire.position.set(side * 2.95, 7.6, z);
        scene.add(wire);
      });
    }

    const pavLight = new THREE.PointLight(0xffc27a, 0, 46, 2);
    pavLight.position.set(0, 7.5, -36);
    scene.add(pavLight);

    /* diyas floating on the channel */
    const diyaMat = new THREE.MeshBasicMaterial({ color: 0xffbb72, fog: false });
    for (let i = 0; i < 12; i++) {
      const diya = new THREE.Mesh(new THREE.SphereGeometry(0.07, 8, 6), diyaMat);
      diya.position.set(rand(-1.2, 1.2), 0.12, 6 - i * 4.2);
      scene.add(diya);
    }
    const diyaLight = new THREE.PointLight(0xff9c4a, 14, 24, 2);
    diyaLight.position.set(0, 0.8, -6);
    scene.add(diyaLight);

    /* urns of ivory roses */
    const urns = [];
    for (let i = 0; i < 6; i++) {
      const x = i % 2 ? 5.2 : -5.2;
      const z = -31 - Math.floor(i / 2) * 4.4;
      const urn = new THREE.Mesh(new THREE.CylinderGeometry(0.45, 0.3, 0.9, 14), goldMat);
      urn.position.set(x, 0.85, z);
      scene.add(urn);
      urns.push({ x, z });
    }

    const roses = [];
    urns.forEach((u) => {
      for (let r = 0; r < 14; r++) {
        const a = (r / 14) * Math.PI * 2;
        roses.push({
          x: u.x + Math.cos(a) * 0.42,
          y: 1.42 + rand(0, 0.3),
          z: u.z + Math.sin(a) * 0.42,
          size: rand(0.6, 0.95),
          yaw: rand(0, 6.28),
        });
      }
      roses.push({ x: u.x, y: 1.62, z: u.z, size: 1.0, yaw: rand(0, 6.28) });
    });

    /* roses climbing the pavilion columns */
    for (let i = 0; i < 4; i++) {
      const x = i < 2 ? -6 : 6;
      const z = i % 2 ? -34 : -42;
      for (let k = 0; k < 16; k++) {
        const t = k / 16;
        const a = t * Math.PI * 5;
        roses.push({
          x: x + Math.cos(a) * 0.68,
          y: 1.2 + t * 7.4,
          z: z + Math.sin(a) * 0.68,
          size: rand(0.5, 0.75),
          yaw: rand(0, 6.28),
        });
      }
    }

    const petalGeo = makePetalGeometry();
    const matIvory = new THREE.MeshStandardMaterial({
      map: TX.petalIvory || null,
      color: 0xfff2df,
      roughness: 0.7,
      side: THREE.DoubleSide,
      transparent: true,
      alphaTest: 0.32,
      emissive: 0x2a1a0c,
      emissiveIntensity: 0.6,
    });
    const matRose = new THREE.MeshStandardMaterial({
      map: TX.petalRose || null,
      color: 0xffd9c9,
      roughness: 0.7,
      side: THREE.DoubleSide,
      transparent: true,
      alphaTest: 0.32,
      emissive: 0x2a100c,
      emissiveIntensity: 0.5,
    });

    const flowerList = LOW ? roses.filter((_, i) => i % 2 === 0) : roses;
    buildRoseMeshes(flowerList, petalGeo, matIvory, matRose).forEach((g) => scene.add(g));

    ctx.api.addPetals(
      petalGeo, matIvory, LOW ? 100 : 210,
      { x0: -9, x1: 9, y0: 1, y1: 14, z0: -40, z1: 12 },
      0.1
    );

    /* stars */
    const starCount = LOW ? 220 : 460;
    const starGeo = new THREE.BufferGeometry();
    const sp = new Float32Array(starCount * 3);
    for (let i = 0; i < starCount; i++) {
      const r = rand(60, 200);
      const th = rand(0.05, Math.PI * 0.48);
      const ph = rand(0, Math.PI * 2);
      sp[i * 3] = Math.cos(ph) * Math.cos(th) * r;
      sp[i * 3 + 1] = Math.sin(th) * r + 6;
      sp[i * 3 + 2] = Math.sin(ph) * Math.cos(th) * r;
    }
    starGeo.setAttribute("position", new THREE.BufferAttribute(sp, 3));
    const stars = new THREE.Points(starGeo, new THREE.PointsMaterial({
      color: 0xdce9ff, size: 0.5, transparent: true, opacity: 0.8,
      depthWrite: false, fog: false, blending: THREE.AdditiveBlending, sizeAttenuation: true,
    }));
    scene.add(stars);

    scene.add(buildDust(LOW ? 80 : 170, { x0: -10, x1: 10, y0: 1, y1: 10, z0: -44, z1: 14 }, 0.1, 0.4, 0xffd7a0));

    /* the moonlit HDR is bright — keep it out of the stone so the lanterns carry the light */
    scene.traverse((o) => {
      const m = o.material;
      if (m && m.isMeshStandardMaterial) m.envMapIntensity = 0.3;
    });

    return {
      lanterns, cores, lights, pavLight,
      finalState() {
        cores.forEach((c) => { c.emissiveIntensity = 2.6; });
        lights.forEach((l) => { l.intensity = 22; });
        pavLight.intensity = 70;
      },
      reset() {
        cores.forEach((c) => { c.emissiveIntensity = 0; });
        lights.forEach((l) => { l.intensity = 0; });
        pavLight.intensity = 0;
      },
      update(dt, t) {
        cores.forEach((c, i) => {
          if (c.emissiveIntensity > 0.4) {
            c.emissiveIntensity = 2.6 + Math.sin(t * 6 + i * 1.3) * 0.07;
          }
        });
        diyaLight.intensity = 12 + Math.sin(t * 2.4) * 3;
        stars.rotation.y = t * 0.004;
      },
    };
  },

  timeline(ctx, tl) {
    const { rig, api, actors } = ctx;

    tl.call(() => api.caption(0), null, 0.6);
    tl.to(rig, { py: 4.6, pz: 20, ty: 7.5, tz: -24, fov: 48, duration: 6.4 }, 0);

    /* the lanterns light one after another */
    actors.cores.forEach((mat, i) => {
      tl.to(mat, { emissiveIntensity: 2.6, duration: 1.5, ease: "power2.out" }, 2.4 + i * 0.34);
    });
    actors.lights.forEach((light, i) => {
      tl.to(light, { intensity: 22, duration: 1.7, ease: "power2.out" }, 2.4 + i * 0.34);
    });
    tl.to(actors.pavLight, { intensity: 70, duration: 4, ease: "power2.out" }, 15.8);
    tl.call(() => api.caption(1), null, 7.6);

    tl.to(rig, { py: 4.9, pz: 6, ty: 5.2, tz: -34, duration: 6.2 }, 6.8);

    tl.call(() => api.caption(2), null, 13.4);
    tl.to(rig, { py: 5.0, pz: -12, ty: 5.4, tz: -40, duration: 6.2 }, 13.8);

    tl.to(rig, { px: 0.4, py: 5.2, pz: -22, ty: 6.2, duration: 6.4 }, 20.0);
    tl.call(() => { api.captionsOff(); api.names(true); }, null, 21.0);

    tl.to(rig, { px: -1.5, pz: -17, ty: 6.4, duration: 8.0 }, 26.4);
    tl.call(() => api.names(false), null, 28.0);
    tl.call(() => api.caption(3), null, 28.4);
    tl.to({}, { duration: 3.6 }, 28.4);
  },
});
