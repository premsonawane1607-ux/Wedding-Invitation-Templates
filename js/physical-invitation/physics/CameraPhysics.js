/**
 * CameraPhysics — Physical camera with mass, inertia, and cinematic smoothing
 * Simulates a real cinema camera on a dolly/crane with focus pulling
 */

import * as THREE from 'three';
import { SpringDamper, VectorSpringDamper, QuaternionSpringDamper } from './SpringDamper.js';

export class CameraPhysics {
  constructor(config = {}) {
    this.config = {
      // Camera physical properties
      mass: config.mass || 2.5, // kg (camera + rig)
      dollyMass: config.dollyMass || 15.0, // kg (dolly base)
      
      // Lens properties
      focalLength: config.focalLength || 85, // mm
      sensorSize: config.sensorSize || new THREE.Vector2(36, 24), // Full frame
      aperture: config.aperture || 2.8, // f-stop
      minFocus: config.minFocus || 0.3, // meters
      maxFocus: config.maxFocus || Infinity,
      
      // Movement springs (critically damped)
      positionStiffness: config.positionStiffness || 80,
      positionDamping: config.positionDamping || 18,
      rotationStiffness: config.rotationStiffness || 120,
      rotationDamping: config.rotationDamping || 22,
      focusStiffness: config.focusStiffness || 300,
      focusDamping: config.focusDamping || 35,
      
      // Limits
      maxPositionVelocity: config.maxPositionVelocity || 0.5, // m/s
      maxRotationVelocity: config.maxRotationVelocity || 0.3, // rad/s
      maxFocusVelocity: config.maxFocusVelocity || 2.0, // m/s
      
      // Cinematic constraints
      minHeight: config.minHeight || 0.05, // 5cm above surface
      maxHeight: config.maxHeight || 1.5,
      minDistance: config.minDistance || 0.15, // Macro
      maxDistance: config.maxDistance || 2.0,
      
      // Focus breathing compensation
      compensateBreathing: config.compensateBreathing !== false
    };
    
    // State - use config initial values or defaults
    const initialPosition = config.initialPosition || new THREE.Vector3(0, 0.3, 0.8);
    const initialRotation = config.initialRotation || new THREE.Euler(0, 0, 0, 'YXZ');
    const initialTarget = config.initialTarget || new THREE.Vector3(0, 0.15, 0);
    const initialFocus = config.initialFocus || 0.5;
    
    this.position = initialPosition.clone();
    this.targetPosition = initialPosition.clone();
    this.positionVelocity = new THREE.Vector3();
    
    this.rotation = initialRotation.clone();
    this.targetRotation = initialRotation.clone();
    this.rotationVelocity = new THREE.Vector3();
    
    this.lookAtTarget = initialTarget.clone();
    
    this.focusDistance = initialFocus;
    this.targetFocusDistance = initialFocus;
    this.focusVelocity = 0;
    
    this.focalLength = this.config.focalLength;
    this.targetFocalLength = this.config.focalLength;
    this.zoomVelocity = 0;
    
    // Springs
    this.positionSpring = new VectorSpringDamper({
      stiffness: this.config.positionStiffness,
      damping: this.config.positionDamping,
      mass: this.config.mass
    });
    this.positionSpring.setPosition(this.position);
    this.positionSpring.setTarget(this.targetPosition);
    
    this.rotationSpring = new VectorSpringDamper({
      stiffness: this.config.rotationStiffness,
      damping: this.config.rotationDamping,
      mass: this.config.mass * 0.8
    });
    this.rotationSpring.setPosition(new THREE.Vector3(this.rotation.x, this.rotation.y, this.rotation.z));
    this.rotationSpring.setTarget(new THREE.Vector3(this.targetRotation.x, this.targetRotation.y, this.targetRotation.z));
    
    this.focusSpring = new SpringDamper({
      stiffness: this.config.focusStiffness,
      damping: this.config.focusDamping,
      mass: 0.15,
      initialPosition: this.focusDistance,
      initialTarget: this.targetFocusDistance
    });
    
    // Camera reference for Three.js
    this.camera = null;
    this.lookAtTarget = new THREE.Vector3(0, 0.15, 0); // Center of invitation
    
    // Shake/organic motion
    this.organicOffset = new THREE.Vector3();
    this.organicRotation = new THREE.Euler();
    this.organicTime = 0;
  }
  
  /**
   * Bind to Three.js camera
   */
  setCamera(camera) {
    this.camera = camera;
    this._updateCamera();
  }
  
  /**
   * Set target position (world coordinates)
   */
  setTargetPosition(pos, instant = false) {
    this.targetPosition.copy(pos);
    if (instant) {
      this.positionSpring.setPosition(pos);
      this.position.copy(pos);
    }
  }
  
  /**
   * Set target rotation (Euler angles)
   */
  setTargetRotation(rot, instant = false) {
    this.targetRotation.copy(rot);
    if (instant) {
      this.rotationSpring.setPosition(new THREE.Vector3(rot.x, rot.y, rot.z));
      this.rotation.copy(rot);
    }
  }
  
  /**
   * Set target focus distance (meters)
   */
  setTargetFocus(distance, instant = false) {
    this.targetFocusDistance = THREE.MathUtils.clamp(
      distance, 
      this.config.minFocus, 
      this.config.maxFocus
    );
    if (instant) {
      this.focusSpring.setPosition(this.targetFocusDistance);
      this.focusDistance = this.targetFocusDistance;
    }
  }
  
  /**
   * Set target focal length (mm)
   */
  setTargetFocalLength(focalLength, instant = false) {
    this.targetFocalLength = THREE.MathUtils.clamp(focalLength, 24, 200);
    if (instant) {
      this.focalLength = this.targetFocalLength;
      if (this.camera) this.camera.zoom = this.focalLength / 50; // Normalized to 50mm
    }
  }
  
  /**
   * Set look-at target
   */
  setLookAt(target, instant = false) {
    this.lookAtTarget.copy(target);
    if (instant && this.camera) {
      this.camera.lookAt(target);
    }
  }
  
  /**
   * Main update loop
   */
  update(dt) {
    // Update position spring
    const newPos = this.positionSpring.update(dt);
    this.position.copy(newPos);
    
    // Update rotation spring
    const newRot = this.rotationSpring.update(dt);
    this.rotation.set(newRot.x, newRot.y, newRot.z);
    
    // Update focus spring
    this.focusDistance = this.focusSpring.update(dt);
    
    // Update focal length (simple interpolation)
    const zoomDiff = this.targetFocalLength - this.focalLength;
    this.zoomVelocity += zoomDiff * 50 * dt; // Stiffness 50
    this.zoomVelocity *= 0.85; // Damping
    this.focalLength += this.zoomVelocity * dt;
    
    // Organic micro-motion (breathing, subtle drift)
    this._updateOrganicMotion(dt);
    
    // Apply to Three.js camera
    this._updateCamera();
  }
  
  _updateOrganicMotion(dt) {
    this.organicTime += dt;
    
    // Very subtle breathing (simulates operator holding camera)
    const breathFreq = 0.3; // ~3 second cycle
    const breathAmp = 0.0008; // < 1mm
    const breath = Math.sin(this.organicTime * breathFreq * Math.PI * 2) * breathAmp;
    
    // Subtle drift
    const driftFreq = 0.07;
    const driftAmp = 0.0015;
    const driftX = Math.sin(this.organicTime * driftFreq * Math.PI * 2 + 1.3) * driftAmp;
    const driftY = Math.cos(this.organicTime * driftFreq * Math.PI * 2 + 0.7) * driftAmp * 0.6;
    const driftZ = Math.sin(this.organicTime * driftFreq * Math.PI * 2 + 2.1) * driftAmp * 0.4;
    
    // Micro rotation (hand tremor)
    const tremorFreq = 8.0;
    const tremorAmp = 0.00004; // ~0.002 degrees
    const tremorX = Math.sin(this.organicTime * tremorFreq * Math.PI * 2 + 3.1) * tremorAmp;
    const tremorY = Math.cos(this.organicTime * tremorFreq * Math.PI * 2 + 1.9) * tremorAmp;
    
    this.organicOffset.set(driftX, breath + driftY, driftZ);
    this.organicRotation.set(tremorX, tremorY, 0);
  }
  
  _updateCamera() {
    if (!this.camera) return;
    
    // Apply position with organic offset
    this.camera.position.copy(this.position).add(this.organicOffset);
    
    // Apply rotation with organic tremor
    const camRot = this.rotation.clone();
    camRot.x += this.organicRotation.x;
    camRot.y += this.organicRotation.y;
    this.camera.rotation.copy(camRot);
    
    // Look at target (overrides rotation if needed)
    // For cinematic shots, we use lookAt with a slight offset for composition
    this.camera.lookAt(this.lookAtTarget);
    
    // Update focus (for DoF pass)
    this.camera.focus = this.focusDistance;
    
    // Update focal length (zoom)
    if (this.config.compensateBreathing) {
      // Compensate focus breathing by slightly adjusting position
      // when focal length changes significantly
      const zoomRatio = this.focalLength / 50; // Normalized to 50mm
      this.camera.zoom = zoomRatio;
      this.camera.updateProjectionMatrix();
    }
  }
  
  /**
   * Cinematic shot presets
   */
  static shots = {
    // Wide product shot
    productWide: {
      position: new THREE.Vector3(0, 0.35, 1.2),
      rotation: new THREE.Euler(-0.08, 0, 0),
      focus: 1.0,
      focalLength: 35,
      duration: 3.0
    },
    
    // Hero angle (45°)
    hero: {
      position: new THREE.Vector3(0.25, 0.28, 0.65),
      rotation: new THREE.Euler(-0.15, -0.25, 0),
      focus: 0.45,
      focalLength: 50,
      duration: 2.5
    },
    
    // Cover texture close-up
    coverMacro: {
      position: new THREE.Vector3(0.08, 0.18, 0.22),
      rotation: new THREE.Euler(-0.2, -0.1, 0),
      focus: 0.18,
      focalLength: 85,
      duration: 2.0
    },
    
    // Foil detail extreme close-up
    foilDetail: {
      position: new THREE.Vector3(0.03, 0.12, 0.12),
      rotation: new THREE.Euler(-0.1, 0, 0),
      focus: 0.08,
      focalLength: 135,
      duration: 2.5
    },
    
    // Embossing raking light
    embossDetail: {
      position: new THREE.Vector3(-0.05, 0.15, 0.15),
      rotation: new THREE.Euler(-0.25, 0.15, 0),
      focus: 0.12,
      focalLength: 100,
      duration: 2.0
    },
    
    // Edge gilding
    edgeGild: {
      position: new THREE.Vector3(0.12, 0.1, 0.08),
      rotation: new THREE.Euler(-0.05, -0.4, 0),
      focus: 0.1,
      focalLength: 85,
      duration: 1.8
    },
    
    // Inner spread
    spreadView: {
      position: new THREE.Vector3(0, 0.22, 0.5),
      rotation: new THREE.Euler(-0.12, 0, 0),
      focus: 0.4,
      focalLength: 50,
      duration: 2.0
    },
    
    // Final hold
    finalHold: {
      position: new THREE.Vector3(0.05, 0.25, 0.55),
      rotation: new THREE.Euler(-0.1, -0.05, 0),
      focus: 0.42,
      focalLength: 55,
      duration: 999 // Hold indefinitely
    }
  };
  
  /**
   * Transition to a named shot
   */
  transitionTo(shotName, duration = null) {
    const shot = CameraPhysics.shots[shotName];
    if (!shot) {
      console.warn(`Camera shot "${shotName}" not found`);
      return;
    }
    
    const transitionDuration = duration || shot.duration;
    
    this.setTargetPosition(shot.position);
    this.setTargetRotation(shot.rotation);
    this.setTargetFocus(shot.focus);
    this.setTargetFocalLength(shot.focalLength);
    
    // Adjust spring stiffness for transition speed
    const speedFactor = 2.0 / transitionDuration;
    this.positionSpring.x.stiffness = this.config.positionStiffness * speedFactor * speedFactor;
    this.positionSpring.y.stiffness = this.config.positionStiffness * speedFactor * speedFactor;
    this.positionSpring.z.stiffness = this.config.positionStiffness * speedFactor * speedFactor;
    this.rotationSpring.x.stiffness = this.config.rotationStiffness * speedFactor * speedFactor;
    this.rotationSpring.y.stiffness = this.config.rotationStiffness * speedFactor * speedFactor;
    this.rotationSpring.z.stiffness = this.config.rotationStiffness * speedFactor * speedFactor;
    this.focusSpring.stiffness = this.config.focusStiffness * speedFactor * speedFactor;
    
    return transitionDuration;
  }
  
  /**
   * Get current camera state for debugging
   */
  getState() {
    return {
      position: this.position.clone(),
      targetPosition: this.targetPosition.clone(),
      rotation: this.rotation.clone(),
      targetRotation: this.targetRotation.clone(),
      focusDistance: this.focusDistance,
      targetFocusDistance: this.targetFocusDistance,
      focalLength: this.focalLength,
      targetFocalLength: this.targetFocalLength,
      settled: this.positionSpring.x.isSettled && 
               this.positionSpring.y.isSettled && 
               this.positionSpring.z.isSettled &&
               this.rotationSpring.x.isSettled &&
               this.rotationSpring.y.isSettled &&
               this.rotationSpring.z.isSettled &&
               this.focusSpring.isSettled
    };
  }
  
  /**
   * Reset to initial state
   */
  reset(instant = false) {
    const initial = CameraPhysics.shots.productWide;
    this.setTargetPosition(initial.position, instant);
    this.setTargetRotation(initial.rotation, instant);
    this.setTargetFocus(initial.focus, instant);
    this.setTargetFocalLength(initial.focalLength, instant);
    this.setLookAt(new THREE.Vector3(0, 0.15, 0), instant);
    
    if (instant) {
      this.positionSpring.x.setPosition(initial.position.x);
      this.positionSpring.y.setPosition(initial.position.y);
      this.positionSpring.z.setPosition(initial.position.z);
      this.rotationSpring.x.setPosition(initial.rotation.x);
      this.rotationSpring.y.setPosition(initial.rotation.y);
      this.rotationSpring.z.setPosition(initial.rotation.z);
      this.focusSpring.setPosition(initial.focus);
      this.focalLength = initial.focalLength;
    }
  }
}