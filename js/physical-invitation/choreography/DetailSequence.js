/**
 * DetailSequence — Interactive macro detail exploration
 * After opening sequence, user can explore details with cinematic camera
 * Click/tap on hotspots → smooth camera transition → macro shot → focus pull
 */

import * as THREE from 'three';

// Use global GSAP (loaded via script tag)
const gsap = window.gsap;

export class DetailSequence {
  constructor(config = {}) {
    this.config = {
      // References
      book: config.book,
      camera: config.camera,
      focusPull: config.focusPull,
      lighting: config.lighting,
      environmentProbe: config.environmentProbe,
      renderer: config.renderer,
      canvas: config.canvas,
      
      // Hotspot definitions
      hotspots: config.hotspots || [],
      
      // Behavior
      enableClick: config.enableClick !== false,
      enableHover: config.enableHover !== false,
      transitionDuration: config.transitionDuration || 2.0,
      holdDuration: config.holdDuration || 8.0,
      returnDuration: config.returnDuration || 1.5,
      
      // Visual
      hotspotScale: config.hotspotScale || 1.0,
      showHotspotLabels: config.showHotspotLabels !== false,
      
      // Callbacks
      onDetailStart: config.onDetailStart || null,
      onDetailEnd: config.onDetailEnd || null,
      onHotspotHover: config.onHotspotHover || null
    };
    
    this.hotspots = [];
    this.activeHotspot = null;
    this.isInDetail = false;
    this.detailTimeline = null;
    this.raycaster = new THREE.Raycaster();
    this.mouse = new THREE.Vector2();
    this.hoveredHotspot = null;
    
    this._initHotspots();
    this._bindEvents();
  }
  
  _initHotspots() {
    // Default hotspots for luxury wedding invitation
    const defaultHotspots = [
      {
        id: 'monogram',
        name: 'Monogram',
        description: 'Foil-stamped initials',
        position: new THREE.Vector3(0, 0.05, 0.08), // Relative to book center
        normal: new THREE.Vector3(0, 0, -1),
        shot: 'foilDetail',
        scale: 1.0
      },
      {
        id: 'floralCorner',
        name: 'Floral Motif',
        description: 'Blind embossed corner',
        position: new THREE.Vector3(-0.12, 0.1, 0.08),
        normal: new THREE.Vector3(0, 0, -1),
        shot: 'embossDetail',
        scale: 0.8
      },
      {
        id: 'edgeGildTop',
        name: 'Top Edge Gilding',
        description: 'Burnished gold top edge',
        position: new THREE.Vector3(0, 0.16, 0),
        normal: new THREE.Vector3(0, -1, 0),
        shot: 'edgeGild',
        scale: 0.9
      },
      {
        id: 'edgeGildFore',
        name: 'Fore-Edge Gilding',
        description: 'Three-sided gold gilding',
        position: new THREE.Vector3(0.13, 0, 0),
        normal: new THREE.Vector3(-1, 0, 0),
        shot: 'edgeGild',
        scale: 0.9
      },
      {
        id: 'innerText',
        name: 'Invitation Text',
        description: 'Letterpress printed details',
        position: new THREE.Vector3(0, 0.02, 0.05),
        normal: new THREE.Vector3(0, 0, -1),
        shot: 'spreadReveal',
        scale: 1.0
      },
      {
        id: 'waxSeal',
        name: 'Wax Seal',
        description: 'Hand-sealed wax emblem',
        position: new THREE.Vector3(0.08, -0.08, 0.06),
        normal: new THREE.Vector3(0, 0, -1),
        shot: 'foilDetail', // Reuse foil detail shot
        scale: 0.7
      },
      {
        id: 'ribbon',
        name: 'Silk Ribbon',
        description: 'Hand-tied silk ribbon',
        position: new THREE.Vector3(-0.1, -0.05, 0.07),
        normal: new THREE.Vector3(0, 0, -1),
        shot: 'embossDetail',
        scale: 0.8
      }
    ];
    
    // Merge with custom hotspots
    this.hotspots = [...defaultHotspots, ...this.config.hotspots];
    
    // Create visual hotspot markers
    this._createHotspotMeshes();
  }
  
  _createHotspotMeshes() {
    this.hotspotGroup = new THREE.Group();
    this.hotspotGroup.name = 'DetailHotspots';
    this.hotspotGroup.visible = false;
    
    this.hotspots.forEach(hotspot => {
      // Pulsing ring marker
      const ringGeo = new THREE.RingGeometry(0.008, 0.012, 32);
      const ringMat = new THREE.MeshBasicMaterial({
        color: 0xd4af37,
        transparent: true,
        opacity: 0,
        side: THREE.DoubleSide,
        depthWrite: false
      });
      const ring = new THREE.Mesh(ringGeo, ringMat);
      ring.position.copy(hotspot.position);
      ring.lookAt(hotspot.position.clone().add(hotspot.normal));
      ring.userData = { hotspotId: hotspot.id, type: 'ring' };
      ring.scale.setScalar(this.config.hotspotScale);
      this.hotspotGroup.add(ring);
      
      // Center dot
      const dotGeo = new THREE.CircleGeometry(0.004, 16);
      const dotMat = new THREE.MeshBasicMaterial({
        color: 0xfff8e9,
        transparent: true,
        opacity: 0,
        side: THREE.DoubleSide,
        depthWrite: false
      });
      const dot = new THREE.Mesh(dotGeo, dotMat);
      dot.position.copy(hotspot.position);
      dot.position.addScaledVector(hotspot.normal, 0.001);
      dot.lookAt(hotspot.position.clone().add(hotspot.normal));
      dot.userData = { hotspotId: hotspot.id, type: 'dot' };
      dot.scale.setScalar(this.config.hotspotScale);
      this.hotspotGroup.add(dot);
      
      // Label (created on demand)
      hotspot.mesh = { ring, dot };
    });
  }
  
  _bindEvents() {
    if (!this.config.canvas) return;
    
    // Mouse move for hover
    this.config.canvas.addEventListener('mousemove', (e) => this._onMouseMove(e));
    this.config.canvas.addEventListener('touchmove', (e) => this._onTouchMove(e), { passive: true });
    
    // Click for detail
    if (this.config.enableClick) {
      this.config.canvas.addEventListener('click', (e) => this._onClick(e));
      this.config.canvas.addEventListener('touchend', (e) => this._onTouchEnd(e), { passive: true });
    }
    
    // Cleanup on resize
    window.addEventListener('resize', () => this._onResize());
  }
  
  _onMouseMove(event) {
    const rect = this.config.canvas.getBoundingClientRect();
    this.mouse.x = ((event.clientX - rect.left) / rect.width) * 2 - 1;
    this.mouse.y = -((event.clientY - rect.top) / rect.height) * 2 + 1;
    this._checkHover();
  }
  
  _onTouchMove(event) {
    if (event.touches.length > 0) {
      const rect = this.config.canvas.getBoundingClientRect();
      this.mouse.x = ((event.touches[0].clientX - rect.left) / rect.width) * 2 - 1;
      this.mouse.y = -((event.touches[0].clientY - rect.top) / rect.height) * 2 + 1;
      this._checkHover();
    }
  }
  
  _onClick(event) {
    if (this.isInDetail) return; // Already in detail view
    const rect = this.config.canvas.getBoundingClientRect();
    this.mouse.x = ((event.clientX - rect.left) / rect.width) * 2 - 1;
    this.mouse.y = -((event.clientY - rect.top) / rect.height) * 2 + 1;
    this._checkHover(true);
  }
  
  _onTouchEnd(event) {
    if (this.isInDetail) return;
    if (event.changedTouches.length > 0) {
      const rect = this.config.canvas.getBoundingClientRect();
      this.mouse.x = ((event.changedTouches[0].clientX - rect.left) / rect.width) * 2 - 1;
      this.mouse.y = -((event.changedTouches[0].clientY - rect.top) / rect.height) * 2 + 1;
      this._checkHover(true);
    }
  }
  
  _checkHover(isClick = false) {
    if (!this.config.camera || !this.config.camera.getCamera) return;
    
    const camera = this.config.camera.getCamera();
    this.raycaster.setFromCamera(this.mouse, camera);
    
    // Check hotspot meshes
    const hotspotMeshes = [];
    this.hotspots.forEach(h => {
      if (h.mesh) {
        hotspotMeshes.push(h.mesh.ring, h.mesh.dot);
      }
    });
    
    const intersects = this.raycaster.intersectObjects(hotspotMeshes, false);
    
    if (intersects.length > 0) {
      const hit = intersects[0];
      const hotspotId = hit.object.userData.hotspotId;
      const hotspot = this.hotspots.find(h => h.id === hotspotId);
      
      if (hotspot) {
        if (isClick) {
          this.enterDetail(hotspot);
        } else if (this.hoveredHotspot !== hotspotId) {
          this._setHoveredHotspot(hotspot);
        }
        return;
      }
    }
    
    // No hotspot hit
    if (this.hoveredHotspot !== null) {
      this._clearHoveredHotspot();
    }
  }
  
  _setHoveredHotspot(hotspot) {
    this._clearHoveredHotspot();
    this.hoveredHotspot = hotspot.id;
    
    // Animate ring
    if (hotspot.mesh) {
      gsap.to(hotspot.mesh.ring.material, { opacity: 0.6, duration: 0.3, ease: 'power2.out' });
      gsap.to(hotspot.mesh.ring.scale, { x: 1.3, y: 1.3, duration: 0.3, ease: 'power2.out' });
      gsap.to(hotspot.mesh.dot.material, { opacity: 1, duration: 0.2 });
      gsap.to(hotspot.mesh.dot.scale, { x: 1.5, y: 1.5, duration: 0.2, ease: 'back.out(2)' });
    }
    
    if (this.config.onHotspotHover) {
      this.config.onHotspotHover(hotspot, true);
    }
  }
  
  _clearHoveredHotspot() {
    if (this.hoveredHotspot) {
      const hotspot = this.hotspots.find(h => h.id === this.hoveredHotspot);
      if (hotspot && hotspot.mesh) {
        gsap.to(hotspot.mesh.ring.material, { opacity: 0.3, duration: 0.4 });
        gsap.to(hotspot.mesh.ring.scale, { x: 1, y: 1, duration: 0.4 });
        gsap.to(hotspot.mesh.dot.material, { opacity: 0.5, duration: 0.3 });
        gsap.to(hotspot.mesh.dot.scale, { x: 1, y: 1, duration: 0.3 });
      }
    }
    this.hoveredHotspot = null;
    
    if (this.config.onHotspotHover) {
      this.config.onHotspotHover(null, false);
    }
  }
  
  // -----------------------------------------------------------------
  // Public API
  // -----------------------------------------------------------------
  
  /**
   * Enter detail view for a hotspot
   */
  enterDetail(hotspot) {
    if (this.isInDetail) return;
    
    this.activeHotspot = hotspot;
    this.isInDetail = true;
    
    // Hide hotspot markers
    this.showHotspots(false);
    
    // Create detail timeline
    this.detailTimeline = gsap.timeline({
      onComplete: () => this._onDetailHold()
    });
    
    const camShot = this.config.camera.constructor.shots[hotspot.shot];
    if (!camShot) {
      console.warn(`Camera shot "${hotspot.shot}" not found`);
      this.exitDetail();
      return;
    }
    
    // Transition camera
    this.detailTimeline.add(() => {
      this.config.camera.transitionTo(hotspot.shot, this.config.transitionDuration);
    }, 0);
    
    // Focus pull
    if (this.config.focusPull) {
      this.detailTimeline.add(() => {
        this.config.focusPull.pullToMark(hotspot.shot);
      }, 0.2);
    }
    
    // Lighting cue
    this._applyDetailLighting(hotspot.shot);
    
    // Hold
    this.detailTimeline.to({}, { duration: this.config.holdDuration });
    
    // Return
    this.detailTimeline.add(() => {
      this.exitDetail();
    });
    
    if (this.config.onDetailStart) {
      this.config.onDetailStart(hotspot);
    }
  }
  
  _applyDetailLighting(shot) {
    if (!this.config.lighting) return;
    
    const cues = {
      foilDetail: () => {
        this.config.lighting.setAccentLight(0, true, { 
          intensity: 30, 
          position: new THREE.Vector3(0.15, 0.25, 0.3),
          target: new THREE.Vector3(0.05, 0.1, 0)
        });
        this.config.lighting.setAccentLight(1, true, { 
          intensity: 12, 
          position: new THREE.Vector3(-0.1, 0.2, 0.35)
        });
      },
      embossDetail: () => {
        this.config.lighting.setAccentLight(0, true, { 
          intensity: 35, 
          position: new THREE.Vector3(-0.2, 0.4, 0.4),
          target: new THREE.Vector3(-0.05, 0.12, 0),
          angle: Math.PI / 16,
          penumbra: 0.2
        });
      },
      edgeGild: () => {
        this.config.lighting.setAccentLight(0, true, { 
          intensity: 28, 
          position: new THREE.Vector3(0.35, 0.25, 0.2),
          target: new THREE.Vector3(0.1, 0.08, 0)
        });
      },
      spreadReveal: () => {
        this.config.lighting.setAccentLight(0, true, { intensity: 18, position: new THREE.Vector3(0.2, 0.3, 0.4) });
        this.config.lighting.setAccentLight(1, true, { intensity: 18, position: new THREE.Vector3(-0.2, 0.3, 0.4) });
      }
    };
    
    if (cues[shot]) cues[shot]();
  }
  
  _onDetailHold() {
    // Detail hold complete, will auto-return
  }
  
  /**
   * Exit detail view, return to spread view
   */
  exitDetail() {
    if (!this.isInDetail) return;
    
    this.isInDetail = false;
    const previousHotspot = this.activeHotspot;
    this.activeHotspot = null;
    
    // Return camera to spread view
    if (this.config.camera) {
      this.config.camera.transitionTo('spreadReveal', this.config.returnDuration);
    }
    
    // Reset focus
    if (this.config.focusPull) {
      this.config.focusPull.pullToMark('spreadReveal');
    }
    
    // Reset lighting
    this._applyDetailLighting('spreadReveal');
    
    // Show hotspots again after return
    setTimeout(() => {
      this.showHotspots(true);
    }, this.config.returnDuration * 500);
    
    if (this.config.onDetailEnd) {
      this.config.onDetailEnd(previousHotspot);
    }
  }
  
  /**
   * Show/hide hotspot markers
   */
  showHotspots(visible) {
    if (!this.hotspotGroup) return;
    
    this.hotspotGroup.visible = visible && !this.isInDetail;
    
    if (visible) {
      // Staggered entrance animation
      this.hotspots.forEach((hotspot, i) => {
        if (hotspot.mesh) {
          gsap.fromTo(hotspot.mesh.ring.material, 
            { opacity: 0 }, 
            { opacity: 0.3, duration: 0.5, delay: i * 0.08, ease: 'power2.out' }
          );
          gsap.fromTo(hotspot.mesh.dot.material, 
            { opacity: 0 }, 
            { opacity: 0.5, duration: 0.4, delay: i * 0.08 + 0.2, ease: 'power2.out' }
          );
          gsap.fromTo(hotspot.mesh.ring.scale, 
            { x: 0.5, y: 0.5 }, 
            { x: 1, y: 1, duration: 0.6, delay: i * 0.08, ease: 'back.out(2)' }
          );
        }
      });
    } else {
      // Fade out
      this.hotspots.forEach(hotspot => {
        if (hotspot.mesh) {
          gsap.to(hotspot.mesh.ring.material, { opacity: 0, duration: 0.3 });
          gsap.to(hotspot.mesh.dot.material, { opacity: 0, duration: 0.2 });
        }
      });
    }
  }
  
  /**
   * Update hotspot positions (call when book moves/opens)
   */
  updateHotspotPositions(bookTransform) {
    if (!this.hotspotGroup) return;
    
    // Hotspots are in book local space, so they move with book group
    // If bookTransform is provided, apply it
    if (bookTransform) {
      this.hotspotGroup.position.copy(bookTransform.position);
      this.hotspotGroup.rotation.copy(bookTransform.rotation);
      this.hotspotGroup.scale.copy(bookTransform.scale);
    }
  }
  
  /**
   * Add custom hotspot
   */
  addHotspot(hotspot) {
    this.hotspots.push(hotspot);
    // Create mesh for new hotspot
    // ... (similar to _createHotspotMeshes)
  }
  
  /**
   * Remove hotspot
   */
  removeHotspot(id) {
    const index = this.hotspots.findIndex(h => h.id === id);
    if (index !== -1) {
      const hotspot = this.hotspots[index];
      if (hotspot.mesh) {
        this.hotspotGroup.remove(hotspot.mesh.ring);
        this.hotspotGroup.remove(hotspot.mesh.dot);
      }
      this.hotspots.splice(index, 1);
    }
  }
  
  getHotspotGroup() {
    return this.hotspotGroup;
  }
  
  isActive() {
    return this.isInDetail;
  }
  
  getActiveHotspot() {
    return this.activeHotspot;
  }
  
  dispose() {
    if (this.detailTimeline) {
      this.detailTimeline.kill();
    }
    
    if (this.hotspotGroup) {
      this.hotspotGroup.traverse(obj => {
        if (obj.geometry) obj.geometry.dispose();
        if (obj.material) {
          if (Array.isArray(obj.material)) obj.material.forEach(m => m.dispose());
          else obj.material.dispose();
        }
      });
    }
    
    // Remove event listeners
    if (this.config.canvas) {
      this.config.canvas.removeEventListener('mousemove', this._onMouseMove);
      this.config.canvas.removeEventListener('touchmove', this._onTouchMove);
      this.config.canvas.removeEventListener('click', this._onClick);
      this.config.canvas.removeEventListener('touchend', this._onTouchEnd);
    }
    
    window.removeEventListener('resize', this._onResize);
  }
}