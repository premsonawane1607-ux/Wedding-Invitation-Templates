/**
 * InvitationBook — Realistic luxury wedding invitation geometry
 * Physical construction: covers, spine, pages with real thickness
 * No flat planes — every element has volume and mass
 */

import * as THREE from 'three';
import { Page } from './Page.js';
import { Hinge } from './Hinge.js';

export class InvitationBook {
  constructor(config = {}) {
    this.config = {
      // Real-world dimensions in centimeters
      width: config.width || 15.0,
      height: config.height || 21.0,
      closedThickness: config.closedThickness || 0.35,
      pageCount: config.pageCount || 4, // cover + inner spreads
      pageThickness: config.pageThickness || 0.032, // ~300gsm paper
      coverThickness: config.coverThickness || 0.055, // heavier cover board
      
      // Hinge mechanics
      hingeOffset: config.hingeOffset || 0.20, // 2mm from edge
      hingeGap: config.hingeGap || 0.12, // gap between cover and page block
      
      // Paper physics
      bendStiffness: config.bendStiffness || 0.85, // resistance to curling
      gravityBend: config.gravityBend || 0.0035, // max curl under gravity (m)
      
      // Edge gilding
      edgeGildThickness: config.edgeGildThickness || 0.004,
      
      // Embossing/debossing depth
      embossDepth: config.embossDepth || 0.0008, // 0.8mm
      debossDepth: config.debossDepth || 0.0006,
      
      // Corner rounding (luxury cards have slightly rounded corners)
      cornerRadius: config.cornerRadius || 0.15,
      
      // Theme
      theme: config.theme || 'cinematic',
      
      // Quality
      segments: config.segments || 32,
      pageSegments: config.pageSegments || 16
    };
    
    this.group = new THREE.Group();
    this.pages = [];
    this.covers = { front: null, back: null };
    this.spine = null;
    this.hinges = { front: null, back: null };
    this.edgeGild = null;
    this.embossments = [];
    
    this._build();
  }
  
  _build() {
    this._buildCovers();
    this._buildSpine();
    this._buildPages();
    this._buildHinges();
    this._buildEdgeGilding();
    this._applyThemeMaterials();
    
    // Initial closed state
    this.close(true);
  }
  
  _buildCovers() {
    const { width, height, coverThickness, cornerRadius, segments } = this.config;
    const hw = width / 2;
    const hh = height / 2;
    const ht = coverThickness / 2;
    
    // Rounded box geometry for covers
    const coverGeo = new THREE.BoxGeometry(width, height, coverThickness, segments, segments, 4);
    this._roundCorners(coverGeo, cornerRadius);
    
    // Front cover (opens to the right)
    this.covers.front = new THREE.Mesh(coverGeo);
    this.covers.front.position.set(hw + this.config.hingeOffset + this.config.hingeGap, 0, 0);
    this.covers.front.castShadow = true;
    this.covers.front.receiveShadow = true;
    this.covers.front.userData = { type: 'cover', side: 'front' };
    this.group.add(this.covers.front);
    
    // Back cover (opens to the left)
    this.covers.back = new THREE.Mesh(coverGeo);
    this.covers.back.position.set(-hw - this.config.hingeOffset - this.config.hingeGap, 0, 0);
    this.covers.back.castShadow = true;
    this.covers.back.receiveShadow = true;
    this.covers.back.userData = { type: 'cover', side: 'back' };
    this.group.add(this.covers.back);
  }
  
  _buildSpine() {
    const { width, height, closedThickness, coverThickness, cornerRadius, segments } = this.config;
    const hw = width / 2;
    const hh = height / 2;
    
    // Spine width = closed thickness minus covers
    const spineWidth = closedThickness - coverThickness;
    
    const spineGeo = new THREE.BoxGeometry(spineWidth, height, coverThickness, 8, segments, 4);
    this._roundCorners(spineGeo, cornerRadius, ['x']); // Only round spine corners
    
    this.spine = new THREE.Mesh(spineGeo);
    this.spine.position.set(0, 0, 0);
    this.spine.castShadow = true;
    this.spine.receiveShadow = true;
    this.spine.userData = { type: 'spine' };
    this.group.add(this.spine);
  }
  
  _buildPages() {
    const { width, height, pageCount, pageThickness, cornerRadius, pageSegments, bendStiffness, gravityBend } = this.config;
    
    // Page block: all inner pages as a single block for physics, but individually rendered
    // We create individual page meshes for rendering but simulate as block
    const totalPageThickness = (pageCount - 2) * pageThickness; // Exclude covers
    const hw = width / 2;
    const hh = height / 2;
    
    // Create individual pages for visual fidelity
    for (let i = 0; i < pageCount - 2; i++) {
      const page = new Page({
        width,
        height,
        thickness: pageThickness,
        index: i,
        total: pageCount - 2,
        cornerRadius,
        segments: pageSegments,
        bendStiffness,
        gravityBend,
        isLeftPage: i % 2 === 0
      });
      
      // Position in closed state (stacked at spine)
      const zOffset = (i - (pageCount - 3) / 2) * pageThickness;
      page.group.position.set(hw + this.config.hingeOffset + this.config.hingeGap, 0, zOffset);
      page.group.userData.closedZ = zOffset;
      
      this.pages.push(page);
      this.group.add(page.group);
    }
  }
  
  _buildHinges() {
    const { width, height, coverThickness, hingeOffset, hingeGap } = this.config;
    
    // Front hinge (right side of spine)
    this.hinges.front = new Hinge({
      axis: 'y',
      pivotOffset: new THREE.Vector3(hingeOffset + hingeGap / 2, 0, 0),
      coverThickness,
      pageBlockThickness: (this.config.pageCount - 2) * this.config.pageThickness,
      height,
      side: 'right'
    });
    this.hinges.front.group.position.set(hingeOffset, 0, 0);
    this.group.add(this.hinges.front.group);
    
    // Back hinge (left side of spine)
    this.hinges.back = new Hinge({
      axis: 'y',
      pivotOffset: new THREE.Vector3(-hingeOffset - hingeGap / 2, 0, 0),
      coverThickness,
      pageBlockThickness: (this.config.pageCount - 2) * this.config.pageThickness,
      height,
      side: 'left'
    });
    this.hinges.back.group.position.set(-hingeOffset, 0, 0);
    this.group.add(this.hinges.back.group);
  }
  
  _buildEdgeGilding() {
    const { width, height, closedThickness, edgeGildThickness, cornerRadius } = this.config;
    const hw = width / 2;
    const hh = height / 2;
    const ht = closedThickness / 2;
    
    // Three exposed edges: top, bottom, fore-edge (right for front, left for back)
    // We create thin gilded strips on the page block edges
    const gildGeo = new THREE.BoxGeometry(
      (this.config.pageCount - 2) * this.config.pageThickness,
      height,
      edgeGildThickness,
      4, 16, 2
    );
    
    this.edgeGild = new THREE.Group();
    
    // Fore-edge gilding (visible when closed)
    const foreEdge = new THREE.Mesh(gildGeo);
    foreEdge.position.set(hw + this.config.hingeOffset + this.config.hingeGap + edgeGildThickness / 2, 0, 0);
    foreEdge.rotation.y = Math.PI / 2;
    this.edgeGild.add(foreEdge);
    
    // Top edge gilding
    const topGildGeo = new THREE.BoxGeometry(width, edgeGildThickness, closedThickness, 16, 2, 4);
    const topEdge = new THREE.Mesh(topGildGeo);
    topEdge.position.set(0, hh + edgeGildThickness / 2, 0);
    this.edgeGild.add(topEdge);
    
    // Bottom edge gilding
    const bottomEdge = new THREE.Mesh(topGildGeo);
    bottomEdge.position.set(0, -hh - edgeGildThickness / 2, 0);
    this.edgeGild.add(bottomEdge);
    
    this.edgeGild.userData = { type: 'edgeGild' };
    this.group.add(this.edgeGild);
  }
  
  _applyThemeMaterials() {
    // Materials will be applied by InvitationMaterials system
    // This just sets up userData for material assignment
    this.covers.front.userData.materialSlot = 'coverFront';
    this.covers.back.userData.materialSlot = 'coverBack';
    this.spine.userData.materialSlot = 'spine';
    this.edgeGild.userData.materialSlot = 'edgeGild';
    
    this.pages.forEach((page, i) => {
      page.group.userData.materialSlot = i % 2 === 0 ? 'pageLeft' : 'pageRight';
      page.front.userData.materialSlot = 'pageFront';
      page.back.userData.materialSlot = 'pageBack';
      page.edge.userData.materialSlot = 'pageEdge';
    });
  }
  
  _roundCorners(geometry, radius, axes = ['x', 'y']) {
    const position = geometry.attributes.position;
    const hw = this.config.width / 2;
    const hh = this.config.height / 2;
    const ht = geometry.parameters.depth / 2;
    
    for (let i = 0; i < position.count; i++) {
      const x = position.getX(i);
      const y = position.getY(i);
      const z = position.getZ(i);
      
      let nx = x, ny = y, nz = z;
      let modified = false;
      
      // Round corners on specified axes
      if (axes.includes('x') && Math.abs(x) > hw - radius) {
        const dx = Math.abs(x) - (hw - radius);
        const dy = Math.max(0, radius - Math.abs(y) + (hh - radius));
        if (dy > 0) {
          const dist = Math.sqrt(dx * dx + dy * dy);
          if (dist < radius) {
            const scale = (radius - dist) / radius * 0.5;
            nx = Math.sign(x) * (hw - radius + dx * (1 - scale));
            ny = Math.sign(y) * (hh - radius + dy * (1 - scale));
            modified = true;
          }
        }
      }
      
      if (axes.includes('y') && Math.abs(y) > hh - radius) {
        const dy = Math.abs(y) - (hh - radius);
        const dx = Math.max(0, radius - Math.abs(x) + (hw - radius));
        if (dx > 0) {
          const dist = Math.sqrt(dx * dx + dy * dy);
          if (dist < radius) {
            const scale = (radius - dist) / radius * 0.5;
            nx = Math.sign(x) * (hw - radius + dx * (1 - scale));
            ny = Math.sign(y) * (hh - radius + dy * (1 - scale));
            modified = true;
          }
        }
      }
      
      if (modified) {
        position.setXYZ(i, nx, ny, nz);
      }
    }
    geometry.computeVertexNormals();
  }
  
  // Public API for animation
  
  /**
   * Set open progress (0 = closed, 1 = fully open)
   * Drives hinge rotation, page fanning, cover movement
   */
  setOpenProgress(progress, physicsState = {}) {
    const clamped = THREE.MathUtils.clamp(progress, 0, 1);
    
    // Hinge rotation: 0 to ~165 degrees (slightly past flat for natural feel)
    const maxHingeAngle = Math.PI * 0.917; // 165°
    const hingeAngle = THREE.MathUtils.lerp(0, maxHingeAngle, this._easeOutCubic(clamped));
    
    // Apply to hinges
    this.hinges.front.setAngle(-hingeAngle); // Negative = opens right
    this.hinges.back.setAngle(hingeAngle);   // Positive = opens left
    
    // Cover follows hinge
    this.covers.front.rotation.y = -hingeAngle;
    this.covers.back.rotation.y = hingeAngle;
    
    // Update cover positions (they rotate around hinge pivot)
    const { hingeOffset, hingeGap, coverThickness } = this.config;
    const coverPivotX = hingeOffset + hingeGap / 2;
    
    // Front cover position relative to hinge
    const frontCoverLocal = new THREE.Vector3(coverPivotX, 0, 0);
    frontCoverLocal.applyAxisAngle(new THREE.Vector3(0, 1, 0), -hingeAngle);
    this.covers.front.position.x = hingeOffset + frontCoverLocal.x;
    this.covers.front.position.z = frontCoverLocal.z;
    
    // Back cover
    const backCoverLocal = new THREE.Vector3(-coverPivotX, 0, 0);
    backCoverLocal.applyAxisAngle(new THREE.Vector3(0, 1, 0), hingeAngle);
    this.covers.back.position.x = -hingeOffset + backCoverLocal.x;
    this.covers.back.position.z = backCoverLocal.z;
    
    // Page fanning: pages spread out as book opens
    this._updatePageFanning(clamped, hingeAngle, physicsState);
    
    // Spine slight compression
    this._updateSpine(clamped);
    
    // Edge gilding follows page block
    this._updateEdgeGilding(clamped, hingeAngle);
  }
  
  _updatePageFanning(progress, hingeAngle, physicsState) {
    const { pageCount, pageThickness, hingeOffset, hingeGap } = this.config;
    const innerPageCount = pageCount - 2;
    
    if (innerPageCount === 0) return;
    
    // Pages fan out from the spine
    // At closed: all stacked at z=0
    // At open: fanned with slight stagger
    const maxFanAngle = Math.PI * 0.08; // ~14 degrees max fan
    const fanProgress = this._easeOutQuart(progress);
    
    // Physics-based secondary motion
    const inertia = physicsState.pageInertia || 0;
    const sway = physicsState.pageSway || 0;
    
    this.pages.forEach((page, i) => {
      const normalizedIndex = i / Math.max(1, innerPageCount - 1);
      const centerBias = 1 - Math.abs(normalizedIndex - 0.5) * 2; // Middle pages fan more
      
      const fanAngle = maxFanAngle * fanProgress * centerBias;
      const totalAngle = -hingeAngle + fanAngle + inertia * 0.02 + sway * 0.01;
      
      // Page rotation
      page.group.rotation.y = totalAngle;
      
      // Page position: rotates around spine edge
      const pagePivotX = hingeOffset + hingeGap;
      const pageLocal = new THREE.Vector3(pagePivotX, 0, page.group.userData.closedZ);
      pageLocal.applyAxisAngle(new THREE.Vector3(0, 1, 0), totalAngle);
      page.group.position.x = hingeOffset + pageLocal.x;
      page.group.position.z = pageLocal.z;
      
      // Apply bend deformation
      page.setBend(fanProgress * centerBend * 0.5 + inertia * 0.001);
    });
  }
  
  _updateSpine(progress) {
    // Spine slightly compresses and widens as book opens
    const compression = 1 - progress * 0.03; // 3% compression
    const widening = 1 + progress * 0.02;    // 2% widening
    this.spine.scale.set(widening, 1, compression);
  }
  
  _updateEdgeGilding(progress, hingeAngle) {
    // Edge gilding stays with page block
    const { hingeOffset, hingeGap, pageCount, pageThickness } = this.config;
    const pageBlockWidth = (pageCount - 2) * pageThickness;
    
    this.edgeGild.rotation.y = -hingeAngle;
    const pivotX = hingeOffset + hingeGap + pageBlockWidth / 2;
    const gildLocal = new THREE.Vector3(pivotX, 0, 0);
    gildLocal.applyAxisAngle(new THREE.Vector3(0, 1, 0), -hingeAngle);
    this.edgeGild.position.x = hingeOffset + gildLocal.x;
    this.edgeGild.position.z = gildLocal.z;
  }
  
  _easeOutCubic(t) { return 1 - Math.pow(1 - t, 3); }
  _easeOutQuart(t) { return 1 - Math.pow(1 - t, 4); }
  
  // State presets
  close(instant = false) {
    if (instant) {
      this.setOpenProgress(0);
    }
    this.targetProgress = 0;
  }
  
  open(instant = false) {
    if (instant) {
      this.setOpenProgress(1);
    }
    this.targetProgress = 1;
  }
  
  getGroup() { return this.group; }
  
  /**
   * Get the center position of the page block (for contact shadows, etc.)
   */
  getPageBlockCenter() {
    const { hingeOffset, hingeGap, pageCount, pageThickness } = this.config;
    const pageBlockWidth = (pageCount - 2) * pageThickness;
    
    // Page block center in local space (relative to book group)
    const centerX = hingeOffset + hingeGap + pageBlockWidth / 2;
    const centerZ = 0; // Pages are centered on Z
    
    // Apply current hinge rotation to get world position
    const hingeAngle = this.hinges.front?.currentAngle || 0;
    const center = new THREE.Vector3(centerX, 0, centerZ);
    center.applyAxisAngle(new THREE.Vector3(0, 1, 0), -hingeAngle);
    
    // Add book group position
    center.add(this.group.position);
    
    return center;
  }
  
  getMeshes() {
    const meshes = [
      this.covers.front, this.covers.back,
      this.spine, this.edgeGild,
      ...this.pages.flatMap(p => [p.front, p.back, p.edge])
    ];
    return meshes.filter(Boolean);
  }
  
  dispose() {
    this.pages.forEach(p => p.dispose());
    this.hinges.front.dispose();
    this.hinges.back.dispose();
    
    this.group.traverse(obj => {
      if (obj.geometry) obj.geometry.dispose();
      if (obj.material) {
        if (Array.isArray(obj.material)) obj.material.forEach(m => m.dispose());
        else obj.material.dispose();
      }
    });
  }
}