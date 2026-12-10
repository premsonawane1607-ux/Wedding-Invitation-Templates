/**
 * OpeningSequence — Cinematic opening choreography for luxury wedding invitation
 * Product shot → Hero angle → Cover macro → Foil detail → Emboss detail → Edge gild → Spread reveal
 * Each shot is a professional camera move with focus pulls, lens changes, and lighting cues
 * Enhanced for photographic plates system with real photographic assets
 */

import * as THREE from 'three';

// Use global GSAP (loaded via script tag)
const gsap = window.gsap;

export class OpeningSequence {
  constructor(config = {}) {
    this.config = {
      // References
      book: config.book,
      camera: config.camera,
      focusPull: config.focusPull,
      lighting: config.lighting,
      environmentProbe: config.environmentProbe,
      photographicPlates: config.photographicPlates,
      
      // Timing
      shotDurations: config.shotDurations || {},
      transitionDurations: config.transitionDurations || {},
      
      // Behavior
      autoPlay: config.autoPlay !== false,
      loop: config.loop || false,
      pauseAtEnd: config.pauseAtEnd !== false,
      
      // Callbacks
      onShotStart: config.onShotStart || null,
      onShotComplete: config.onShotComplete || null,
      onComplete: config.onComplete || null,
      onProgress: config.onProgress || null
    };
    
    this.shots = [];
    this.currentShotIndex = -1;
    this.isPlaying = false;
    this.isPaused = false;
    this.timeline = null;
    this.progress = 0;
    
    this._defineShots();
    this._buildTimeline();
  }
  
  _defineShots() {
    const camShots = this.config.camera.constructor.shots;
    
    this.shots = [
      // SHOT 1: Establishing - Wide product shot
      {
        id: 'establishing',
        name: 'Establishing Shot',
        cameraShot: 'establishing',
        duration: 4.0,
        transition: 1.2,
        focusPull: true,
        lightingCue: 'establishing',
        description: 'Full invitation in frame, closed, centered',
        plates: ['palaceExterior'],
        onStart: () => this._onShotStart('establishing'),
        onComplete: () => this._onShotComplete('establishing')
      },
      
      // SHOT 2: Hero - Classic 45° angle
      {
        id: 'hero',
        name: 'Hero Angle',
        cameraShot: 'hero',
        duration: 3.5,
        transition: 1.5,
        focusPull: true,
        lightingCue: 'hero',
        description: 'Classic 45° beauty shot, foil catches key light',
        plates: ['palaceGate', 'palaceArchitecture'],
        onStart: () => this._onShotStart('hero'),
        onComplete: () => this._onShotComplete('hero')
      },
      
      // SHOT 3: Cover Texture - Paper fiber macro
      {
        id: 'coverTexture',
        name: 'Cover Texture',
        cameraShot: 'coverTexture',
        duration: 3.0,
        transition: 1.5,
        focusPull: true,
        lightingCue: 'macro',
        description: 'Paper linen weave, subtle foil shimmer',
        plates: ['palaceArchitecture', 'palaceArchitectureDetail'],
        onStart: () => this._onShotStart('coverTexture'),
        onComplete: () => this._onShotComplete('coverTexture')
      },
      
      // SHOT 4: Foil Detail - Extreme close-up
      {
        id: 'foilDetail',
        name: 'Foil Detail',
        cameraShot: 'foilDetail',
        duration: 3.5,
        transition: 1.8,
        focusPull: true,
        lightingCue: 'foilMacro',
        description: 'Gold foil crystalline structure, micro-facets',
        plates: ['palaceArchitectureDetail', 'goldFoil'],
        onStart: () => this._onShotStart('foilDetail'),
        onComplete: () => this._onShotComplete('foilDetail')
      },
      
      // SHOT 5: Emboss Detail - Raking light
      {
        id: 'embossDetail',
        name: 'Emboss Detail',
        cameraShot: 'embossDetail',
        duration: 3.0,
        transition: 1.5,
        focusPull: true,
        lightingCue: 'embossMacro',
        description: 'Embossed tool marks under raking accent light',
        plates: ['palaceArchitectureDetail', 'embossDetail'],
        onStart: () => this._onShotStart('embossDetail'),
        onComplete: () => this._onShotComplete('embossDetail')
      },
      
      // SHOT 6: Edge Gilding - Burnished edges
      {
        id: 'edgeGild',
        name: 'Edge Gilding',
        cameraShot: 'edgeGild',
        duration: 2.5,
        transition: 1.2,
        focusPull: true,
        lightingCue: 'edgeMacro',
        description: 'Burnished gold edge facets, three exposed sides',
        plates: ['edgeGild', 'goldFoil'],
        onStart: () => this._onShotStart('edgeGild'),
        onComplete: () => this._onShotComplete('edgeGild')
      },
      
      // SHOT 7: Opening - Book opens
      {
        id: 'opening',
        name: 'Opening',
        cameraShot: 'hero', // Return to hero angle
        duration: 4.0,
        transition: 1.0,
        focusPull: true,
        lightingCue: 'opening',
        description: 'Covers rotate on hinges, pages fan naturally',
        plates: ['palaceGate', 'palaceGateClose', 'courtyardWide'],
        onStart: () => this._onOpeningStart(),
        onUpdate: (progress) => this._onOpeningUpdate(progress),
        onComplete: () => this._onOpeningComplete()
      },
      
      // SHOT 8: Courtyard Reveal
      {
        id: 'courtyardReveal',
        name: 'Courtyard Reveal',
        cameraShot: 'hero',
        duration: 3.0,
        transition: 1.5,
        focusPull: true,
        lightingCue: 'courtyard',
        description: 'Courtyard gardens and mandap view revealed',
        plates: ['courtyardMandap', 'palaceGarden', 'courtyardWide'],
        onStart: () => this._onShotStart('courtyardReveal'),
        onComplete: () => this._onShotComplete('courtyardReveal')
      },
      
      // SHOT 8b: Floral Details
      {
        id: 'floralDetails',
        name: 'Floral Details',
        cameraShot: 'coverTexture',
        duration: 3.0,
        transition: 1.5,
        focusPull: true,
        lightingCue: 'floral',
        description: 'Floral arrangements and rose details',
        plates: ['floralWide', 'floralPortrait', 'roseCloseup', 'rosePetalsScattered'],
        onStart: () => this._onShotStart('floralDetails'),
        onComplete: () => this._onShotComplete('floralDetails')
      },
      
      // SHOT 8c: Mandap Reveal
      {
        id: 'mandapReveal',
        name: 'Mandap Reveal',
        cameraShot: 'hero',
        duration: 3.0,
        transition: 1.5,
        focusPull: true,
        lightingCue: 'mandap',
        description: 'Wedding mandap with floral decoration',
        plates: ['weddingMandap', 'mandapDetail'],
        onStart: () => this._onShotStart('mandapReveal'),
        onComplete: () => this._onShotComplete('mandapReveal')
      },
      
      // SHOT 9: Spread Reveal - Inner pages
      {
        id: 'spreadReveal',
        name: 'Spread Reveal',
        cameraShot: 'spreadReveal',
        duration: 3.5,
        transition: 1.8,
        focusPull: true,
        lightingCue: 'spread',
        description: 'Opened invitation, inner pages, content visible',
        plates: ['spreadReveal', 'finalInvitation'],
        onStart: () => this._onShotStart('spreadReveal'),
        onComplete: () => this._onShotComplete('spreadReveal')
      },
      
      // SHOT 10: Final Hold - Elegant drift
      {
        id: 'finalHold',
        name: 'Final Hold',
        cameraShot: 'finalHold',
        duration: 999, // Infinite hold
        transition: 2.5,
        focusPull: false,
        lightingCue: 'final',
        description: 'Subtle organic drift, breathing depth of field',
        plates: ['finalInvitation', 'envelope', 'waxSeal'],
        onStart: () => this._onShotStart('finalHold'),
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
        this._executeShot(shot, index === 0); // First shot instant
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
    
    // Execute camera transition
    const transitionDuration = instant ? 0 : (shot.transition || 1.0);
    this.config.camera.transitionTo(shot.cameraShot, transitionDuration);
    
    // Execute focus pull
    if (shot.focusPull && this.config.focusPull) {
      const camShot = this.config.camera.constructor.shots[shot.cameraShot];
      if (camShot) {
        this.config.focusPull.pullToMark(shot.cameraShot, instant);
      }
    }
    
    // Execute lighting cue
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
        gsap.to(plate.material, { opacity: 0, duration: 0.8, ease: 'power2.out' });
      }
    });
    
    // Show requested plates with staggered entrance
    plateIds.forEach((plateId, index) => {
      const plate = this.config.photographicPlates[plateId];
      if (plate && plate.material) {
        gsap.to(plate.material, { 
          opacity: 1, 
          duration: 1.2, 
          delay: index * 0.15,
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
      establishing: () => {
        this.config.lighting.setAccentLight(0, true, { intensity: 15 });
        this.config.lighting.setAccentLight(1, true, { intensity: 10 });
        if (this.config.lighting.volumetricLights.length) {
          this.config.lighting.setVolumetricLights(true);
        }
      },
      hero: () => {
        this.config.lighting.setAccentLight(0, true, { intensity: 18 });
        this.config.lighting.setAccentLight(1, true, { intensity: 8 });
      },
      macro: () => {
        this.config.lighting.setAccentLight(0, true, { intensity: 25, position: new THREE.Vector3(0.2, 0.3, 0.35) });
        this.config.lighting.setAccentLight(1, false);
      },
      foilMacro: () => {
        this.config.lighting.setAccentLight(0, true, { 
          intensity: 30, 
          position: new THREE.Vector3(0.15, 0.25, 0.3),
          target: new THREE.Vector3(0.05, 0.1, 0)
        });
        this.config.lighting.setAccentLight(1, true, { 
          intensity: 12, 
          position: new THREE.Vector3(-0.1, 0.2, 0.35),
          target: new THREE.Vector3(-0.05, 0.1, 0)
        });
      },
      embossMacro: () => {
        this.config.lighting.setAccentLight(0, true, { 
          intensity: 35, 
          position: new THREE.Vector3(-0.2, 0.4, 0.4),
          target: new THREE.Vector3(-0.05, 0.12, 0),
          angle: Math.PI / 16,
          penumbra: 0.2
        });
      },
      edgeMacro: () => {
        this.config.lighting.setAccentLight(0, true, { 
          intensity: 28, 
          position: new THREE.Vector3(0.35, 0.25, 0.2),
          target: new THREE.Vector3(0.1, 0.08, 0),
          angle: Math.PI / 10
        });
      },
      floral: () => {
        this.config.lighting.setAccentLight(0, true, { intensity: 22, color: 0xfff5e6 });
        this.config.lighting.setAccentLight(1, true, { intensity: 10, color: 0xffd4a0 });
      },
      courtyard: () => {
        this.config.lighting.setAccentLight(0, true, { intensity: 20 });
        this.config.lighting.setAccentLight(1, true, { intensity: 12 });
      },
      mandap: () => {
        this.config.lighting.setAccentLight(0, true, { intensity: 24, color: 0xfff0dc });
        this.config.lighting.setAccentLight(1, true, { intensity: 14, color: 0xffd9a0 });
      },
      floral: () => {
        this.config.lighting.setAccentLight(0, true, { intensity: 22, color: 0xfff5e6 });
        this.config.lighting.setAccentLight(1, true, { intensity: 12, color: 0xffe8c0 });
      },
      spread: () => {
        this.config.lighting.setAccentLight(0, true, { intensity: 18, position: new THREE.Vector3(0.2, 0.3, 0.4) });
        this.config.lighting.setAccentLight(1, true, { intensity: 18, position: new THREE.Vector3(-0.2, 0.3, 0.4) });
      },
      opening: () => {
        this.config.lighting.setAccentLight(0, true, { intensity: 20 });
        this.config.lighting.setAccentLight(1, true, { intensity: 15 });
      },
      final: () => {
        this.config.lighting.setAccentLight(0, true, { intensity: 10 });
        this.config.lighting.setAccentLight(1, true, { intensity: 6 });
        if (this.config.lighting.volumetricLights.length) {
          this.config.lighting.setVolumetricLights(false);
        }
      }
    };
    
    if (cues[cue]) cues[cue]();
  }
  
  // Shot callbacks
  _onShotStart(shotId) {
    console.log(`[OpeningSequence] Shot: ${shotId}`);
  }
  
  _onShotComplete(shotId) {
    console.log(`[OpeningSequence] Complete: ${shotId}`);
  }
  
  _onOpeningStart() {
    // Start book opening animation
    if (this.config.book) {
      this.config.book.open(false); // Animated
    }
  }
  
  _onOpeningUpdate(progress) {
    // Sync book opening with shot progress
    if (this.config.book) {
      this.config.book.setOpenProgress(progress);
    }
    
    // Update contact shadows
    if (this.config.lighting) {
      this.config.lighting.updateContactShadows(this.config.book, progress);
    }
    
    // Update environment probe for dynamic reflections
    if (this.config.environmentProbe) {
      this.config.environmentProbe.requestUpdate();
    }
  }
  
  _onOpeningComplete() {
    // Book fully open
    if (this.config.book) {
      this.config.book.setOpenProgress(1, true);
    }
  }
  
  _onSequenceComplete() {
    this.isPlaying = false;
    console.log('[OpeningSequence] Sequence complete');
  }
  
  // -----------------------------------------------------------------
  // Public API
  // -----------------------------------------------------------------
  
  play() {
    if (!this.timeline) return;
    this.isPlaying = true;
    this.isPaused = false;
    this.timeline.play();
  }
  
  pause() {
    if (!this.timeline) return;
    this.isPaused = true;
    this.timeline.pause();
  }
  
  resume() {
    if (!this.timeline || !this.isPaused) return;
    this.isPaused = false;
    this.timeline.resume();
  }
  
  stop() {
    if (!this.timeline) return;
    this.isPlaying = false;
    this.isPaused = false;
    this.timeline.pause();
    this.timeline.progress(0);
    this.currentShotIndex = -1;
  }
  
  seek(progress) {
    if (!this.timeline) return;
    this.timeline.progress(THREE.MathUtils.clamp(progress, 0, 1));
  }
  
  seekToShot(shotId) {
    const index = this.shots.findIndex(s => s.id === shotId);
    if (index === -1) return;
    
    // Calculate progress at shot start
    let progress = 0;
    for (let i = 0; i < index; i++) {
      progress += this.shots[i].duration;
      if (i < this.shots.length - 1) {
        progress += this.shots[i + 1].transition || 1.0;
      }
    }
    progress /= this.timeline.duration();
    
    this.seek(progress);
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
  
  getDuration() {
    return this.timeline ? this.timeline.duration() : 0;
  }
  
  isComplete() {
    return this.progress >= 1.0;
  }
  
  /**
   * Set custom shot durations
   */
  setShotDurations(durations) {
    Object.assign(this.config.shotDurations, durations);
    this._rebuildTimeline();
  }
  
  _rebuildTimeline() {
    if (this.timeline) this.timeline.kill();
    this._buildTimeline();
  }
  
  dispose() {
    if (this.timeline) {
      this.timeline.kill();
      this.timeline = null;
    }
    this.shots = [];
  }
}