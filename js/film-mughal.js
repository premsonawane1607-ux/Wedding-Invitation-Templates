/* =========================================================================
   Royal Mughal — "The Emerald Court at Night"
   Symmetrical courtyard under a star field: jali screens, marble, a water
   channel, hanging brass lanterns that light one by one, and a gold-domed
   pavilion at the axis. Camera descends from the stars, not through doors.
   ========================================================================= */

import {
  boot, THREE, LOW, rand, makePetalGeometry, buildRoseMeshes, buildDust,
  studioEnvironment, groundContact, glowSprite, lightShaft,
} from "./film-core.js";

function jaliTexture() {
  const c = document.createElement("canvas");
  c.width = c.height = 512;
  const g = c.getContext("2d");
  g.clearRect(0, 0, 512, 512);
  g.strokeStyle = "rgba(214,178,104,0.95)";
  g.lineWidth = 10;
  /* interlocking arches and diamonds, drawn at twice the resolution so the
     gold work stays crisp when the camera moves close */
  for (let y = 0; y < 2; y++) {
    for (let x = 0; x < 2; x++) {
      const cx = 128 + x * 256, cy = 128 + y * 256;
      g.beginPath();
      g.arc(cx, cy, 84, 0, Math.PI * 2);
      g.stroke();
      g.beginPath();
      g.arc(cx, cy, 58, 0, Math.PI * 2);
      g.stroke();
      g.beginPath();
      g.moveTo(cx, cy - 112);
      g.lineTo(cx + 112, cy);
      g.lineTo(cx, cy + 112);
      g.lineTo(cx - 112, cy);
      g.closePath();
      g.stroke();
      /* small cusps in the corners */
      for (let k = 0; k < 4; k++) {
        const a = (k / 4) * Math.PI * 2 + Math.PI / 4;
        g.beginPath();
        g.arc(cx + Math.cos(a) * 128, cy + Math.sin(a) * 128, 22, 0, Math.PI * 2);
        g.stroke();
      }
    }
  }
  g.strokeRect(0, 0, 512, 512);
  const tex = new THREE.CanvasTexture(c);
  tex.wrapS = tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(3, 2);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 8;
  return tex;
}

/* A true multifoil (cusped) Mughal arch. Drawing it as a real silhouette —
   rather than a rectangle with a rounded top — is the single thing that
   makes the pavilion read as Mughal instead of generic. */
function cuspedShape(w, h, cusps = 7, lift = 0.42) {
  const s = new THREE.Shape();
  const half = w / 2;
  s.moveTo(-half, 0);
  s.lineTo(-half, h * (1 - lift));
  for (let i = 1; i <= 64; i++) {
    const t = i / 64;
    const x = -half + w * t;
    const dome = Math.pow(Math.sin(Math.PI * t), 0.4);
    const scallop = 0.055 * w * (0.5 + 0.5 * Math.cos(t * Math.PI * 2 * cusps)) * dome;
    s.lineTo(x, h * (1 - lift) + h * lift * dome - scallop);
  }
  s.lineTo(half, 0);
  s.closePath();
  return s;
}

/* Wall panel with the arch cut out of it — the recess behind shows through,
   so the arcade is a real opening and catches lantern light. */
function archPanelGeometry(w, h, thickness, cusps = 7) {
  const pad = 0.5;
  const outer = new THREE.Shape();
  outer.moveTo(-w / 2 - pad, 0);
  outer.lineTo(w / 2 + pad, 0);
  outer.lineTo(w / 2 + pad, h + 0.42);
  outer.lineTo(-w / 2 - pad, h + 0.42);
  outer.closePath();

  const inner = cuspedShape(w, h, cusps);
  const pts = inner.getPoints(48);
  const hole = new THREE.Path();
  hole.moveTo(pts[0].x, pts[0].y);
  for (let i = 1; i < pts.length; i++) hole.lineTo(pts[i].x, pts[i].y);
  hole.closePath();
  outer.holes.push(hole);

  const geo = new THREE.ExtrudeGeometry(outer, {
    depth: thickness,
    bevelEnabled: false,
    curveSegments: 12,
  });
  geo.translate(0, 0, -thickness / 2);
  return geo;
}

boot({
  hdri: "night_sky_1k.hdr",
  skyTint: 0x33403c,
  exposure: 1.0,
  fog: { color: 0x03130d, density: 0.016 },
  bloom: { strength: 0.5, radius: 0.78, threshold: 0.7 },
  shadows: !LOW,
  sway: 0.08,
  skySpin: 0.0025,
  readyText: "The court is ready",
  rig: { px: 0, py: 2.0, pz: 26, tx: 0, ty: 13, tz: -6, fov: 50 },

  textures: [
    { key: "marble", file: "marble_diff.jpg", repeat: 16 },
    { key: "marbleNor", file: "marble_nor.jpg", srgb: false, repeat: 16 },
    { key: "marbleRough", file: "marble_rough.jpg", srgb: false, repeat: 16 },
    { key: "emerald", file: "emerald_diff.jpg", repeat: 4 },
    { key: "emeraldRough", file: "emerald_rough.jpg", srgb: false, repeat: 4 },
    { key: "stone", file: "palace_stone_diff.jpg", repeat: 3 },
    { key: "stoneNor", file: "palace_stone_nor.jpg", srgb: false, repeat: 3 },
    { key: "stoneRough", file: "palace_stone_rough.jpg", srgb: false, repeat: 3 },
    { key: "waterNor", file: "water_nor.jpg", srgb: false, repeat: 2 },
    { key: "petalIvory", file: "petal_ivory.png" },
    { key: "petalBlush", file: "petal_blush.png" },
  ],

  build(ctx) {
    const { scene, TX, renderer } = ctx;

    /* warm lantern-and-candle studio so the gold, brass and marble have
       something to mirror — under a night sky alone they rendered black */
    scene.environment = studioEnvironment(renderer, {
      key: 0xffc886,
      fill: 0x38a07a,
      bounce: 0x0d2a20,
      horizon: 0xffb877,
      sky: 0x08120f,
      keyPower: 2.8,
      fillPower: 1.0,
    });

    scene.add(new THREE.HemisphereLight(0x9bc0b2, 0x03120c, 0.34));
    const moon = new THREE.DirectionalLight(0xc4d8ea, 0.72);
    moon.position.set(-22, 34, 12);
    moon.castShadow = !LOW;
    if (!LOW) {
      moon.shadow.mapSize.set(2048, 2048);
      moon.shadow.camera.left = -26;
      moon.shadow.camera.right = 26;
      moon.shadow.camera.top = 30;
      moon.shadow.camera.bottom = -12;
      moon.shadow.camera.far = 140;
      moon.shadow.bias = -0.0006;
      moon.shadow.radius = 2.0;
    }
    scene.add(moon);

    const marbleMat = new THREE.MeshStandardMaterial({
      map: TX.marble || null,
      normalMap: TX.marbleNor || null,
      roughnessMap: TX.marbleRough || null,
      normalScale: new THREE.Vector2(0.35, 0.35),
      color: TX.marble ? 0xffffff : 0xd8cfbd,
      roughness: 0.34,
      metalness: 0.06,
      envMapIntensity: 1.1,
    });

    const floor = new THREE.Mesh(new THREE.PlaneGeometry(140, 170), marbleMat);
    floor.rotation.x = -Math.PI / 2;
    floor.receiveShadow = true;
    scene.add(floor);

    /* emerald marble inlay — pietra dura borders along the channel */
    const emeraldMat = new THREE.MeshStandardMaterial({
      map: TX.emerald || null,
      roughnessMap: TX.emeraldRough || null,
      color: TX.emerald ? 0xffffff : 0x11402f,
      roughness: 0.24,
      metalness: 0.12,
      envMapIntensity: 1.5,
    });
    [-1, 1].forEach((side) => {
      const strip = new THREE.Mesh(new THREE.PlaneGeometry(1.15, 58), emeraldMat);
      strip.rotation.x = -Math.PI / 2;
      strip.position.set(side * 3.5, 0.015, -14);
      strip.receiveShadow = true;
      scene.add(strip);
    });

    /* a pietra dura border ringing the pavilion platform */
    const platform = new THREE.Mesh(new THREE.BoxGeometry(17, 0.8, 13), marbleMat);
    platform.position.set(0, 0.4, -38);
    platform.receiveShadow = true;
    scene.add(platform);

    const border = (w, d, x, z) => {
      const m = new THREE.Mesh(new THREE.PlaneGeometry(w, d), emeraldMat);
      m.rotation.x = -Math.PI / 2;
      m.position.set(x, 0.805, z);
      scene.add(m);
    };
    border(16.6, 0.55, 0, -31.65);
    border(16.6, 0.55, 0, -44.35);
    border(0.55, 13, -8.05, -38);
    border(0.55, 13, 8.05, -38);

    /* the water channel down the axis */
    const waterMat = new THREE.MeshStandardMaterial({
      color: 0x04140e,
      metalness: 0.82,
      roughness: 0.06,
      normalMap: TX.waterNor || null,
      normalScale: new THREE.Vector2(0.28, 0.28),
      envMapIntensity: 2.2,
    });
    if (TX.waterNor) {
      TX.waterNor.wrapS = TX.waterNor.wrapT = THREE.RepeatWrapping;
      TX.waterNor.repeat.set(2, 10);
    }
    const water = new THREE.Mesh(new THREE.PlaneGeometry(4.4, 58), waterMat);
    water.rotation.x = -Math.PI / 2;
    water.position.set(0, 0.02, -14);
    scene.add(water);

    const goldMat = new THREE.MeshStandardMaterial({
      color: 0xd0aa60, metalness: 1, roughness: 0.3, envMapIntensity: 1.5,
    });
    const stoneMat = new THREE.MeshStandardMaterial({
      map: TX.stone || null,
      normalMap: TX.stoneNor || null,
      roughnessMap: TX.stoneRough || null,
      color: TX.stone ? 0xd9cfbb : 0xcbbfa8,
      roughness: 0.82,
      metalness: 0.03,
      envMapIntensity: 1.0,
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
      color: 0xffb877, transparent: true, opacity: 0.5, fog: true,
    });
    const jaliMat = new THREE.MeshBasicMaterial({
      map: jali, transparent: true, opacity: 0.9, side: THREE.DoubleSide, fog: true,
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
    frames.castShadow = !LOW;
    frames.receiveShadow = !LOW;
    scene.add(frames, glows, screens);

    /* gold cornice and base course along both colonnades */
    [-1, 1].forEach((side) => {
      const cornice = new THREE.Mesh(new THREE.BoxGeometry(0.9, 0.22, 50.4), goldMat);
      cornice.position.set(side * 10.3, 8.32, -13.2);
      scene.add(cornice);
      const skirting = new THREE.Mesh(new THREE.BoxGeometry(0.7, 0.5, 50.4), marbleMat);
      skirting.position.set(side * 10.3, 0.25, -13.2);
      scene.add(skirting);
    });

    /* columns */
    for (let i = 0; i < 4; i++) {
      const z = 8 - i * 9;
      [-1, 1].forEach((side) => {
        const col = new THREE.Mesh(new THREE.CylinderGeometry(0.46, 0.54, 9, 20), marbleMat);
        col.position.set(side * 7.4, 4.5, z);
        col.castShadow = !LOW;
        col.receiveShadow = !LOW;
        scene.add(col);

        const cap = new THREE.Mesh(new THREE.BoxGeometry(1.5, 0.42, 1.5), goldMat);
        cap.position.set(side * 7.4, 9.1, z);
        scene.add(cap);

        const base = new THREE.Mesh(new THREE.CylinderGeometry(0.85, 0.95, 0.4, 20), goldMat);
        base.position.set(side * 7.4, 0.2, z);
        scene.add(base);

        const contact = groundContact(3.2, 3.2, { opacity: 0.5 });
        contact.position.set(side * 7.4, 0.035, z);
        scene.add(contact);
      });
    }

    /* jharokhas — projecting balcony windows above the arcade */
    const jharokhaBody = new THREE.MeshStandardMaterial({
      map: TX.stone || null,
      normalMap: TX.stoneNor || null,
      color: 0xe0d4bd,
      roughness: 0.8,
      metalness: 0.05,
      envMapIntensity: 1.0,
    });
    [-1, 1].forEach((side) => {
      [12, 1.6, -8.8].forEach((z) => {
        const g = new THREE.Group();
        g.position.set(side * 9.85, 8.9, z);
        g.rotation.y = -side * Math.PI / 2;

        const body = new THREE.Mesh(new THREE.BoxGeometry(1.7, 1.5, 1.0), jharokhaBody);
        g.add(body);

        const glow = new THREE.Mesh(
          new THREE.PlaneGeometry(1.05, 1.05),
          new THREE.MeshBasicMaterial({ color: 0xffb877, fog: true })
        );
        glow.position.set(0, 0, 0.52);
        g.add(glow);

        const screen = new THREE.Mesh(
          new THREE.PlaneGeometry(1.0, 1.0),
          new THREE.MeshBasicMaterial({ map: jali, transparent: true, opacity: 0.95, fog: true })
        );
        screen.position.set(0, 0, 0.56);
        g.add(screen);

        const sill = new THREE.Mesh(new THREE.BoxGeometry(2.0, 0.12, 1.2), goldMat);
        sill.position.set(0, -0.78, 0.04);
        g.add(sill);

        const roof = new THREE.Mesh(new THREE.BoxGeometry(2.0, 0.14, 1.3), goldMat);
        roof.position.set(0, 0.8, 0.04);
        g.add(roof);

        const dome = new THREE.Mesh(
          new THREE.SphereGeometry(0.42, 16, 10, 0, Math.PI * 2, 0, Math.PI / 2),
          goldMat
        );
        dome.scale.set(1, 0.85, 1);
        dome.position.set(0, 0.88, 0.04);
        g.add(dome);

        const finial = new THREE.Mesh(new THREE.ConeGeometry(0.07, 0.34, 8), goldMat);
        finial.position.set(0, 1.4, 0.04);
        g.add(finial);

        scene.add(g);
      });
    });

    /* ------------------------------------------------------- the pavilion */

    /* arcade of cusped arches across the front and sides */
    const archMat = new THREE.MeshStandardMaterial({
      map: TX.marble || null,
      normalMap: TX.marbleNor || null,
      roughnessMap: TX.marbleRough || null,
      color: 0xf6efe2,
      roughness: 0.45,
      metalness: 0.05,
      envMapIntensity: 1.2,
    });
    const recessMat = new THREE.MeshBasicMaterial({ color: 0x120c06, fog: true });
    const archGeo = archPanelGeometry(4.4, 6.6, 0.42);

    const archSpecs = [
      { x: -3, z: -31.4, ry: 0 },
      { x: 3, z: -31.4, ry: 0 },
      { x: -8.7, z: -38, ry: Math.PI / 2 },
      { x: 8.7, z: -38, ry: -Math.PI / 2 },
    ];
    archSpecs.forEach((spec) => {
      const panel = new THREE.Mesh(archGeo, archMat);
      panel.position.set(spec.x, 0.8, spec.z);
      panel.rotation.y = spec.ry;
      panel.castShadow = !LOW;
      panel.receiveShadow = !LOW;
      scene.add(panel);

      /* warm recess behind the opening, so the arcade has depth */
      const recess = new THREE.Mesh(new THREE.PlaneGeometry(4.6, 7.0), recessMat);
      recess.position.set(
        spec.x + Math.sin(spec.ry) * -0.7,
        4.2,
        spec.z + Math.cos(spec.ry) * -0.7
      );
      recess.rotation.y = spec.ry;
      scene.add(recess);

      /* gold outline tracing the arch */
      const outline = new THREE.Mesh(
        new THREE.TorusGeometry(2.3, 0.045, 6, 40, Math.PI),
        goldMat
      );
      outline.position.set(
        spec.x + Math.sin(spec.ry) * 0.26,
        5.0,
        spec.z + Math.cos(spec.ry) * 0.26
      );
      outline.rotation.y = spec.ry;
      scene.add(outline);
    });

    for (let i = 0; i < 4; i++) {
      const x = i < 2 ? -6 : 6;
      const z = i % 2 ? -34 : -42;
      const col = new THREE.Mesh(new THREE.CylinderGeometry(0.5, 0.6, 8.6, 20), marbleMat);
      col.position.set(x, 5.1, z);
      col.castShadow = !LOW;
      scene.add(col);

      const cap = new THREE.Mesh(new THREE.BoxGeometry(1.7, 0.46, 1.7), goldMat);
      cap.position.set(x, 9.4, z);
      scene.add(cap);

      const base = new THREE.Mesh(new THREE.CylinderGeometry(0.8, 0.9, 0.34, 20), goldMat);
      base.position.set(x, 0.97, z);
      scene.add(base);
    }

    /* the dome and its finial */
    const dome = new THREE.Mesh(
      new THREE.SphereGeometry(3.1, 40, 24, 0, Math.PI * 2, 0, Math.PI / 2),
      goldMat
    );
    dome.position.set(0, 9.6, -38);
    dome.scale.set(1, 1.3, 1);
    dome.castShadow = !LOW;
    scene.add(dome);

    const drum = new THREE.Mesh(new THREE.CylinderGeometry(3.15, 3.3, 1.1, 32), marbleMat);
    drum.position.set(0, 9.1, -38);
    scene.add(drum);

    /* ribs on the dome — gold leaves, so it catches the lantern light */
    for (let i = 0; i < 12; i++) {
      const a = (i / 12) * Math.PI * 2;
      const rib = new THREE.Mesh(new THREE.TorusGeometry(3.12, 0.05, 5, 30, Math.PI / 2), goldMat);
      rib.position.set(0, 9.6, -38);
      rib.rotation.set(0, a, Math.PI / 2);
      rib.scale.set(1, 1.3, 1);
      scene.add(rib);
    }

    const finial = new THREE.Mesh(new THREE.ConeGeometry(0.28, 2.2, 12), goldMat);
    finial.position.set(0, 14.2, -38);
    scene.add(finial);

    const platformShadow = groundContact(20, 16, { opacity: 0.55 });
    platformShadow.position.set(0, 0.82, -38);
    scene.add(platformShadow);

    /* lanterns that ignite */
    const brass = goldMat;
    const cores = [];
    const lights = [];
    const lanterns = [];
    const lanternGlows = [];
    for (let i = 0; i < 6; i++) {
      const z = 10 - i * 6.6;
      [-1, 1].forEach((side) => {
        const g = new THREE.Group();
        g.position.set(side * 2.95, 6.4 - i * 0.12, z);

        const body = new THREE.Mesh(new THREE.CylinderGeometry(0.2, 0.26, 0.52, 10), brass);
        g.add(body);
        const cap = new THREE.Mesh(new THREE.ConeGeometry(0.32, 0.3, 10), brass);
        cap.position.y = 0.4;
        g.add(cap);
        const foot = new THREE.Mesh(new THREE.ConeGeometry(0.22, 0.16, 10), brass);
        foot.position.y = -0.32;
        foot.rotation.x = Math.PI;
        g.add(foot);

        const coreMat = new THREE.MeshStandardMaterial({
          color: 0xfff0cf,
          emissive: 0xffb257,
          emissiveIntensity: 0,
          roughness: 0.4,
        });
        const core = new THREE.Mesh(new THREE.SphereGeometry(0.13, 12, 10), coreMat);
        g.add(core);
        cores.push(coreMat);

        const glow = glowSprite(2.6, 0xffb066, 0);
        glow.position.set(0, 0, 0);
        g.add(glow);
        lanternGlows.push(glow);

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

    /* soft vertical light under each lantern pair — the lanterns read as
       light in the air rather than a glowing ball with no atmosphere */
    const lanternShafts = [];
    for (let i = 0; i < 3; i++) {
      [-1, 1].forEach((side) => {
        const shaft = lightShaft(1.5, 6.4, { color: 0xffb877, opacity: 0 });
        shaft.position.set(side * 2.95, 3.4, 10 - i * 6.6);
        scene.add(shaft);
        lanternShafts.push(shaft);
      });
    }

    /* a low ember inside the pavilion from the start: the arcade and the
       underside of the dome should read even before the lanterns ignite */
    const pavGlow = new THREE.PointLight(0xffb877, 14, 30, 2);
    pavGlow.position.set(0, 4.6, -34);
    scene.add(pavGlow);

    const pavLight = new THREE.PointLight(0xffc27a, 0, 46, 2);
    pavLight.position.set(0, 7.5, -36);
    scene.add(pavLight);

    /* diyas floating on the channel */
    const diyaMat = new THREE.MeshBasicMaterial({ color: 0xffbb72, fog: false });
    for (let i = 0; i < 12; i++) {
      const diya = new THREE.Mesh(new THREE.SphereGeometry(0.07, 8, 6), diyaMat);
      diya.position.set(rand(-1.2, 1.2), 0.12, 6 - i * 4.2);
      scene.add(diya);
      const glow = glowSprite(0.5, 0xffa24a, 0.55);
      glow.position.copy(diya.position);
      glow.position.y += 0.05;
      scene.add(glow);
    }
    const diyaLight = new THREE.PointLight(0xff9c4a, 14, 24, 2);
    diyaLight.position.set(0, 0.8, -6);
    scene.add(diyaLight);

    /* urns of ivory roses */
    const urns = [];
    for (let i = 0; i < 6; i++) {
      const x = i % 2 ? 5.2 : -5.2;
      const z = -31 - Math.floor(i / 2) * 4.4;
      const urn = new THREE.Mesh(new THREE.CylinderGeometry(0.45, 0.3, 0.9, 16), goldMat);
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
      alphaTest: 0.42,
      emissive: 0x2a1a0c,
      emissiveIntensity: 0.6,
      envMapIntensity: 0.8,
    });
    const matRose = new THREE.MeshStandardMaterial({
      map: TX.petalBlush || null,
      color: 0xffcfc2,
      roughness: 0.7,
      side: THREE.DoubleSide,
      transparent: true,
      alphaTest: 0.42,
      emissive: 0x2a100c,
      emissiveIntensity: 0.5,
      envMapIntensity: 0.8,
    });

    const flowerList = LOW ? roses.filter((_, i) => i % 2 === 0) : roses;
    buildRoseMeshes(flowerList, petalGeo, matIvory, matRose).forEach((g) => scene.add(g));

    ctx.api.addPetals(
      petalGeo, matIvory, LOW ? 70 : 130,
      { x0: -9, x1: 9, y0: 1, y1: 14, z0: -40, z1: 12 },
      0.1,
      0.18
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

    return {
      lanterns, cores, lights, pavLight,
      finalState() {
        cores.forEach((c) => { c.emissiveIntensity = 2.6; });
        lights.forEach((l) => { l.intensity = 22; });
        lanternGlows.forEach((g) => { g.material.opacity = 0.55; });
        lanternShafts.forEach((s) => { s.material.opacity = 0.07; });
        pavLight.intensity = 70;
      },
      reset() {
        cores.forEach((c) => { c.emissiveIntensity = 0; });
        lights.forEach((l) => { l.intensity = 0; });
        lanternGlows.forEach((g) => { g.material.opacity = 0; });
        lanternShafts.forEach((s) => { s.material.opacity = 0; });
        pavLight.intensity = 0;
      },
      update(dt, t) {
        cores.forEach((c, i) => {
          if (c.emissiveIntensity > 0.4) {
            c.emissiveIntensity = 2.6 + Math.sin(t * 6 + i * 1.3) * 0.07;
          }
        });
        lanternGlows.forEach((g, i) => {
          g.material.opacity = Math.max(0, g.material.opacity + (Math.sin(t * 2.2 + i) * 0.002));
        });
        if (TX.waterNor) {
          TX.waterNor.offset.y += dt * 0.018;
          TX.waterNor.offset.x += dt * 0.004;
        }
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
