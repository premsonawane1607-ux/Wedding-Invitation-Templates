/**
 * Page — Individual page with thickness, bend deformation, and double-sided rendering
 * Each page has front/back faces and edge geometry
 */

import * as THREE from 'three';

export class Page {
  constructor(config = {}) {
    this.config = {
      width: config.width || 15.0,
      height: config.height || 21.0,
      thickness: config.thickness || 0.032,
      index: config.index || 0,
      total: config.total || 1,
      cornerRadius: config.cornerRadius || 0.15,
      segments: config.segments || 16,
      bendStiffness: config.bendStiffness || 0.85,
      gravityBend: config.gravityBend || 0.0035,
      isLeftPage: config.isLeftPage !== undefined ? config.isLeftPage : true
    };
    
    this.group = new THREE.Group();
    this.front = null;
    this.back = null;
    this.edge = null;
    this.bendMesh = null;
    
    this.currentBend = 0;
    this.targetBend = 0;
    this.bendVelocity = 0;
    
    this._build();
  }
  
  _build() {
    const { width, height, thickness, cornerRadius, segments } = this.config;
    const hw = width / 2;
    const hh = height / 2;
    const ht = thickness / 2;
    
    // Page geometry: slightly subdivided for bend deformation
    const pageGeo = new THREE.BoxGeometry(width, height, thickness, segments, segments, 2);
    this._roundCorners(pageGeo, cornerRadius);
    
    // UV layout: front/back get full UV, edges get narrow strip
    this._layoutUVs(pageGeo);
    
    // Front face (beautiful side)
    this.front = new THREE.Mesh(pageGeo);
    this.front.rotation.y = Math.PI; // Face inward when closed
    this.front.castShadow = true;
    this.front.receiveShadow = true;
    this.front.userData = { type: 'page', face: 'front', pageIndex: this.config.index };
    this.group.add(this.front);
    
    // Back face
    this.back = new THREE.Mesh(pageGeo);
    this.back.castShadow = true;
    this.back.receiveShadow = true;
    this.back.userData = { type: 'page', face: 'back', pageIndex: this.config.index };
    this.group.add(this.back);
    
    // Edge geometry (thin strip along fore-edge)
    const edgeGeo = new THREE.BoxGeometry(thickness, height, 0.002, 2, segments, 1);
    this.edge = new THREE.Mesh(edgeGeo);
    this.edge.position.set(hw + thickness / 2, 0, 0);
    this.edge.castShadow = true;
    this.edge.receiveShadow = true;
    this.edge.userData = { type: 'page', face: 'edge', pageIndex: this.config.index };
    this.group.add(this.edge);
    
    // Bend deformation mesh (separate for vertex displacement)
    // We use a plane with higher subdivision for realistic paper curl
    this._buildBendMesh();
  }
  
  _buildBendMesh() {
    const { width, height, thickness, cornerRadius } = this.config;
    
    // High-subdivision plane for bend simulation
    const bendSegments = 32;
    const bendGeo = new THREE.PlaneGeometry(width, height, bendSegments, bendSegments);
    
    // Create bend mesh for front and back (double-sided)
    this.bendMesh = new THREE.Mesh(bendGeo);
    this.bendMesh.rotation.x = -Math.PI / 2;
    this.bendMesh.position.y = thickness / 2 + 0.0001; // Slightly above surface
    this.bendMesh.visible = false; // Hidden, used for vertex shader displacement
    this.bendMesh.userData = { type: 'bend', pageIndex: this.config.index };
    this.group.add(this.bendMesh);
    
    // Store original vertex positions for bend calculation
    const pos = bendGeo.attributes.position;
    this.bendOriginalY = new Float32Array(pos.count);
    for (let i = 0; i < pos.count; i++) {
      this.bendOriginalY[i] = pos.getY(i);
    }
  }
  
  _layoutUVs(geometry) {
    const uv = geometry.attributes.uv;
    const pos = geometry.attributes.position;
    
    for (let i = 0; i < pos.count; i++) {
      const x = pos.getX(i);
      const y = pos.getY(i);
      const z = pos.getZ(i);
      const hw = this.config.width / 2;
      const hh = this.config.height / 2;
      const ht = this.config.thickness / 2;
      
      let u = uv.getX(i);
      let v = uv.getY(i);
      
      // Front face (z = -ht)
      if (Math.abs(z + ht) < 0.001) {
        u = (x + hw) / this.config.width;
        v = (hh - y) / this.config.height;
      }
      // Back face (z = +ht)
      else if (Math.abs(z - ht) < 0.001) {
        u = (hw - x) / this.config.width; // Mirrored for back
        v = (hh - y) / this.config.height;
      }
      // Edge faces
      else if (Math.abs(x - hw) < 0.001) { // Right edge
        u = (z + ht) / this.config.thickness;
        v = (hh - y) / this.config.height;
      }
      else if (Math.abs(x + hw) < 0.001) { // Left edge
        u = (ht - z) / this.config.thickness;
        v = (hh - y) / this.config.height;
      }
      else if (Math.abs(y - hh) < 0.001) { // Top edge
        u = (x + hw) / this.config.width;
        v = (z + ht) / this.config.thickness;
      }
      else if (Math.abs(y + hh) < 0.001) { // Bottom edge
        u = (x + hw) / this.config.width;
        v = (ht - z) / this.config.thickness;
      }
      
      uv.setXY(i, u, v);
    }
    uv.needsUpdate = true;
  }
  
  _roundCorners(geometry, radius) {
    const position = geometry.attributes.position;
    const hw = this.config.width / 2;
    const hh = this.config.height / 2;
    const ht = this.config.thickness / 2;
    
    for (let i = 0; i < position.count; i++) {
      const x = position.getX(i);
      const y = position.getY(i);
      const z = position.getZ(i);
      
      let nx = x, ny = y;
      let modified = false;
      
      // Round all four corners
      const corners = [
        { cx: hw - radius, cy: hh - radius }, // Top-right
        { cx: -hw + radius, cy: hh - radius }, // Top-left
        { cx: -hw + radius, cy: -hh + radius }, // Bottom-left
        { cx: hw - radius, cy: -hh + radius }  // Bottom-right
      ];
      
      for (const corner of corners) {
        const dx = Math.abs(x) - corner.cx;
        const dy = Math.abs(y) - corner.cy;
        
        if (dx > 0 && dy > 0) {
          const dist = Math.sqrt(dx * dx + dy * dy);
          if (dist < radius) {
            const scale = (radius - dist) / radius;
            nx = Math.sign(x) * (corner.cx + dx * (1 - scale * 0.5));
            ny = Math.sign(y) * (corner.cy + dy * (1 - scale * 0.5));
            modified = true;
          }
        }
      }
      
      if (modified) {
        position.setXYZ(i, nx, ny, z);
      }
    }
    geometry.computeVertexNormals();
  }
  
  /**
   * Set bend amount (0 = flat, 1 = max gravity bend)
   * Uses spring-damper for natural settling
   */
  setBend(target, instant = false) {
    this.targetBend = THREE.MathUtils.clamp(target, 0, 1);
    
    if (instant) {
      this.currentBend = this.targetBend;
      this._applyBend();
    }
  }
  
  /**
   * Update bend physics (call each frame)
   */
  updateBendPhysics(dt) {
    // Critically damped spring
    const stiffness = 180 * this.config.bendStiffness;
    const damping = 2 * Math.sqrt(stiffness); // Critical damping
    const mass = 0.8;
    
    const force = stiffness * (this.targetBend - this.currentBend);
    const dampingForce = -damping * this.bendVelocity;
    const acceleration = (force + dampingForce) / mass;
    
    this.bendVelocity += acceleration * dt;
    this.currentBend += this.bendVelocity * dt;
    
    // Clamp
    this.currentBend = THREE.MathUtils.clamp(this.currentBend, 0, 1);
    
    this._applyBend();
  }
  
  _applyBend() {
    if (!this.bendMesh) return;
    
    const pos = this.bendMesh.geometry.attributes.position;
    const maxBend = this.config.gravityBend;
    const bendAmount = this.currentBend * maxBend;
    
    // Paper curl: parabolic bend from spine edge
    // More pronounced at free edge, zero at spine
    for (let i = 0; i < pos.count; i++) {
      const x = pos.getX(i);
      const y = pos.getY(i);
      
      // Normalized distance from spine (x = -hw is spine, x = +hw is free edge)
      const normalizedX = (x + this.config.width / 2) / this.config.width;
      
      // Bend profile: subtle S-curve for realistic paper
      const bendProfile = normalizedX * normalizedX * (3 - 2 * normalizedX); // Smoothstep
      
      // Asymmetric: left pages curl differently than right
      const asymmetry = this.config.isLeftPage ? 1.0 : 0.85;
      
      const newZ = bendAmount * bendProfile * asymmetry;
      
      pos.setZ(i, newZ);
    }
    pos.needsUpdate = true;
    this.bendMesh.geometry.computeVertexNormals();
  }
  
  /**
   * Apply bend to render meshes (front/back) via vertex shader displacement
   * This is more performant than CPU deformation
   */
  getBendUniforms() {
    return {
      uBendAmount: this.currentBend * this.config.gravityBend,
      uPageWidth: this.config.width,
      uIsLeftPage: this.config.isLeftPage ? 1.0 : 0.0,
      uBendStiffness: this.config.bendStiffness
    };
  }
  
  dispose() {
    if (this.front) {
      this.front.geometry.dispose();
    }
    if (this.back) {
      this.back.geometry.dispose();
    }
    if (this.edge) {
      this.edge.geometry.dispose();
    }
    if (this.bendMesh) {
      this.bendMesh.geometry.dispose();
    }
  }
}