/**
 * StudioLighting — Professional studio lighting setup for product photography
 * Key light, fill light, rim light, top bounce, contact shadows
 * All lights are physically-based with real-world units (lumens, candela)
 */

import * as THREE from 'three';

export class StudioLighting {
  constructor(config = {}) {
    this.config = {
      theme: config.theme || 'cinematic',
      intensityScale: config.intensityScale || 1.0,
      shadowQuality: config.shadowQuality || 'high', // 'low', 'medium', 'high', 'ultra'
      enableContactShadows: config.enableContactShadows !== false,
      enableVolumetric: config.enableVolumetric || false
    };
    
    this.lights = new Map();
    this.contactShadows = [];
    this.volumetricLights = [];
    this.group = new THREE.Group();
    this.group.name = 'StudioLighting';
    
    this._build();
  }
  
  _build() {
    // Clear existing
    this._clear();
    
    // Get theme-specific lighting config
    const themeConfig = this._getThemeConfig();
    
    // ============================================================
    // KEY LIGHT — Main illumination (large soft source)
    // ============================================================
    const keyLight = this._createRectAreaLight({
      name: 'key',
      color: themeConfig.keyColor,
      intensity: themeConfig.keyIntensity * this.config.intensityScale,
      width: themeConfig.keyWidth,
      height: themeConfig.keyHeight,
      position: themeConfig.keyPosition,
      lookAt: themeConfig.keyLookAt,
      castShadow: true,
      shadowConfig: this._getShadowConfig('key')
    });
    this.lights.set('key', keyLight);
    this.group.add(keyLight);
    
    // ============================================================
    // FILL LIGHT — Softer, opposite side
    // ============================================================
    const fillLight = this._createRectAreaLight({
      name: 'fill',
      color: themeConfig.fillColor,
      intensity: themeConfig.fillIntensity * this.config.intensityScale,
      width: themeConfig.fillWidth,
      height: themeConfig.fillHeight,
      position: themeConfig.fillPosition,
      lookAt: themeConfig.fillLookAt,
      castShadow: false // Fill rarely casts shadows
    });
    this.lights.set('fill', fillLight);
    this.group.add(fillLight);
    
    // ============================================================
    // RIM/BACK LIGHT — Edge separation
    // ============================================================
    const rimLight = this._createRectAreaLight({
      name: 'rim',
      color: themeConfig.rimColor,
      intensity: themeConfig.rimIntensity * this.config.intensityScale,
      width: themeConfig.rimWidth,
      height: themeConfig.rimHeight,
      position: themeConfig.rimPosition,
      lookAt: themeConfig.rimLookAt,
      castShadow: false
    });
    this.lights.set('rim', rimLight);
    this.group.add(rimLight);
    
    // ============================================================
    // TOP BOUNCE — Ceiling reflection
    // ============================================================
    const topBounce = this._createRectAreaLight({
      name: 'topBounce',
      color: themeConfig.topBounceColor,
      intensity: themeConfig.topBounceIntensity * this.config.intensityScale,
      width: themeConfig.topBounceWidth,
      height: themeConfig.topBounceHeight,
      position: themeConfig.topBouncePosition,
      rotation: new THREE.Euler(-Math.PI / 2, 0, 0),
      castShadow: false
    });
    this.lights.set('topBounce', topBounce);
    this.group.add(topBounce);
    
    // ============================================================
    // BOTTOM BOUNCE — Floor reflection (subtle)
    // ============================================================
    const bottomBounce = this._createRectAreaLight({
      name: 'bottomBounce',
      color: themeConfig.bottomBounceColor,
      intensity: themeConfig.bottomBounceIntensity * this.config.intensityScale,
      width: themeConfig.bottomBounceWidth,
      height: themeConfig.bottomBounceHeight,
      position: themeConfig.bottomBouncePosition,
      rotation: new THREE.Euler(Math.PI / 2, 0, 0),
      castShadow: false
    });
    this.lights.set('bottomBounce', bottomBounce);
    this.group.add(bottomBounce);
    
    // ============================================================
    // ACCENT LIGHTS — For specific details (foil, embossing)
    // ============================================================
    if (themeConfig.accentLights) {
      themeConfig.accentLights.forEach((accent, i) => {
        const light = this._createSpotLight({
          name: `accent${i}`,
          color: accent.color,
          intensity: accent.intensity * this.config.intensityScale,
          position: accent.position,
          target: accent.target,
          angle: accent.angle || Math.PI / 6,
          penumbra: accent.penumbra || 0.3,
          decay: accent.decay || 2,
          castShadow: accent.castShadow || false
        });
        this.lights.set(`accent${i}`, light);
        this.group.add(light);
        if (light.target) this.group.add(light.target);
      });
    }
    
    // ============================================================
    // CONTACT SHADOWS — Ground plane shadows
    // ============================================================
    if (this.config.enableContactShadows) {
      this._buildContactShadows(themeConfig);
    }
    
    // ============================================================
    // VOLUMETRIC LIGHTS — God rays (optional)
    // ============================================================
    if (this.config.enableVolumetric && themeConfig.volumetricLights) {
      this._buildVolumetricLights(themeConfig);
    }
  }
  
  _createRectAreaLight(params) {
    const {
      name, color, intensity, width, height,
      position, lookAt, rotation, castShadow, shadowConfig
    } = params;
    
    const light = new THREE.RectAreaLight(
      new THREE.Color(color),
      intensity,
      width,
      height
    );
    light.name = name;
    light.position.copy(position);
    
    if (rotation) {
      light.rotation.copy(rotation);
    } else if (lookAt) {
      light.lookAt(lookAt);
    }
    
    if (castShadow && light.shadow) {
      this._configureShadow(light.shadow, shadowConfig);
    }
    
    return light;
  }
  
  _createSpotLight(params) {
    const {
      name, color, intensity, position, target,
      angle, penumbra, decay, castShadow
    } = params;
    
    const light = new THREE.SpotLight(
      new THREE.Color(color),
      intensity,
      0, // distance (0 = infinite)
      angle,
      penumbra,
      decay
    );
    light.name = name;
    light.position.copy(position);
    
    if (target) {
      light.target.position.copy(target);
    }
    
    if (castShadow && light.shadow) {
      this._configureShadow(light.shadow, { mapSize: 1024, bias: -0.0001 });
    }
    
    return light;
  }
  
  _configureShadow(shadow, config) {
    const quality = this.config.shadowQuality;
    
    const qualitySettings = {
      low: { mapSize: 512, samples: 4, radius: 2 },
      medium: { mapSize: 1024, samples: 8, radius: 3 },
      high: { mapSize: 2048, samples: 16, radius: 4 },
      ultra: { mapSize: 4096, samples: 32, radius: 5 }
    };
    
    const q = qualitySettings[quality] || qualitySettings.high;
    
    shadow.mapSize.width = config.mapSize || q.mapSize;
    shadow.mapSize.height = config.mapSize || q.mapSize;
    shadow.bias = config.bias || -0.0001;
    shadow.normalBias = config.normalBias || 0.02;
    shadow.radius = config.radius || q.radius;
    shadow.blurSamples = q.samples;
    
    // Shadow camera bounds
    if (config.camera) {
      Object.assign(shadow.camera, config.camera);
    }
  }
  
  _getShadowConfig(lightType) {
    const configs = {
      key: {
        mapSize: 2048,
        bias: -0.0002,
        normalBias: 0.03,
        radius: 4,
        camera: {
          left: -1.5, right: 1.5,
          top: 1.5, bottom: -1.5,
          near: 0.1, far: 5
        }
      },
      fill: {
        mapSize: 1024,
        bias: -0.0001,
        normalBias: 0.02,
        radius: 3
      }
    };
    
    return configs[lightType] || configs.fill;
  }
  
  _buildContactShadows(themeConfig) {
    // Contact shadows are cheap planar shadows that ground objects
    // They're essential for "sitting on surface" realism
    
    const shadowMaterial = new THREE.MeshBasicMaterial({
      color: 0x000000,
      transparent: true,
      opacity: 0.35,
      depthWrite: false,
      blending: THREE.MultiplyBlending
    });
    
    // Main invitation contact shadow
    const mainShadowGeo = new THREE.PlaneGeometry(18, 24);
    const mainShadow = new THREE.Mesh(mainShadowGeo, shadowMaterial.clone());
    mainShadow.rotation.x = -Math.PI / 2;
    mainShadow.position.set(0, 0.002, 0); // Just above floor
    mainShadow.renderOrder = 1;
    mainShadow.material.opacity = themeConfig.contactShadowOpacity || 0.4;
    mainShadow.name = 'contactShadow_main';
    this.contactShadows.push(mainShadow);
    this.group.add(mainShadow);
    
    // Page block shadow (when open)
    const pageShadowGeo = new THREE.PlaneGeometry(12, 18);
    const pageShadow = new THREE.Mesh(pageShadowGeo, shadowMaterial.clone());
    pageShadow.rotation.x = -Math.PI / 2;
    pageShadow.position.set(0, 0.002, 0);
    pageShadow.visible = false; // Shown when book opens
    pageShadow.renderOrder = 1;
    pageShadow.name = 'contactShadow_pages';
    this.contactShadows.push(pageShadow);
    this.group.add(pageShadow);
    
    // Individual page shadows (for fanned pages)
    for (let i = 0; i < 6; i++) {
      const pageShadowGeo = new THREE.PlaneGeometry(8, 10);
      const pageShadow = new THREE.Mesh(pageShadowGeo, shadowMaterial.clone());
      pageShadow.rotation.x = -Math.PI / 2;
      pageShadow.position.set(0, 0.002, 0);
      pageShadow.visible = false;
      pageShadow.renderOrder = 1;
      pageShadow.name = `contactShadow_page_${i}`;
      this.contactShadows.push(pageShadow);
      this.group.add(pageShadow);
    }
  }
  
  _buildVolumetricLights(themeConfig) {
    // Volumetric light shafts (god rays)
    // Created as cone meshes with additive blending
    
    themeConfig.volumetricLights.forEach((vol, i) => {
      const geometry = new THREE.ConeGeometry(
        vol.radiusTop || 0.3,
        vol.radiusBottom || 1.5,
        vol.height || 3,
        32,
        1,
        true // open ended
      );
      
      const material = new THREE.MeshBasicMaterial({
        color: vol.color || 0xffd9a0,
        transparent: true,
        opacity: vol.opacity || 0.04,
        depthWrite: false,
        blending: THREE.AdditiveBlending,
        side: THREE.DoubleSide
      });
      
      const cone = new THREE.Mesh(geometry, material);
      cone.position.copy(vol.position || new THREE.Vector3(0, 2, -1));
      cone.rotation.copy(vol.rotation || new THREE.Euler(-0.3, 0.2, 0));
      cone.name = `volumetric_${i}`;
      cone.visible = false; // Activated during specific shots
      
      this.volumetricLights.push(cone);
      this.group.add(cone);
    });
  }
  
  _getThemeConfig() {
    const themes = {
      cinematic: {
        // Deep emerald/gold theme
        keyColor: 0xfff5e6,
        keyIntensity: 45,
        keyWidth: 2.0,
        keyHeight: 1.5,
        keyPosition: new THREE.Vector3(1.2, 1.5, 1.0),
        keyLookAt: new THREE.Vector3(0, 0.15, 0),
        
        fillColor: 0xe8f4ff,
        fillIntensity: 18,
        fillWidth: 2.5,
        fillHeight: 2.0,
        fillPosition: new THREE.Vector3(-1.0, 1.0, -0.8),
        fillLookAt: new THREE.Vector3(0, 0.15, 0),
        
        rimColor: 0xffd4a3,
        rimIntensity: 25,
        rimWidth: 1.0,
        rimHeight: 2.0,
        rimPosition: new THREE.Vector3(-0.5, 0.8, -1.5),
        rimLookAt: new THREE.Vector3(0, 0.15, 0),
        
        topBounceColor: 0xfff0e0,
        topBounceIntensity: 8,
        topBounceWidth: 3.0,
        topBounceHeight: 3.0,
        topBouncePosition: new THREE.Vector3(0, 2.5, 0),
        
        bottomBounceColor: 0xffd9a0,
        bottomBounceIntensity: 3,
        bottomBounceWidth: 2.5,
        bottomBounceHeight: 2.5,
        bottomBouncePosition: new THREE.Vector3(0, -0.1, 0),
        
        contactShadowOpacity: 0.45,
        
        accentLights: [
          {
            color: 0xffd9a0,
            intensity: 15,
            position: new THREE.Vector3(0.3, 0.4, 0.4),
            target: new THREE.Vector3(0.05, 0.15, 0),
            angle: Math.PI / 8,
            penumbra: 0.4,
            castShadow: false
          },
          {
            color: 0xfff5e6,
            intensity: 10,
            position: new THREE.Vector3(-0.2, 0.3, 0.5),
            target: new THREE.Vector3(0, 0.12, 0),
            angle: Math.PI / 10,
            penumbra: 0.5
          }
        ],
        
        volumetricLights: [
          {
            color: 0xffd4a3,
            opacity: 0.03,
            position: new THREE.Vector3(0.5, 1.2, 0.5),
            rotation: new THREE.Euler(-0.4, 0.1, 0),
            radiusTop: 0.15,
            radiusBottom: 0.8,
            height: 2.5
          }
        ]
      },
      
      floral: {
        // Light, airy, pastel theme
        keyColor: 0xfffef5,
        keyIntensity: 55,
        keyWidth: 2.2,
        keyHeight: 1.8,
        keyPosition: new THREE.Vector3(1.0, 1.4, 0.8),
        keyLookAt: new THREE.Vector3(0, 0.15, 0),
        
        fillColor: 0xf0fff0,
        fillIntensity: 22,
        fillWidth: 2.8,
        fillHeight: 2.2,
        fillPosition: new THREE.Vector3(-0.8, 1.1, -0.6),
        fillLookAt: new THREE.Vector3(0, 0.15, 0),
        
        rimColor: 0xfff5e6,
        rimIntensity: 20,
        rimWidth: 1.2,
        rimHeight: 2.2,
        rimPosition: new THREE.Vector3(-0.4, 0.7, -1.3),
        rimLookAt: new THREE.Vector3(0, 0.15, 0),
        
        topBounceColor: 0xfffef5,
        topBounceIntensity: 12,
        topBounceWidth: 3.5,
        topBounceHeight: 3.5,
        topBouncePosition: new THREE.Vector3(0, 2.8, 0),
        
        bottomBounceColor: 0xf5fff0,
        bottomBounceIntensity: 5,
        bottomBounceWidth: 3.0,
        bottomBounceHeight: 3.0,
        bottomBouncePosition: new THREE.Vector3(0, -0.1, 0),
        
        contactShadowOpacity: 0.25,
        
        accentLights: [
          {
            color: 0xfff5e6,
            intensity: 12,
            position: new THREE.Vector3(0.25, 0.35, 0.35),
            target: new THREE.Vector3(0.05, 0.15, 0),
            angle: Math.PI / 10,
            penumbra: 0.5
          }
        ]
      },
      
      modern: {
        // Dark, moody, architectural
        keyColor: 0xffe8e0,
        keyIntensity: 40,
        keyWidth: 1.8,
        keyHeight: 1.2,
        keyPosition: new THREE.Vector3(1.5, 1.2, 0.8),
        keyLookAt: new THREE.Vector3(0, 0.15, 0),
        
        fillColor: 0xe0e8ff,
        fillIntensity: 12,
        fillWidth: 2.0,
        fillHeight: 1.5,
        fillPosition: new THREE.Vector3(-1.2, 0.8, -1.0),
        fillLookAt: new THREE.Vector3(0, 0.15, 0),
        
        rimColor: 0xffd4c0,
        rimIntensity: 30,
        rimWidth: 0.8,
        rimHeight: 1.8,
        rimPosition: new THREE.Vector3(-0.6, 0.6, -1.8),
        rimLookAt: new THREE.Vector3(0, 0.15, 0),
        
        topBounceColor: 0xffe0d8,
        topBounceIntensity: 5,
        topBounceWidth: 2.5,
        topBounceHeight: 2.5,
        topBouncePosition: new THREE.Vector3(0, 2.2, 0),
        
        bottomBounceColor: 0x1a1a2e,
        bottomBounceIntensity: 2,
        bottomBounceWidth: 2.0,
        bottomBounceHeight: 2.0,
        bottomBouncePosition: new THREE.Vector3(0, -0.1, 0),
        
        contactShadowOpacity: 0.6,
        
        accentLights: [
          {
            color: 0xffd4c0,
            intensity: 20,
            position: new THREE.Vector3(0.4, 0.3, 0.5),
            target: new THREE.Vector3(0.05, 0.12, 0),
            angle: Math.PI / 12,
            penumbra: 0.2,
            castShadow: true
          }
        ],
        
        volumetricLights: [
          {
            color: 0xffd4c0,
            opacity: 0.025,
            position: new THREE.Vector3(0.8, 0.8, 0.5),
            rotation: new THREE.Euler(-0.2, 0.15, 0),
            radiusTop: 0.1,
            radiusBottom: 0.6,
            height: 2.0
          }
        ]
      },
      
      mughal: {
        // Rich, warm, emerald/gold
        keyColor: 0xfff0d8,
        keyIntensity: 50,
        keyWidth: 2.0,
        keyHeight: 1.5,
        keyPosition: new THREE.Vector3(1.0, 1.5, 0.8),
        keyLookAt: new THREE.Vector3(0, 0.15, 0),
        
        fillColor: 0xd8ffe8,
        fillIntensity: 15,
        fillWidth: 2.5,
        fillHeight: 2.0,
        fillPosition: new THREE.Vector3(-1.0, 1.0, -0.8),
        fillLookAt: new THREE.Vector3(0, 0.15, 0),
        
        rimColor: 0xffd9a0,
        rimIntensity: 28,
        rimWidth: 1.0,
        rimHeight: 2.0,
        rimPosition: new THREE.Vector3(-0.5, 0.8, -1.5),
        rimLookAt: new THREE.Vector3(0, 0.15, 0),
        
        topBounceColor: 0xfff0d8,
        topBounceIntensity: 8,
        topBounceWidth: 3.0,
        topBounceHeight: 3.0,
        topBouncePosition: new THREE.Vector3(0, 2.5, 0),
        
        bottomBounceColor: 0x0a1a0f,
        bottomBounceIntensity: 2,
        bottomBounceWidth: 2.5,
        bottomBounceHeight: 2.5,
        bottomBouncePosition: new THREE.Vector3(0, -0.1, 0),
        
        contactShadowOpacity: 0.5,
        
        accentLights: [
          {
            color: 0xffd9a0,
            intensity: 18,
            position: new THREE.Vector3(0.3, 0.4, 0.4),
            target: new THREE.Vector3(0.05, 0.15, 0),
            angle: Math.PI / 8,
            penumbra: 0.35
          },
          {
            color: 0xfff0d8,
            intensity: 12,
            position: new THREE.Vector3(-0.25, 0.35, 0.45),
            target: new THREE.Vector3(-0.05, 0.12, 0),
            angle: Math.PI / 10,
            penumbra: 0.45
          }
        ],
        
        volumetricLights: [
          {
            color: 0xffd9a0,
            opacity: 0.035,
            position: new THREE.Vector3(0.4, 1.3, 0.3),
            rotation: new THREE.Euler(-0.35, 0.05, 0),
            radiusTop: 0.15,
            radiusBottom: 0.9,
            height: 3.0
          }
        ]
      }
    };
    
    return themes[this.config.theme] || themes.cinematic;
  }
  
  _clear() {
    this.lights.forEach(light => {
      if (light.target) this.group.remove(light.target);
      this.group.remove(light);
      if (light.shadow && light.shadow.map) light.shadow.map.dispose();
    });
    this.lights.clear();
    
    this.contactShadows.forEach(s => {
      this.group.remove(s);
      if (s.geometry) s.geometry.dispose();
      if (s.material) s.material.dispose();
    });
    this.contactShadows = [];
    
    this.volumetricLights.forEach(v => {
      this.group.remove(v);
      if (v.geometry) v.geometry.dispose();
      if (v.material) v.material.dispose();
    });
    this.volumetricLights = [];
  }
  
  // -----------------------------------------------------------------
  // Public API
  // -----------------------------------------------------------------
  
  getLight(name) {
    return this.lights.get(name);
  }
  
  getGroup() {
    return this.group;
  }
  
  /**
   * Update contact shadows for open book
   */
  updateContactShadows(book, openProgress) {
    if (!this.contactShadows.length) return;
    
    const mainShadow = this.contactShadows[0];
    const pageShadow = this.contactShadows[1];
    
    // Main shadow: fades as book opens (pages separate)
    mainShadow.material.opacity = (1 - openProgress) * 0.45;
    mainShadow.visible = openProgress < 0.95;
    
    // Page shadow: appears as book opens
    if (openProgress > 0.1) {
      pageShadow.visible = true;
      pageShadow.material.opacity = openProgress * 0.35;
      
      // Position follows page block center
      const pageBlockCenter = book.getPageBlockCenter?.() || new THREE.Vector3();
      pageShadow.position.x = pageBlockCenter.x;
      pageShadow.position.z = pageBlockCenter.z;
    } else {
      pageShadow.visible = false;
    }
  }
  
  /**
   * Activate volumetric lights for specific shot
   */
  setVolumetricLights(active, shotName = null) {
    this.volumetricLights.forEach((v, i) => {
      if (shotName && v.userData.shot !== shotName) return;
      v.visible = active;
    });
  }
  
  /**
   * Set accent light for detail shot
   */
  setAccentLight(index, active, params = {}) {
    const light = this.lights.get(`accent${index}`);
    if (!light) return;
    
    light.visible = active;
    if (params.intensity !== undefined) light.intensity = params.intensity;
    if (params.position) light.position.copy(params.position);
    if (params.target && light.target) light.target.position.copy(params.target);
  }
  
  /**
   * Update all light intensities (global scale)
   */
  setIntensityScale(scale) {
    this.config.intensityScale = scale;
    this._rebuild();
  }
  
  _rebuild() {
    const theme = this.config.theme;
    this.config.theme = null; // Force rebuild
    this.config.theme = theme;
    this._build();
  }
  
  /**
   * Change theme at runtime
   */
  setTheme(theme) {
    this.config.theme = theme;
    this._build();
  }
  
  /**
   * Get lighting state for debugging
   */
  getState() {
    const state = {};
    this.lights.forEach((light, name) => {
      state[name] = {
        type: light.type,
        intensity: light.intensity,
        color: light.color.getHexString(),
        position: light.position.toArray(),
        visible: light.visible,
        castShadow: light.castShadow
      };
      if (light.target) {
        state[name].target = light.target.position.toArray();
      }
    });
    return state;
  }
  
  dispose() {
    this._clear();
    this.group.clear();
  }
}