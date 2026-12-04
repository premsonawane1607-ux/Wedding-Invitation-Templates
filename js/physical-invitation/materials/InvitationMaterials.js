/**
 * InvitationMaterials - Physically-based material library for luxury wedding invitations
 * Paper, velvet, silk, gold foil, edge gilding, wax, embossing
 * All materials use real-world measured values where possible
 */

import * as THREE from 'three';

export class InvitationMaterials {
  constructor(config = {}) {
    this.config = {
      theme: config.theme || 'cinematic',
      texturePath: config.texturePath || '../public/assets/textures/',
      useTextures: config.useTextures !== false,
      anisotropy: config.anisotropy || 16
    };
    
    this.materials = new Map();
    this.textures = new Map();
    this._materialCache = new Map();
    
    this._initBaseMaterials();
    this._applyTheme();
  }
  
  _initBaseMaterials() {
    // ============================================================
    // PAPER MATERIALS
    // ============================================================
    
    // Cover paper: heavy stock (350-450gsm), slight texture
    this.materials.set('coverPaper', this._createPaperMaterial({
      name: 'coverPaper',
      color: 0xfaf6f0, // Warm white
      roughness: 0.88,
      metalness: 0.0,
      normalScale: 0.45,
      clearcoat: 0.02,
      clearcoatRoughness: 0.3,
      anisotropy: 0.25,
      textureSet: 'linen' // Subtle linen weave
    }));
    
    // Inner paper: lighter stock (120-170gsm), smoother
    this.materials.set('innerPaper', this._createPaperMaterial({
      name: 'innerPaper',
      color: 0xfefefe,
      roughness: 0.92,
      metalness: 0.0,
      normalScale: 0.25,
      clearcoat: 0.01,
      clearcoatRoughness: 0.4,
      anisotropy: 0.1,
      textureSet: 'smooth'
    }));
    
    // Page edge: slightly rougher, shows paper fiber
    this.materials.set('pageEdge', this._createPaperMaterial({
      name: 'pageEdge',
      color: 0xf5efe8,
      roughness: 0.95,
      metalness: 0.0,
      normalScale: 0.6,
      clearcoat: 0.0,
      textureSet: 'fiber'
    }));
    
    // Spine material (same as cover but can differ)
    this.materials.set('spine', this._createPaperMaterial({
      name: 'spine',
      color: 0xf8f2eb,
      roughness: 0.85,
      metalness: 0.0,
      normalScale: 0.5,
      textureSet: 'linen'
    }));
    
    // ============================================================
    // GOLD FOIL MATERIALS
    // ============================================================
    
    // Hot foil stamping: high metalness, very low roughness
    this.materials.set('goldFoil', this._createFoilMaterial({
      name: 'goldFoil',
      color: 0xd4af37, // Classic gold
      roughness: 0.12,
      metalness: 0.98,
      clearcoat: 0.45,
      clearcoatRoughness: 0.15,
      anisotropy: 0.85,
      foilType: 'gold'
    }));
    
    // Edge gilding: slightly different alloy
    this.materials.set('edgeGild', this._createFoilMaterial({
      name: 'edgeGild',
      color: 0xc9a45c, // Slightly warmer
      roughness: 0.15,
      metalness: 0.95,
      clearcoat: 0.35,
      clearcoatRoughness: 0.2,
      anisotropy: 0.7,
      foilType: 'gold'
    }));
    
    // Foil micro-texture (catch-light layer)
    this.materials.set('foilMicro', this._createFoilMicroMaterial({
      name: 'foilMicro',
      foilType: 'gold'
    }));
    
    // Rose gold variant
    this.materials.set('roseGoldFoil', this._createFoilMaterial({
      name: 'roseGoldFoil',
      color: 0xb76e79,
      roughness: 0.14,
      metalness: 0.96,
      clearcoat: 0.4,
      clearcoatRoughness: 0.18,
      anisotropy: 0.8,
      foilType: 'roseGold'
    }));
    
    // Silver foil
    this.materials.set('silverFoil', this._createFoilMaterial({
      name: 'silverFoil',
      color: 0xc0c0c0,
      roughness: 0.1,
      metalness: 0.99,
      clearcoat: 0.5,
      clearcoatRoughness: 0.1,
      anisotropy: 0.9,
      foilType: 'silver'
    }));
    
    // ============================================================
    // VELVET / FLOCKING
    // ============================================================
    
    this.materials.set('velvet', this._createVelvetMaterial({
      name: 'velvet',
      color: 0x1a1a2e, // Deep navy
      roughness: 0.98,
      metalness: 0.0,
      anisotropy: 0.95,
      fiberLength: 0.002
    }));
    
    this.materials.set('velvetGold', this._createVelvetMaterial({
      name: 'velvetGold',
      color: 0x2d1f0e, // Dark gold velvet
      roughness: 0.97,
      metalness: 0.0,
      anisotropy: 0.92
    }));
    
    // ============================================================
    // SILK RIBBON
    // ============================================================
    
    this.materials.set('silkRibbon', this._createSilkMaterial({
      name: 'silkRibbon',
      color: 0xe8c56d, // Champagne gold silk
      roughness: 0.22,
      metalness: 0.02,
      clearcoat: 0.15,
      clearcoatRoughness: 0.25,
      anisotropy: 0.85
    }));
    
    this.materials.set('silkRibbonWhite', this._createSilkMaterial({
      name: 'silkRibbonWhite',
      color: 0xfaf8f5,
      roughness: 0.25,
      metalness: 0.0,
      clearcoat: 0.12,
      clearcoatRoughness: 0.3,
      anisotropy: 0.8
    }));
    
    // ============================================================
    // WAX SEAL
    // ============================================================
    
    this.materials.set('waxSeal', this._createWaxMaterial({
      name: 'waxSeal',
      color: 0x8b1a1a, // Deep red wax
      roughness: 0.35,
      metalness: 0.02,
      subsurface: 0.15,
      thickness: 0.003
    }));
    
    this.materials.set('waxSealGold', this._createWaxMaterial({
      name: 'waxSealGold',
      color: 0x7a5c1e, // Gold wax
      roughness: 0.3,
      metalness: 0.08,
      subsurface: 0.1,
      thickness: 0.003
    }));
    
    // ============================================================
    // EMBOSSING / DEBOSSING (uses base paper material with normal map)
    // ============================================================
    
    this.materials.set('emboss', this._createEmbossMaterial({
      name: 'emboss',
      baseMaterial: 'coverPaper',
      heightScale: 0.0008
    }));
    
    this.materials.set('deboss', this._createEmbossMaterial({
      name: 'deboss',
      baseMaterial: 'coverPaper',
      heightScale: -0.0006
    }));
    
    // ============================================================
    // SPOT UV
    // ============================================================
    
    this.materials.set('spotUV', this._createSpotUVMaterial({
      name: 'spotUV',
      roughness: 0.05,
      clearcoat: 1.0,
      clearcoatRoughness: 0.02,
      thickness: 0.00015
    }));
    
    // ============================================================
    // HINGE / METAL HARDWARE
    // ============================================================
    
    this.materials.set('hingeBrass', this._createMetalMaterial({
      name: 'hingeBrass',
      color: 0xc5a04a,
      roughness: 0.25,
      metalness: 0.95,
      clearcoat: 0.2,
      clearcoatRoughness: 0.3
    }));
    
    this.materials.set('hingeSteel', this._createMetalMaterial({
      name: 'hingeSteel',
      color: 0x8a8d93,
      roughness: 0.18,
      metalness: 0.98,
      clearcoat: 0.3,
      clearcoatRoughness: 0.15
    }));
    
    // ============================================================
    // DEFAULT FALLBACK
    // ============================================================
    
    this.materials.set('default', new THREE.MeshStandardMaterial({
      color: 0xffffff,
      roughness: 0.5,
      metalness: 0.0
    }));
  }
  
  _applyTheme() {
    const theme = this.config.theme;
    
    const themeOverrides = {
      cinematic: {
        coverPaper: { color: 0xefe6d8 },
        innerPaper: { color: 0xfaf6f0 },
        goldFoil: { color: 0xdcb87f },
        edgeGild: { color: 0xd4b06a },
        velvet: { color: 0x0d1b2a },
        silkRibbon: { color: 0xd4b06a },
        waxSeal: { color: 0x7a1a1a }
      },
      floral: {
        coverPaper: { color: 0xfffdf5 },
        innerPaper: { color: 0xfffffe },
        goldFoil: { color: 0xc9a052 },
        edgeGild: { color: 0xc4a052 },
        velvet: { color: 0x1a2e1a },
        silkRibbon: { color: 0xd4b87a },
        waxSeal: { color: 0x8b3a2a }
      },
      modern: {
        coverPaper: { color: 0xf5f0eb },
        innerPaper: { color: 0xfaf8f5 },
        goldFoil: { color: 0xe8b9a6 },
        edgeGild: { color: 0xd9a892 },
        velvet: { color: 0x0a0a0f },
        silkRibbon: { color: 0xe8b9a6 },
        waxSeal: { color: 0x5a2a2a }
      },
      mughal: {
        coverPaper: { color: 0xf7ecd4 },
        innerPaper: { color: 0xfaf6f0 },
        goldFoil: { color: 0xdcb267 },
        edgeGild: { color: 0xd0a859 },
        velvet: { color: 0x061a12 },
        silkRibbon: { color: 0xdcb267 },
        waxSeal: { color: 0x8b2a1a }
      }
    };
    
    const overrides = themeOverrides[theme] || themeOverrides.cinematic;
    
    Object.entries(overrides).forEach(([matName, props]) => {
      const mat = this.materials.get(matName);
      if (mat) {
        Object.assign(mat, props);
        if (mat.color && props.color) mat.color.set(props.color);
        mat.needsUpdate = true;
      }
    });
  }
  
  // -----------------------------------------------------------------
  // Material Factory Methods
  // -----------------------------------------------------------------
  
  _createPaperMaterial(params) {
    const {
      name, color, roughness, metalness, normalScale, clearcoat, clearcoatRoughness,
      anisotropy, textureSet
    } = params;
    
    const mat = new THREE.MeshPhysicalMaterial({
      name,
      color: new THREE.Color(color),
      roughness,
      metalness,
      clearcoat: clearcoat || 0,
      clearcoatRoughness: clearcoatRoughness || 0,
      anisotropy: anisotropy || 0,
      sheen: 0.08, // Subtle sheen for paper fibers
      sheenRoughness: 0.6,
      side: THREE.DoubleSide
    });
    
    if (this.config.useTextures) {
      this._loadPaperTextures(textureSet).then(textures => {
        if (textures.normal) {
          mat.normalMap = textures.normal;
          mat.normalScale.set(normalScale, normalScale);
        }
        if (textures.roughness) {
          mat.roughnessMap = textures.roughness;
        }
        if (textures.ao) {
          mat.aoMap = textures.ao;
        }
        mat.needsUpdate = true;
      });
    }
    
    return mat;
  }
  
  _createFoilMaterial(params) {
    const { name, color, roughness, metalness, clearcoat, clearcoatRoughness, anisotropy, foilType } = params;
    
    const mat = new THREE.MeshPhysicalMaterial({
      name,
      color: new THREE.Color(color),
      roughness,
      metalness,
      clearcoat,
      clearcoatRoughness,
      anisotropy,
      reflectivity: 1.0,
      envMapIntensity: 1.2,
      side: THREE.FrontSide
    });
    
    // Add micro-facet simulation via custom shader chunk
    mat.onBeforeCompile = (shader) => {
      shader.uniforms.uFoilType = { value: this._foilTypeToFloat(foilType) };
      shader.uniforms.uTime = { value: 0 };
      
      // Add foil-specific lighting modification
      shader.fragmentShader = shader.fragmentShader.replace(
        '#include <roughnessmap_pars_fragment>',
        `#include <roughnessmap_pars_fragment>
        uniform float uFoilType;
        uniform float uTime;`
      );
      
      // Subtle animated highlight for foil catch-light
      shader.fragmentShader = shader.fragmentShader.replace(
        'vec3 clearcoatNormal = normalize( vClearcoatNormal );',
        `vec3 clearcoatNormal = normalize( vClearcoatNormal );
        // Foil micro-facet shimmer
        float foilShimmer = sin(vViewPosition.x * 120.0 + uTime * 3.0) * 0.005 + 
                           sin(vViewPosition.y * 100.0 - uTime * 2.5) * 0.003;`
      );
    };
    
    return mat;
  }
  
  _createFoilMicroMaterial(params) {
    const { name, foilType } = params;
    
    // Invisible geometry that adds catch-light highlights
    const mat = new THREE.MeshPhysicalMaterial({
      name,
      color: 0xffffff,
      roughness: 0.02,
      metalness: 1.0,
      clearcoat: 1.0,
      clearcoatRoughness: 0.01,
      anisotropy: 0.99,
      transparent: true,
      opacity: 0.15,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
      side: THREE.FrontSide
    });
    
    mat.onBeforeCompile = (shader) => {
      shader.uniforms.uFoilType = { value: this._foilTypeToFloat(foilType) };
      shader.uniforms.uTime = { value: 0 };
    };
    
    return mat;
  }
  
  _createVelvetMaterial(params) {
    const { name, color, roughness, metalness, anisotropy, fiberLength } = params;
    
    const mat = new THREE.MeshPhysicalMaterial({
      name,
      color: new THREE.Color(color),
      roughness,
      metalness,
      anisotropy,
      sheen: 1.0,
      sheenRoughness: 0.2,
      sheenColor: new THREE.Color(color).multiplyScalar(1.3),
      clearcoat: 0.0,
      side: THREE.DoubleSide
    });
    
    // Velvet requires custom BRDF for fiber directionality
    mat.onBeforeCompile = (shader) => {
      shader.uniforms.uFiberLength = { value: fiberLength || 0.002 };
      shader.uniforms.uTime = { value: 0 };
      
      // Add velvet shading
      shader.fragmentShader = shader.fragmentShader.replace(
        '#include <sheen_pars_fragment>',
        `#include <sheen_pars_fragment>
        uniform float uFiberLength;
        uniform float uTime;`
      );
    };
    
    return mat;
  }
  
  _createSilkMaterial(params) {
    const { name, color, roughness, metalness, clearcoat, clearcoatRoughness, anisotropy } = params;
    
    const mat = new THREE.MeshPhysicalMaterial({
      name,
      color: new THREE.Color(color),
      roughness,
      metalness,
      clearcoat,
      clearcoatRoughness,
      anisotropy,
      sheen: 0.3,
      sheenRoughness: 0.4,
      side: THREE.DoubleSide
    });
    
    // No silk_weave texture exists; silk material uses procedural sheen instead
    // if (this.config.useTextures) {
    //   this._loadTexture('silk_weave').then(tex => {
    //     if (tex) {
    //       tex.wrapS = tex.wrapT = THREE.RepeatWrapping;
    //       tex.repeat.set(8, 8);
    //       mat.normalMap = tex;
    //       mat.normalScale.set(0.15, 0.15);
    //       mat.needsUpdate = true;
    //     }
    //   });
    // }
    
    return mat;
  }
  
  _createWaxMaterial(params) {
    const { name, color, roughness, metalness, subsurface, thickness } = params;
    
    const mat = new THREE.MeshPhysicalMaterial({
      name,
      color: new THREE.Color(color),
      roughness,
      metalness,
      thickness,
      transmission: 0.15, // Subsurface scattering approximation
      ior: 1.48, // Wax refractive index
      attenuationDistance: thickness * 2,
      attenuationColor: new THREE.Color(color).multiplyScalar(0.8),
      clearcoat: 0.15,
      clearcoatRoughness: 0.4,
      side: THREE.DoubleSide
    });
    
    // Wax has subtle subsurface glow
    mat.onBeforeCompile = (shader) => {
      shader.uniforms.uThickness = { value: thickness };
      shader.uniforms.uAttenuationColor = { value: new THREE.Color(color).multiplyScalar(0.8) };
    };
    
    return mat;
  }
  
  _createEmbossMaterial(params) {
    const { name, baseMaterial, heightScale } = params;
    
    const base = this.materials.get(baseMaterial);
    if (!base) return this.materials.get('default');
    
    // Clone base material and add displacement
    const mat = base.clone();
    mat.name = name;
    mat.displacementScale = heightScale;
    mat.displacementBias = 0;
    
    return mat;
  }
  
  _createSpotUVMaterial(params) {
    const { name, roughness, clearcoat, clearcoatRoughness, thickness } = params;
    
    const mat = new THREE.MeshPhysicalMaterial({
      name,
      color: 0xffffff,
      roughness,
      metalness: 0.0,
      clearcoat,
      clearcoatRoughness,
      thickness,
      transmission: 0.0,
      ior: 1.52, // UV coating
      transparent: true,
      opacity: 1.0,
      depthWrite: true,
      side: THREE.FrontSide
    });
    
    return mat;
  }
  
  _createMetalMaterial(params) {
    const { name, color, roughness, metalness, clearcoat, clearcoatRoughness } = params;
    
    const mat = new THREE.MeshPhysicalMaterial({
      name,
      color: new THREE.Color(color),
      roughness,
      metalness,
      clearcoat: clearcoat || 0,
      clearcoatRoughness: clearcoatRoughness || 0,
      envMapIntensity: 1.1,
      side: THREE.FrontSide
    });
    
    return mat;
  }
  
  // -----------------------------------------------------------------
  // Texture Loading
  // -----------------------------------------------------------------
  
  async _loadPaperTextures(textureSet) {
    const cacheKey = `paper_${textureSet}`;
    if (this.textures.has(cacheKey)) return this.textures.get(cacheKey);
    
    const basePath = this.config.texturePath;
    const textures = {};
    
    // Map textureSet to actual available texture files
    const textureMap = {
      linen: { normal: 'linen_nor', roughness: 'linen_rough', ao: null }, // no ao file
      smooth: { normal: null, roughness: null, ao: null }, // no smooth textures exist
      fiber: { normal: null, roughness: null, ao: null }, // no fiber textures exist
      marble: { normal: 'marble_nor', roughness: 'marble_rough', ao: null },
      palace_stone: { normal: 'palace_stone_nor', roughness: 'palace_stone_rough', ao: null },
      teak: { normal: null, roughness: null, ao: null }, // no teak_nor/rough
      dark_stone: { normal: 'dark_stone_nor', roughness: 'dark_stone_rough', ao: null },
      emerald: { normal: null, roughness: 'emerald_rough', ao: null }, // no emerald_nor
      lawn: { normal: 'lawn_nor', roughness: null, ao: null }, // no lawn_rough
      silk: { normal: null, roughness: null, ao: null }, // no silk_weave
    };
    
    const mapping = textureMap[textureSet] || { normal: `${textureSet}_nor`, roughness: `${textureSet}_rough`, ao: `${textureSet}_ao` };
    
    try {
      const [normal, roughness, ao] = await Promise.all([
        mapping.normal ? this._loadTexture(mapping.normal) : Promise.resolve(null),
        mapping.roughness ? this._loadTexture(mapping.roughness) : Promise.resolve(null),
        mapping.ao ? this._loadTexture(mapping.ao) : Promise.resolve(null)
      ]);
      
      if (normal) {
        normal.wrapS = normal.wrapT = THREE.RepeatWrapping;
        normal.repeat.set(4, 4);
        normal.colorSpace = THREE.SRGBColorSpace;
        textures.normal = normal;
      }
      if (roughness) {
        roughness.wrapS = roughness.wrapT = THREE.RepeatWrapping;
        roughness.repeat.set(4, 4);
        roughness.colorSpace = THREE.SRGBColorSpace;
        textures.roughness = roughness;
      }
      if (ao) {
        ao.wrapS = ao.wrapT = THREE.RepeatWrapping;
        ao.repeat.set(4, 4);
        ao.colorSpace = THREE.SRGBColorSpace;
        textures.ao = ao;
      }
    } catch (e) {
      console.warn(`Failed to load paper textures for ${textureSet}:`, e);
    }
    
    this.textures.set(cacheKey, textures);
    return textures;
  }
  
  _loadTexture(name) {
    const cacheKey = `tex_${name}`;
    if (this.textures.has(cacheKey)) return this.textures.get(cacheKey);
    
    const loader = new THREE.TextureLoader();
    const path = `${this.config.texturePath}${name}.jpg`;
    
    const promise = new Promise((resolve, reject) => {
      loader.load(path,
        (tex) => {
          tex.colorSpace = THREE.SRGBColorSpace;
          tex.anisotropy = this.config.anisotropy;
          this.textures.set(cacheKey, tex);
          resolve(tex);
        },
        undefined,
        (err) => {
          // Try PNG fallback
          const pngPath = `${this.config.texturePath}${name}.png`;
          loader.load(pngPath,
            (tex) => {
              tex.colorSpace = THREE.SRGBColorSpace;
              tex.anisotropy = this.config.anisotropy;
              this.textures.set(cacheKey, tex);
              resolve(tex);
            },
            undefined,
            () => resolve(null) // Silent fail
          );
        }
      );
    });
    
    return promise;
  }
  
  _foilTypeToFloat(type) {
    const types = { gold: 0, roseGold: 1, silver: 2, copper: 3 };
    return types[type] || 0;
  }
  
  // -----------------------------------------------------------------
  // Public API
  // -----------------------------------------------------------------
  
  get(name) {
    return this.materials.get(name) || this.materials.get('default');
  }
  
  getAll() {
    return new Map(this.materials);
  }
  
  /**
   * Assign materials to invitation book meshes
   */
  applyToBook(book) {
    const meshes = book.getMeshes();
    
    meshes.forEach(mesh => {
      const slot = mesh.userData.materialSlot;
      if (slot) {
        const mat = this.get(slot);
        if (mat) {
          mesh.material = mat;
        }
      }
      
      // Special handling for embellishments
      if (mesh.userData.type === 'embellishment') {
        const subtype = mesh.userData.subtype;
        const foilType = mesh.userData.foilType || 'gold';
        
        switch (subtype) {
          case 'foilStamp':
            mesh.material = this.get(foilType === 'gold' ? 'goldFoil' : 
                                   foilType === 'roseGold' ? 'roseGoldFoil' : 
                                   foilType === 'silver' ? 'silverFoil' : 'goldFoil');
            break;
          case 'foilMicro':
            mesh.material = this.get('foilMicro');
            break;
          case 'edgeGild':
            mesh.material = this.get('edgeGild');
            break;
          case 'emboss':
            mesh.material = this.get('emboss');
            break;
          case 'deboss':
            mesh.material = this.get('deboss');
            break;
          case 'spotUV':
            mesh.material = this.get('spotUV');
            break;
          case 'waxSeal':
            mesh.material = this.get(foilType === 'gold' ? 'waxSealGold' : 'waxSeal');
            break;
          case 'ribbon':
            mesh.material = this.get('silkRibbon');
            break;
        }
      }
      
      // Hinge hardware
      if (mesh.userData.type === 'hinge') {
        const part = mesh.userData.part;
        if (part === 'barrel' || part === 'fastener') {
          mesh.material = this.get('hingeBrass');
        } else {
          mesh.material = this.get('hingeSteel');
        }
      }
    });
  }
  
  /**
   * Update animated material uniforms (call each frame)
   */
  updateUniforms(time) {
    this.materials.forEach(mat => {
      if (mat.uniforms) {
        if (mat.uniforms.uTime) mat.uniforms.uTime.value = time;
      }
    });
  }
  
  /**
   * Set theme at runtime
   */
  setTheme(theme) {
    this.config.theme = theme;
    this._applyTheme();
    // Re-apply to any bound objects
  }
  
  dispose() {
    this.materials.forEach(mat => mat.dispose());
    this.textures.forEach(tex => {
      if (tex && tex.dispose) tex.dispose();
    });
    this.materials.clear();
    this.textures.clear();
  }
}