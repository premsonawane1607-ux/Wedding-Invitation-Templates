/**
 * PagePhysics — Physics simulation for page unfolding and fanning
 * Handles inertia, gravity bend, air resistance, page-to-page interaction
 */

import * as THREE from 'three';
import { SpringDamper } from './SpringDamper.js';

export class PagePhysics {
  constructor(pageCount, config = {}) {
    this.pageCount = pageCount;
    
    this.config = {
      // Page properties
      pageWidth: config.pageWidth || 15.0,
      pageHeight: config.pageHeight || 21.0,
      pageThickness: config.pageThickness || 0.032,
      pageMass: config.pageMass || 0.045, // ~45g per page (300gsm)
      
      // Hinge
      hingeOffset: config.hingeOffset || 0.20,
      hingeGap: config.hingeGap || 0.12,
      
      // Physics
      gravity: config.gravity || 9.81,
      airDensity: config.airDensity || 1.225,
      dragCoefficient: config.dragCoefficient || 1.28, // Flat plate perpendicular
      
      // Bend
      bendStiffness: config.bendStiffness || 0.85,
      maxGravityBend: config.maxGravityBend || 0.0035,
      
      // Page-to-page interaction
      interPageFriction: config.interPageFriction || 0.15,
      pageGap: config.pageGap || 0.0002, // Tiny air gap between pages
      
      // Springs for each page
      fanStiffness: config.fanStiffness || 180,
      fanDamping: config.fanDamping || 24,
      fanMass: config.fanMass || 0.6
    };
    
    // Per-page state
    this.pages = [];
    for (let i = 0; i < pageCount; i++) {
      this.pages.push({
        index: i,
        fanAngle: 0,
        fanVelocity: 0,
        fanTarget: 0,
        bend: 0,
        bendVelocity: 0,
        bendTarget: 0,
        // Position in 3D space
        position: new THREE.Vector3(),
        rotation: new THREE.Euler(0, 0, 0),
        // Inertia
        linearVelocity: new THREE.Vector3(),
        angularVelocity: new THREE.Vector3(),
        // Interaction
        isLeftPage: i % 2 === 0,
        normalizedIndex: pageCount > 1 ? i / (pageCount - 1) : 0.5
      });
    }
    
    // Global springs
    this.fanSpring = new SpringDamper({
      stiffness: this.config.fanStiffness,
      damping: this.config.fanDamping,
      mass: this.config.fanMass
    });
    
    // Global open progress (0-1)
    this.openProgress = 0;
    this.targetProgress = 0;
    this.progressSpring = new SpringDamper({
      stiffness: 120,
      damping: 22,
      mass: 1.2
    });
  }
  
  /**
   * Set target open progress (0 = closed, 1 = fully open)
   */
  setTargetProgress(progress) {
    this.targetProgress = THREE.MathUtils.clamp(progress, 0, 1);
    this.progressSpring.setTarget(this.targetProgress);
  }
  
  /**
   * Update all page physics
   * Returns array of per-page transforms for rendering
   */
  update(dt, hingeAngle) {
    // Update global progress
    this.openProgress = this.progressSpring.update(dt);
    
    // Calculate fan target based on progress and hinge angle
    const maxFanAngle = Math.PI * 0.08; // ~14 degrees
    const fanProgress = this._easeOutQuart(this.openProgress);
    
    const results = [];
    
    this.pages.forEach((page, i) => {
      // Center pages fan more than outer pages
      const centerBias = 1 - Math.abs(page.normalizedIndex - 0.5) * 2;
      const pageMaxFan = maxFanAngle * centerBias;
      
      // Fan angle target: pages fan OUT from spine as book opens
      // At closed: 0, At open: maxFanAngle
      page.fanTarget = pageMaxFan * fanProgress;
      
      // Spring-damper for fan angle
      const displacement = page.fanTarget - page.fanAngle;
      const springForce = this.config.fanStiffness * displacement;
      const dampingForce = -this.config.fanDamping * page.fanVelocity;
      const acceleration = (springForce + dampingForce) / this.config.fanMass;
      
      page.fanVelocity += acceleration * dt;
      page.fanAngle += page.fanVelocity * dt;
      
      // Bend physics (gravity + centrifugal)
      this._updateBend(page, dt, hingeAngle);
      
      // Calculate world transform
      const transform = this._calculateTransform(page, hingeAngle);
      results.push(transform);
    });
    
    return results;
  }
  
  _updateBend(page, dt, hingeAngle) {
    // Gravity bend: pages sag under their own weight
    // More pronounced at free edge, zero at spine
    const gravityBend = this.config.maxGravityBend * this.openProgress;
    
    // Centrifugal force from hinge rotation (pages want to straighten)
    const centrifugalBend = Math.abs(hingeAngle) * 0.001 * (1 - this.openProgress);
    
    // Air resistance dampens bend
    const airDamping = page.bendVelocity * this.config.airDensity * 0.1;
    
    page.bendTarget = gravityBend - centrifugalBend;
    
    const bendStiff = 150 * this.config.bendStiffness;
    const bendDamp = 20;
    const bendMass = 0.3;
    
    const bendDisplacement = page.bendTarget - page.bend;
    const bendSpringForce = bendStiff * bendDisplacement;
    const bendDampingForce = -bendDamp * page.bendVelocity - airDamping;
    const bendAccel = (bendSpringForce + bendDampingForce) / bendMass;
    
    page.bendVelocity += bendAccel * dt;
    page.bend += page.bendVelocity * dt;
    
    // Clamp
    page.bend = THREE.MathUtils.clamp(page.bend, -this.config.maxGravityBend * 1.5, this.config.maxGravityBend * 1.5);
  }
  
  _calculateTransform(page, hingeAngle) {
    const { pageWidth, pageHeight, pageThickness, hingeOffset, hingeGap } = this.config;
    const hw = pageWidth / 2;
    
    // Total rotation = hinge angle + fan angle
    // Pages on right side: hinge opens negative (right), fan positive (spreads right)
    const totalAngle = hingeAngle + page.fanAngle;
    
    // Position: rotate around hinge pivot
    const pivotX = hingeOffset + hingeGap;
    const pageLocalX = pivotX;
    const pageLocalZ = page.index * pageThickness - (this.pageCount - 1) * pageThickness / 2;
    
    const rotated = new THREE.Vector3(pageLocalX, 0, pageLocalZ);
    rotated.applyAxisAngle(new THREE.Vector3(0, 1, 0), totalAngle);
    
    return {
      index: page.index,
      position: new THREE.Vector3(
        hingeOffset + rotated.x,
        0,
        rotated.z
      ),
      rotation: new THREE.Euler(0, totalAngle, 0),
      bend: page.bend,
      fanAngle: page.fanAngle,
      isLeftPage: page.isLeftPage,
      // For vertex shader
      bendUniforms: {
        uBendAmount: page.bend,
        uPageWidth: pageWidth,
        uIsLeftPage: page.isLeftPage ? 1.0 : 0.0,
        uFanProgress: this.openProgress
      }
    };
  }
  
  _easeOutQuart(t) { return 1 - Math.pow(1 - t, 4); }
  
  /**
   * Get inertia values for secondary motion
   */
  getInertia() {
    // Average angular velocity across pages
    let avgVel = 0;
    this.pages.forEach(p => { avgVel += Math.abs(p.fanVelocity); });
    avgVel /= this.pageCount;
    
    return {
      pageInertia: avgVel * 0.5,
      pageSway: avgVel * 0.3
    };
  }
  
  /**
   * Check if all pages settled
   */
  isSettled() {
    return this.progressSpring.isSettled && 
           this.pages.every(p => Math.abs(p.fanVelocity) < 0.001 && Math.abs(p.bendVelocity) < 0.001);
  }
  
  /**
   * Reset to closed state
   */
  close(instant = false) {
    this.targetProgress = 0;
    this.openProgress = 0;
    if (instant) {
      this.progressSpring.setPosition(0);
      this.pages.forEach(p => {
        p.fanAngle = 0;
        p.fanVelocity = 0;
        p.bend = 0;
        p.bendVelocity = 0;
      });
    }
  }
  
  /**
   * Reset to open state
   */
  open(instant = false) {
    this.targetProgress = 1;
    if (instant) {
      this.progressSpring.setPosition(1);
    }
  }
}