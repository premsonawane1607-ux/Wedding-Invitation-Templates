/**
 * EnvironmentProbe — Real-time reflection probe for dynamic reflections
 * Essential for gold foil, metallic edges, and glossy surfaces
 * Updates cubemap as scene changes (book opening, lights moving)
 */

import * as THREE from 'three';

export class EnvironmentProbe {
  constructor(config = {}) {
    this.config = {
      resolution: config.resolution || 256, // Cubemap face resolution
      updateRate: config.updateRate || 30, // Updates per second (0 = manual)
      near: config.near || 0.05,
      far: config.far || 10,
      includeLights: config.includeLights !== false,
      excludeObjects: config.excludeObjects || [], // Objects not reflected
      
      // HDR output
      hdr: config.hdr !== false,
      encoding: config.encoding || THREE.sRGBEncoding,
      
      // Performance
      maxObjects: config.maxObjects || 100,
      layers: config.layers || 0
    };
    
    this.probe = null;
    this.renderTarget = null;
    this.cubeCamera = null;
    this.scene = null;
    this.renderer = null;
    
    this.updateInterval = 1000 / this.config.updateRate;
    this.lastUpdate = 0;
    this.needsUpdate = true;
    this.autoUpdate = this.config.updateRate > 0;
    
    // Objects to reflect
    this.reflectedObjects = new Set();
    this.excludedObjects = new Set(this.config.excludeObjects);
  }
  
  /**
   * Initialize probe (call after renderer/scene created)
   */
  init(renderer, scene) {
    this.renderer = renderer;
    this.scene = scene;
    
    // Create cube render target
    this.renderTarget = new THREE.WebGLCubeRenderTarget(this.config.resolution, {
      format: THREE.RGBAFormat,
      type: this.config.hdr ? THREE.HalfFloatType : THREE.UnsignedByteType,
      encoding: this.config.encoding,
      generateMipmaps: true,
      minFilter: THREE.LinearMipmapLinearFilter,
      magFilter: THREE.LinearFilter
    });
    
    // Create cube camera
    this.cubeCamera = new THREE.CubeCamera(
      this.config.near,
      this.config.far,
      this.renderTarget
    );
    this.cubeCamera.layers.enable(this.config.layers);
    
    // Position at invitation center
    this.cubeCamera.position.set(0, 0.15, 0);
    this.scene.add(this.cubeCamera);
    
    this.probe = this.renderTarget.texture;
    this.probe.name = 'EnvironmentProbe';
    
    return this.probe;
  }
  
  /**
   * Add object to reflection
   */
  addObject(object) {
    this.reflectedObjects.add(object);
    object.layers.enable(this.config.layers);
  }
  
  /**
   * Remove object from reflection
   */
  removeObject(object) {
    this.reflectedObjects.delete(object);
    object.layers.disable(this.config.layers);
  }
  
  /**
   * Exclude object from reflection (e.g., the probe itself)
   */
  excludeObject(object) {
    this.excludedObjects.add(object);
    object.layers.disable(this.config.layers);
  }
  
  /**
   * Update probe (call in render loop)
   */
  update(deltaTime = 0) {
    if (!this.cubeCamera || !this.renderer || !this.scene) return;
    
    this.lastUpdate += deltaTime * 1000;
    
    if (this.autoUpdate) {
      if (this.lastUpdate >= this.updateInterval || this.needsUpdate) {
        this._doUpdate();
        this.lastUpdate = 0;
        this.needsUpdate = false;
      }
    } else if (this.needsUpdate) {
      this._doUpdate();
      this.needsUpdate = false;
    }
  }
  
  _doUpdate() {
    if (!this.cubeCamera || !this.renderer || !this.scene) return;
    
    // Temporarily hide excluded objects
    const hiddenObjects = [];
    this.excludedObjects.forEach(obj => {
      if (obj.visible) {
        obj.visible = false;
        hiddenObjects.push(obj);
      }
    });
    
    // Ensure reflected objects are visible and on correct layer
    this.reflectedObjects.forEach(obj => {
      obj.layers.enable(this.config.layers);
    });
    
    // Update cube camera
    this.cubeCamera.update(this.renderer, this.scene);
    
    // Restore hidden objects
    hiddenObjects.forEach(obj => { obj.visible = true; });
  }
  
  /**
   * Force update on next frame
   */
  requestUpdate() {
    this.needsUpdate = true;
  }
  
  /**
   * Manual update (for specific moments like book opening)
   */
  updateNow() {
    this._doUpdate();
  }
  
  /**
   * Get the environment map texture
   */
  getTexture() {
    return this.probe;
  }
  
  /**
   * Set probe position (usually center of invitation)
   */
  setPosition(position) {
    if (this.cubeCamera) {
      this.cubeCamera.position.copy(position);
    }
  }
  
  /**
   * Set resolution (recreates render target)
   */
  setResolution(resolution) {
    if (this.config.resolution === resolution) return;
    
    this.config.resolution = resolution;
    
    if (this.renderTarget) {
      this.renderTarget.dispose();
    }
    
    if (this.cubeCamera) {
      this.scene.remove(this.cubeCamera);
    }
    
    this.renderTarget = new THREE.WebGLCubeRenderTarget(resolution, {
      format: THREE.RGBAFormat,
      type: this.config.hdr ? THREE.HalfFloatType : THREE.UnsignedByteType,
      encoding: this.config.encoding,
      generateMipmaps: true,
      minFilter: THREE.LinearMipmapLinearFilter,
      magFilter: THREE.LinearFilter
    });
    
    this.cubeCamera = new THREE.CubeCamera(
      this.config.near,
      this.config.far,
      this.renderTarget
    );
    this.cubeCamera.layers.enable(this.config.layers);
    this.cubeCamera.position.set(0, 0.15, 0);
    this.scene.add(this.cubeCamera);
    
    this.probe = this.renderTarget.texture;
  }
  
  /**
   * Enable/disable auto update
   */
  setAutoUpdate(enabled) {
    this.autoUpdate = enabled && this.config.updateRate > 0;
  }
  
  /**
   * Get probe for material assignment
   */
  getProbe() {
    return {
      texture: this.probe,
      camera: this.cubeCamera,
      renderTarget: this.renderTarget
    };
  }
  
  /**
   * Apply to materials
   */
  applyToMaterials(materials, intensity = 1.0) {
    materials.forEach(mat => {
      if (mat && mat.envMap !== this.probe) {
        mat.envMap = this.probe;
        mat.envMapIntensity = intensity;
        mat.needsUpdate = true;
      }
    });
  }
  
  /**
   * Dispose
   */
  dispose() {
    if (this.renderTarget) {
      this.renderTarget.dispose();
      this.renderTarget = null;
    }
    
    if (this.cubeCamera) {
      this.scene.remove(this.cubeCamera);
      this.cubeCamera = null;
    }
    
    this.probe = null;
    this.reflectedObjects.clear();
    this.excludedObjects.clear();
  }
}

/**
 * StaticEnvironmentProbe — Pre-baked environment for performance
 * Uses HDRI or procedural studio environment
 */

export class StaticEnvironmentProbe {
  constructor(config = {}) {
    this.config = {
      type: config.type || 'studio', // 'studio', 'hdri', 'color'
      hdriPath: config.hdriPath || null,
      studioConfig: config.studioConfig || {},
      color: config.color || 0xffffff,
      intensity: config.intensity || 1.0,
      resolution: config.resolution || 512
    };
    
    this.texture = null;
    this.pmremGenerator = null;
  }
  
  async init(renderer) {
    this.pmremGenerator = new THREE.PMREMGenerator(renderer);
    this.pmremGenerator.compileEquirectangularShader();
    
    switch (this.config.type) {
      case 'hdri':
        await this._loadHDRI();
        break;
      case 'studio':
        this._createStudioEnvironment(renderer);
        break;
      case 'color':
      default:
        this._createColorEnvironment();
        break;
    }
    
    return this.texture;
  }
  
  async _loadHDRI() {
    if (!this.config.hdriPath) {
      console.warn('HDRI path not provided');
      this._createColorEnvironment();
      return;
    }
    
    const loader = new THREE.RGBELoader();
    const hdr = await new Promise((resolve, reject) => {
      loader.load(this.config.hdriPath, resolve, undefined, reject);
    });
    
    hdr.mapping = THREE.EquirectangularReflectionMapping;
    const pmrem = this.pmremGenerator.fromEquirectangular(hdr);
    this.texture = pmrem.texture;
    hdr.dispose();
  }
  
  _createStudioEnvironment(renderer) {
    // Create procedural studio environment (same as StudioLighting but as env map)
    const scene = new THREE.Scene();
    
    // Studio panels
    const createPanel = (width, height, color, intensity, x, y, z, rx = 0, ry = 0) => {
      const mat = new THREE.MeshBasicMaterial({ 
        color: new THREE.Color(color).multiplyScalar(intensity),
        side: THREE.DoubleSide 
      });
      const mesh = new THREE.Mesh(new THREE.PlaneGeometry(width, height), mat);
      mesh.position.set(x, y, z);
      mesh.rotation.set(rx, ry, 0);
      scene.add(mesh);
    };
    
    // Key light panel
    createPanel(4, 4, 0xfff5e6, 12, 3, 2, 1, 0, -Math.PI / 3);
    // Fill panel
    createPanel(3, 5, 0xe8f4ff, 5, -3, 1.5, -1, 0, Math.PI / 3);
    // Rim panel
    createPanel(2, 4, 0xffd4a3, 8, -1, 1, -3, 0, Math.PI);
    // Top bounce
    createPanel(6, 6, 0xfff0e0, 3, 0, 4, 0, -Math.PI / 2, 0);
    // Bottom bounce
    createPanel(5, 5, 0xffd9a0, 1.5, 0, -0.2, 0, Math.PI / 2, 0);
    
    this.pmremGenerator.compileEquirectangularShader();
    const pmrem = this.pmremGenerator.fromScene(scene, 0.01);
    this.texture = pmrem.texture;
    
    // Cleanup
    scene.traverse(obj => {
      if (obj.geometry) obj.geometry.dispose();
      if (obj.material) obj.material.dispose();
    });
  }
  
  _createColorEnvironment() {
    // Simple solid color environment
    const data = new Uint8Array(6 * this.config.resolution * this.config.resolution * 4);
    const color = new THREE.Color(this.config.color);
    const r = Math.round(color.r * 255);
    const g = Math.round(color.g * 255);
    const b = Math.round(color.b * 255);
    
    for (let i = 0; i < data.length; i += 4) {
      data[i] = r;
      data[i + 1] = g;
      data[i + 2] = b;
      data[i + 3] = 255;
    }
    
    const cubeTexture = new THREE.DataTexture(
      data, this.config.resolution, this.config.resolution,
      THREE.RGBAFormat, THREE.UnsignedByteType,
      THREE.CubeUVReflectionMapping
    );
    cubeTexture.encoding = THREE.sRGBEncoding;
    cubeTexture.needsUpdate = true;
    this.texture = cubeTexture;
  }
  
  getTexture() {
    return this.texture;
  }
  
  applyToMaterials(materials, intensity = 1.0) {
    if (!this.texture) return;
    
    materials.forEach(mat => {
      if (mat) {
        mat.envMap = this.texture;
        mat.envMapIntensity = intensity;
        mat.needsUpdate = true;
      }
    });
  }
  
  dispose() {
    if (this.texture) {
      this.texture.dispose();
      this.texture = null;
    }
    if (this.pmremGenerator) {
      this.pmremGenerator.dispose();
      this.pmremGenerator = null;
    }
  }
}