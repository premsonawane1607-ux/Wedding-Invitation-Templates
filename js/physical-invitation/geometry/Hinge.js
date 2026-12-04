/**
 * Hinge — Realistic book hinge with physical pivot offset
 * Real hinges don't rotate at the paper edge — they're offset by board thickness
 * Includes subtle mechanical resistance and binding simulation
 */

import * as THREE from 'three';

export class Hinge {
  constructor(config = {}) {
    this.config = {
      axis: config.axis || 'y',
      pivotOffset: config.pivotOffset || new THREE.Vector3(0, 0, 0),
      coverThickness: config.coverThickness || 0.055,
      pageBlockThickness: config.pageBlockThickness || 0.096,
      height: config.height || 21.0,
      side: config.side || 'right', // 'right' or 'left'
      
      // Mechanical properties
      bindingResistance: config.bindingResistance || 0.15, // Resistance near closed
      maxAngle: config.maxAngle || Math.PI * 0.917, // 165°
      
      // Visual
      hingeWidth: config.hingeWidth || 0.12,
      hingeGap: config.hingeGap || 0.015
    };
    
    this.group = new THREE.Group();
    this.currentAngle = 0;
    this.targetAngle = 0;
    this.angularVelocity = 0;
    
    this._build();
  }
  
  _build() {
    const { height, hingeWidth, coverThickness, pageBlockThickness, hingeGap, side } = this.config;
    const sign = side === 'right' ? 1 : -1;
    
    // Hinge barrel (the cylindrical part)
    const barrelRadius = hingeWidth / 2;
    const barrelGeo = new THREE.CylinderGeometry(
      barrelRadius, barrelRadius, height * 0.98,
      16, 1, false
    );
    barrelGeo.rotateZ(Math.PI / 2);
    
    this.barrel = new THREE.Mesh(barrelGeo);
    this.barrel.position.set(sign * (this.config.pivotOffset.x - hingeWidth / 2), 0, 0);
    this.barrel.castShadow = true;
    this.barrel.receiveShadow = true;
    this.barrel.userData = { type: 'hinge', part: 'barrel' };
    this.group.add(this.barrel);
    
    // Hinge leaves (the flat parts attached to cover and page block)
    const leafWidth = Math.max(this.config.coverThickness, this.config.pageBlockThickness) + 0.02;
    const leafGeo = new THREE.BoxGeometry(leafWidth, height * 0.9, 0.02, 4, 16, 1);
    
    // Cover leaf
    this.coverLeaf = new THREE.Mesh(leafGeo);
    this.coverLeaf.position.set(
      sign * (this.config.pivotOffset.x - hingeWidth - leafWidth / 2),
      0, 0
    );
    this.coverLeaf.castShadow = true;
    this.coverLeaf.receiveShadow = true;
    this.coverLeaf.userData = { type: 'hinge', part: 'coverLeaf' };
    this.group.add(this.coverLeaf);
    
    // Page block leaf
    this.pageLeaf = new THREE.Mesh(leafGeo);
    this.pageLeaf.position.set(
      sign * (this.config.pivotOffset.x + hingeWidth + leafWidth / 2),
      0, 0
    );
    this.pageLeaf.castShadow = true;
    this.pageLeaf.receiveShadow = true;
    this.pageLeaf.userData = { type: 'hinge', part: 'pageLeaf' };
    this.group.add(this.pageLeaf);
    
    // Screw/rivet details (luxury hinges have visible fasteners)
    this._addFasteners(sign);
  }
  
  _addFasteners(sign) {
    const { height, hingeWidth } = this.config;
    const fastenerRadius = 0.012;
    const fastenerGeo = new THREE.CylinderGeometry(fastenerRadius, fastenerRadius, 0.025, 8);
    fastenerGeo.rotateX(Math.PI / 2);
    
    const fastenerPositions = [
      height * 0.35,
      0,
      -height * 0.35
    ];
    
    fastenerPositions.forEach(y => {
      // On cover leaf
      const coverFastener = new THREE.Mesh(fastenerGeo);
      coverFastener.position.set(
        sign * (this.config.pivotOffset.x - hingeWidth - 0.01),
        y, 0.015
      );
      coverFastener.userData = { type: 'hinge', part: 'fastener' };
      this.group.add(coverFastener);
      
      // On page leaf
      const pageFastener = new THREE.Mesh(fastenerGeo);
      pageFastener.position.set(
        sign * (this.config.pivotOffset.x + hingeWidth + 0.01),
        y, 0.015
      );
      pageFastener.userData = { type: 'hinge', part: 'fastener' };
      this.group.add(pageFastener);
    });
  }
  
  /**
   * Set hinge angle directly (for instant changes)
   */
  setAngle(angle, instant = false) {
    const clamped = THREE.MathUtils.clamp(angle, -this.config.maxAngle, this.config.maxAngle);
    this.targetAngle = clamped;
    
    if (instant) {
      this.currentAngle = clamped;
      this._applyRotation();
    }
  }
  
  /**
   * Physics update (call each frame)
   */
  updatePhysics(dt) {
    // Spring-damper with binding resistance near 0
    const stiffness = 220;
    const damping = 2 * Math.sqrt(stiffness) * 1.1; // Slightly overdamped for luxury feel
    const mass = 1.2;
    
    // Binding resistance: increases torque needed near closed position
    let binding = 0;
    if (Math.abs(this.currentAngle) < 0.15) { // Within ~8.5 degrees of closed
      const bindingFactor = 1 - Math.abs(this.currentAngle) / 0.15;
      binding = this.config.bindingResistance * bindingFactor * bindingFactor * Math.sign(this.targetAngle - this.currentAngle);
    }
    
    const force = stiffness * (this.targetAngle - this.currentAngle) + binding;
    const dampingForce = -damping * this.angularVelocity;
    const acceleration = (force + dampingForce) / mass;
    
    this.angularVelocity += acceleration * dt;
    this.currentAngle += this.angularVelocity * dt;
    
    // Clamp
    this.currentAngle = THREE.MathUtils.clamp(this.currentAngle, -this.config.maxAngle, this.config.maxAngle);
    
    this._applyRotation();
  }
  
  _applyRotation() {
    // Hinge barrel rotates
    this.barrel.rotation[this.config.axis] = this.currentAngle;
    
    // Leaves rotate with barrel
    this.coverLeaf.rotation[this.config.axis] = this.currentAngle;
    this.pageLeaf.rotation[this.config.axis] = this.currentAngle;
    
    // Fasteners rotate with their respective leaves
    this.group.traverse(obj => {
      if (obj.userData.part === 'fastener') {
        const isCover = obj.position.x * (this.config.side === 'right' ? 1 : -1) < this.config.pivotOffset.x;
        obj.rotation[this.config.axis] = isCover ? this.currentAngle : this.currentAngle;
      }
    });
  }
  
  /**
   * Get current state for external systems
   */
  getState() {
    return {
      angle: this.currentAngle,
      targetAngle: this.targetAngle,
      velocity: this.angularVelocity,
      isMoving: Math.abs(this.angularVelocity) > 0.001
    };
  }
  
  dispose() {
    this.group.traverse(obj => {
      if (obj.geometry) obj.geometry.dispose();
      if (obj.material) {
        if (Array.isArray(obj.material)) obj.material.forEach(m => m.dispose());
        else obj.material.dispose();
      }
    });
  }
}