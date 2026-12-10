/**
 * PhysicalInvitation — Luxury wedding invitation card interaction
 * Handles the photographic opening card with wax seal, gold foil text,
 * and smooth transitions into the cinematic film.
 * Fully photorealistic 3D invitation card with realistic materials.
 */

import * as THREE from "three";

// Use GSAP from global scope (loaded via script tag in HTML)
const gsap = window.gsap;

export class PhysicalInvitation {
  static async create(config) {
    const instance = new PhysicalInvitation(config);
    await instance.init();
    return instance;
  }

  constructor(config) {
    this.config = {
      container: config.container || document.body,
      canvas: config.canvas,
      theme: config.theme || 'cinematic',
      width: config.width || 15.0,
      height: config.height || 21.0,
      closedThickness: config.closedThickness || 0.35,
      pageCount: config.pageCount || 4,
      pixelRatio: config.pixelRatio || Math.min(window.devicePixelRatio || 1, 2),
      shadowQuality: config.shadowQuality || 'high',
      enablePostProcessing: config.enablePostProcessing !== false,
      enableEnvironmentProbe: config.enableEnvironmentProbe !== false,
      enableDetailMaps: config.enableDetailMaps !== false,
      autoPlay: config.autoPlay !== false,
      reducedMotion: config.reducedMotion || window.matchMedia('(prefers-reduced-motion: reduce)').matches,
      onInit: config.onInit || (() => {}),
      onOpenComplete: config.onOpenComplete || (() => {}),
      onCloseComplete: config.onCloseComplete || (() => {}),
      onError: config.onError || ((err) => console.error(err))
    };

    this.isInitialized = false;
    this.isOpen = false;
    this.isAnimating = false;
    this.animationId = null;
    // Use THREE.Timer instead of deprecated THREE.Clock (r158+)
    this.timer = new THREE.Timer();

    // Three.js scene components
    this.scene = null;
    this.camera = null;
    this.renderer = null;
    this.composer = null;
    this.card = null;
    this.cardGroup = null;
    this.covers = { front: null, back: null };
    this.innerPages = [];
    this.envMap = null;

    // Animation state
    this.isInitialized = false;
    this.isOpen = false;
    this.isAnimating = false;
    this.animationId = null;

    // DOM elements
    this.dom = {
      canvas: this.config.canvas,
      cover: document.getElementById('cover'),
      enterBtn: document.getElementById('openInvitation'),
      waxSeal: document.getElementById('waxSeal'),
      foilNames: document.getElementById('foilNames'),
      foilDate: document.getElementById('foilDate'),
      foilLocation: document.getElementById('foilLocation'),
      foilDivider: document.getElementById('foilDivider'),
      invitationCard: document.querySelector('.invitation-card'),
      invitationCardImage: document.querySelector('.invitation-card-image img'),
      foilNamesEl: document.getElementById('foilNames'),
      foilDateEl: document.getElementById('foilDate'),
      foilLocationEl: document.getElementById('foilLocation'),
      foilDividerEl: document.getElementById('foilDivider'),
      waxSealEl: document.getElementById('waxSeal'),
      enterBtn: document.getElementById('openInvitation'),
      openingKicker: document.querySelector('.opening-kicker'),
      openingFooter: document.querySelector('.opening-footer'),
      invitationEnter: document.querySelector('.invitation-enter'),
      openingPetals: document.querySelector('.opening-petals'),
      openingBackground: document.querySelector('.opening-background img'),
    };
  }

  async init() {
    // Wait for DOM elements
    await this.waitForElements();

    // Initialize Three.js scene
    await this.initThreeJS();

    // Set up event listeners
    this.bindEvents();

    // Initialize opening animation
    this.initOpeningAnimation();

    this.isInitialized = true;
    this.config.onInit(this);
  }

  async waitForElements() {
    // Elements should already exist from HTML
    return Promise.resolve();
  }

  async initThreeJS() {
    const canvas = this.config.canvas;
    if (!canvas) {
      throw new Error('Canvas element not found');
    }

    // Create renderer with high quality settings
    this.renderer = new THREE.WebGLRenderer({
      canvas,
      antialias: true,
      alpha: true,
      powerPreference: 'high-performance',
      preserveDrawingBuffer: true
    });

    this.renderer.setPixelRatio(Math.min(this.config.pixelRatio, 2));
    this.renderer.setSize(window.innerWidth, window.innerHeight);
    this.renderer.outputColorSpace = THREE.SRGBColorSpace;
    this.renderer.toneMapping = THREE.ACESFilmicToneMapping;
    this.renderer.toneMappingExposure = 1.0;
    this.renderer.shadowMap.enabled = true;
    this.renderer.shadowMap.type = THREE.PCFSoftShadowMap;
    this.renderer.physicallyCorrectLights = true;

    // Create scene
    this.scene = new THREE.Scene();
    this.scene.background = new THREE.Color(0x04140f);

    // Create camera
    this.camera = new THREE.PerspectiveCamera(
      45,
      window.innerWidth / window.innerHeight,
      0.1,
      100
    );
    this.camera.position.set(0, 0.5, 3.5);

    // Load environment map
    await this.loadEnvironmentMap();

    // Create the photorealistic invitation card
    await this.createInvitationCard();

    // Set up lighting
    this.setupLighting();

    // Set up post-processing
    await this.setupPostProcessing();

    // Start render loop
    this.startRenderLoop();
  }

  async loadEnvironmentMap() {
    const loader = new THREE.RGBELoader();
    try {
      const hdr = await new Promise((resolve, reject) => {
        new THREE.RGBELoader().load(
          '../public/assets/environments/golden_clouds_2k.hdr',
          resolve,
          undefined,
          reject
        );
      });
      hdr.mapping = THREE.EquirectangularReflectionMapping;
      this.envMap = hdr;
    } catch (e) {
      console.warn('Could not load HDR environment map, using procedural environment');
      this.createProceduralEnvironment();
    }
  }

  createProceduralEnvironment() {
    // Create a procedural studio environment for reflections
    const pmrem = new THREE.PMREMGenerator(this.renderer);
    pmrem.compileEquirectangularShader();

    const envScene = new THREE.Scene();

    // Warm key light panel
    const keyColor = new THREE.Color(0xffd9a4);
    keyColor.multiplyScalar(8.0);
    const keyMat = new THREE.MeshBasicMaterial({ color: keyColor, side: THREE.DoubleSide });
    const keyPanel = new THREE.Mesh(new THREE.PlaneGeometry(8, 6), keyMat);
    keyPanel.position.set(4, 3, 2);
    keyPanel.rotation.y = -Math.PI / 4;
    this.scene.add(keyPanel);

    // Cool fill panel
    const fillColor = new THREE.Color(0xf0d8c0);
    fillColor.multiplyScalar(2.5);
    const fillMat = new THREE.MeshBasicMaterial({ color: fillColor, side: THREE.DoubleSide });
    const fillPanel = new THREE.Mesh(new THREE.PlaneGeometry(6, 8), fillMat);
    fillPanel.position.set(-4, 2, -2);
    fillPanel.rotation.y = Math.PI / 3;
    this.scene.add(fillPanel);

    // Horizon strip
    const horizonColor = new THREE.Color(0xffcf94);
    horizonColor.multiplyScalar(3.0);
    const horizonMat = new THREE.MeshBasicMaterial({ color: horizonColor, side: THREE.DoubleSide });
    const horizonPanel = new THREE.Mesh(new THREE.PlaneGeometry(20, 2), horizonMat);
    horizonPanel.position.set(0, 1.5, -5);
    this.scene.add(horizonPanel);

    // Floor bounce
    const bounceColor = new THREE.Color(0xffcf9e);
    bounceColor.multiplyScalar(1.2);
    const bounceMat = new THREE.MeshBasicMaterial({ color: bounceColor, side: THREE.DoubleSide });
    const bouncePanel = new THREE.Mesh(new THREE.PlaneGeometry(15, 15), bounceMat);
    bouncePanel.rotation.x = -Math.PI / 2;
    bouncePanel.position.y = -0.5;
    this.scene.add(bouncePanel);

    pmrem.compileEquirectangularShader();
    const envTexture = pmrem.fromScene(this.scene, 0.01).texture;
    pmrem.dispose();

    this.envMap = envTexture;
    this.scene.environment = envTexture;

    // Clean up
    this.scene.traverse((obj) => {
      if (obj.geometry) obj.geometry.dispose();
      if (obj.material) obj.material.dispose();
    });
  }

  async createInvitationCard() {
    // Card dimensions (in meters, real-world scale)
    const cardWidth = 0.15;  // 15cm
    const cardHeight = 0.21; // 21cm
    const cardThickness = 0.0035; // 3.5mm thick premium card
    const coverThickness = 0.0015; // 1.5mm cover board
    const pageThickness = 0.0003; // 0.3mm paper

    this.cardGroup = new THREE.Group();
    this.cardGroup.name = 'invitation-card';

    // Load textures
    const textureLoader = new THREE.TextureLoader();

    // Load paper texture
    const paperTexture = await this.loadTexture('../public/assets/textures/linen_diff.jpg');
    if (paperTexture) {
      paperTexture.wrapS = THREE.RepeatWrapping;
      paperTexture.wrapT = THREE.RepeatWrapping;
      paperTexture.repeat.set(4, 4);
      paperTexture.colorSpace = THREE.SRGBColorSpace;
      paperTexture.anisotropy = 16;
    }

    // Load paper normal map
    const paperNormal = await this.loadTexture('../public/assets/textures/linen_nor.jpg');
    if (paperNormal) {
      paperNormal.wrapS = THREE.RepeatWrapping;
      paperNormal.wrapT = THREE.RepeatWrapping;
      paperNormal.repeat.set(4, 4);
    }

    // Load paper roughness
    const paperRoughness = await this.loadTexture('../public/assets/textures/linen_rough.jpg');

    // Gold foil texture
    const goldTexture = await this.loadTexture('../public/assets/images/cinematic/gold-foil.jpg');
    const goldNormal = await this.loadTexture('../public/assets/textures/gold_foil_nor.jpg');

    // Create card materials
    const cardMaterials = this.createCardMaterials(paperTexture, paperNormal, paperRoughness, goldTexture, goldNormal);

    // Card dimensions
    const w = 0.15;  // 15cm
    const h = 0.21;  // 21cm
    const t = 0.0035; // 3.5mm
    const coverT = 0.0015;
    const pageT = 0.0003;

    // Create the main card group
    this.card = new THREE.Group();
    this.card.name = 'invitation-card-main';

    // ========== FRONT COVER ==========
    const frontCover = this.createCover(w, h, coverThickness, true, cardMaterials);
    frontCover.position.set(0, 0, t / 2 + coverThickness / 2);
    frontCover.name = 'front-cover';
    this.card.add(frontCover);

    // Front cover decorative elements
    this.addCoverDecorations(frontCover, true);

    // ========== BACK COVER ==========
    const backCover = this.createCover(w, h, coverThickness, false, cardMaterials);
    backCover.position.set(0, 0, -t / 2 - coverThickness / 2);
    backCover.rotation.y = Math.PI;
    backCover.name = 'back-cover';
    this.card.add(backCover);

    // Back cover decorative elements
    this.addCoverDecorations(backCover, false);

    // ========== SPINE ==========
    const spine = this.createSpine(h, coverThickness, t, cardMaterials);
    spine.position.set(w / 2 + coverThickness / 2, 0, 0);
    spine.rotation.y = -Math.PI / 2;
    spine.name = 'spine';
    this.card.add(spine);

    // ========== INNER PAGES ==========
    const pageCount = 4; // 2 spreads
    const pageGroup = new THREE.Group();
    pageGroup.name = 'inner-pages';

    for (let i = 0; i < pageCount; i++) {
      const page = this.createPage(w - 0.006, h - 0.006, pageThickness, cardMaterials, i);
      const x = (i % 2 === 0) ? -w / 2 + 0.003 + (w - 0.006) / 2 : w / 2 - 0.003 - (w - 0.006) / 2;
      const z = (i < 2) ? -t / 2 - coverThickness - 0.001 : t / 2 + coverThickness + 0.001;
      page.position.set(x, 0, z);
      page.name = `page-${i}`;
      pageGroup.add(page);
    }

    this.innerPages = pageGroup.children;
    this.card.add(pageGroup);

    // ========== GOLD EDGE GILDING ==========
    this.addEdgeGilding(w, h, t, cardMaterials);

    // Add subtle foam/ribbon bookmark
    this.addRibbonBookmark(h, cardMaterials);

    // Position card in scene
    this.card.add(this.cardGroup);
    this.cardGroup.add(this.card);
    this.card.position.set(0, 0.05, 0);
    this.cardGroup.rotation.y = -0.15; // Slight angle for cinematic look
    this.scene.add(this.cardGroup);

    // Store references for animation
    this.covers = { front: this.card.getObjectByName('front-cover'), back: this.card.getObjectByName('back-cover') };
    this.innerPages = pageGroup.children;
  }

  createCardMaterials(paperTexture, paperNormal, paperRoughness, goldTexture, goldNormal) {
    const materials = {};

    // Premium ivory paper material
    materials.paper = new THREE.MeshPhysicalMaterial({
      color: 0xfdf8f0,
      map: paperTexture,
      normalMap: paperNormal,
      roughnessMap: paperRoughness,
      normalScale: new THREE.Vector2(0.5, 0.5),
      roughness: 0.85,
      metalness: 0.0,
      clearcoat: 0.15,
      clearcoatRoughness: 0.2,
      sheen: 0.25,
      sheenColor: new THREE.Color(0xfff8f0),
      envMapIntensity: 1.0,
      side: THREE.DoubleSide
    });

    // Premium cover paper (slightly heavier)
    materials.cover = new THREE.MeshPhysicalMaterial({
      color: 0xfaf6f0,
      map: paperTexture,
      normalMap: paperNormal,
      roughnessMap: paperRoughness,
      normalScale: new THREE.Vector2(0.6, 0.6),
      roughness: 0.8,
      metalness: 0.0,
      clearcoat: 0.2,
      clearcoatRoughness: 0.15,
      sheen: 0.3,
      sheenColor: new THREE.Color(0xfff8f0),
      envMapIntensity: 1.2,
      side: THREE.DoubleSide
    });

    // Inner page paper (thinner)
    materials.page = new THREE.MeshPhysicalMaterial({
      color: 0xfefefe,
      map: paperTexture,
      normalMap: paperNormal,
      roughnessMap: paperRoughness,
      normalScale: new THREE.Vector2(0.3, 0.3),
      roughness: 0.92,
      metalness: 0.0,
      clearcoat: 0.05,
      clearcoatRoughness: 0.3,
      sheen: 0.15,
      sheenColor: new THREE.Color(0xfffaf0),
      envMapIntensity: 0.8,
      side: THREE.DoubleSide
    });

    // Gold foil material
    materials.gold = new THREE.MeshPhysicalMaterial({
      color: 0xd4af37,
      metalness: 1.0,
      roughness: 0.15,
      clearcoat: 0.5,
      clearcoatRoughness: 0.1,
      envMapIntensity: 2.0,
      side: THREE.DoubleSide
    });

    // Gold foil with texture
    materials.goldTextured = new THREE.MeshPhysicalMaterial({
      map: goldTexture,
      normalMap: goldNormal,
      color: 0xffffff,
      metalness: 1.0,
      roughness: 0.12,
      clearcoat: 0.6,
      clearcoatRoughness: 0.08,
      envMapIntensity: 2.2,
      side: THREE.DoubleSide
    });

    // Edge gilding gold
    materials.edgeGold = new THREE.MeshPhysicalMaterial({
      color: 0xc9a45c,
      metalness: 0.95,
      roughness: 0.18,
      clearcoat: 0.4,
      clearcoatRoughness: 0.12,
      envMapIntensity: 1.8,
      side: THREE.DoubleSide
    });

    // Embossed gold (for raised foil)
    materials.embossedGold = new THREE.MeshPhysicalMaterial({
      color: 0xe8d0a8,
      metalness: 0.9,
      roughness: 0.2,
      clearcoat: 0.4,
      clearcoatRoughness: 0.15,
      envMapIntensity: 1.5,
      side: THREE.DoubleSide
    });

    // Inner page text material (for texture)
    materials.text = new THREE.MeshPhysicalMaterial({
      color: 0x2d2418,
      roughness: 0.95,
      metalness: 0.0,
      envMapIntensity: 0.5,
      side: THREE.DoubleSide
    });

    return materials;
  }

  createCover(w, h, thickness, isFront, materials) {
    const group = new THREE.Group();

    // Main cover board
    const coverGeo = new THREE.BoxGeometry(w, h, thickness, 8, 8, 2);
    const cover = new THREE.Mesh(coverGeo, materials.cover);
    cover.castShadow = true;
    cover.receiveShadow = true;
    cover.name = 'cover-board';
    group.add(cover);

    // Gold border frame
    const borderThickness = 0.0008;
    const borderInset = 0.008;

    // Top border
    const topBorder = new THREE.Mesh(
      new THREE.BoxGeometry(w - borderInset * 2, borderThickness, thickness + 0.0002),
      this.materials.goldTextured
    );
    topBorder.position.set(0, h / 2 - borderThickness / 2, thickness / 2 + 0.0001);
    topBorder.castShadow = true;
    group.add(topBorder);

    // Bottom border
    const bottomBorder = topBorder.clone();
    bottomBorder.position.y = -h / 2 + borderThickness / 2;
    group.add(bottomBorder);

    // Left border
    const leftBorder = new THREE.Mesh(
      new THREE.BoxGeometry(borderThickness, h - borderInset * 2, thickness + 0.0002),
      this.materials.goldTextured
    );
    leftBorder.position.set(-w / 2 + borderThickness / 2, 0, thickness / 2 + 0.0001);
    leftBorder.castShadow = true;
    group.add(leftBorder);

    // Right border
    const rightBorder = leftBorder.clone();
    rightBorder.position.x = w / 2 - borderThickness / 2;
    group.add(rightBorder);

    // Corner ornaments
    const cornerSize = 0.012;
    const cornerGeo = new THREE.PlaneGeometry(cornerSize, cornerSize);
    const cornerMat = new THREE.MeshPhysicalMaterial({
      color: 0xd4af37,
      metalness: 0.95,
      roughness: 0.15,
      clearcoat: 0.5,
      clearcoatRoughness: 0.1,
      side: THREE.DoubleSide
    });

    const corners = [
      [-w/2 + cornerSize/2 + 0.004, h/2 - cornerSize/2 - 0.004],
      [w/2 - cornerSize/2 - 0.004, h/2 - cornerSize/2 - 0.004],
      [-w/2 + cornerSize/2 + 0.004, -h/2 + cornerSize/2 + 0.004],
      [w/2 - cornerSize/2 - 0.004, -h/2 + cornerSize/2 + 0.004]
    ];

    corners.forEach(([x, y]) => {
      const corner = new THREE.Mesh(cornerGeo, this.materials.gold);
      corner.position.set(x, y, thickness/2 + 0.0005);
      corner.rotation.z = Math.random() * 0.1 - 0.05;
      corner.castShadow = true;
      group.add(corner);
    });

    return group;
  }

  createSpine(h, thickness, cardDepth, materials) {
    const group = new THREE.Group();

    const spineGeo = new THREE.BoxGeometry(thickness, h, cardDepth + 0.001);
    const spine = new THREE.Mesh(spineGeo, this.materials.cover);
    spine.castShadow = true;
    spine.receiveShadow = true;
    group.add(spine);

    // Gold spine lines
    const lineCount = 5;
    const lineSpacing = h / (lineCount + 1);
    const lineGeo = new THREE.BoxGeometry(0.0005, 0.0002, cardDepth + 0.002);

    for (let i = 1; i <= lineCount; i++) {
      const line = new THREE.Mesh(lineGeo, this.materials.gold);
      line.position.set(
        thickness / 2 + 0.0004,
        -h / 2 + i * lineSpacing,
        0
      );
      line.castShadow = true;
      group.add(line);
    }

    // Gold title on spine
    // (Could add text geometry here for names)

    return group;
  }

  createPage(w, h, thickness, materials, pageIndex) {
    const group = new THREE.Group();

    // Page board
    const pageGeo = new THREE.BoxGeometry(w, h, thickness, 4, 4, 1);
    const page = new THREE.Mesh(pageGeo, this.materials.page);
    page.castShadow = true;
    page.receiveShadow = true;
    page.name = `page-board`;
    group.add(page);

    // Gold edge on outer edge
    const edgeGeo = new THREE.BoxGeometry(0.0006, h, thickness + 0.0004);
    const edge = new THREE.Mesh(edgeGeo, this.materials.edgeGold);
    edge.position.set(w / 2 + 0.0003, 0, 0);
    edge.castShadow = true;
    group.add(edge);

    return group;
  }

  addEdgeGilding(w, h, t, materials) {
    const group = new THREE.Group();
    group.name = 'edge-gilding';

    // Three exposed edges (top, bottom, fore-edge)
    const edges = [
      { pos: [0, h/2 + 0.0001, 0], rot: [0, 0, 0], size: [w, 0.0006, t + 0.001] }, // top
      { pos: [0, -h/2 - 0.0001, 0], rot: [0, 0, 0], size: [w, 0.0006, t + 0.001] }, // bottom
      { pos: [w/2 + 0.0001, 0, 0], rot: [0, Math.PI/2, 0], size: [h, 0.0006, t + 0.001] } // fore-edge
    ];

    edges.forEach(edge => {
      const edgeMesh = new THREE.Mesh(
        new THREE.BoxGeometry(...edge.size),
        this.materials.edgeGold
      );
      edgeMesh.position.set(...edge.pos);
      edgeMesh.rotation.set(...edge.rot);
      edgeMesh.castShadow = true;
      this.card.add(edgeMesh);
    });

    // Corner gilding highlights
    const corners = [
      [-w/2, h/2, t/2], [w/2, h/2, t/2],
      [-w/2, -h/2, t/2], [w/2, -h/2, t/2],
      [-w/2, h/2, -t/2], [w/2, h/2, -t/2],
      [-w/2, -h/2, -t/2], [w/2, -h/2, -t/2]
    ];

    corners.forEach(([x, y, z]) => {
      const corner = new THREE.Mesh(
        new THREE.BoxGeometry(0.002, 0.002, 0.002),
        this.materials.gold
      );
      corner.position.set(x, y, z);
      corner.castShadow = true;
      this.card.add(corner);
    });
  }

  addCoverDecorations(coverGroup, isFront) {
    // Gold foil floral corners
    const cornerPositions = isFront ? [
      [-0.062, 0.092, 0.002],
      [0.062, 0.092, 0.002],
      [-0.062, -0.092, 0.002],
      [0.062, -0.092, 0.002]
    ] : [
      [-0.055, 0.085, -0.002],
      [0.055, 0.085, -0.002],
      [-0.055, -0.085, -0.002],
      [0.055, -0.085, -0.002]
    ];

    // Create floral corner pieces using SVG-like geometry
    cornerPositions.forEach(([x, y, z], i) => {
      const flower = this.createFloralCorner(this.materials.goldTextured);
      flower.position.set(x, y, z);
      flower.rotation.z = (i % 2 === 0) ? Math.PI / 2 : -Math.PI / 2;
      if (z < 0) flower.rotation.y = Math.PI;
      this.card.add(flower);
    });

    // Central monogram / crest
    if (isFront) {
      const monogram = this.createMonogram(this.materials.goldTextured);
      monogram.position.set(0, 0, 0.002);
      this.card.add(monogram);
    }
  }

  createFloralCorner(material) {
    const group = new THREE.Group();
    const petalCount = 8;
    const petalGeo = new THREE.PlaneGeometry(0.012, 0.022);
    
    for (let i = 0; i < petalCount; i++) {
      const petal = new THREE.Mesh(petalGeo, material);
      const angle = (i / petalCount) * Math.PI * 2;
      petal.position.set(
        Math.cos(angle) * 0.006,
        Math.sin(angle) * 0.006,
        0.0002
      );
      petal.rotation.z = angle;
      petal.rotation.x = -0.3;
      group.add(petal);
    }

    // Center jewel
    const center = new THREE.Mesh(
      new THREE.CircleGeometry(0.003, 16),
      new THREE.MeshPhysicalMaterial({
        color: 0xffd700,
        metalness: 0.9,
        roughness: 0.1,
        clearcoat: 1.0,
        clearcoatRoughness: 0.0
      })
    );
    center.position.z = 0.001;
    group.add(center);

    return group;
  }

  createMonogram(material) {
    const group = new THREE.Group();
    
    // Create A&A text using simple geometry
    const textGeo = new THREE.PlaneGeometry(0.04, 0.025);
    const textMat = material.clone();
    textMat.transparent = true;
    textMat.alphaTest = 0.5;
    
    const monogram = new THREE.Mesh(textGeo, textMat);
    monogram.position.z = 0.002;
    group.add(monogram);

    // Add decorative frame around monogram
    const frameGeo = new THREE.BoxGeometry(0.05, 0.035, 0.0005);
    const frame = new THREE.Mesh(frameGeo, this.materials.gold);
    frame.position.z = 0.001;
    group.add(frame);

    return group;
  }

  addRibbonBookmark(h, materials) {
    const ribbonWidth = 0.01;
    const ribbonLength = h * 1.3;
    const ribbonThickness = 0.0003;

    const ribbonGeo = new THREE.BoxGeometry(ribbonWidth, ribbonLength, ribbonThickness);
    const ribbonMat = new THREE.MeshPhysicalMaterial({
      color: 0x8b0000,
      metalness: 0.0,
      roughness: 0.85,
      sheen: 0.6,
      sheenColor: 0x8b0000,
      clearcoat: 0.3,
      clearcoatRoughness: 0.3,
      side: THREE.DoubleSide
    });

    const ribbon = new THREE.Mesh(ribbonGeo, ribbonMat);
    ribbon.position.set(0.06, -h * 0.15, 0.002);
    ribbon.rotation.z = -0.15;
    ribbon.castShadow = true;
    this.card.add(ribbon);

    // Ribbon end cut
    const cutGeo = new THREE.PlaneGeometry(ribbonWidth, 0.008);
    const cut = new THREE.Mesh(cutGeo, ribbonMat);
    cut.position.set(0.06, -h/2 - 0.02, 0.002);
    cut.rotation.z = -0.15;
    this.card.add(cut);
  }

  async loadTexture(url) {
    return new Promise((resolve) => {
      const loader = new THREE.TextureLoader();
      loader.load(url,
        (texture) => {
          texture.colorSpace = THREE.SRGBColorSpace;
          texture.anisotropy = 16;
          resolve(texture);
        },
        undefined,
        () => {
          console.warn(`Failed to load texture: ${url}`);
          resolve(null);
        }
      );
    });
  }

  setupLighting() {
    // Main sunlight - golden hour
    const sun = new THREE.DirectionalLight(0xffd9a4, 3.5);
    sun.position.set(8, 12, 6);
    sun.castShadow = true;
    sun.shadow.mapSize.width = 2048;
    sun.shadow.mapSize.height = 2048;
    sun.shadow.camera.near = 0.5;
    sun.shadow.camera.far = 20;
    sun.shadow.camera.left = -5;
    sun.shadow.camera.right = 5;
    sun.shadow.camera.top = 5;
    sun.shadow.camera.bottom = -5;
    sun.shadow.bias = -0.0003;
    sun.shadow.normalBias = 0.02;
    sun.shadow.radius = 3;
    this.scene.add(sun);

    // Soft fill light
    const fill = new THREE.DirectionalLight(0xf0e8d8, 1.2);
    fill.position.set(-5, 4, -8);
    this.scene.add(fill);

    // Warm accent light for gold
    const goldAccent = new THREE.SpotLight(0xffd700, 500);
    goldAccent.position.set(0, 1.5, 2);
    goldAccent.target.position.set(0, 0.5, 0);
    goldAccent.angle = Math.PI / 6;
    goldAccent.penumbra = 0.3;
    goldAccent.decay = 1.5;
    goldAccent.castShadow = true;
    goldAccent.shadow.mapSize.width = 1024;
    goldAccent.shadow.mapSize.height = 1024;
    this.scene.add(goldAccent);
    this.scene.add(goldAccent.target);

    // Warm ambient
    const ambient = new THREE.AmbientLight(0xfff0e0, 0.6);
    this.scene.add(ambient);

    // Subtle candle lights
    const candlePositions = [
      [-0.06, 0.12, 0.08],
      [0.06, 0.12, 0.08],
      [-0.06, -0.1, 0.08],
      [0.06, -0.1, 0.08]
    ];

    candlePositions.forEach(pos => {
      const candle = new THREE.PointLight(0xffcc88, 5, 0.3, 2);
      candle.position.set(...pos);
      candle.castShadow = true;
      candle.shadow.mapSize.width = 256;
      candle.decay = 1.5;
      this.scene.add(candle);

      // Candle flame glow
      const glow = new THREE.Mesh(
        new THREE.SphereGeometry(0.003, 8, 8),
        new THREE.MeshBasicMaterial({
          color: 0xffcc66,
          transparent: true,
          opacity: 0.8,
          depthWrite: false
        })
      );
      glow.position.set(...pos);
      this.scene.add(glow);

      // Animate flicker
      const baseIntensity = 5;
      setInterval(() => {
        if (this.isInitialized) {
          candle.intensity = baseIntensity + (Math.random() - 0.5) * 2;
          const scale = 0.8 + Math.random() * 0.4;
          // glow.scale.setScalar(scale);
        }
      }, 100 + Math.random() * 200);
    });
  }

  async setupPostProcessing() {
    const { EffectComposer } = await import('three/addons/postprocessing/EffectComposer.js');
    const { RenderPass } = await import('three/addons/postprocessing/RenderPass.js');
    const { UnrealBloomPass } = await import('three/addons/postprocessing/UnrealBloomPass.js');
    const { OutputPass } = await import('three/addons/postprocessing/OutputPass.js');
    const { BokehPass } = await import('three/addons/postprocessing/BokehPass.js');

    this.composer = new EffectComposer(this.renderer);
    this.composer.addPass(new RenderPass(this.scene, this.camera));

    // Depth of field for cinematic look
    this.bokehPass = new BokehPass(this.scene, this.camera, {
      focus: 1.0,
      aperture: 0.025,
      maxblur: 0.015,
      width: window.innerWidth,
      height: window.innerHeight
    });
    this.composer.addPass(this.bokehPass);

    // Subtle bloom for gold highlights
    const bloom = new UnrealBloomPass(
      new THREE.Vector2(window.innerWidth, window.innerHeight),
      0.35,   // strength
      0.5,    // radius
      0.85    // threshold
    );
    this.composer.addPass(bloom);

    this.composer.addPass(new OutputPass());
  }

  startRenderLoop() {
    this.renderer.setAnimationLoop(() => this.render());
  }

  render() {
    if (!this.isInitialized) return;

    const dt = this.timer.getDelta();
    const time = this.timer.getElapsedTime();

    // Animate candle flicker
    this.animateCandles();

    // Gentle card idle animation
    if (this.card && !this.isOpen) {
      this.cardGroup.rotation.y = -0.15 + Math.sin(time * 0.3) * 0.02;
      this.cardGroup.rotation.x = Math.sin(time * 0.2) * 0.01;
      this.card.position.y = 0.05 + Math.sin(time * 0.5) * 0.003;
    }

    // Animate candle flicker
    if (this.candles) {
      this.candles.forEach((candle, i) => {
        candle.intensity = 5 + Math.sin(this.timer.getElapsedTime() * 8 + i) * 1.5;
      });
    }

    // Update environment probe if needed
    if (this.envProbe) {
      this.envProbe.update(this.renderer, this.scene);
    }

    // Animate opening background
    if (this.dom.openingBackground) {
      const time = this.timer.getElapsedTime();
      this.dom.openingBackground.style.transform = `scale(${1.12 + Math.sin(time * 0.05) * 0.02})`;
    }

    // Animate opening petals
    if (this.dom.openingPetals) {
      const time = this.timer.getElapsedTime();
      this.dom.openingPetals.style.transform = `translateY(${Math.sin(time * 0.3) * 10}px) rotate(${Math.sin(time * 0.2) * 2}deg)`;
    }

    // Animate particles if present
    if (this.particles) {
      this.animateParticles();
    }

    // Animate depth of field focus
    if (this.bokehPass && this.isOpen) {
      // Animate focus pull during card opening
    }

    if (this.composer) {
      this.composer.render();
    } else {
      this.renderer.render(this.scene, this.camera);
    }
  }

  animateCandles() {
    if (!this.candles) return;
    const time = this.timer.getElapsedTime();
    this.candles.forEach((candle, i) => {
      const flicker = Math.sin(this.timer.getElapsedTime() * 12 + i * 2) * 0.5 + 
                      Math.sin(this.timer.getElapsedTime() * 7 + i * 3) * 0.3;
      candle.intensity = 5 + flicker * 2;
      
      // Also animate the glow mesh if it exists
      if (candle.glowMesh) {
        const scale = 0.8 + Math.sin(this.timer.getElapsedTime() * 15 + i) * 0.2;
        candle.glowMesh.scale.setScalar(0.8 + Math.sin(this.timer.getElapsedTime() * 15 + i) * 0.2);
      }
    }
  }

  animateParticles() {
    if (!this.particles) return;
    
    const positions = this.particles.geometry.attributes.position.array;
    const velocities = this.particles.userData.velocities;
    const count = this.particles.geometry.attributes.position.count;
    
    for (let i = 0; i < count; i++) {
      // Gentle floating motion
      positions[i * 3 + 1] += Math.sin(performance.now() * 0.001 + i) * 0.0001;
      positions[i * 3] += Math.sin(performance.now() * 0.0007 + i) * 0.00005;
    }
    this.particles.geometry.attributes.position.needsUpdate = true;
  }

  // ============================================================
  // OPENING ANIMATION SEQUENCE
  // ============================================================

  initOpeningAnimation() {
    const reducedMotion = this.config.reducedMotion;

    // Initial state - card is hidden
    if (this.dom.invitationCard) {
      this.dom.invitationCard.style.opacity = '0';
      this.dom.invitationCard.style.transform = 'translateY(40px) scale(0.96)';
    }

    // Hide all foil text elements initially
    [this.dom.foilNamesEl, this.dom.foilDateEl, this.dom.foilLocationEl, this.dom.foilDividerEl, this.dom.waxSealEl]
      .forEach(el => {
        if (el) el.style.opacity = '0';
      });

    if (this.dom.invitationEnter) this.dom.invitationEnter.style.opacity = '0';
    if (this.dom.openingFooter) this.dom.openingFooter.style.opacity = '0';
    if (this.dom.openingKicker) this.dom.openingKicker.style.opacity = '0';

    // Start loader animation
    if (!this.config.reducedMotion && window.gsap) {
      this.playOpeningAnimation();
    } else {
      this.showOpeningInstant();
    }
  }

  playOpeningAnimation() {
    const timeline = gsap.timeline({ defaults: { ease: 'power3.out' } });

    // Background slow zoom
    if (this.dom.openingBackground) {
      timeline.to(this.dom.openingBackground, {
        scale: 1,
        duration: 9,
        ease: 'none'
      }, 0);
    }

    // Card entrance
    timeline.to(this.dom.invitationCard, {
      opacity: 1,
      y: 0,
      scale: 1,
      duration: 1.8,
      ease: 'power3.out'
    }, 0.2);

    // Kicker
    timeline.fromTo(this.dom.openingKicker, {
      opacity: 0, y: 20
    }, {
      opacity: 1, y: 0, duration: 1.2
    }, 0.6);

    // Wax seal animation
    if (this.dom.waxSealEl) {
      timeline.to(this.dom.waxSealEl, {
        opacity: 1,
        scale: 1,
        duration: 0.8,
        ease: 'back.out(1.7)'
      }, 1.0);
    }

    // Gold foil text sequence
    timeline.fromTo(this.dom.foilNamesEl, {
      opacity: 0, y: 20
    }, {
      opacity: 1, y: 0, duration: 1.2
    }, 1.4);

    timeline.to(this.dom.foilDividerEl, {
      opacity: 1,
      scaleX: 1,
      duration: 0.8,
      ease: 'power2.out'
    }, 1.8);

    timeline.fromTo(this.dom.foilDateEl, {
      opacity: 0, y: 15
    }, {
      opacity: 1, y: 0, duration: 1
    }, 2.0);

    timeline.fromTo(this.dom.foilLocationEl, {
      opacity: 0, y: 15
    }, {
      opacity: 1, y: 0, duration: 1
    }, 2.2);

    // Enter button & footer
    timeline.fromTo([this.dom.invitationEnter, this.dom.openingFooter], {
      opacity: 0, y: 15
    }, {
      opacity: 1, y: 0, duration: 1, stagger: 0.2
    }, 2.6);
  }

  showOpeningInstant() {
    if (this.dom.invitationCard) {
      this.dom.invitationCard.style.opacity = '1';
      this.dom.invitationCard.style.transform = 'none';
    }
    [this.dom.openingKicker, this.dom.waxSealEl, this.dom.foilNamesEl,
     this.dom.foilDateEl, this.dom.foilLocationEl, this.dom.foilDividerEl,
     this.dom.invitationEnter, this.dom.openingFooter]
      .forEach(el => { if (el) el.style.opacity = '1'; });
    if (this.dom.waxSealEl) this.dom.waxSealEl.style.transform = 'translateX(-50%) scale(1)';
    if (this.dom.foilDividerEl) this.dom.foilDividerEl.style.transform = 'scaleX(1)';
  }

  playOpening() {
    if (this.isAnimating) return;
    this.isAnimating = true;

    const reducedMotion = this.config.reducedMotion;

    if (!reducedMotion && window.gsap) {
      const timeline = gsap.timeline({
        onComplete: () => this.onOpeningComplete()
      });

      // Card opens - wax seal lifts
      timeline.to(this.dom.waxSealEl, {
        opacity: 0,
        scale: 1.5,
        rotation: 180,
        duration: 0.8,
        ease: 'power2.in'
      }, 0);

      // Foil text fades out
      timeline.to([this.dom.foilNamesEl, this.dom.foilDateEl,
                   this.dom.foilLocationEl, this.dom.foilDividerEl], {
        opacity: 0,
        y: -20,
        duration: 0.6,
        stagger: 0.1
      }, 0.2);

      // Card opens - scale up and fade
      timeline.to(this.dom.invitationCard, {
        scale: 1.1,
        opacity: 0,
        duration: 1.2,
        ease: 'power2.inOut'
      }, 0.4);

      // Background fades out
      timeline.to('.image-opening', {
        opacity: 0,
        duration: 1.3,
        ease: 'power2.inOut'
      }, 0.8);

    } else {
      // Reduced motion - instant
      document.querySelector('.image-opening')?.classList.add('is-hidden');
      this.onOpeningComplete();
    }
  }

  onOpeningComplete() {
    this.isAnimating = false;
    this.isOpen = true;
    this.config.onOpenComplete();
  }

  stop() {
    if (this.animationId) {
      cancelAnimationFrame(this.animationId);
      this.animationId = null;
    }
    this.isAnimating = false;
  }

  seek(progress) {
    // For replay functionality
    if (window.gsap && this.dom.invitationCard) {
      // Reset to beginning
      gsap.set(this.dom.invitationCard, { opacity: 0, y: 40, scale: 0.96 });
      gsap.set('.wax-seal', { opacity: 0, scale: 0 });
      gsap.set('.foil-text .names', { opacity: 0, y: 20 });
      gsap.set('.foil-text .date', { opacity: 0, y: 15 });
      gsap.set('.foil-text .location', { opacity: 0, y: 15 });
      gsap.set('.foil-text .divider', { opacity: 0, scaleX: 0 });
      gsap.set('.invitation-enter', { opacity: 0, y: 20 });
      gsap.set('.opening-footer', { opacity: 0, y: 15 });
      gsap.set('.opening-kicker', { opacity: 0, y: 20 });

      // Replay animation
      this.playOpeningAnimation();
    }
  }

  onCardMouseMove(e) {
    if (!this.dom.invitationCard || !this.dom.invitationCardImage) return;

    const rect = this.dom.invitationCard.getBoundingClientRect();
    const x = e.clientX - rect.left;
    const y = e.clientY - rect.top;
    const centerX = rect.width / 2;
    const centerY = rect.height / 2;

    const rotateX = ((y - centerY) / centerY) * -3;
    const rotateY = ((x - centerX) / centerX) * 3;

    this.dom.invitationCard.style.transform = `
      perspective(1000px)
      rotateX(${rotateX}deg)
      rotateY(${rotateY}deg)
    `;
  }

  onCardMouseLeave() {
    if (this.dom.invitationCard) {
      this.dom.invitationCard.style.transform = 'none';
    }
  }
}

// Auto-initialize if used directly in browser
if (typeof window !== 'undefined') {
  window.PhysicalInvitation = PhysicalInvitation;
}

export { PhysicalInvitation };