/**
 * TextureLoader — Advanced texture loading with fallbacks, compression, and streaming
 * Handles PBR texture sets: albedo, normal, roughness, metalness, AO, height
 */

import * as THREE from 'three';

export class PBRTextureLoader {
  constructor(config = {}) {
    this.config = {
      basePath: config.basePath || '../public/assets/textures/',
      useKTX2: config.useKTX2 !== false,
      useWebP: config.useWebP !== false,
      maxAnisotropy: config.maxAnisotropy || 16,
      defaultColorSpace: THREE.SRGBColorSpace,
      loadingManager: config.loadingManager || null
    };
    
    this.loader = new THREE.TextureLoader(this.config.loadingManager);
    this.ktx2Loader = null;
    this._initKTX2Loader();
    
    this.cache = new Map();
    this.loading = new Map();
    this.fallbackTextures = new Map();
  }
  
  async _initKTX2Loader() {
    if (!this.config.useKTX2) return;
    
    try {
      const { KTX2Loader } = await import('three/examples/jsm/loaders/KTX2Loader.js');
      this.ktx2Loader = new KTX2Loader(this.config.loadingManager);
      this.ktx2Loader.setTranscoderPath('https://unpkg.com/three/examples/jsm/libs/basis/');
      this.ktx2Loader.detectSupport();
    } catch (e) {
      console.warn('KTX2Loader not available, falling back to standard textures');
      this.ktx2Loader = null;
    }
  }
  
  /**
   * Load a complete PBR texture set
   * @param {string} name - Base name (e.g., 'linen', 'marble', 'gold_foil')
   * @param {object} options - Loading options
   * @returns {Promise<PBRTextureSet>}
   */
  async loadPBRSet(name, options = {}) {
    const cacheKey = `pbr_${name}`;
    if (this.cache.has(cacheKey)) return this.cache.get(cacheKey);
    
    if (this.loading.has(cacheKey)) return this.loading.get(cacheKey);
    
    const promise = this._loadPBRSetImpl(name, options);
    this.loading.set(cacheKey, promise);
    
    try {
      const result = await promise;
      this.cache.set(cacheKey, result);
      this.loading.delete(cacheKey);
      return result;
    } catch (e) {
      this.loading.delete(cacheKey);
      throw e;
    }
  }
  
  async _loadPBRSetImpl(name, options) {
    const {
      required = ['albedo', 'normal', 'roughness'],
      optional = ['metalness', 'ao', 'height', 'emissive'],
      extensions = ['ktx2', 'webp', 'jpg', 'png'],
      colorSpace = {},
      wrap = THREE.RepeatWrapping,
      repeat = new THREE.Vector2(1, 1),
      anisotropy = this.config.maxAnisotropy,
      flipY = true
    } = options;
    
    const textureSet = {
      name,
      maps: {},
      loaded: false
    };
    
    // Load all required + optional maps
    const allMaps = [...required, ...optional];
    const loadPromises = allMaps.map(mapName => 
      this._loadSingleMap(name, mapName, extensions, colorSpace[mapName], wrap, repeat, anisotropy, flipY)
        .then(tex => {
          if (tex) {
            textureSet.maps[mapName] = tex;
            return { name: mapName, texture: tex };
          }
          return null;
        })
        .catch(err => {
          if (required.includes(mapName)) {
            console.error(`Required texture ${mapName} for ${name} failed:`, err);
            throw new Error(`Required texture ${mapName} missing for ${name}`);
          }
          console.warn(`Optional texture ${mapName} for ${name} not found`);
          return null;
        })
    );
    
    const results = await Promise.all(loadPromises);
    
    // Verify required maps loaded
    const missing = required.filter(r => !textureSet.maps[r]);
    if (missing.length > 0) {
      throw new Error(`Missing required textures for ${name}: ${missing.join(', ')}`);
    }
    
    textureSet.loaded = true;
    return textureSet;
  }
  
  async _loadSingleMap(baseName, mapName, extensions, mapColorSpace, wrap, repeat, anisotropy, flipY) {
    const suffixes = this._getMapSuffixes(mapName);
    
    for (const ext of extensions) {
      for (const suffix of suffixes) {
        const filename = `${baseName}_${suffix}.${ext}`;
        const path = `${this.config.basePath}${filename}`;
        
        try {
          const tex = await this._loadTexture(path, {
            colorSpace: mapColorSpace || this.config.defaultColorSpace,
            wrap,
            repeat: repeat.clone(),
            anisotropy,
            flipY
          });
          
          if (tex) {
            tex.name = `${baseName}_${mapName}`;
            return tex;
          }
        } catch (e) {
          // Try next extension/suffix
        }
      }
    }
    
    // No texture found
    if (extensions.includes('jpg') || extensions.includes('png')) {
      // Try without suffix (legacy naming)
      for (const ext of ['jpg', 'png']) {
        const path = `${this.config.basePath}${baseName}.${ext}`;
        try {
          const tex = await this._loadTexture(path, { colorSpace: mapColorSpace, wrap, repeat, anisotropy, flipY });
          if (tex) return tex;
        } catch (e) {}
      }
    }
    
    return null;
  }
  
  _getMapSuffixes(mapName) {
    const suffixMap = {
      albedo: ['albedo', 'diff', 'diffuse', 'color', 'basecolor', 'base'],
      normal: ['nor', 'normal', 'nrm', 'nx'],
      roughness: ['rough', 'roughness', 'rgh', 'gloss', 'glossiness'],
      metalness: ['metal', 'metalness', 'mtl', 'met'],
      ao: ['ao', 'ambient', 'occlusion', 'occ'],
      height: ['height', 'hgt', 'disp', 'displacement', 'depth'],
      emissive: ['emissive', 'emi', 'glow', 'emit']
    };
    
    return suffixMap[mapName] || [mapName];
  }
  
  _loadTexture(path, options) {
    return new Promise((resolve, reject) => {
      this.loader.load(
        path,
        (texture) => {
          texture.colorSpace = options.colorSpace;
          texture.wrapS = texture.wrapT = options.wrap;
          texture.repeat.copy(options.repeat);
          texture.anisotropy = options.anisotropy;
          texture.flipY = options.flipY;
          texture.needsUpdate = true;
          resolve(texture);
        },
        undefined,
        (err) => reject(err)
      );
    });
  }
  
  /**
   * Create procedural fallback texture
   */
  createFallback(type, options = {}) {
    const cacheKey = `fallback_${type}_${JSON.stringify(options)}`;
    if (this.fallbackTextures.has(cacheKey)) return this.fallbackTextures.get(cacheKey);
    
    const size = options.size || 256;
    const canvas = document.createElement('canvas');
    canvas.width = canvas.height = size;
    const ctx = canvas.getContext('2d');
    
    switch (type) {
      case 'normal':
        this._drawNormalFallback(ctx, size, options);
        break;
      case 'roughness':
        this._drawRoughnessFallback(ctx, size, options);
        break;
      case 'ao':
        this._drawAOFallback(ctx, size, options);
        break;
      case 'height':
        this._drawHeightFallback(ctx, size, options);
        break;
      default:
        this._drawDefaultFallback(ctx, size, options);
    }
    
    const tex = new THREE.CanvasTexture(canvas);
    tex.colorSpace = options.colorSpace || THREE.SRGBColorSpace;
    tex.wrapS = tex.wrapT = THREE.RepeatWrapping;
    tex.anisotropy = options.anisotropy || this.config.maxAnisotropy;
    tex.needsUpdate = true;
    
    this.fallbackTextures.set(cacheKey, tex);
    return tex;
  }
  
  _drawNormalFallback(ctx, size, options) {
    // Flat normal (pointing up)
    const color = options.flatColor || [128, 128, 255];
    ctx.fillStyle = `rgb(${color[0]}, ${color[1]}, ${color[2]})`;
    ctx.fillRect(0, 0, size, size);
    
    // Add subtle noise for micro-detail
    if (options.noise) {
      const imageData = ctx.getImageData(0, 0, size, size);
      const data = imageData.data;
      for (let i = 0; i < data.length; i += 4) {
        const n = (Math.random() - 0.5) * (options.noise * 2);
        data[i] = THREE.MathUtils.clamp(data[i] + n * 255, 0, 255);
        data[i + 1] = THREE.MathUtils.clamp(data[i + 1] + n * 255, 0, 255);
      }
      ctx.putImageData(imageData, 0, 0);
    }
  }
  
  _drawRoughnessFallback(ctx, size, options) {
    const value = options.value || 0.5;
    const gray = Math.round(value * 255);
    ctx.fillStyle = `rgb(${gray}, ${gray}, ${gray})`;
    ctx.fillRect(0, 0, size, size);
    
    if (options.variation) {
      const imageData = ctx.getImageData(0, 0, size, size);
      const data = imageData.data;
      for (let i = 0; i < data.length; i += 4) {
        const v = (Math.random() - 0.5) * options.variation * 255;
        const c = THREE.MathUtils.clamp(gray + v, 0, 255);
        data[i] = data[i + 1] = data[i + 2] = c;
      }
      ctx.putImageData(imageData, 0, 0);
    }
  }
  
  _drawAOFallback(ctx, size, options) {
    // White (no occlusion)
    ctx.fillStyle = 'rgb(255, 255, 255)';
    ctx.fillRect(0, 0, size, size);
    
    if (options.cornerDarkening) {
      const gradient = ctx.createRadialGradient(
        size/2, size/2, 0,
        size/2, size/2, size * 0.7
      );
      gradient.addColorStop(0, 'rgba(255,255,255,1)');
      gradient.addColorStop(1, `rgba(255,255,255,${1 - options.cornerDarkening})`);
      ctx.fillStyle = gradient;
      ctx.fillRect(0, 0, size, size);
    }
  }
  
  _drawHeightFallback(ctx, size, options) {
    const value = options.value || 0.5;
    const gray = Math.round(value * 255);
    ctx.fillStyle = `rgb(${gray}, ${gray}, ${gray})`;
    ctx.fillRect(0, 0, size, size);
  }
  
  _drawDefaultFallback(ctx, size, options) {
    ctx.fillStyle = options.color || 'rgb(128, 128, 128)';
    ctx.fillRect(0, 0, size, size);
  }
  
  /**
   * Get texture for material property with fallback
   */
  async getOrCreateFallback(textureSet, mapName, fallbackOptions) {
    if (textureSet.maps[mapName]) return textureSet.maps[mapName];
    
    const fallback = this.createFallback(mapName, fallbackOptions);
    textureSet.maps[mapName] = fallback;
    return fallback;
  }
  
  clearCache() {
    this.cache.forEach(set => {
      Object.values(set.maps).forEach(tex => tex.dispose());
    });
    this.cache.clear();
    
    this.fallbackTextures.forEach(tex => tex.dispose());
    this.fallbackTextures.clear();
  }
  
  dispose() {
    this.clearCache();
  }
}

/**
 * Texture streaming for progressive loading
 */
export class TextureStreamer {
  constructor(loader, config = {}) {
    this.loader = loader;
    this.config = {
      priority: config.priority || 'visible', // 'visible', 'all', 'manual'
      maxConcurrent: config.maxConcurrent || 4,
      preloadDistance: config.preloadDistance || 5 // meters
    };
    
    this.queue = [];
    this.loading = new Set();
    this.loaded = new Set();
  }
  
  request(textureSetName, priority = 'normal') {
    if (this.loaded.has(textureSetName)) return Promise.resolve();
    if (this.loading.has(textureSetName)) return; // Already loading
    
    this.queue.push({ name: textureSetName, priority, time: Date.now() });
    this._processQueue();
  }
  
  _processQueue() {
    while (this.loading.size < this.config.maxConcurrent && this.queue.length > 0) {
      // Sort by priority
      this.queue.sort((a, b) => {
        const p = { high: 0, normal: 1, low: 2 };
        return p[a.priority] - p[b.priority];
      });
      
      const item = this.queue.shift();
      this.loading.add(item.name);
      
      this.loader.loadPBRSet(item.name)
        .then(() => {
          this.loading.delete(item.name);
          this.loaded.add(item.name);
          this._processQueue();
        })
        .catch(err => {
          console.error(`Failed to stream texture ${item.name}:`, err);
          this.loading.delete(item.name);
          this._processQueue();
        });
    }
  }
  
  cancel(textureSetName) {
    this.queue = this.queue.filter(q => q.name !== textureSetName);
  }
  
  clear() {
    this.queue = [];
    this.loading.clear();
    this.loaded.clear();
  }
}