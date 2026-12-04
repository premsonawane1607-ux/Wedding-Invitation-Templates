/**
 * PhysicalInvitation — Main entry point for the luxury wedding invitation system
 * Orchestrates: Geometry, Physics, Materials, Camera, Lighting, Choreography
 * Provides simple API: init(), open(), close(), playOpening(), playClosing()
 */

import * as THREE from 'three';

// Use global GSAP (loaded via script tag)
const gsap = window.gsap;

// Geometry
import { InvitationBook, Page, Hinge, Embellishment, InvitationShapes } from './geometry/index.js';

// Physics
import { SpringDamper, VectorSpringDamper, QuaternionSpringDamper, PagePhysics, CameraPhysics } from './physics/index.js';

// Materials
import { InvitationMaterials, PBRTextureLoader, TextureStreamer, DetailMaps } from './materials/index.js';

// Camera
import { CinematicCamera, FocusPull, OrbitController } from './camera/index.js';

// Lighting
import { StudioLighting, EnvironmentProbe, StaticEnvironmentProbe } from './lighting/index.js';

// Choreography
import { OpeningSequence, DetailSequence, ClosingSequence } from './choreography/index.js';

export class PhysicalInvitation {
  constructor(config = {}) {
    this.config = {
      // Container
      container: config.container || document.body,
      canvas: config.canvas || null,
      
      // Theme
      theme: config.theme || 'cinematic',
      
      // Dimensions (cm)
      width: config.width || 15.0,
      height: config.height || 21.0,
      closedThickness: config.closedThickness || 0.35,
      pageCount: config.pageCount || 4,
      
      // Quality
      pixelRatio: config.pixelRatio || Math.min(window.devicePixelRatio || 1, 2),
      shadowQuality: config.shadowQuality || 'high',
      enablePostProcessing: config.enablePostProcessing !== false,
      enableEnvironmentProbe: config.enableEnvironmentProbe !== false,
      enableDetailMaps: config.enableDetailMaps !== false,
      
      // Behavior
      autoPlay: config.autoPlay !== false,
      enableInteraction: config.enableInteraction !== false,
      enableHotspots: config.enableHotspots !== false,
      reducedMotion: config.reducedMotion || window.matchMedia('(prefers-reduced-motion: reduce)').matches,
      
      // Content
      content: config.content || {},
      
      // Callbacks
      onInit: config.onInit || null,
      onOpenStart: config.onOpenStart || null,
      onOpenComplete: config.onOpenComplete || null,
      onCloseStart: config.onCloseStart || null,
      onCloseComplete: config.onCloseComplete || null,
      onError: config.onError || null
    };
    
    // Core components
    this.renderer = null;
    this.scene = null;
    this.composer = null;
    this.clock = new THREE.Clock();
    this.isInitialized = false;
    this.isOpen = false;
    this.isAnimating = false;
    
    // Systems
    this.book = null;
    this.materials = null;
    this.camera = null;
    this.focusPull = null;
    this.lighting = null;
    this.environmentProbe = null;
    this.detailMaps = null;
    this.textureLoader = null;
    this.textureStreamer = null;
    
    // Sequences
    this.openingSequence = null;
    this.detailSequence = null;
    this.closingSequence = null;
    
    // Animation
    this.animationId = null;
    this.lastTime = 0;
    
    // State
    this.openProgress = 0;
    this.targetOpenProgress = 0;
    this.openSpring = null;
  }
  
  /**
   * Initialize the invitation system
   */
  async init() {
    try {
      // Create canvas if not provided
      if (!this.config.canvas) {
        this.canvas = document.createElement('canvas');
        this.canvas.id = 'physical-invitation-canvas';
        this.config.container.appendChild(this.canvas);
      } else {
        this.canvas = this.config.canvas;
      }
      
      // Create renderer
      await this._createRenderer();
      
      // Create scene
      this._createScene();
      
      // Initialize systems in order
      await this._initMaterials();
      await this._initGeometry();
      this._initPhysics();
      this._initCamera();
      this._initLighting();
      await this._initEnvironmentProbe();
      await this._initPostProcessing();
      this._initSequences();
      this._bindEvents();
      
      this.isInitialized = true;
      
      // Initial render
      this.render();
      
      if (this.config.onInit) {
        this.config.onInit(this);
      }
      
      // Auto-play opening if configured
      if (this.config.autoPlay && !this.config.reducedMotion) {
        setTimeout(() => this.playOpening(), 500);
      }
      
      return this;
    } catch (error) {
      console.error('[PhysicalInvitation] Initialization failed:', error);
      if (this.config.onError) this.config.onError(error);
      throw error;
    }
  }
  
  async _createRenderer() {
    this.renderer = new THREE.WebGLRenderer({
      canvas: this.canvas,
      antialias: true,
      alpha: true,
      powerPreference: 'high-performance',
      preserveDrawingBuffer: false,
      logarithmicDepthBuffer: true
    });
    
    this.renderer.setPixelRatio(this.config.pixelRatio);
    this.renderer.setSize(this.canvas.clientWidth, this.canvas.clientHeight);
    
    this.renderer.outputColorSpace = THREE.SRGBColorSpace;
    this.renderer.toneMapping = THREE.ACESFilmicToneMapping;
    this.renderer.toneMappingExposure = 1.0;
    
    this.renderer.shadowMap.enabled = true;
    this.renderer.shadowMap.type = THREE.PCFSoftShadowMap;
    this.renderer.shadowMap.autoUpdate = true;
    
    this.renderer.physicallyCorrectLights = true;
  }
  
  _createScene() {
    this.scene = new THREE.Scene();
    this.scene.name = 'PhysicalInvitationScene';
  }
  
  async _initMaterials() {
    this.materials = new InvitationMaterials({
      theme: this.config.theme,
      useTextures: true,
      anisotropy: this.renderer.capabilities.getMaxAnisotropy()
    });
    
    this.textureLoader = new PBRTextureLoader({
      basePath: '../public/assets/textures/',
      loadingManager: new THREE.LoadingManager()
    });
    
    this.textureStreamer = new TextureStreamer(this.textureLoader);
    
    if (this.config.enableDetailMaps) {
      this.detailMaps = new DetailMaps({ size: 512 });
    }
  }
  
  async _initGeometry() {
    // Create invitation book
    this.book = new InvitationBook({
      width: this.config.width,
      height: this.config.height,
      closedThickness: this.config.closedThickness,
      pageCount: this.config.pageCount,
      theme: this.config.theme
    });
    
    // Apply materials
    this.materials.applyToBook(this.book);
    
    // Add embellishments based on theme
    this._addThemeEmbellishments();
    
    // Add book to scene
    this.scene.add(this.book.getGroup());
    
    // Add hotspot group for detail sequence
    if (this.detailSequence) {
      this.scene.add(this.detailSequence.getHotspotGroup());
    }
  }
  
  _addThemeEmbellishments() {
    const theme = this.config.theme;
    const bookGroup = this.book.getGroup();
    
    // Monogram foil stamp on cover
    const monogramShape = InvitationShapes.monogram('A&A', 2.5);
    const monogram = Embellishment.createFoilStamp({
      shape: monogramShape,
      position: new THREE.Vector3(0, 0.05, 0.08),
      foilType: theme === 'floral' ? 'roseGold' : 'gold'
    });
    monogram.name = 'Monogram';
    bookGroup.add(monogram);
    
    // Floral corner embossing (floral theme)
    if (theme === 'floral' || theme === 'mughal') {
      const floralShape = InvitationShapes.floralCorner(2.0);
      const floralTL = Embellishment.createEmboss({
        shape: floralShape,
        position: new THREE.Vector3(-0.12, 0.1, 0.08),
        depth: 0.0008
      });
      floralTL.name = 'FloralCorner_TL';
      bookGroup.add(floralTL);
      
      // Mirror to other corners
      ['TR', 'BL', 'BR'].forEach((corner, i) => {
        const floral = floralTL.clone();
        floral.position.x = corner.includes('R') ? 0.12 : -0.12;
        floral.position.y = corner.includes('B') ? -0.1 : 0.1;
        floral.name = `FloralCorner_${corner}`;
        bookGroup.add(floral);
      });
    }
    
    // Decorative border (mughal theme)
    if (theme === 'mughal') {
      const borderShape = InvitationShapes.decorativeBorder(14, 20, 0.8);
      const border = Embellishment.createEmboss({
        shape: borderShape,
        position: new THREE.Vector3(0, 0, 0.06),
        depth: 0.0005
      });
      border.name = 'DecorativeBorder';
      bookGroup.add(border);
    }
    
    // Calligraphy flourish (modern theme)
    if (theme === 'modern') {
      const flourishShape = InvitationShapes.flourish(4, 1.5);
      const flourish = Embellishment.createEmboss({
        shape: flourishShape,
        position: new THREE.Vector3(0, -0.08, 0.07),
        depth: 0.0006
      });
      flourish.name = 'Flourish';
      bookGroup.add(flourish);
    }
    
    // Wax seal (all themes)
    const waxSeal = Embellishment.createWaxSeal({
      diameter: 2.2,
      position: new THREE.Vector3(0.08, -0.08, 0.06),
      design: 'monogram'
    });
    waxSeal.name = 'WaxSeal';
    bookGroup.add(waxSeal);
    
    // Ribbon (optional)
    const ribbon = Embellishment.createRibbon({
      width: 1.0,
      length: 22,
      position: new THREE.Vector3(-0.1, -0.05, 0.07),
      tied: true
    });
    ribbon.name = 'Ribbon';
    bookGroup.add(ribbon);
  }
  
  _initPhysics() {
    // Book opening spring
    this.openSpring = new SpringDamper({
      stiffness: 120,
      damping: 22,
      mass: 1.2,
      initialPosition: 0,
      initialTarget: 0
    });
    
    // Page physics
    this.pagePhysics = new PagePhysics(this.config.pageCount - 2, {
      pageWidth: this.config.width,
      pageHeight: this.config.height,
      pageThickness: this.config.closedThickness / (this.config.pageCount - 1),
      hingeOffset: this.book.config.hingeOffset,
      hingeGap: this.book.config.hingeGap
    });
  }
  
  _initCamera() {
    this.camera = new CinematicCamera({
      sensorSize: new THREE.Vector2(36, 24),
      aspectRatio: this.canvas.clientWidth / this.canvas.clientHeight,
      focalLength: 85,
      aperture: 2.8,
      position: new THREE.Vector3(0, 0.35, 1.2),
      target: new THREE.Vector3(0, 0.15, 0),
      enableVignette: true,
      enableChromaticAberration: true,
      enableBokeh: this.config.enablePostProcessing
    });
    this.camera.init(this.renderer, this.scene);
    
    this.focusPull = new FocusPull({
      focalLength: 85,
      aperture: 2.8,
      initialFocus: 1.0
    });
    this.focusPull.addMark('establishing', 1.0);
    this.focusPull.addMark('hero', 0.45);
    this.focusPull.addMark('coverTexture', 0.18);
    this.focusPull.addMark('foilDetail', 0.08);
    this.focusPull.addMark('embossDetail', 0.12);
    this.focusPull.addMark('edgeGild', 0.10);
    this.focusPull.addMark('spreadReveal', 0.40);
    this.focusPull.addMark('finalHold', 0.42);
  }
  
  _initLighting() {
    this.lighting = new StudioLighting({
      theme: this.config.theme,
      shadowQuality: this.config.shadowQuality,
      enableContactShadows: true,
      enableVolumetric: this.config.enablePostProcessing
    });
    this.scene.add(this.lighting.getGroup());
  }
  
  async _initEnvironmentProbe() {
    if (!this.config.enableEnvironmentProbe) return;
    
    this.environmentProbe = new EnvironmentProbe({
      resolution: 256,
      updateRate: 30,
      near: 0.05,
      far: 10
    });
    
    const probeTexture = this.environmentProbe.init(this.renderer, this.scene);
    
    // Add all reflective objects to probe
    this.book.getMeshes().forEach(mesh => {
      if (mesh.material && (mesh.material.metalness > 0.5 || mesh.material.roughness < 0.3)) {
        this.environmentProbe.addObject(mesh);
      }
    });
    
    // Exclude the probe itself
    this.environmentProbe.excludeObject(this.environmentProbe.cubeCamera);
    
    // Apply to materials
    this.materials.getAll().forEach(mat => {
      if (mat && (mat.metalness > 0.3 || mat.roughness < 0.4)) {
        mat.envMap = probeTexture;
        mat.envMapIntensity = 1.0;
        mat.needsUpdate = true;
      }
    });
  }
  
  async _initPostProcessing() {
    if (!this.config.enablePostProcessing) return;
    
    const { EffectComposer } = await import('three/examples/jsm/postprocessing/EffectComposer.js');
    const { RenderPass } = await import('three/examples/jsm/postprocessing/RenderPass.js');
    const { OutputPass } = await import('three/examples/jsm/postprocessing/OutputPass.js');
    
    this.composer = new EffectComposer(this.renderer);
    this.composer.addPass(new RenderPass(this.scene, this.camera.getCamera()));
    
    // Add camera effect passes
    const cameraPasses = this.camera.getEffectPasses();
    cameraPasses.forEach(pass => this.composer.addPass(pass));
    
    this.composer.addPass(new OutputPass());
  }
  
  _initSequences() {
    // Opening sequence
    this.openingSequence = new OpeningSequence({
      book: this.book,
      camera: this.camera,
      focusPull: this.focusPull,
      lighting: this.lighting,
      environmentProbe: this.environmentProbe,
      onComplete: () => this._onOpeningComplete()
    });
    
    // Detail sequence
    this.detailSequence = new DetailSequence({
      book: this.book,
      camera: this.camera,
      focusPull: this.focusPull,
      lighting: this.lighting,
      environmentProbe: this.environmentProbe,
      renderer: this.renderer,
      canvas: this.canvas
    });
    this.scene.add(this.detailSequence.getHotspotGroup());
    
    // Closing sequence
    this.closingSequence = new ClosingSequence({
      book: this.book,
      camera: this.camera,
      focusPull: this.focusPull,
      lighting: this.lighting,
      environmentProbe: this.environmentProbe,
      hotspots: this.detailSequence,
      canvas: this.canvas
    });
  }
  
  _bindEvents() {
    // Resize
    window.addEventListener('resize', () => this._onResize());
    
    // Visibility change
    document.addEventListener('visibilitychange', () => this._onVisibilityChange());
    
    // Keyboard shortcuts
    document.addEventListener('keydown', (e) => this._onKeyDown(e));
    
    // Mouse interaction for orbit (if enabled)
    if (this.config.enableInteraction) {
      this._bindMouseInteraction();
    }
  }
  
  _bindMouseInteraction() {
    // Simple orbit on drag for exploration
    let isDragging = false;
    let lastMouse = new THREE.Vector2();
    
    this.canvas.addEventListener('mousedown', (e) => {
      if (this.detailSequence && this.detailSequence.isActive()) return;
      isDragging = true;
      lastMouse.set(e.clientX, e.clientY);
      this.canvas.style.cursor = 'grabbing';
    });
    
    window.addEventListener('mousemove', (e) => {
      if (!isDragging) return;
      
      const deltaX = e.clientX - lastMouse.x;
      const deltaY = e.clientY - lastMouse.y;
      
      // Orbit camera slightly
      if (this.camera && this.camera.getPhysics) {
        const physics = this.camera.getPhysics();
        physics.setTargetRotation({
          x: physics.targetRotation.x - deltaY * 0.002,
          y: physics.targetRotation.y - deltaX * 0.002,
          z: 0
        });
      }
      
      lastMouse.set(e.clientX, e.clientY);
    });
    
    window.addEventListener('mouseup', () => {
      isDragging = false;
      this.canvas.style.cursor = '';
    });
    
    // Wheel for dolly
    this.canvas.addEventListener('wheel', (e) => {
      e.preventDefault();
      if (this.camera && this.camera.getPhysics) {
        const physics = this.camera.getPhysics();
        const factor = e.deltaY > 0 ? 1.1 : 0.9;
        const newDistance = THREE.MathUtils.clamp(
          physics.positionSpring.z.target * factor,
          0.15, 2.0
        );
        // Dolly by moving camera along view direction
        physics.setTargetPosition(physics.targetPosition.clone().multiplyScalar(factor));
      }
    }, { passive: false });
  }
  
  _onResize() {
    if (!this.renderer || !this.camera || !this.canvas) return;
    
    const width = this.canvas.clientWidth;
    const height = this.canvas.clientHeight;
    
    this.renderer.setSize(width, height);
    this.camera.getCamera().aspect = width / height;
    this.camera.getCamera().updateProjectionMatrix();
    this.camera.setSize(width, height);
    
    if (this.composer) {
      this.composer.setSize(width, height);
    }
  }
  
  _onVisibilityChange() {
    if (document.hidden) {
      this.pause();
    } else {
      this.resume();
    }
  }
  
  _onKeyDown(event) {
    if (event.target.tagName === 'INPUT' || event.target.tagName === 'TEXTAREA') return;
    
    switch (event.key) {
      case ' ':
        event.preventDefault();
        if (this.isOpen) this.close(); else this.open();
        break;
      case 'ArrowRight':
        if (this.isOpen) this.detailSequence?.enterDetail(this.detailSequence.hotspots[0]);
        break;
      case 'ArrowLeft':
        this.close();
        break;
      case 'Escape':
        this.detailSequence?.exitDetail();
        break;
    }
  }
  
  // -----------------------------------------------------------------
  // Main Animation Loop
  // -----------------------------------------------------------------
  
  animate() {
    if (!this.isInitialized || !this.isAnimating) return;
    
    this.animationId = requestAnimationFrame(() => this.animate());
    
    const dt = Math.min(this.clock.getDelta(), 0.05); // Cap at 20fps minimum
    const time = this.clock.elapsedTime;
    
    // Update physics
    this.openProgress = this.openSpring.update(dt);
    this.book.setOpenProgress(this.openProgress);
    
    // Update page physics
    const hingeAngle = this.book.hinges.front?.currentAngle || 0;
    const pageTransforms = this.pagePhysics.update(dt, hingeAngle);
    this._applyPageTransforms(pageTransforms);
    
    // Update camera physics
    this.camera.update(dt);
    
    // Update focus pull
    this.focusPull.update(dt);
    
    // Update sequences
    if (this.openingSequence) this.openingSequence.update?.(dt);
    if (this.detailSequence) this.detailSequence.update?.(dt);
    if (this.closingSequence) this.closingSequence.update?.(dt);
    
    // Update environment probe
    if (this.environmentProbe) {
      this.environmentProbe.update(dt);
    }
    
    // Update material uniforms
    if (this.materials) {
      this.materials.updateUniforms(time);
    }
    
    // Update detail maps uniforms
    if (this.detailMaps) {
      // Detail map uniforms would be updated here
    }
    
    // Render
    this.render();
  }
  
  _applyPageTransforms(transforms) {
    const pages = this.book.pages;
    transforms.forEach((transform, i) => {
      if (pages[i]) {
        pages[i].group.position.copy(transform.position);
        pages[i].group.rotation.copy(transform.rotation);
        pages[i].setBend(transform.bend);
      }
    });
  }
  
  render() {
    if (this.composer) {
      this.composer.render();
    } else {
      this.renderer.render(this.scene, this.camera.getCamera());
    }
  }
  
  // -----------------------------------------------------------------
  // Public API
  // -----------------------------------------------------------------
  
  /**
   * Play opening sequence
   */
  async playOpening() {
    if (this.isAnimating) return;
    this.isAnimating = true;
    
    if (this.config.onOpenStart) this.config.onOpenStart();
    
    this.openSpring.setTarget(1);
    
    if (this.openingSequence) {
      this.openingSequence.play();
    }
  }
  
  _onOpeningComplete() {
    this.isOpen = true;
    this.isAnimating = false;
    
    // Show hotspots for detail exploration
    if (this.detailSequence) {
      this.detailSequence.showHotspots(true);
    }
    
    if (this.config.onOpenComplete) this.config.onOpenComplete();
  }
  
  /**
   * Open invitation (without full sequence)
   */
  open(instant = false) {
    this.targetOpenProgress = 1;
    this.openSpring.setTarget(1, instant);
    this.isOpen = true;
  }
  
  /**
   * Close invitation
   */
  close(instant = false) {
    if (this.detailSequence) this.detailSequence.exitDetail();
    
    this.targetOpenProgress = 0;
    this.openSpring.setTarget(0, instant);
    this.isOpen = false;
    
    if (this.config.onCloseStart) this.config.onCloseStart();
    
    // Play closing sequence if not instant
    if (!instant && this.closingSequence && !this.config.reducedMotion) {
      this.closingSequence.play();
    }
    
    if (instant && this.config.onCloseComplete) this.config.onCloseComplete();
  }
  
  /**
   * Play closing sequence
   */
  playClosing() {
    if (this.closingSequence) {
      this.closingSequence.play();
    }
  }
  
  /**
   * Seek to specific progress (0-1)
   */
  seek(progress) {
    const clamped = THREE.MathUtils.clamp(progress, 0, 1);
    this.openSpring.setPosition(clamped);
    this.book.setOpenProgress(clamped);
  }
  
  /**
   * Pause animation
   */
  pause() {
    if (this.animationId) {
      cancelAnimationFrame(this.animationId);
      this.animationId = null;
    }
  }
  
  /**
   * Resume animation
   */
  resume() {
    if (!this.animationId) {
      this.lastTime = performance.now();
      this.animate();
    }
  }
  
  /**
   * Stop animation completely
   */
  stop() {
    this.pause();
    this.isAnimating = false;
    this.isOpen = false;
    this.openSpring.setPosition(0);
    this.openSpring.setTarget(0);
    if (this.book) {
      this.book.close(true);
    }
  }
  
  /**
   * Set theme at runtime
   */
  setTheme(theme) {
    this.config.theme = theme;
    this.materials.setTheme(theme);
    this.lighting.setTheme(theme);
    // Re-apply materials to book
    this.materials.applyToBook(this.book);
  }
  
  /**
   * Get current state
   */
  getState() {
    return {
      isInitialized: this.isInitialized,
      isOpen: this.isOpen,
      isAnimating: this.isAnimating,
      openProgress: this.openProgress,
      camera: this.camera?.getState(),
      focusPull: this.focusPull?.getState(),
      lighting: this.lighting?.getState()
    };
  }
  
  /**
   * Dispose all resources
   */
  dispose() {
    this.pause();
    
    // Dispose sequences
    this.openingSequence?.dispose();
    this.detailSequence?.dispose();
    this.closingSequence?.dispose();
    
    // Dispose systems
    this.book?.dispose();
    this.materials?.dispose();
    this.camera?.dispose();
    this.lighting?.dispose();
    this.environmentProbe?.dispose();
    this.detailMaps?.dispose();
    
    // Dispose renderer
    if (this.renderer) {
      this.renderer.dispose();
    }
    
    if (this.composer) {
      this.composer.dispose();
    }
    
    // Remove canvas
    if (this.canvas && this.canvas.parentNode) {
      this.canvas.parentNode.removeChild(this.canvas);
    }
    
    this.isInitialized = false;
  }
  
  /**
   * Static factory method
   */
  static async create(config) {
    const invitation = new PhysicalInvitation(config);
    await invitation.init();
    return invitation;
  }
}

// Export all submodules for advanced usage
export {
  // Geometry
  InvitationBook, Page, Hinge, Embellishment, InvitationShapes,
  // Physics
  SpringDamper, VectorSpringDamper, QuaternionSpringDamper, PagePhysics, CameraPhysics,
  // Materials
  InvitationMaterials, PBRTextureLoader, TextureStreamer, DetailMaps,
  // Camera
  CinematicCamera, FocusPull, OrbitController,
  // Lighting
  StudioLighting, EnvironmentProbe, StaticEnvironmentProbe,
  // Choreography
  OpeningSequence, DetailSequence, ClosingSequence
};