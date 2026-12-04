/**
 * FocusPull — Cinematic focus pulling with realistic lens behavior
 * Simulates focus breathing, focus shift, and smooth focus transitions
 */

import * as THREE from 'three';
import { SpringDamper } from '../physics/SpringDamper.js';

export class FocusPull {
  constructor(config = {}) {
    this.config = {
      // Lens properties
      focalLength: config.focalLength || 85,
      aperture: config.aperture || 2.8,
      sensorSize: config.sensorSize || new THREE.Vector2(36, 24),
      
      // Focus mechanics
      minFocus: config.minFocus || 0.15,
      maxFocus: config.maxFocus || Infinity,
      focusBreathing: config.focusBreathing !== false,
      focusShift: config.focusShift !== false,
      
      // Pull mechanics
      pullStiffness: config.pullStiffness || 300,
      pullDamping: config.pullDamping || 35,
      pullMass: config.pullMass || 0.15,
      
      // Follow focus marks (for repeatable pulls)
      marks: config.marks || new Map()
    };
    
    this.currentFocus = config.initialFocus || 1.0;
    this.targetFocus = config.initialFocus || 1.0;
    this.focusVelocity = 0;
    
    // Spring for smooth pulling
    this.spring = new SpringDamper({
      stiffness: this.config.pullStiffness,
      damping: this.config.pullDamping,
      mass: this.config.pullMass,
      initialPosition: this.currentFocus,
      initialTarget: this.targetFocus
    });
    
    // Breathing compensation
    this.breathingOffset = 0;
    this.previousFocalLength = this.config.focalLength;
    
    // Focus marks
    this.marks = new Map(this.config.marks);
    this.activeMark = null;
    
    // Callbacks
    this.onFocusChange = null;
    this.onMarkHit = null;
  }
  
  /**
   * Set target focus distance
   */
  setTarget(distance, instant = false) {
    const clamped = THREE.MathUtils.clamp(distance, this.config.minFocus, this.config.maxFocus);
    this.targetFocus = clamped;
    this.spring.setTarget(clamped);
    
    if (instant) {
      this.spring.setPosition(clamped);
      this.currentFocus = clamped;
    }
  }
  
  /**
   * Pull to a named mark
   */
  pullToMark(markName, instant = false) {
    const mark = this.marks.get(markName);
    if (!mark) {
      console.warn(`Focus mark "${markName}" not found`);
      return false;
    }
    
    this.activeMark = markName;
    this.setTarget(mark.distance, instant);
    
    if (this.onMarkHit) {
      this.onMarkHit(markName, mark);
    }
    
    return true;
  }
  
  /**
   * Add a focus mark
   */
  addMark(name, distance, metadata = {}) {
    this.marks.set(name, { distance, ...metadata });
  }
  
  /**
   * Remove a focus mark
   */
  removeMark(name) {
    this.marks.delete(name);
  }
  
  /**
   * Update lens parameters (focal length, aperture)
   */
  updateLens(focalLength, aperture) {
    // Focus breathing compensation
    if (this.config.focusBreathing && this.previousFocalLength !== focalLength) {
      // Lenses breathe: focus distance shifts slightly when zooming
      // Compensate by adjusting target focus
      const breathingFactor = focalLength / this.previousFocalLength;
      this.targetFocus *= breathingFactor;
      this.spring.setTarget(this.targetFocus);
    }
    
    // Focus shift: aperture change shifts focus slightly
    if (this.config.focusShift && this.config.aperture !== aperture) {
      // Stopped down: focus shifts slightly closer
      const shiftFactor = aperture / this.config.aperture;
      if (shiftFactor > 1) { // Stopping down
        this.targetFocus *= 0.998; // Slight shift
        this.spring.setTarget(this.targetFocus);
      }
    }
    
    this.config.focalLength = focalLength;
    this.config.aperture = aperture;
    this.previousFocalLength = focalLength;
  }
  
  /**
   * Main update
   */
  update(dt) {
    this.currentFocus = this.spring.update(dt);
    
    // Notify callback
    if (this.onFocusChange) {
      this.onFocusChange(this.currentFocus, this.targetFocus);
    }
    
    return this.currentFocus;
  }
  
  /**
   * Get current focus state
   */
  getState() {
    return {
      current: this.currentFocus,
      target: this.targetFocus,
      velocity: this.spring.velocity,
      settled: this.spring.isSettled,
      activeMark: this.activeMark,
      dof: this._calculateDOF()
    };
  }
  
  _calculateDOF() {
    const f = this.config.focalLength / 1000; // meters
    const N = this.config.aperture;
    const c = 0.00003; // Circle of confusion (full frame)
    const s = this.currentFocus;
    
    // Hyperfocal
    const H = (f * f) / (N * c) + f;
    
    if (s >= H) {
      return { near: H / 2, far: Infinity, hyperfocal: H };
    }
    
    const near = (H * s) / (H + (s - f));
    const far = (H * s) / (H - (s - f));
    
    return { near, far, hyperfocal: H, total: far - near };
  }
  
  /**
   * Get focus distance for a given magnification
   */
  getFocusForMagnification(magnification) {
    // m = f / (s - f) => s = f/m + f
    const f = this.config.focalLength / 1000;
    return f / magnification + f;
  }
  
  /**
   * Get magnification for current focus
   */
  getMagnification() {
    const f = this.config.focalLength / 1000;
    return f / (this.currentFocus - f);
  }
  
  /**
   * Set callback for focus changes
   */
  setOnFocusChange(callback) {
    this.onFocusChange = callback;
  }
  
  /**
   * Set callback for mark hits
   */
  setOnMarkHit(callback) {
    this.onMarkHit = callback;
  }
  
  /**
   * Reset
   */
  reset(focus = 1.0) {
    this.currentFocus = focus;
    this.targetFocus = focus;
    this.focusVelocity = 0;
    this.spring.setPosition(focus);
    this.spring.setTarget(focus);
    this.activeMark = null;
  }
  
  /**
   * Predefined focus marks for wedding invitation shots
   */
  static createInvitationMarks() {
    const marks = new FocusPull();
    
    marks.addMark('establishing', 1.0, { desc: 'Full invitation wide' });
    marks.addMark('hero', 0.45, { desc: '45° hero angle' });
    marks.addMark('coverTexture', 0.18, { desc: 'Paper texture macro' });
    marks.addMark('foilDetail', 0.08, { desc: 'Gold foil macro' });
    marks.addMark('embossDetail', 0.12, { desc: 'Embossing raking light' });
    marks.addMark('edgeGild', 0.10, { desc: 'Edge gilding' });
    marks.addMark('spreadReveal', 0.40, { desc: 'Opened spread' });
    marks.addMark('finalHold', 0.42, { desc: 'Final elegant hold' });
    
    return marks;
  }
}