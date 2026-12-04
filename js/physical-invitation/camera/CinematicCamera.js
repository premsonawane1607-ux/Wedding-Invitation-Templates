/**
 * CinematicCamera — Professional cinema camera with lens characteristics
 * Simulates real cinema lenses: breathing, vignette, chromatic aberration, bokeh
 */

import * as THREE from 'three';
import { CameraPhysics } from '../physics/CameraPhysics.js';

export class CinematicCamera {
  constructor(config = {}) {
    this.config = {
      // Sensor/film format
      sensorSize: config.sensorSize || new THREE.Vector2(36, 24), // Full frame
      aspectRatio: config.aspectRatio || 16/9,
      
      // Lens
      focalLength: config.focalLength || 85,
      minFocalLength: config.minFocalLength || 24,
      maxFocalLength: config.maxFocalLength || 200,
      aperture: config.aperture || 2.8,
      minAperture: config.minAperture || 1.4,
      maxAperture: config.maxAperture || 22,
      
      // Focus
      focusDistance: config.focusDistance || 0.5,
      minFocus: config.minFocus || 0.15,
      maxFocus: config.maxFocus || Infinity,
      
      // Physical camera body
      position: config.position || new THREE.Vector3(0, 0.3, 0.8),
      rotation: config.rotation || new THREE.Euler(0, 0, 0),
      target: config.target || new THREE.Vector3(0, 0.15, 0),
      
      // Cinematic effects
      enableVignette: config.enableVignette !== false,
      vignetteAmount: config.vignetteAmount || 0.35,
      enableChromaticAberration: config.enableChromaticAberration !== false,
      chromaticAmount: config.chromaticAmount || 0.0008,
      enableBreathing: config.enableBreathing !== false,
      enableBokeh: config.enableBokeh !== false,
      
      // Post-processing
      renderTarget: config.renderTarget || null,
      composer: config.composer || null
    };
    
    // Core Three.js camera
    this.camera = new THREE.PerspectiveCamera(
      this._focalLengthToFOV(this.config.focalLength),
      this.config.aspectRatio,
      0.01, // Near plane: 1cm for macro
      100
    );
    this.camera.position.copy(this.config.position);
    this.camera.rotation.copy(this.config.rotation);
    this.camera.focus = this.config.focusDistance;
    
    // Physics simulation
    this.physics = new CameraPhysics({
      mass: 2.5,
      focalLength: this.config.focalLength,
      sensorSize: this.config.sensorSize,
      aperture: this.config.aperture,
      minFocus: this.config.minFocus,
      maxFocus: this.config.maxFocus,
      positionStiffness: 80,
      positionDamping: 18,
      rotationStiffness: 120,
      rotationDamping: 22,
      focusStiffness: 300,
      focusDamping: 35,
      initialPosition: this.config.position,
      initialRotation: this.config.rotation,
      initialTarget: this.config.target,
      initialFocus: this.config.focusDistance
    });
    this.physics.setCamera(this.camera);
    this.physics.setLookAt(this.config.target);
    
    // Lens state
    this.currentFocalLength = this.config.focalLength;
    this.targetFocalLength = this.config.focalLength;
    this.currentAperture = this.config.aperture;
    this.targetAperture = this.config.aperture;
    
    // Effects
    this.vignettePass = null;
    this.chromaticPass = null;
    this.bokehPass = null;
    this.depthPass = null;
    
    // Animation
    this.isTransitioning = false;
    this.transitionStartTime = 0;
    this.transitionDuration = 0;
    this.transitionFrom = null;
    this.transitionTo = null;
    this.transitionEasing = (t) => 1 - Math.pow(1 - t, 3); // easeOutCubic
    
    // Shake/organic
    this.shakeIntensity = 0;
    this.shakeDecay = 0.95;
    this.shakeOffset = new THREE.Vector3();
    this.shakeRotation = new THREE.Euler();
  }
  
  _focalLengthToFOV(focalLength) {
    // FOV = 2 * atan(sensorHeight / (2 * focalLength))
    const sensorHeight = this.config.sensorSize.y;
    return THREE.MathUtils.radToDeg(2 * Math.atan(sensorHeight / (2 * focalLength)));
  }
  
  _fovToFocalLength(fov) {
    const sensorHeight = this.config.sensorSize.y;
    return sensorHeight / (2 * Math.tan(THREE.MathUtils.degToRad(fov) / 2));
  }
  
  /**
   * Initialize post-processing effects
   */
  initEffects(composer, renderTarget) {
    this.config.composer = composer;
    this.config.renderTarget = renderTarget;
    
    // Vignette pass
    if (this.config.enableVignette) {
      this._createVignettePass();
    }
    
    // Chromatic aberration pass
    if (this.config.enableChromaticAberration) {
      this._createChromaticAberrationPass();
    }
    
    // Bokeh/Depth of field pass
    if (this.config.enableBokeh) {
      this._createBokehPass();
    }
  }
  
  _createVignettePass() {
    // Simple vignette via shader
    const vignetteShader = {
      uniforms: {
        tDiffuse: { value: null },
        amount: { value: this.config.vignetteAmount },
        aspect: { value: this.config.aspectRatio },
        focalLength: { value: this.config.focalLength }
      },
      vertexShader: `
        varying vec2 vUv;
        void main() {
          vUv = uv;
          gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
        }
      `,
      fragmentShader: `
        uniform sampler2D tDiffuse;
        uniform float amount;
        uniform float aspect;
        uniform float focalLength;
        varying vec2 vUv;
        
        void main() {
          vec4 color = texture2D(tDiffuse, vUv);
          
          // Elliptical vignette based on sensor aspect
          vec2 center = vec2(0.5, 0.5);
          vec2 uv = (vUv - center) * vec2(aspect, 1.0);
          float dist = length(uv) * 2.0;
          
          // Wider lenses have stronger vignette
          float lensFactor = 50.0 / focalLength;
          float vignette = smoothstep(0.4, 1.0, dist * lensFactor);
          vignette = pow(vignette, 1.5);
          
          color.rgb *= mix(1.0, 0.0, vignette * amount);
          
          gl_FragColor = color;
        }
      `
    };
    
    this.vignettePass = new THREE.ShaderPass(vignetteShader);
    this.vignettePass.renderToScreen = false;
  }
  
  _createChromaticAberrationPass() {
    const caShader = {
      uniforms: {
        tDiffuse: { value: null },
        amount: { value: this.config.chromaticAmount },
        focalLength: { value: this.config.focalLength }
      },
      vertexShader: `
        varying vec2 vUv;
        void main() {
          vUv = uv;
          gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
        }
      `,
      fragmentShader: `
        uniform sampler2D tDiffuse;
        uniform float amount;
        uniform float focalLength;
        varying vec2 vUv;
        
        void main() {
          vec2 center = vec2(0.5, 0.5);
          vec2 offset = (vUv - center) * amount * (50.0 / focalLength);
          
          float r = texture2D(tDiffuse, vUv + offset).r;
          float g = texture2D(tDiffuse, vUv).g;
          float b = texture2D(tDiffuse, vUv - offset).b;
          
          gl_FragColor = vec4(r, g, b, 1.0);
        }
      `
    };
    
    this.chromaticPass = new THREE.ShaderPass(caShader);
    this.chromaticPass.renderToScreen = false;
  }
  
  _createBokehPass() {
    // Use Three.js BokehPass if available, otherwise custom
    try {
      const { BokehPass } = require('three/examples/jsm/postprocessing/BokehPass.js');
      
      this.bokehPass = new BokehPass({
        focus: this.config.focusDistance,
        aperture: this.config.aperture,
        maxblur: 0.015,
        width: this.config.renderTarget ? this.config.renderTarget.width : window.innerWidth,
        height: this.config.renderTarget ? this.config.renderTarget.height : window.innerHeight
      });
      this.bokehPass.renderToScreen = false;
    } catch (e) {
      console.warn('BokehPass not available, using custom DoF');
      this._createCustomDoFPass();
    }
  }
  
  _createCustomDoFPass() {
    // Custom depth of field using depth texture
    const dofShader = {
      uniforms: {
        tDiffuse: { value: null },
        tDepth: { value: null },
        focus: { value: this.config.focusDistance },
        aperture: { value: this.config.aperture },
        maxBlur: { value: 0.015 },
        focalLength: { value: this.config.focalLength },
        sensorSize: { value: this.config.sensorSize },
        near: { value: this.camera.near },
        far: { value: this.camera.far }
      },
      vertexShader: `
        varying vec2 vUv;
        void main() {
          vUv = uv;
          gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
        }
      `,
      fragmentShader: `
        uniform sampler2D tDiffuse;
        uniform sampler2D tDepth;
        uniform float focus;
        uniform float aperture;
        uniform float maxBlur;
        uniform float focalLength;
        uniform vec2 sensorSize;
        uniform float near;
        uniform float far;
        varying vec2 vUv;
        
        // Linearize depth
        float linearizeDepth(float d) {
          return (2.0 * near * far) / (far + near - d * (far - near));
        }
        
        // Circle of confusion
        float coc(float depth) {
          float A = focalLength * focalLength / (aperture * (focus - focalLength));
          return abs(A * (focus - depth) / depth);
        }
        
        void main() {
          float depth = linearizeDepth(texture2D(tDepth, vUv).r);
          float blurSize = coc(depth) * maxBlur;
          
          if (blurSize < 0.001) {
            gl_FragColor = texture2D(tDiffuse, vUv);
            return;
          }
          
          // Poisson disk sampling for bokeh
          vec3 color = vec3(0.0);
          float total = 0.0;
          
          // 12-sample poisson disk
          vec2 samples[12];
          samples[0] = vec2(-0.326212, -0.40581);
          samples[1] = vec2(-0.840144, -0.07358);
          samples[2] = vec2(-0.695914, 0.457137);
          samples[3] = vec2(-0.203345, 0.620716);
          samples[4] = vec2(0.96234, -0.194983);
          samples[5] = vec2(0.473434, -0.480026);
          samples[6] = vec2(0.519456, 0.767022);
          samples[6] = vec2(0.185461, -0.893124);
          samples[7] = vec2(0.507431, 0.064425);
          samples[8] = vec2(0.896423, 0.412458);
          samples[9] = vec2(-0.32194, -0.932615);
          samples[10] = vec2(-0.791559, -0.59771);
          
          for (int i = 0; i < 12; i++) {
            vec2 offset = samples[i] * blurSize * 0.01;
            color += texture2D(tDiffuse, vUv + offset).rgb;
            total += 1.0;
          }
          
          color /= total;
          gl_FragColor = vec4(color, 1.0);
        }
      `
    };
    
    this.depthPass = new THREE.ShaderPass(dofShader);
    this.depthPass.renderToScreen = false;
  }
  
  /**
   * Main update loop
   */
  update(dt, time) {
    // Update physics
    this.physics.update(dt);
    
    // Update lens interpolation
    this._updateLens(dt);
    
    // Update shake
    this._updateShake(dt);
    
    // Update effect uniforms
    this._updateEffectUniforms(time);
  }
  
  _updateLens(dt) {
    // Focal length interpolation (zoom)
    const zoomDiff = this.targetFocalLength - this.currentFocalLength;
    this.currentFocalLength += zoomDiff * Math.min(1, dt * 3.0);
    
    // Update camera FOV
    this.camera.fov = this._focalLengthToFOV(this.currentFocalLength);
    this.camera.updateProjectionMatrix();
    
    // Aperture interpolation
    const apertureDiff = this.targetAperture - this.currentAperture;
    this.currentAperture += apertureDiff * Math.min(1, dt * 5.0);
    
    // Update focus distance (from physics)
    this.camera.focus = this.physics.focusDistance;
  }
  
  _updateShake(dt) {
    if (this.shakeIntensity > 0.0001) {
      this.shakeIntensity *= this.shakeDecay;
      
      this.shakeOffset.set(
        (Math.random() - 0.5) * this.shakeIntensity * 0.01,
        (Math.random() - 0.5) * this.shakeIntensity * 0.01,
        (Math.random() - 0.5) * this.shakeIntensity * 0.005
      );
      
      this.shakeRotation.set(
        (Math.random() - 0.5) * this.shakeIntensity * 0.001,
        (Math.random() - 0.5) * this.shakeIntensity * 0.001,
        (Math.random() - 0.5) * this.shakeIntensity * 0.0005
      );
    } else {
      this.shakeIntensity = 0;
      this.shakeOffset.set(0, 0, 0);
      this.shakeRotation.set(0, 0, 0);
    }
  }
  
  _updateEffectUniforms(time) {
    if (this.vignettePass) {
      this.vignettePass.uniforms.focalLength.value = this.currentFocalLength;
      this.vignettePass.uniforms.amount.value = this.config.vignetteAmount * (50 / this.currentFocalLength);
    }
    
    if (this.chromaticPass) {
      this.chromaticPass.uniforms.focalLength.value = this.currentFocalLength;
    }
    
    if (this.bokehPass) {
      this.bokehPass.uniforms.focus.value = this.camera.focus;
      this.bokehPass.uniforms.aperture.value = this.currentAperture;
    }
    
    if (this.depthPass) {
      this.depthPass.uniforms.focus.value = this.camera.focus;
      this.depthPass.uniforms.aperture.value = this.currentAperture;
      this.depthPass.uniforms.focalLength.value = this.currentFocalLength;
    }
  }
  
  /**
   * Transition to a cinematic shot
   */
  transitionTo(shot, duration = null) {
    const shots = CinematicCamera.shots;
    const target = shots[shot];
    
    if (!target) {
      console.warn(`Shot "${shot}" not found`);
      return;
    }
    
    this.transitionDuration = duration || target.duration || 2.0;
    this.transitionStartTime = 0;
    this.isTransitioning = true;
    
    this.transitionFrom = {
      position: this.physics.position.clone(),
      rotation: this.physics.rotation.clone(),
      focus: this.physics.focusDistance,
      focalLength: this.currentFocalLength,
      aperture: this.currentAperture
    };
    
    this.transitionTo = {
      position: target.position.clone(),
      rotation: target.rotation.clone(),
      focus: target.focus,
      focalLength: target.focalLength,
      aperture: target.aperture || this.currentAperture
    };
    
    // Set physics targets
    this.physics.setTargetPosition(this.transitionTo.position);
    this.physics.setTargetRotation(this.transitionTo.rotation);
    this.physics.setTargetFocus(this.transitionTo.focus);
    this.targetFocalLength = this.transitionTo.focalLength;
    this.targetAperture = this.transitionTo.aperture;
    this.physics.setLookAt(target.lookAt || new THREE.Vector3(0, 0.15, 0));
    
    return this.transitionDuration;
  }
  
  /**
   * Update transition (call in render loop)
   */
  updateTransition(dt) {
    if (!this.isTransitioning) return false;
    
    this.transitionStartTime += dt;
    const progress = Math.min(1, this.transitionStartTime / this.transitionDuration);
    const eased = this.transitionEasing(progress);
    
    // Check if physics settled
    const physicsSettled = this.physics.positionSpring.x.isSettled &&
                          this.physics.positionSpring.y.isSettled &&
                          this.physics.positionSpring.z.isSettled &&
                          this.physics.rotationSpring.x.isSettled &&
                          this.physics.rotationSpring.y.isSettled &&
                          this.physics.rotationSpring.z.isSettled &&
                          this.physics.focusSpring.isSettled &&
                          Math.abs(this.currentFocalLength - this.targetFocalLength) < 0.5;
    
    if (progress >= 1.0 && physicsSettled) {
      this.isTransitioning = false;
      return true; // Transition complete
    }
    
    return false;
  }
  
  /**
   * Add camera shake (for dramatic moments)
   */
  shake(intensity = 0.02) {
    this.shakeIntensity = Math.max(this.shakeIntensity, intensity);
  }
  
  /**
   * Set lens parameters directly
   */
  setLens(focalLength, aperture, focusDistance) {
    if (focalLength !== undefined) {
      this.targetFocalLength = THREE.MathUtils.clamp(focalLength, this.config.minFocalLength, this.config.maxFocalLength);
    }
    if (aperture !== undefined) {
      this.targetAperture = THREE.MathUtils.clamp(aperture, this.config.minAperture, this.config.maxAperture);
    }
    if (focusDistance !== undefined) {
      this.physics.setTargetFocus(focusDistance);
    }
  }
  
  /**
   * Get current lens state
   */
  getLensState() {
    return {
      focalLength: this.currentFocalLength,
      targetFocalLength: this.targetFocalLength,
      aperture: this.currentAperture,
      targetAperture: this.targetAperture,
      focusDistance: this.camera.focus,
      fov: this.camera.fov,
      hyperfocal: this._calculateHyperfocal()
    };
  }
  
  _calculateHyperfocal() {
    // Hyperfocal distance = f^2 / (N * c) + f
    // f = focal length, N = aperture, c = circle of confusion (0.03mm for full frame)
    const f = this.currentFocalLength / 1000; // Convert to meters
    const N = this.currentAperture;
    const c = 0.00003; // 0.03mm
    return (f * f) / (N * c) + f;
  }
  
  /**
   * Get depth of field range
   */
  getDOFRange() {
    const H = this._calculateHyperfocal();
    const f = this.camera.focus;
    
    if (f >= H) {
      return { near: H / 2, far: Infinity };
    }
    
    const near = (H * f) / (H + f);
    const far = (H * f) / (H - f);
    
    return { near, far };
  }
  
  /**
   * Cinematic shot definitions
   */
  static shots = {
    // Establishing: wide product shot
    establishing: {
      name: 'Establishing',
      position: new THREE.Vector3(0, 0.35, 1.2),
      rotation: new THREE.Euler(-0.08, 0, 0),
      lookAt: new THREE.Vector3(0, 0.15, 0),
      focus: 1.0,
      focalLength: 35,
      aperture: 4.0,
      duration: 3.5,
      description: 'Wide product shot, full invitation in frame'
    },
    
    // Hero: 45-degree angle, classic beauty shot
    hero: {
      name: 'Hero',
      position: new THREE.Vector3(0.25, 0.28, 0.65),
      rotation: new THREE.Euler(-0.15, -0.25, 0),
      lookAt: new THREE.Vector3(0, 0.12, 0),
      focus: 0.45,
      focalLength: 50,
      aperture: 2.8,
      duration: 3.0,
      description: 'Classic 45° hero angle'
    },
    
    // Cover texture macro
    coverTexture: {
      name: 'Cover Texture',
      position: new THREE.Vector3(0.08, 0.18, 0.22),
      rotation: new THREE.Euler(-0.2, -0.1, 0),
      lookAt: new THREE.Vector3(0.05, 0.15, 0),
      focus: 0.18,
      focalLength: 85,
      aperture: 2.0,
      duration: 2.5,
      description: 'Paper texture and foil catch-light'
    },
    
    // Foil stamping extreme close-up
    foilDetail: {
      name: 'Foil Detail',
      position: new THREE.Vector3(0.03, 0.12, 0.12),
      rotation: new THREE.Euler(-0.1, 0, 0),
      lookAt: new THREE.Vector3(0.02, 0.1, 0),
      focus: 0.08,
      focalLength: 135,
      aperture: 1.8,
      duration: 3.0,
      description: 'Gold foil crystalline structure'
    },
    
    // Embossing with raking light
    embossDetail: {
      name: 'Emboss Detail',
      position: new THREE.Vector3(-0.05, 0.15, 0.15),
      rotation: new THREE.Euler(-0.25, 0.15, 0),
      lookAt: new THREE.Vector3(-0.03, 0.12, 0),
      focus: 0.12,
      focalLength: 100,
      aperture: 2.8,
      duration: 2.5,
      description: 'Embossed tool marks under raking light'
    },
    
    // Edge gilding
    edgeGild: {
      name: 'Edge Gilding',
      position: new THREE.Vector3(0.12, 0.1, 0.08),
      rotation: new THREE.Euler(-0.05, -0.4, 0),
      lookAt: new THREE.Vector3(0.1, 0.08, 0),
      focus: 0.1,
      focalLength: 85,
      aperture: 2.2,
      duration: 2.0,
      description: 'Burnished gold edge facets'
    },
    
    // Inner spread reveal
    spreadReveal: {
      name: 'Spread Reveal',
      position: new THREE.Vector3(0, 0.22, 0.5),
      rotation: new THREE.Euler(-0.12, 0, 0),
      lookAt: new THREE.Vector3(0, 0.18, 0),
      focus: 0.4,
      focalLength: 50,
      aperture: 3.2,
      duration: 2.5,
      description: 'Opened invitation, inner pages'
    },
    
    // Final hold
    finalHold: {
      name: 'Final Hold',
      position: new THREE.Vector3(0.05, 0.25, 0.55),
      rotation: new THREE.Euler(-0.1, -0.05, 0),
      lookAt: new THREE.Vector3(0, 0.18, 0),
      focus: 0.42,
      focalLength: 55,
      aperture: 3.5,
      duration: 999,
      description: 'Elegant hold, subtle drift'
    }
  };
  
  /**
   * Get Three.js camera for rendering
   */
  getCamera() {
    return this.camera;
  }
  
  /**
   * Get physics for external control
   */
  getPhysics() {
    return this.physics;
  }
  
  /**
   * Get effect passes for composer
   */
  getEffectPasses() {
    const passes = [];
    if (this.vignettePass) passes.push(this.vignettePass);
    if (this.chromaticPass) passes.push(this.chromaticPass);
    if (this.bokehPass) passes.push(this.bokehPass);
    if (this.depthPass) passes.push(this.depthPass);
    return passes;
  }
  
  /**
   * Resize (call on window resize)
   */
  setSize(width, height) {
    this.config.aspectRatio = width / height;
    this.camera.aspect = width / height;
    this.camera.updateProjectionMatrix();
    
    if (this.vignettePass) {
      this.vignettePass.uniforms.aspect.value = width / height;
    }
    
    if (this.bokehPass && this.bokehPass.uniforms) {
      this.bokehPass.uniforms.resolution.value.set(width, height);
    }
  }
  
  dispose() {
    this.physics = null;
    this.camera = null;
    
    if (this.vignettePass) this.vignettePass.dispose();
    if (this.chromaticPass) this.chromaticPass.dispose();
    if (this.bokehPass) this.bokehPass.dispose();
    if (this.depthPass) this.depthPass.dispose();
  }
}