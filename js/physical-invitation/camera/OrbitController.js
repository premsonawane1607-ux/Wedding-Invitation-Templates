/**
 * OrbitController — Subtle weighted camera orbit for cinematic product shots
 * Not a game orbit control — this is for slow, deliberate camera moves
 * Simulates a camera on a fluid head with counterweight
 */

import * as THREE from 'three';
import { SpringDamper, VectorSpringDamper } from '../physics/SpringDamper.js';

export class OrbitController {
  constructor(camera, config = {}) {
    this.camera = camera;
    
    this.config = {
      // Orbit center (what we're looking at)
      target: config.target || new THREE.Vector3(0, 0.15, 0),
      
      // Distance limits
      minDistance: config.minDistance || 0.15,
      maxDistance: config.maxDistance || 2.0,
      defaultDistance: config.defaultDistance || 0.8,
      
      // Angle limits (prevent upside-down, extreme angles)
      minPolarAngle: config.minPolarAngle || 0.05, // Nearly top-down
      maxPolarAngle: config.maxPolarAngle || Math.PI / 2 - 0.05, // Nearly horizontal
      minAzimuthAngle: config.minAzimuthAngle || -Math.PI * 0.9,
      maxAzimuthAngle: config.maxAzimuthAngle || Math.PI * 0.9,
      
      // Damping (fluid head simulation)
      rotateStiffness: config.rotateStiffness || 120,
      rotateDamping: config.rotateDamping || 22,
      rotateMass: config.rotateMass || 0.8,
      
      dollyStiffness: config.dollyStiffness || 100,
      dollyDamping: config.dollyDamping || 18,
      dollyMass: config.dollyMass || 1.2,
      
      // Pan damping (separate from orbit)
      panStiffness: config.panStiffness || 80,
      panDamping: config.panDamping || 16,
      panMass: config.panMass || 1.0,
      
      // Smoothing
      enableDamping: config.enableDamping !== false,
      dampingFactor: config.dampingFactor || 0.05,
      
      // Input
      enableRotate: config.enableRotate !== false,
      enableDolly: config.enableDolly !== false,
      enablePan: config.enablePan !== false,
      
      // Auto-rotate (slow cinematic drift)
      autoRotate: config.autoRotate || false,
      autoRotateSpeed: config.autoRotateSpeed || 0.0005, // rad/frame
      
      // Inertia
      inertiaFactor: config.inertiaFactor || 0.92
    };
    
    // State
    this.spherical = new THREE.Spherical();
    this.spherical.setFromVector3(
      new THREE.Vector3().subVectors(camera.position, this.config.target)
    );
    
    this.targetSpherical = this.spherical.clone();
    this.targetTarget = this.config.target.clone();
    
    // Springs for smooth motion
    this.rotateSpring = new VectorSpringDamper({
      stiffness: this.config.rotateStiffness,
      damping: this.config.rotateDamping,
      mass: this.config.rotateMass,
      initialPosition: new THREE.Vector3(this.spherical.theta, this.spherical.phi, this.spherical.radius),
      initialTarget: new THREE.Vector3(this.spherical.theta, this.spherical.phi, this.spherical.radius)
    });
    
    this.panSpring = new VectorSpringDamper({
      stiffness: this.config.panStiffness,
      damping: this.config.panDamping,
      mass: this.config.panMass,
      initialPosition: this.config.target.clone(),
      initialTarget: this.config.target.clone()
    });
    
    // Input state
    this.isRotating = false;
    this.isDollying = false;
    this.isPanning = false;
    this.rotateStart = new THREE.Vector2();
    this.rotateEnd = new THREE.Vector2();
    this.rotateDelta = new THREE.Vector2();
    
    this.dollyStart = new THREE.Vector2();
    this.dollyEnd = new THREE.Vector2();
    this.dollyDelta = new THREE.Vector2();
    
    this.panStart = new THREE.Vector2();
    this.panEnd = new THREE.Vector2();
    this.panDelta = new THREE.Vector2();
    
    // Inertia
    this.rotateVelocity = new THREE.Vector2();
    this.dollyVelocity = 0;
    this.panVelocity = new THREE.Vector2();
    
    // Callbacks
    this.onChange = null;
    this.onEnd = null;
    
    // Bounds
    this._updateBounds();
  }
  
  _updateBounds() {
    // Clamp spherical coordinates
    this.spherical.theta = THREE.MathUtils.clamp(
      this.spherical.theta, 
      this.config.minAzimuthAngle, 
      this.config.maxAzimuthAngle
    );
    this.spherical.phi = THREE.MathUtils.clamp(
      this.spherical.phi, 
      this.config.minPolarAngle, 
      this.config.maxPolarAngle
    );
    this.spherical.radius = THREE.MathUtils.clamp(
      this.spherical.radius, 
      this.config.minDistance, 
      this.config.maxDistance
    );
  }
  
  /**
   * Set orbit target
   */
  setTarget(target, instant = false) {
    this.config.target.copy(target);
    this.targetTarget.copy(target);
    
    if (instant) {
      this.panSpring.setPosition(target);
      this.panSpring.setTarget(target);
    } else {
      this.panSpring.setTarget(target);
    }
  }
  
  /**
   * Set spherical coordinates directly
   */
  setSpherical(theta, phi, radius, instant = false) {
    this.targetSpherical.theta = THREE.MathUtils.clamp(theta, this.config.minAzimuthAngle, this.config.maxAzimuthAngle);
    this.targetSpherical.phi = THREE.MathUtils.clamp(phi, this.config.minPolarAngle, this.config.maxPolarAngle);
    this.targetSpherical.radius = THREE.MathUtils.clamp(radius, this.config.minDistance, this.config.maxDistance);
    
    this.rotateSpring.setTarget(new THREE.Vector3(
      this.targetSpherical.theta,
      this.targetSpherical.phi,
      this.targetSpherical.radius
    ));
    
    if (instant) {
      this.rotateSpring.setPosition(new THREE.Vector3(
        this.targetSpherical.theta,
        this.targetSpherical.phi,
        this.targetSpherical.radius
      ));
      this.spherical.copy(this.targetSpherical);
    }
  }
  
  /**
   * Orbit to a cinematic angle
   */
  orbitTo(angleName, duration = 2.0) {
    const angles = OrbitController.cinematicAngles;
    const angle = angles[angleName];
    
    if (!angle) {
      console.warn(`Cinematic angle "${angleName}" not found`);
      return;
    }
    
    this.setSpherical(angle.theta, angle.phi, angle.radius, false);
    
    // Adjust spring stiffness for duration
    const speedFactor = 2.0 / duration;
    this.rotateSpring.x.stiffness = this.config.rotateStiffness * speedFactor * speedFactor;
    this.rotateSpring.y.stiffness = this.config.rotateStiffness * speedFactor * speedFactor;
    this.rotateSpring.z.stiffness = this.config.dollyStiffness * speedFactor * speedFactor;
  }
  
  /**
   * Main update
   */
  update(dt) {
    // Update rotation spring
    const spherical = this.rotateSpring.update(dt);
    this.spherical.theta = spherical.x;
    this.spherical.phi = spherical.y;
    this.spherical.radius = spherical.z;
    
    // Update pan spring
    const target = this.panSpring.update(dt);
    this.config.target.copy(target);
    
    // Apply auto-rotate
    if (this.config.autoRotate && !this.isRotating) {
      this.targetSpherical.theta += this.config.autoRotateSpeed * dt * 60;
      this.rotateSpring.setTarget(new THREE.Vector3(
        this.targetSpherical.theta,
        this.targetSpherical.phi,
        this.targetSpherical.radius
      ));
    }
    
    // Apply inertia
    if (!this.isRotating) {
      this.rotateVelocity.multiplyScalar(this.config.inertiaFactor);
      this.targetSpherical.theta += this.rotateVelocity.x * dt * 60;
      this.targetSpherical.phi += this.rotateVelocity.y * dt * 60;
      this.rotateSpring.setTarget(new THREE.Vector3(
        this.targetSpherical.theta,
        this.targetSpherical.phi,
        this.targetSpherical.radius
      ));
    }
    
    if (!this.isDollying) {
      this.dollyVelocity *= this.config.inertiaFactor;
      this.targetSpherical.radius += this.dollyVelocity * dt * 60;
      this.targetSpherical.radius = THREE.MathUtils.clamp(
        this.targetSpherical.radius, 
        this.config.minDistance, 
        this.config.maxDistance
      );
      this.rotateSpring.setTarget(new THREE.Vector3(
        this.targetSpherical.theta,
        this.targetSpherical.phi,
        this.targetSpherical.radius
      ));
    }
    
    if (!this.isPanning) {
      this.panVelocity.multiplyScalar(this.config.inertiaFactor);
      this.targetTarget.addScaledVector(this.panVelocity, dt * 60);
      this.panSpring.setTarget(this.targetTarget);
    }
    
    // Update camera position
    this._updateCamera();
    
    // Clamp
    this._updateBounds();
  }
  
  _updateCamera() {
    // Calculate camera position from spherical coordinates
    const offset = new THREE.Vector3();
    offset.setFromSpherical(this.spherical);
    
    this.camera.position.copy(this.config.target).add(offset);
    this.camera.lookAt(this.config.target);
  }
  
  /**
   * Handle mouse/touch input
   */
  handleRotateStart(event) {
    if (!this.config.enableRotate) return;
    this.isRotating = true;
    this.rotateStart.set(event.clientX, event.clientY);
    this.rotateVelocity.set(0, 0);
  }
  
  handleRotateMove(event) {
    if (!this.isRotating) return;
    
    this.rotateEnd.set(event.clientX, event.clientY);
    this.rotateDelta.subVectors(this.rotateEnd, this.rotateStart);
    this.rotateStart.copy(this.rotateEnd);
    
    const element = this.camera.parent || document.body;
    const width = element.clientWidth || window.innerWidth;
    const height = element.clientHeight || window.innerHeight;
    
    // Convert to spherical delta
    const thetaDelta = -this.rotateDelta.x / width * Math.PI * 2;
    const phiDelta = -this.rotateDelta.y / height * Math.PI;
    
    this.targetSpherical.theta += thetaDelta;
    this.targetSpherical.phi += phiDelta;
    
    // Update velocity for inertia
    this.rotateVelocity.x = thetaDelta * 30;
    this.rotateVelocity.y = phiDelta * 30;
    
    this.rotateSpring.setTarget(new THREE.Vector3(
      this.targetSpherical.theta,
      this.targetSpherical.phi,
      this.targetSpherical.radius
    ));
  }
  
  handleRotateEnd() {
    this.isRotating = false;
    if (this.onEnd) this.onEnd('rotate');
  }
  
  handleDollyStart(event) {
    if (!this.config.enableDolly) return;
    this.isDollying = true;
    this.dollyStart.set(event.clientX, event.clientY);
    this.dollyVelocity = 0;
  }
  
  handleDollyMove(event) {
    if (!this.isDollying) return;
    
    this.dollyEnd.set(event.clientX, event.clientY);
    this.dollyDelta.subVectors(this.dollyEnd, this.dollyStart);
    this.dollyStart.copy(this.dollyEnd);
    
    // Dolly in/out based on vertical movement
    const dollyFactor = this.dollyDelta.y * 0.005;
    this.targetSpherical.radius *= (1 + dollyFactor);
    this.targetSpherical.radius = THREE.MathUtils.clamp(
      this.targetSpherical.radius, 
      this.config.minDistance, 
      this.config.maxDistance
    );
    
    this.dollyVelocity = dollyFactor * 60;
    
    this.rotateSpring.setTarget(new THREE.Vector3(
      this.targetSpherical.theta,
      this.targetSpherical.phi,
      this.targetSpherical.radius
    ));
  }
  
  handleDollyEnd() {
    this.isDollying = false;
    if (this.onEnd) this.onEnd('dolly');
  }
  
  handlePanStart(event) {
    if (!this.config.enablePan) return;
    this.isPanning = true;
    this.panStart.set(event.clientX, event.clientY);
    this.panVelocity.set(0, 0);
  }
  
  handlePanMove(event) {
    if (!this.isPanning) return;
    
    this.panEnd.set(event.clientX, event.clientY);
    this.panDelta.subVectors(this.panEnd, this.panStart);
    this.panStart.copy(this.panEnd);
    
    // Pan in world space
    const element = this.camera.parent || document.body;
    const width = element.clientWidth || window.innerWidth;
    const height = element.clientHeight || window.innerHeight;
    
    const panX = -this.panDelta.x / width * this.spherical.radius * 2;
    const panY = this.panDelta.y / height * this.spherical.radius * 2;
    
    // Convert to world space
    const forward = new THREE.Vector3().subVectors(this.camera.position, this.config.target).normalize();
    const right = new THREE.Vector3().crossVectors(forward, this.camera.up).normalize();
    const up = new THREE.Vector3().crossVectors(right, forward).normalize();
    
    const panOffset = new THREE.Vector3()
      .addScaledVector(right, panX)
      .addScaledVector(up, panY);
    
    this.targetTarget.add(panOffset);
    this.panVelocity.addScaledVector(panOffset, 60);
    
    this.panSpring.setTarget(this.targetTarget);
  }
  
  handlePanEnd() {
    this.isPanning = false;
    if (this.onEnd) this.onEnd('pan');
  }
  
  /**
   * Wheel zoom
   */
  handleWheel(event) {
    if (!this.config.enableDolly) return;
    
    event.preventDefault();
    
    const dollyFactor = event.deltaY > 0 ? 1.1 : 0.9;
    this.targetSpherical.radius *= dollyFactor;
    this.targetSpherical.radius = THREE.MathUtils.clamp(
      this.targetSpherical.radius, 
      this.config.minDistance, 
      this.config.maxDistance
    );
    
    this.rotateSpring.setTarget(new THREE.Vector3(
      this.targetSpherical.theta,
      this.targetSpherical.phi,
      this.targetSpherical.radius
    ));
  }
  
  /**
   * Set callbacks
   */
  setOnChange(callback) { this.onChange = callback; }
  setOnEnd(callback) { this.onEnd = callback; }
  
  /**
   * Cinematic angle presets
   */
  static cinematicAngles = {
    // Front center (establishing)
    establishing: { theta: 0, phi: Math.PI * 0.42, radius: 1.1 },
    
    // 45° hero (classic)
    hero: { theta: -Math.PI * 0.22, phi: Math.PI * 0.38, radius: 0.65 },
    
    // Low angle (looking up)
    lowAngle: { theta: -Math.PI * 0.15, phi: Math.PI * 0.55, radius: 0.55 },
    
    // High angle (looking down)
    highAngle: { theta: Math.PI * 0.1, phi: Math.PI * 0.28, radius: 0.7 },
    
    // Side profile
    profile: { theta: -Math.PI / 2, phi: Math.PI * 0.42, radius: 0.6 },
    
    // Three-quarter
    threeQuarter: { theta: -Math.PI * 0.35, phi: Math.PI * 0.4, radius: 0.7 },
    
    // Over-the-shoulder (for detail shots)
    overShoulder: { theta: -Math.PI * 0.4, phi: Math.PI * 0.32, radius: 0.35 },
    
    // Top-down (for flat lay)
    topDown: { theta: 0, phi: Math.PI * 0.12, radius: 0.4 },
    
    // Macro position
    macro: { theta: -0.1, phi: Math.PI * 0.3, radius: 0.18 }
  };
  
  /**
   * Get current state
   */
  getState() {
    return {
      spherical: this.spherical.clone(),
      targetSpherical: this.targetSpherical.clone(),
      target: this.config.target.clone(),
      targetTarget: this.targetTarget.clone(),
      isMoving: this.isRotating || this.isDollying || this.isPanning,
      velocity: {
        rotate: this.rotateVelocity.clone(),
        dolly: this.dollyVelocity,
        pan: this.panVelocity.clone()
      }
    };
  }
  
  /**
   * Reset to default
   */
  reset(instant = false) {
    this.setSpherical(0, Math.PI * 0.42, this.config.defaultDistance, instant);
    this.setTarget(new THREE.Vector3(0, 0.15, 0), instant);
    this.rotateVelocity.set(0, 0);
    this.dollyVelocity = 0;
    this.panVelocity.set(0, 0);
  }
  
  dispose() {
    this.camera = null;
    this.onChange = null;
    this.onEnd = null;
  }
}