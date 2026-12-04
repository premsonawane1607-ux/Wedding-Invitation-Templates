/**
 * SpringDamper — Critically damped spring for natural, luxury motion
 * No bounce, no overshoot, just elegant deceleration
 * Used for: cover rotation, page fanning, camera moves, focus pulls
 */

export class SpringDamper {
  constructor(config = {}) {
    this.stiffness = config.stiffness || 180;
    this.damping = config.damping || 2 * Math.sqrt(this.stiffness); // Critical damping
    this.mass = config.mass || 1.0;
    
    this.position = config.initialPosition || 0;
    this.velocity = config.initialVelocity || 0;
    this.target = config.initialTarget || 0;
    
    // Precision
    this.epsilon = config.epsilon || 0.0001;
    this.maxVelocity = config.maxVelocity || 50;
    
    // State
    this.isSettled = false;
    this.settledThreshold = config.settledThreshold || 0.0005;
  }
  
  /**
   * Set target position
   */
  setTarget(target) {
    this.target = target;
    this.isSettled = false;
  }
  
  /**
   * Set current position instantly (no animation)
   */
  setPosition(position) {
    this.position = position;
    this.velocity = 0;
    this.target = position;
    this.isSettled = true;
  }
  
  /**
   * Update physics (call each frame with delta time in seconds)
   * Returns current position
   */
  update(dt) {
    if (this.isSettled) return this.position;
    
    // Spring force: F = -k * x
    const displacement = this.target - this.position;
    const springForce = this.stiffness * displacement;
    
    // Damping force: F = -c * v
    const dampingForce = -this.damping * this.velocity;
    
    // Total acceleration: a = F / m
    const acceleration = (springForce + dampingForce) / this.mass;
    
    // Integrate (semi-implicit Euler for stability)
    this.velocity += acceleration * dt;
    
    // Clamp velocity for stability
    if (Math.abs(this.velocity) > this.maxVelocity) {
      this.velocity = Math.sign(this.velocity) * this.maxVelocity;
    }
    
    this.position += this.velocity * dt;
    
    // Check if settled
    const energy = 0.5 * this.stiffness * displacement * displacement + 0.5 * this.mass * this.velocity * this.velocity;
    if (energy < this.settledThreshold) {
      this.position = this.target;
      this.velocity = 0;
      this.isSettled = true;
    }
    
    return this.position;
  }
  
  /**
   * Update with custom target for this frame only
   */
  updateToTarget(dt, target) {
    const oldTarget = this.target;
    this.target = target;
    const result = this.update(dt);
    this.target = oldTarget;
    return result;
  }
  
  /**
   * Get current state
   */
  getState() {
    return {
      position: this.position,
      velocity: this.velocity,
      target: this.target,
      isSettled: this.isSettled,
      displacement: this.target - this.position
    };
  }
  
  /**
   * Reset to new configuration
   */
  reset(config = {}) {
    this.stiffness = config.stiffness || this.stiffness;
    this.damping = config.damping !== undefined ? config.damping : 2 * Math.sqrt(this.stiffness);
    this.mass = config.mass || this.mass;
    this.position = config.initialPosition || 0;
    this.velocity = config.initialVelocity || 0;
    this.target = config.initialTarget || this.position;
    this.isSettled = false;
  }
  
  /**
   * Preset configurations for common use cases
   */
  static presets = {
    // Cover opening: heavy, deliberate
    cover: { stiffness: 160, damping: 26, mass: 1.4 },
    
    // Page fanning: lighter, quicker
    pageFan: { stiffness: 220, damping: 30, mass: 0.7 },
    
    // Camera dolly: very smooth, heavy
    cameraDolly: { stiffness: 80, damping: 18, mass: 2.5 },
    
    // Focus pull: precise, snappy
    focusPull: { stiffness: 300, damping: 35, mass: 0.5 },
    
    // Micro-interactions: subtle
    micro: { stiffness: 400, damping: 40, mass: 0.3 },
    
    // Ribbon/strap: flexible
    ribbon: { stiffness: 60, damping: 12, mass: 0.8 }
  };
  
  /**
   * Create from preset
   */
  static fromPreset(presetName, overrides = {}) {
    const preset = SpringDamper.presets[presetName] || SpringDamper.presets.cover;
    return new SpringDamper({ ...preset, ...overrides });
  }
}

/**
 * Multi-dimensional spring damper for 3D vectors
 */
export class VectorSpringDamper {
  constructor(config = {}) {
    this.x = new SpringDamper({ ...config, initialPosition: config.initialPosition?.x || 0, initialTarget: config.initialTarget?.x || 0 });
    this.y = new SpringDamper({ ...config, initialPosition: config.initialPosition?.y || 0, initialTarget: config.initialTarget?.y || 0 });
    this.z = new SpringDamper({ ...config, initialPosition: config.initialPosition?.z || 0, initialTarget: config.initialTarget?.z || 0 });
  }
  
  setTarget(target) {
    this.x.setTarget(target.x);
    this.y.setTarget(target.y);
    this.z.setTarget(target.z);
  }
  
  setPosition(position) {
    this.x.setPosition(position.x);
    this.y.setPosition(position.y);
    this.z.setPosition(position.z);
  }
  
  update(dt) {
    return new THREE.Vector3(
      this.x.update(dt),
      this.y.update(dt),
      this.z.update(dt)
    );
  }
  
  getState() {
    return new THREE.Vector3(this.x.position, this.y.position, this.z.position);
  }
  
  isSettled() {
    return this.x.isSettled && this.y.isSettled && this.z.isSettled;
  }
}

/**
 * Quaternion spring damper for smooth rotation interpolation
 */
export class QuaternionSpringDamper {
  constructor(config = {}) {
    this.stiffness = config.stiffness || 200;
    this.damping = config.damping || 2 * Math.sqrt(this.stiffness);
    this.mass = config.mass || 1.0;
    
    this.current = new THREE.Quaternion();
    this.target = new THREE.Quaternion();
    this.angularVelocity = new THREE.Vector3(0, 0, 0);
    
    if (config.initialPosition) this.current.copy(config.initialPosition);
    if (config.initialTarget) this.target.copy(config.initialTarget);
    else this.target.copy(this.current);
  }
  
  setTarget(target) {
    this.target.copy(target);
  }
  
  setPosition(q) {
    this.current.copy(q);
    this.target.copy(q);
    this.angularVelocity.set(0, 0, 0);
  }
  
  update(dt) {
    // Compute quaternion difference
    const delta = new THREE.Quaternion().multiplyQuaternions(this.target, this.current.clone().invert());
    
    // Convert to axis-angle for spring forces
    const axis = new THREE.Vector3();
    let angle = 0;
    delta.toAxisAngle(axis, angle);
    
    // Ensure shortest path
    if (angle > Math.PI) angle -= 2 * Math.PI;
    
    // Spring force
    const springTorque = this.stiffness * angle;
    const dampingTorque = -this.damping * this.angularVelocity.dot(axis);
    const angularAccel = (springTorque + dampingTorque) / this.mass;
    
    // Update angular velocity
    this.angularVelocity.addScaledVector(axis, angularAccel * dt);
    
    // Integrate rotation
    const deltaAngle = this.angularVelocity.length() * dt;
    if (deltaAngle > 0.0001) {
      const deltaAxis = this.angularVelocity.clone().normalize();
      const deltaQuat = new THREE.Quaternion().setFromAxisAngle(deltaAxis, deltaAngle);
      this.current.multiply(deltaQuat);
    }
    
    // Check settled
    const remainingAngle = Math.abs(angle);
    if (remainingAngle < 0.001 && this.angularVelocity.length() < 0.001) {
      this.current.copy(this.target);
      this.angularVelocity.set(0, 0, 0);
      return true; // settled
    }
    
    return false;
  }
  
  getValue() {
    return this.current.clone();
  }
}

// Need THREE for VectorSpringDamper and QuaternionSpringDamper
import * as THREE from 'three';