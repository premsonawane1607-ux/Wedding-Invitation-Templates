/**
 * DetailSequence — Interactive macro detail exploration
 * After opening sequence, user can explore details with cinematic camera
 * Click/tap on hotspots → smooth camera transition → macro shot → focus pull
 * Enhanced with cinematic transitions, particle effects, and cinematic lighting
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
      photographicPlates: config.photographicPlates,
      
      // Hotspot definitions
      hotspots: config.hotspots || [],
      
      // Behavior
      enableClick: config.enableClick !== false,
      enableHover: config.enableHover !== false,
      transitionDuration: config.transitionDuration || 2.5,
      holdDuration: config.holdDuration || 10.0,
      returnDuration: config.returnDuration || 2.0,
      
      // Visual
      hotspotScale: config.hotspotScale || 1.0,
      showHotspotLabels: config.showHotspotLabels !== false,
      enableParticleEffects: config.enableParticleEffects !== false,
      enableLensFlare: config.enableLensFlare !== false,
      
      // Callbacks
      onDetailStart: config.onDetailStart || null,
      onDetailEnd: config.onDetailEnd || null,
      onHotspotHover: config.onHotspotHover || null,
      onTransitionStart: config.onTransitionStart || null,
      onTransitionComplete: config.onTransitionComplete || null
    };
    
    this.hotspots = [];
    this.activeHotspot = null;
    this.isInDetail = false;
    this.detailTimeline = null;
    this.raycaster = new THREE.Raycaster();
    this.mouse = new THREE.Vector2();
    this.hoveredHotspot = null;
    this.particleSystem = null;
    this.lensFlare = null;
    this.depthOfField = null;
    
    this._initHotspots();
    this._bindEvents();
    
    // Initialize cinematic effects
    if (this.config.enableParticleEffects) {
      this._initParticleSystem();
    }
    if (this.config.enableLensFlare) {
      this._initLensFlare();
    }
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
        scale: 1.0,
        particleColor: 0xffd700,
        particleCount: 30
      },
      {
        id: 'floralCorner',
        name: 'Floral Motif',
        description: 'Blind embossed corner',
        position: new THREE.Vector3(-0.12, 0.1, 0.08),
        normal: new THREE.Vector3(0, 0, -1),
        shot: 'embossDetail',
        scale: 0.8,
        particleColor: 0xffb6c1,
        particleCount: 25
      },
      {
        id: 'edgeGildTop',
        name: 'Top Edge Gilding',
        description: 'Burnished gold top edge',
        position: new THREE.Vector3(0, 0.16, 0),
        normal: new THREE.Vector3(0, -1, 0),
        shot: 'edgeGild',
        scale: 0.9,
        particleColor: 0xffd700,
        particleCount: 20
      },
      {
        id: 'edgeGildFore',
        name: 'Fore-Edge Gilding',
        description: 'Three-sided gold gilding',
        position: new THREE.Vector3(0.13, 0, 0),
        normal: new THREE.Vector3(-1, 0, 0),
        shot: 'edgeGild',
        scale: 0.9,
        particleColor: 0xffd700,
        particleCount: 20
      },
      {
        id: 'innerText',
        name: 'Invitation Text',
        description: 'Letterpress printed details',
        position: new THREE.Vector3(0, 0.02, 0.05),
        normal: new THREE.Vector3(0, 0, -1),
        shot: 'spreadReveal',
        scale: 1.0,
        particleColor: 0xc9a45c,
        particleCount: 15
      },
      {
        id: 'waxSeal',
        name: 'Wax Seal',
        description: 'Hand-sealed wax emblem',
        position: new THREE.Vector3(0.08, -0.08, 0.06),
        normal: new THREE.Vector3(0, 0, -1),
        shot: 'foilDetail', // Reuse foil detail shot
        scale: 0.7,
        particleColor: 0xff8c00,
        particleCount: 25
      },
      {
        id: 'ribbon',
        name: 'Silk Ribbon',
        description: 'Hand-tied silk ribbon',
        position: new THREE.Vector3(-0.1, -0.05, 0.07),
        normal: new THREE.Vector3(0, 0, -1),
        shot: 'embossDetail',
        scale: 0.8,
        particleColor: 0xdda0dd,
        particleCount: 15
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
    
    // Add ambient particle system for hotspots
    this._initHotspotParticles();
  }
  
  _initHotspotParticles() {
    this.hotspotParticles = new THREE.Group();
    this.hotspotGroup.add(this.hotspotParticles);
    
    this.hotspots.forEach(hotspot => {
      const particleCount = hotspot.particleCount || 20;
      const geometry = new THREE.BufferGeometry();
      const positions = new Float32Array(particleCount * 3);
      const colors = new Float32Array(particleCount * 3);
      const sizes = new Float32Array(particleCount);
      const phases = new Float32Array(particleCount);
      const speeds = new Float32Array(particleCount);
      
      const color = new THREE.Color(hotspot.particleColor || 0xd4af37);
      
      for (let i = 0; i < particleCount; i++) {
        const radius = 0.005 + Math.random() * 0.01;
        const theta = Math.random() * Math.PI * 2;
        const phi = Math.acos(2 * Math.random() - 1);
        
        positions[i * 3] = hotspot.position.x + radius * Math.sin(phi) * Math.cos(theta);
        positions[i * 3 + 1] = hotspot.position.y + radius * Math.sin(phi) * Math.sin(theta);
        positions[i * 3 + 2] = hotspot.position.z + radius * Math.cos(phi);
        
        colors[i * 3] = color.r;
        colors[i * 3 + 1] = color.g;
        colors[i * 3 + 2] = color.b;
        
        sizes[i] = 0.001 + Math.random() * 0.002;
        phases[i] = Math.random() * Math.PI * 2;
        speeds[i] = 0.5 + Math.random() * 1.0;
      }
      
      const geometry = new THREE.BufferGeometry();
      geometry.setAttribute('position', new THREE.BufferAttribute(positions, 3));
      geometry.setAttribute('color', new THREE.BufferAttribute(colors, 3));
      geometry.setAttribute('size', new THREE.BufferAttribute(sizes, 1));
      geometry.setAttribute('phase', new THREE.BufferAttribute(phases, 1));
      geometry.setAttribute('speed', new THREE.BufferAttribute(speeds, 1));
      
      const material = new THREE.PointsMaterial({
        size: 0.002,
        vertexColors: true,
        transparent: true,
        opacity: 0,
        sizeAttenuation: true,
        blending: THREE.AdditiveBlending,
        depthWrite: false
      });
      
      const particles = new THREE.Points(geometry, material);
      particles.userData = { 
        hotspotId: hotspot.id, 
        basePositions: positions.slice(),
        phases: phases,
        speeds: speeds
      };
      
      this.hotspotParticles.add(particles);
      hotspot.particles = particles;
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
      gsap.to(hotspot.mesh.ring.material, { opacity: 0.8, duration: 0.3, ease: 'power2.out' });
      gsap.to(hotspot.mesh.ring.scale, { x: 1.4, y: 1.4, duration: 0.3, ease: 'power2.out' });
      gsap.to(hotspot.mesh.dot.material, { opacity: 1, duration: 0.2 });
      gsap.to(hotspot.mesh.dot.scale, { x: 1.8, y: 1.8, duration: 0.2, ease: 'back.out(2)' });
      
      // Animate particles
      if (hotspot.particles) {
        gsap.to(hotspot.particles.material, { opacity: 0.8, duration: 0.5 });
        hotspot.particles.userData.isHovered = true;
      }
    }
    
    // Show tooltip
    this._showTooltip(hotspot);
    
    if (this.config.onHotspotHover) {
      this.config.onHotspotHover(hotspot, true);
    }
  }
  
  _showTooltip(hotspot) {
    // Remove existing tooltip
    this._hideTooltip();
    
    this.tooltip = document.createElement('div');
    this.tooltip.className = 'hotspot-tooltip';
    this.tooltip.innerHTML = `
      <span class="tooltip-name">${hotspot.name}</span>
      <span class="tooltip-desc">${hotspot.description}</span>
    `;
    this.tooltip.style.cssText = `
      position: fixed;
      pointer-events: none;
      z-index: 1000;
      padding: 8px 12px;
      background: rgba(13, 18, 12, 0.95);
      border: 1px solid rgba(216, 182, 120, 0.5);
      border-radius: 4px;
      color: #f7eeda;
      font-family: "Jost", sans-serif;
      font-size: 11px;
      letter-spacing: 0.02em;
      line-height: 1.4;
      box-shadow: 0 8px 32px rgba(0,0,0,0.5), 0 0 16px rgba(216,182,120,0.2);
      backdrop-filter: blur(8px);
      opacity: 0;
      transform: translateY(8px);
      transition: opacity 0.3s ease, transform 0.3s ease;
    `;
    
    const nameEl = this.tooltip.querySelector('.tooltip-name');
    if (nameEl) {
      nameEl.style.cssText = 'display: block; font-weight: 600; color: #d8b678; margin-bottom: 4px; text-transform: uppercase; letter-spacing: 0.05em; font-size: 10px;';
    }
    
    const descEl = this.tooltip.querySelector('.tooltip-desc');
    if (descEl) {
      descEl.style.cssText = 'color: #e8dbc8; font-size: 10px;';
    }
    
    document.body.appendChild(this.tooltip);
    
    // Position tooltip near mouse
    this._updateTooltipPosition();
    
    // Animate in
    requestAnimationFrame(() => {
      this.tooltip.style.opacity = '1';
      this.tooltip.style.transform = 'translateY(0)';
    });
  }
  
  _updateTooltipPosition() {
    if (!this.tooltip) return;
    
    const rect = this.config.canvas.getBoundingClientRect();
    const x = ((this.mouse.x + 1) / 2) * rect.width + rect.left;
    const y = ((-this.mouse.y + 1) / 2) * rect.height + rect.top;
    
    this.tooltip.style.left = (x + 20) + 'px';
    this.tooltip.style.top = (y - 10) + 'px';
  }
  
  _hideTooltip() {
    if (this.tooltip) {
      this.tooltip.style.opacity = '0';
      this.tooltip.style.transform = 'translateY(8px)';
      setTimeout(() => {
        if (this.tooltip && this.tooltip.parentNode) {
          this.tooltip.parentNode.removeChild(this.tooltip);
        }
        this.tooltip = null;
      }, 300);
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
        
        if (hotspot.particles) {
          gsap.to(hotspot.particles.material, { opacity: 0, duration: 0.5 });
          hotspot.particles.userData.isHovered = false;
        }
      }
    }
    this.hoveredHotspot = null;
    
    this._hideTooltip();
    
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
      onComplete: () => this._onDetailHold(),
      onStart: () => {
        if (this.config.onTransitionStart) this.config.onTransitionStart(hotspot);
      },
      onComplete: () => {
        if (this.config.onTransitionComplete) this.config.onTransitionComplete(hotspot);
      }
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
      }, 0.3);
    }
    
    // Lighting cue
    this._applyDetailLighting(hotspot.shot);
    
    // Show relevant photographic plates
    this._showDetailPlates(hotspot);
    
    // Activate lens flare for detail view
    if (this.lensFlare) {
      gsap.to(this.lensFlare.material, { opacity: 0.6, duration: 1.0 });
    }
    
    // Activate depth of field
    if (this.depthOfField) {
      this.depthOfField.enabled = true;
      gsap.to(this.depthOfField, { focalDepth: 0.5, aperture: 0.8, duration: 1.0 });
    }
    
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
  
  _showDetailPlates(hotspot) {
    if (!this.config.photographicPlates) return;
    
    const plateMap = {
      'foilDetail': ['palaceArchitectureDetail', 'goldFoil'],
      'embossDetail': ['palaceArchitectureDetail', 'embossDetail'],
      'edgeGild': ['edgeGild', 'goldFoil'],
      'spreadReveal': ['spreadReveal', 'finalInvitation'],
      'foilDetail': ['palaceArchitectureDetail', 'goldFoil']
    };
    
    const plates = plateMap[hotspot.shot] || [];
    
    plates.forEach((plateId, index) => {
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
    
    // Kill any existing timeline
    if (this.detailTimeline) {
      this.detailTimeline.kill();
    }
    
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
    
    // Hide detail plates
    this._hideDetailPlates();
    
    // Deactivate lens flare
    if (this.lensFlare) {
      gsap.to(this.lensFlare.material, { opacity: 0, duration: 1.5 });
    }
    
    // Deactivate depth of field
    if (this.depthOfField) {
      this.depthOfField.enabled = false;
      gsap.to(this.depthOfField, { focalDepth: 1.0, aperture: 0.1, duration: 2.0 });
    }
    
    // Show hotspots again after return
    setTimeout(() => {
      this.showHotspots(true);
    }, this.config.returnDuration * 500);
    
    if (this.config.onDetailEnd) {
      this.config.onDetailEnd(this.activeHotspot);
    }
  }
  
  _hideDetailPlates() {
    if (!this.config.photographicPlates) return;
    
    Object.values(this.config.photographicPlates).forEach(plate => {
      if (plate && plate.material) {
        gsap.to(plate.material, { opacity: 0, duration: 1.0, ease: 'power2.in' });
      }
    });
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
            { opacity: 0.4, duration: 0.6, delay: i * 0.08, ease: 'power2.out' }
          );
          gsap.fromTo(hotspot.mesh.dot.material, 
            { opacity: 0 }, 
            { opacity: 0.6, duration: 0.5, delay: i * 0.08 + 0.2, ease: 'power2.out' }
          );
          gsap.fromTo(hotspot.mesh.ring.scale, 
            { x: 0.5, y: 0.5 }, 
            { x: 1, y: 1, duration: 0.8, delay: i * 0.08, ease: 'back.out(2)' }
          );
          
          // Animate particles
          if (hotspot.particles) {
            gsap.to(hotspot.particles.material, { opacity: 0.3, duration: 0.8, delay: i * 0.05 });
            hotspot.particles.userData.isHovered = false;
          }
        }
      });
    } else {
      // Fade out
      this.hotspots.forEach(hotspot => {
        if (hotspot.mesh) {
          gsap.to(hotspot.mesh.ring.material, { opacity: 0, duration: 0.3 });
          gsap.to(hotspot.mesh.dot.material, { opacity: 0, duration: 0.2 });
        }
        if (hotspot.particles) {
          gsap.to(hotspot.particles.material, { opacity: 0, duration: 0.3 });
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
      if (hotspot.particles) {
        this.hotspotParticles.remove(hotspot.particles);
        hotspot.particles.geometry.dispose();
        hotspot.particles.material.dispose();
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
  
  /**
   * Initialize lens flare effect
   */
  _initLensFlare() {
    // Create lens flare elements
    const flareGeometry = new THREE.RingGeometry(0.01, 0.05, 32);
    const flareMaterial = new THREE.MeshBasicMaterial({
      color: 0xffd700,
      transparent: true,
      opacity: 0,
      side: THREE.DoubleSide,
      blending: THREE.AdditiveBlending,
      depthWrite: false
    });
    
    this.lensFlare = new THREE.Mesh(flareGeometry, flareMaterial);
    this.lensFlare.renderOrder = 100;
    
    if (this.config.camera && this.config.camera.getCamera) {
      this.config.camera.getCamera().add(this.lensFlare);
    }
  }
  
  /**
   * Initialize particle system for ambient effects
   */
  _initParticleSystem() {
    this.particleSystem = new THREE.Group();
    this.particleSystem.name = 'AmbientParticles';
    
    const particleCount = 200;
    const geometry = new THREE.BufferGeometry();
    const positions = new Float32Array(particleCount * 3);
    const colors = new Float32Array(particleCount * 3);
    const sizes = new Float32Array(particleCount);
    const velocities = new Float32Array(particleCount * 3);
    
    for (let i = 0; i < particleCount; i++) {
      // Distribute in a sphere around the invitation
      const radius = 0.3 + Math.random() * 0.4;
      const theta = Math.random() * Math.PI * 2;
      const phi = Math.acos(2 * Math.random() - 1);
      
      positions[i * 3] = radius * Math.sin(phi) * Math.cos(theta);
      positions[i * 3 + 1] = radius * Math.sin(phi) * Math.sin(theta) + 0.1;
      positions[i * 3 + 2] = radius * Math.cos(phi);
      
      // Gold color variations
      const hue = 0.1 + Math.random() * 0.1; // Gold range
      const color = new THREE.Color().setHSL(hue, 0.8, 0.5 + Math.random() * 0.3);
      colors[i * 3] = color.r;
      colors[i * 3 + 1] = color.g;
      colors[i * 3 + 2] = color.b;
      
      sizes[i] = 0.001 + Math.random() * 0.003;
      
      // Slow drift velocities
      velocities[i * 3] = (Math.random() - 0.5) * 0.0005;
      velocities[i * 3 + 1] = (Math.random() - 0.5) * 0.0005;
      velocities[i * 3 + 2] = (Math.random() - 0.5) * 0.0005;
    }
    
    const geometry = new THREE.BufferGeometry();
    geometry.setAttribute('position', new THREE.BufferAttribute(positions, 3));
    geometry.setAttribute('color', new THREE.BufferAttribute(colors, 3));
    geometry.setAttribute('size', new THREE.BufferAttribute(sizes, 1));
    geometry.setAttribute('velocity', new THREE.BufferAttribute(velocities, 3));
    
    const material = new THREE.PointsMaterial({
      size: 0.003,
      vertexColors: true,
      transparent: true,
      opacity: 0.4,
      sizeAttenuation: true,
      blending: THREE.AdditiveBlending,
      depthWrite: false
    });
    
    this.particleMesh = new THREE.Points(geometry, material);
    this.particleSystem.add(this.particleMesh);
    
    // Add to scene
    if (this.config.book && this.config.book.getGroup) {
      this.config.book.getGroup().add(this.particleSystem);
    }
  }
  
  /**
   * Update particle system
   */
  updateParticles(dt) {
    if (!this.particleMesh || !this.particleMesh.geometry.attributes.position) return;
    
    const positions = this.particleMesh.geometry.attributes.position.array;
    const velocities = this.particleMesh.geometry.attributes.velocity.array;
    const count = positions.length / 3;
    
    for (let i = 0; i < count; i++) {
      // Apply velocity
      positions[i * 3] += velocities[i * 3] * dt * 60;
      positions[i * 3 + 1] += velocities[i * 3 + 1] * dt * 60;
      positions[i * 3 + 2] += velocities[i * 3 + 2] * dt * 60;
      
      // Boundary check - keep in sphere
      const radius = Math.sqrt(
        positions[i * 3] ** 2 + 
        (positions[i * 3 + 1] - 0.1) ** 2 + 
        positions[i * 3 + 2] ** 2
      );
      
      if (radius > 0.7) {
        // Bounce back
        velocities[i * 3] *= -0.5;
        velocities[i * 3 + 1] *= -0.5;
        velocities[i * 3 + 2] *= -0.5;
      }
    }
    
    this.particleMesh.geometry.attributes.position.needsUpdate = true;
  }
  
  /**
   * Update hotspot particles
   */
  updateHotspotParticles(dt) {
    this.hotspots.forEach(hotspot => {
      if (!hotspot.particles) return;
      
      const positions = hotspot.particles.geometry.attributes.position.array;
      const phases = hotspot.particles.userData.phases;
      const speeds = hotspot.particles.userData.speeds;
      const basePositions = hotspot.particles.userData.basePositions;
      const count = positions.length / 3;
      const isHovered = hotspot.particles.userData.isHovered;
      
      for (let i = 0; i < count; i++) {
        const phase = phases[i] + speeds[i] * dt * 2;
        phases[i] = phase;
        
        const amplitude = isHovered ? 0.008 : 0.004;
        const offset = Math.sin(phase) * amplitude;
        
        positions[i * 3] = basePositions[i * 3] + offset * Math.cos(phases[i] * 0.7);
        positions[i * 3 + 1] = basePositions[i * 3 + 1] + offset * Math.sin(phases[i] * 0.5);
        positions[i * 3 + 2] = basePositions[i * 3 + 2] + offset * Math.sin(phases[i] * 0.3);
      }
      
      hotspot.particles.geometry.attributes.position.needsUpdate = true;
      
      // Update opacity based on hover
      const targetOpacity = hotspot.particles.userData.isHovered ? 0.8 : 0.3;
      hotspot.particles.material.opacity += (targetOpacity - hotspot.particles.material.opacity) * 0.1;
    }
  }
  
  /**
   * Update lens flare
   */
  updateLensFlare(camera) {
    if (!this.lensFlare) return;
    
    // Position lens flare at light source
    const lightPos = new THREE.Vector3(0.2, 0.3, 0.5);
    lightPos.applyMatrix4(camera.matrixWorldInverse);
    
    this.lensFlare.position.copy(lightPos);
    this.lensFlare.lookAt(camera.position);
  }
  
  /**
   * Update depth of field
   */
  updateDepthOfField() {
    if (!this.depthOfField || !this.depthOfField.enabled) return;
    
    if (this.activeHotspot) {
      // Focus on hotspot
      const distance = this.config.camera.getCamera().position.distanceTo(this.activeHotspot.position);
      this.depthOfField.focalDepth = distance;
      this.depthOfField.aperture = 0.6;
    }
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
    
    if (this.particleSystem) {
      this.particleSystem.traverse(obj => {
        if (obj.geometry) obj.geometry.dispose();
        if (obj.material) {
          if (Array.isArray(obj.material)) obj.material.forEach(m => m.dispose());
          else obj.material.dispose();
        }
      });
    }
    
    if (this.lensFlare) {
      this.lensFlare.geometry.dispose();
      this.lensFlare.material.dispose();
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