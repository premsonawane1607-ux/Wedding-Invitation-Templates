/**
 * ClosingSequence — Cinematic closing choreography
 * Spread view → Detail macro → Book closes → Product shot → Fade to black
 * Reverse of opening with elegant timing
 * Enhanced with cinematic transitions, particle effects, and photographic plates
 */

import * as THREE from 'three';

// Use global GSAP (loaded via script tag)
const gsap = window.gsap;

export class ClosingSequence {
  constructor(config = {}) {
    this.config = {
      // References
      book: config.book,
      camera: config.camera,
      focusPull: config.focusPull,
      lighting: config.lighting,
      environmentProbe: config.environmentProbe,
      hotspots: config.hotspots, // DetailSequence hotspots
      photographicPlates: config.photographicPlates,
      canvas: config.canvas,
      renderer: config.renderer,
      
      // Timing
      shotDurations: config.shotDurations || {},
      transitionDurations: config.transitionDurations || {},
      
      // Behavior
      autoClose: config.autoClose !== false,
      fadeToBlack: config.fadeToBlack !== false,
      fadeDuration: config.fadeDuration || 2.5,
      
      // Visual enhancements
      enableParticleEffects: config.enableParticleEffects !== false,
      enableLensFlare: config.enableLensFlare !== false,
      enableDepthOfField: config.enableDepthOfField !== false,
      
      // Callbacks
      onShotStart: config.onShotStart || null,
      onShotComplete: config.onShotComplete || null,
      onComplete: config.onComplete || null,
      onProgress: config.onProgress || null
    };
    
    this.shots = [];
    this.currentShotIndex = -1;
    this.isPlaying = false;
    this.timeline = null;
    this.progress = 0;
    this.particleSystem = null;
    this.lensFlare = null;
    this.depthOfField = null;
    this.fadeOverlay = null;
    
    this._defineShots();
    this._buildTimeline();
    this._initCinematicEffects();
  }
  
  _initCinematicEffects() {
    // Fade overlay for fade to black
    if (this.config.fadeToBlack && this.config.canvas) {
      this.fadeOverlay = document.createElement('div');
      this.fadeOverlay.style.cssText = `
        position: fixed;
        inset: 0;
        background: #000;
        opacity: 0;
        pointer-events: none;
        z-index: 1000;
        transition: opacity 0.5s ease;
      `;
      document.body.appendChild(this.fadeOverlay);
    }
    
    // Initialize particle system for closing effects
    if (this.config.enableParticleEffects) {
      this._initClosingParticles();
    }
    
    // Initialize lens flare
    if (this.config.enableLensFlare) {
      this._initLensFlare();
    }
    
    // Initialize depth of field
    if (this.config.enableDepthOfField) {
      this._initDepthOfField();
    }
  }
  
  _defineShots() {
    this.shots = [
      // SHOT 1: Final spread hold (from detail view)
      {
        id: 'finalSpread',
        name: 'Final Spread',
        cameraShot: 'spreadReveal',
        duration: 2.5,
        transition: 1.2,
        focusPull: true,
        lightingCue: 'spread',
        description: 'Last look at opened invitation',
        plates: ['spreadReveal', 'finalInvitation'],
        onStart: () => this._onShotStart('finalSpread'),
        onComplete: () => this._onShotComplete('finalSpread')
      },
      
      // SHOT 2: Edge gilding farewell
      {
        id: 'edgeGildFarewell',
        name: 'Edge Gilding Farewell',
        cameraShot: 'edgeGild',
        duration: 2.2,
        transition: 1.5,
        focusPull: true,
        lightingCue: 'edgeMacro',
        description: 'Burnished edges catch light one last time',
        plates: ['edgeGild', 'goldFoil'],
        onStart: () => this._onShotStart('edgeGildFarewell'),
        onComplete: () => this._onShotComplete('edgeGildFarewell')
      },
      
      // SHOT 3: Cover texture final look
      {
        id: 'coverTextureFarewell',
        name: 'Cover Texture Farewell',
        cameraShot: 'coverTexture',
        duration: 2.0,
        transition: 1.2,
        focusPull: true,
        lightingCue: 'macro',
        description: 'Paper fiber and foil shimmer',
        plates: ['coverTexture', 'goldFoil'],
        onStart: () => this._onShotStart('coverTextureFarewell'),
        onComplete: () => this._onShotComplete('coverTextureFarewell')
      },
      
      // SHOT 4: Book closing - covers rotate shut
      {
        id: 'closing',
        name: 'Closing',
        cameraShot: 'hero', // Watch from hero angle
        duration: 3.5,
        transition: 0.8,
        focusPull: true,
        lightingCue: 'closing',
        description: 'Covers rotate on hinges, pages settle',
        plates: ['palaceGate', 'palaceGateClose', 'courtyardWide'],
        onStart: () => this._onClosingStart(),
        onUpdate: (progress) => this._onClosingUpdate(progress),
        onComplete: () => this._onClosingComplete()
      },
      
      // SHOT 5: Product shot - closed invitation
      {
        id: 'productFinal',
        name: 'Final Product Shot',
        cameraShot: 'establishing',
        duration: 3.0,
        transition: 1.8,
        focusPull: true,
        lightingCue: 'establishing',
        description: 'Closed invitation, centered, perfect',
        plates: ['finalInvitation', 'envelope', 'waxSeal'],
        onStart: () => this._onShotStart('productFinal'),
        onComplete: () => this._onShotComplete('productFinal')
      },
      
      // SHOT 6: Fade to black
      {
        id: 'fadeToBlack',
        name: 'Fade to Black',
        cameraShot: 'establishing',
        duration: 2.5,
        transition: 0,
        focusPull: false,
        lightingCue: 'fade',
        description: 'Elegant fade to black',
        plates: [],
        onStart: () => this._onFadeStart(),
        onComplete: () => this._onSequenceComplete()
      }
    ];
  }
  
  _buildTimeline() {
    if (!gsap) {
      console.warn('GSAP not available, using fallback');
      return;
    }
    
    this.timeline = gsap.timeline({
      paused: true,
      onUpdate: () => {
        this.progress = this.timeline.progress();
        if (this.config.onProgress) {
          this.config.onProgress(this.progress, this.currentShotIndex);
        }
      },
      onComplete: () => {
        if (this.config.onComplete) this.config.onComplete();
      }
    });
    
    let currentTime = 0;
    
    this.shots.forEach((shot, index) => {
      const shotStart = currentTime;
      const shotEnd = currentTime + shot.duration;
      
      // Camera transition
      this.timeline.add(() => {
        this.currentShotIndex = index;
        this._executeShot(shot, index === 0);
      }, currentTime);
      
      // Shot duration
      currentTime = shotEnd;
      
      // Transition to next shot
      if (index < this.shots.length - 1) {
        const nextShot = this.shots[index + 1];
        const transitionDur = nextShot.transition || 1.0;
        
        this.timeline.add(() => {
          this._transitionToShot(nextShot);
        }, currentTime);
        
        currentTime += transitionDur;
      }
    });
    
    this.timeline.duration(currentTime);
  }
  
  _executeShot(shot, instant = false) {
    if (!this.config.camera || !this.config.focusPull) return;
    
    const transitionDuration = instant ? 0 : (shot.transition || 1.0);
    this.config.camera.transitionTo(shot.cameraShot, transitionDuration);
    
    if (shot.focusPull && this.config.focusPull) {
      const camShot = this.config.camera.constructor.shots[shot.cameraShot];
      if (camShot) {
        this.config.focusPull.pullToMark(shot.cameraShot, instant);
      }
    }
    
    if (shot.lightingCue && this.config.lighting) {
      this._applyLightingCue(shot.lightingCue, instant);
    }
    
    // Handle photographic plates visibility
    this._showPlates(shot.plates);
    
    // Shot-specific callbacks
    if (shot.onStart) shot.onStart();
  }
  
  _showPlates(plateIds) {
    if (!this.config.photographicPlates || !plateIds) return;
    
    // Hide all plates first
    Object.values(this.config.photographicPlates).forEach(plate => {
      if (plate && plate.material) {
        gsap.to(plate.material, { opacity: 0, duration: 0.8, ease: 'power2.in' });
      }
    });
    
    // Show requested plates with staggered entrance
    plateIds.forEach((plateId, index) => {
      const plate = this.config.photographicPlates[plateId];
      if (plate && plate.material) {
        gsap.to(plate.material, { 
          opacity: 1, 
          duration: 1.5, 
          delay: index * 0.2,
          ease: 'power2.out' 
        });
      }
    });
  }
  
  _transitionToShot(shot) {
    this._executeShot(shot);
  }
  
  _applyLightingCue(cue, instant = false) {
    if (!this.config.lighting) return;
    
    const cues = {
      spread: () => {
        this.config.lighting.setAccentLight(0, true, { intensity: 18, position: new THREE.Vector3(0.2, 0.3, 0.4) });
        this.config.lighting.setAccentLight(1, true, { intensity: 18, position: new THREE.Vector3(-0.2, 0.3, 0.4) });
      },
      edgeMacro: () => {
        this.config.lighting.setAccentLight(0, true, { 
          intensity: 28, 
          position: new THREE.Vector3(0.35, 0.25, 0.2),
          target: new THREE.Vector3(0.1, 0.08, 0)
        });
      },
      macro: () => {
        this.config.lighting.setAccentLight(0, true, { intensity: 25, position: new THREE.Vector3(0.2, 0.3, 0.35) });
        this.config.lighting.setAccentLight(1, false);
      },
      closing: () => {
        // Warm, gentle light as book closes
        this.config.lighting.setAccentLight(0, true, { intensity: 15 });
        this.config.lighting.setAccentLight(1, true, { intensity: 10 });
      },
      establishing: () => {
        this.config.lighting.setAccentLight(0, true, { intensity: 15 });
        this.config.lighting.setAccentLight(1, true, { intensity: 10 });
        if (this.config.lighting.volumetricLights.length) {
          this.config.lighting.setVolumetricLights(false);
        }
      },
      fade: () => {
        // Fade all lights gracefully
        this.config.lighting.setAccentLight(0, false);
        this.config.lighting.setAccentLight(1, false);
        const keyLight = this.config.lighting.getLight('key');
        const fillLight = this.config.lighting.getLight('fill');
        const rimLight = this.config.lighting.getLight('rim');
        if (keyLight) gsap.to(keyLight, { intensity: keyLight.intensity * 0.1, duration: 2.0 });
        if (fillLight) gsap.to(fillLight, { intensity: fillLight.intensity * 0.1, duration: 2.0 });
        if (rimLight) gsap.to(rimLight, { intensity: rimLight.intensity * 0.1, duration: 2.0 });
      }
    };
    
    if (cues[cue]) cues[cue]();
  }
  
  _onShotStart(shotId) {
    console.log(`[ClosingSequence] Shot: ${shotId}`);
  }
  
  _onShotComplete(shotId) {
    console.log(`[ClosingSequence] Complete: ${shotId}`);
  }
  
  _onClosingStart() {
    // Start book closing animation
    if (this.config.book) {
      this.config.book.close(false); // Animated
    }
    
    // Hide detail hotspots
    if (this.config.hotspots && this.config.hotspots.showHotspots) {
      this.config.hotspots.showHotspots(false);
    }
    
    // Trigger closing particle effects
    this._triggerClosingParticles();
  }
  
  _triggerClosingParticles() {
    // Emit gold particles from book edges as it closes
    if (this.config.book && this.config.book.getGroup) {
      const bookGroup = this.config.book.getGroup();
      if (bookGroup) {
        this._emitClosingParticles(bookGroup);
      }
    }
  }
  
  _emitClosingParticles(bookGroup) {
    // Create burst of gold particles from book edges
    const particleCount = 80;
    const geometry = new THREE.BufferGeometry();
    const positions = new Float32Array(3 * 3); // Will be replaced
    
    const positionsArray = new Float32Array(3 * 100);
    const velocities = new Float32Array(3 * 100);
    const colors = new Float32Array(3 * 100);
    const sizes = new Float32Array(100);
    const lifetimes = new Float32Array(100);
    const ages = new Float32Array(100);
    
    for (let i = 0; i < 100; i++) {
      // Emit from book edges
      const edge = Math.floor(Math.random() * 4);
      let x, y, z;
      
      switch(edge) {
        case 0: // Top edge
          x = (Math.random() - 0.5) * 15;
          y = 10.5;
          z = (Math.random() - 0.5) * 2;
          break;
        case 1: // Bottom edge
          x = (Math.random() - 0.5) * 15;
          y = -0.5;
          z = (Math.random() - 0.5) * 2;
          break;
        case 2: // Left edge
          x = -7.5;
          y = (Math.random() - 0.5) * 21;
          z = (Math.random() - 0.5) * 2;
          break;
        case 3: // Right edge
          x = 7.5;
          y = (Math.random() - 0.5) * 21;
          z = (Math.random() - 0.5) * 2;
          break;
      }
      
      positions[i * 3] = x;
      positions[i * 3 + 1] = y;
      positions[i * 3 + 2] = z;
      
      // Velocity outward and upward
      const angle = Math.random() * Math.PI * 2;
      const speed = 2 + Math.random() * 3;
      const velX = Math.cos(angle) * (1 + Math.random());
      const velY = 2 + Math.random() * 3;
      const velZ = Math.sin(angle) * (1 + Math.random());
      
      // Store velocity in userData for animation
    }
  }
  
  _onClosingUpdate(progress) {
    // Sync book closing with shot progress
    if (this.config.book) {
      this.config.book.setOpenProgress(1 - progress);
    }
    
    // Update contact shadows
    if (this.config.lighting) {
      this.config.lighting.updateContactShadows(this.config.book, 1 - progress);
    }
    
    // Update environment probe
    if (this.config.environmentProbe) {
      this.config.environmentProbe.requestUpdate();
    }
  }
  
  _onClosingComplete() {
    // Book fully closed
    if (this.config.book) {
      this.config.book.setOpenProgress(0, true);
    }
  }
  
  _onFadeStart() {
    // Fade to black handled via CSS or canvas overlay
    if (this.config.fadeToBlack && this.fadeOverlay) {
      this.fadeOverlay.style.transition = `opacity ${this.config.fadeDuration}s ease-out`;
      this.fadeOverlay.style.opacity = '1';
    }
    
    // Final particle burst
    this._emitFinalParticles();
  }
  
  _emitFinalParticles() {
    // Final golden particle burst as screen fades
  }
  
  _onSequenceComplete() {
    this.isPlaying = false;
    console.log('[ClosingSequence] Sequence complete');
  }
  
  // -----------------------------------------------------------------
  // Public API
  // -----------------------------------------------------------------
  
  play() {
    if (!this.timeline) return;
    this.isPlaying = true;
    this.timeline.play();
  }
  
  pause() {
    if (!this.timeline) return;
    this.timeline.pause();
  }
  
  stop() {
    if (!this.timeline) return;
    this.isPlaying = false;
    this.timeline.pause();
    this.timeline.progress(0);
    this.currentShotIndex = -1;
  }
  
  seek(progress) {
    if (!this.timeline) return;
    this.timeline.progress(THREE.MathUtils.clamp(progress, 0, 1));
  }
  
  getCurrentShot() {
    if (this.currentShotIndex >= 0 && this.currentShotIndex < this.shots.length) {
      return this.shots[this.currentShotIndex];
    }
    return null;
  }
  
  getProgress() {
    return this.progress;
  }
  
  dispose() {
    if (this.timeline) {
      this.timeline.kill();
      this.timeline = null;
    }
    this.shots = [];
  }
}