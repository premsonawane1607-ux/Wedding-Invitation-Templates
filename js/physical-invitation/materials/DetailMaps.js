/**
 * DetailMaps — Micro-detail normal and roughness maps for extreme close-ups
 * Paper fiber, foil crystalline structure, velvet pile, silk weave
 * Used as secondary detail layer over base materials
 */

import * as THREE from 'three';

export class DetailMaps {
  constructor(config = {}) {
    this.config = {
      size: config.size || 512,
      useCanvas: config.useCanvas !== false,
      cache: new Map()
    };
    
    this.detailMaps = new Map();
    this._generateStandardDetails();
  }
  
  _generateStandardDetails() {
    // Paper fiber detail
    this.detailMaps.set('paperFiber', this._createPaperFiberDetail());
    
    // Foil crystalline structure
    this.detailMaps.set('foilCrystal', this._createFoilCrystalDetail());
    
    // Velvet pile direction
    this.detailMaps.set('velvetPile', this._createVelvetPileDetail());
    
    // Silk weave
    this.detailMaps.set('silkWeave', this._createSilkWeaveDetail());
    
    // Wax surface tension
    this.detailMaps.set('waxSurface', this._createWaxSurfaceDetail());
    
    // Edge gilding micro-facets
    this.detailMaps.set('edgeGildFacets', this._createEdgeGildFacetsDetail());
    
    // Embossing tool marks
    this.detailMaps.set('embossTool', this._createEmbossToolDetail());
  }
  
  _createPaperFiberDetail() {
    const { size } = this.config;
    const canvas = document.createElement('canvas');
    canvas.width = canvas.height = size;
    const ctx = canvas.getContext('2d');
    
    // Base normal (pointing up)
    const baseColor = [128, 128, 255];
    ctx.fillStyle = `rgb(${baseColor[0]}, ${baseColor[1]}, ${baseColor[2]})`;
    ctx.fillRect(0, 0, size, size);
    
    // Paper fibers: long, thin, slightly random orientation
    const fiberCount = size * size * 0.0008;
    const fiberLength = size * 0.08;
    const fiberWidth = 1.5;
    
    for (let i = 0; i < fiberCount; i++) {
      const x = Math.random() * size;
      const y = Math.random() * size;
      const angle = (Math.random() - 0.5) * Math.PI * 0.6; // Mostly horizontal
      const length = fiberLength * (0.7 + Math.random() * 0.6);
      const width = fiberWidth * (0.8 + Math.random() * 0.4);
      
      // Fiber normal: tilted along fiber direction
      const nx = 128 + Math.sin(angle) * 15;
      const ny = 128 + Math.cos(angle) * 15;
      const nz = 255 - 20;
      
      ctx.save();
      ctx.translate(x, y);
      ctx.rotate(angle);
      
      // Gradient along fiber for 3D effect
      const grad = ctx.createLinearGradient(-length/2, -width/2, length/2, width/2);
      grad.addColorStop(0, `rgb(${nx-10}, ${ny-10}, ${nz})`);
      grad.addColorStop(0.5, `rgb(${nx}, ${ny}, ${nz})`);
      grad.addColorStop(1, `rgb(${nx-10}, ${ny-10}, ${nz})`);
      
      ctx.fillStyle = grad;
      ctx.fillRect(-length/2, -width/2, length, width);
      ctx.restore();
    }
    
    // Subtle surface noise
    const imageData = ctx.getImageData(0, 0, size, size);
    const data = imageData.data;
    for (let i = 0; i < data.length; i += 4) {
      const n = (Math.random() - 0.5) * 4;
      data[i] = THREE.MathUtils.clamp(data[i] + n, 0, 255);
      data[i+1] = THREE.MathUtils.clamp(data[i+1] + n, 0, 255);
      data[i+2] = THREE.MathUtils.clamp(data[i+2] + n, 0, 255);
    }
    ctx.putImageData(imageData, 0, 0);
    
    const tex = new THREE.CanvasTexture(canvas);
    tex.wrapS = tex.wrapT = THREE.RepeatWrapping;
    tex.repeat.set(8, 8); // High frequency for close-ups
    tex.colorSpace = THREE.SRGBColorSpace;
    tex.name = 'paperFiberDetail';
    return tex;
  }
  
  _createFoilCrystalDetail() {
    const { size } = this.config;
    const canvas = document.createElement('canvas');
    canvas.width = canvas.height = size;
    const ctx = canvas.getContext('2d');
    
    // Gold foil has crystalline microstructure
    // Create Voronoi-like cells with varying orientations
    const cellCount = 150;
    const cells = [];
    
    for (let i = 0; i < cellCount; i++) {
      cells.push({
        x: Math.random() * size,
        y: Math.random() * size,
        r: Math.random() * 0.5 + 0.5, // Random orientation
        g: Math.random() * 0.3 + 0.7,
        b: 1.0
      });
    }
    
    // Render Voronoi
    const imageData = ctx.createImageData(size, size);
    const data = imageData.data;
    
    for (let y = 0; y < size; y++) {
      for (let x = 0; x < size; x++) {
        let minDist = Infinity;
        let closestCell = null;
        
        // Find nearest cell (simplified - use grid for performance)
        const gridSize = Math.ceil(Math.sqrt(cellCount));
        const cellW = size / gridSize;
        const cellH = size / gridSize;
        const gx = Math.floor(x / cellW);
        const gy = Math.floor(y / cellH);
        
        // Check 3x3 neighboring grid cells
        for (let dy = -1; dy <= 1; dy++) {
          for (let dx = -1; dx <= 1; dx++) {
            const nx = gx + dx;
            const ny = gy + dy;
            if (nx >= 0 && nx < gridSize && ny >= 0 && ny < gridSize) {
              const idx = ny * gridSize + nx;
              if (idx < cells.length) {
                const cell = cells[idx];
                const dx2 = x - cell.x;
                const dy2 = y - cell.y;
                const dist = dx2 * dx2 + dy2 * dy2;
                if (dist < minDist) {
                  minDist = dist;
                  closestCell = cell;
                }
              }
            }
          }
        }
        
        if (closestCell) {
          // Cell interior: slight normal variation
          const idx = (y * size + x) * 4;
          const edgeDist = Math.sqrt(minDist);
          const maxEdge = Math.sqrt(cellW * cellW + cellH * cellH) / 2;
          const edgeFactor = 1 - THREE.MathUtils.clamp(edgeDist / maxEdge, 0, 1);
          
          data[idx] = Math.round(128 + closestCell.r * 40 * edgeFactor);     // R
          data[idx + 1] = Math.round(128 + closestCell.g * 30 * edgeFactor); // G
          data[idx + 2] = Math.round(255 - 15 * edgeFactor);                 // B (mostly up)
          data[idx + 3] = 255;
        }
      }
    }
    
    ctx.putImageData(imageData, 0, 0);
    
    const tex = new THREE.CanvasTexture(canvas);
    tex.wrapS = tex.wrapT = THREE.RepeatWrapping;
    tex.repeat.set(20, 20); // Very high frequency for macro shots
    tex.colorSpace = THREE.SRGBColorSpace;
    tex.name = 'foilCrystalDetail';
    return tex;
  }
  
  _createVelvetPileDetail() {
    const { size } = this.config;
    const canvas = document.createElement('canvas');
    canvas.width = canvas.height = size;
    const ctx = canvas.getContext('2d');
    
    // Velvet fibers all pointing up, but with slight variation
    // Normal map: mostly (0, 0, 1) with tiny variations
    const baseColor = [128, 128, 255];
    ctx.fillStyle = `rgb(${baseColor[0]}, ${baseColor[1]}, ${baseColor[2]})`;
    ctx.fillRect(0, 0, size, size);
    
    // Add fiber shadows (darker areas between fibers)
    const fiberDensity = size * size * 0.002;
    for (let i = 0; i < fiberDensity; i++) {
      const x = Math.random() * size;
      const y = Math.random() * size;
      const r = 1 + Math.random() * 2;
      
      const grad = ctx.createRadialGradient(x, y, 0, x, y, r);
      grad.addColorStop(0, 'rgba(120, 120, 250, 0.15)');
      grad.addColorStop(1, 'rgba(128, 128, 255, 0)');
      
      ctx.fillStyle = grad;
      ctx.beginPath();
      ctx.arc(x, y, r, 0, Math.PI * 2);
      ctx.fill();
    }
    
    const tex = new THREE.CanvasTexture(canvas);
    tex.wrapS = tex.wrapT = THREE.RepeatWrapping;
    tex.repeat.set(6, 6);
    tex.colorSpace = THREE.SRGBColorSpace;
    tex.name = 'velvetPileDetail';
    return tex;
  }
  
  _createSilkWeaveDetail() {
    const { size } = this.config;
    const canvas = document.createElement('canvas');
    canvas.width = canvas.height = size;
    const ctx = canvas.getContext('2d');
    
    // Silk: regular over-under weave pattern
    const threadCount = 64;
    const threadW = size / threadCount;
    
    // Warp threads (vertical)
    for (let i = 0; i < threadCount; i++) {
      const x = i * threadW;
      const isOver = i % 2 === 0;
      
      const grad = ctx.createLinearGradient(x, 0, x + threadW, 0);
      grad.addColorStop(0, isOver ? 'rgb(135, 135, 255)' : 'rgb(125, 125, 255)');
      grad.addColorStop(0.5, 'rgb(128, 128, 255)');
      grad.addColorStop(1, isOver ? 'rgb(135, 135, 255)' : 'rgb(125, 125, 255)');
      
      ctx.fillStyle = grad;
      ctx.fillRect(x, 0, threadW, size);
    }
    
    // Weft threads (horizontal) - drawn with globalCompositeOperation
    ctx.globalCompositeOperation = 'overlay';
    for (let i = 0; i < threadCount; i++) {
      const y = i * threadW;
      const isOver = i % 2 === 0;
      
      const grad = ctx.createLinearGradient(0, y, 0, y + threadW);
      grad.addColorStop(0, isOver ? 'rgb(135, 135, 255)' : 'rgb(125, 125, 255)');
      grad.addColorStop(0.5, 'rgb(128, 128, 255)');
      grad.addColorStop(1, isOver ? 'rgb(135, 135, 255)' : 'rgb(125, 125, 255)');
      
      ctx.fillStyle = grad;
      ctx.fillRect(0, y, size, threadW);
    }
    ctx.globalCompositeOperation = 'source-over';
    
    const tex = new THREE.CanvasTexture(canvas);
    tex.wrapS = tex.wrapT = THREE.RepeatWrapping;
    tex.repeat.set(12, 12);
    tex.colorSpace = THREE.SRGBColorSpace;
    tex.name = 'silkWeaveDetail';
    return tex;
  }
  
  _createWaxSurfaceDetail() {
    const { size } = this.config;
    const canvas = document.createElement('canvas');
    canvas.width = canvas.height = size;
    const ctx = canvas.getContext('2d');
    
    // Wax: surface tension creates subtle cellular pattern
    // Similar to foil but more organic, larger cells
    const cellCount = 40;
    const cells = [];
    
    for (let i = 0; i < cellCount; i++) {
      cells.push({
        x: Math.random() * size,
        y: Math.random() * size,
        r: Math.random() * 0.3,
        g: Math.random() * 0.2,
        h: Math.random() * 0.15 // Height variation
      });
    }
    
    const imageData = ctx.createImageData(size, size);
    const data = imageData.data;
    
    for (let y = 0; y < size; y++) {
      for (let x = 0; x < size; x++) {
        let minDist = Infinity;
        let closestH = 0;
        
        // Check nearby cells
        cells.forEach(cell => {
          const dx = x - cell.x;
          const dy = y - cell.y;
          const dist = Math.sqrt(dx * dx + dy * dy);
          if (dist < minDist) {
            minDist = dist;
            closestH = cell.h;
          }
        });
        
        const idx = (y * size + x) * 4;
        // Normal from height field
        const scale = 0.5;
        const nx = 128;
        const ny = 128;
        const nz = Math.round(255 * (1 - closestH * scale));
        
        data[idx] = nx;
        data[idx + 1] = ny;
        data[idx + 2] = nz;
        data[idx + 3] = 255;
      }
    }
    
    ctx.putImageData(imageData, 0, 0);
    
    const tex = new THREE.CanvasTexture(canvas);
    tex.wrapS = tex.wrapT = THREE.RepeatWrapping;
    tex.repeat.set(4, 4);
    tex.colorSpace = THREE.SRGBColorSpace;
    tex.name = 'waxSurfaceDetail';
    return tex;
  }
  
  _createEdgeGildFacetsDetail() {
    const { size } = this.config;
    const canvas = document.createElement('canvas');
    canvas.width = canvas.height = size;
    const ctx = canvas.getContext('2d');
    
    // Edge gilding: micro-facets from burnishing tool
    // Long, parallel scratches with slight variation
    const baseColor = [128, 128, 255];
    ctx.fillStyle = `rgb(${baseColor[0]}, ${baseColor[1]}, ${baseColor[2]})`;
    ctx.fillRect(0, 0, size, size);
    
    const scratchCount = size * 0.8;
    for (let i = 0; i < scratchCount; i++) {
      const y = Math.random() * size;
      const length = size * (0.3 + Math.random() * 0.7);
      const x = Math.random() * (size - length);
      const angle = (Math.random() - 0.5) * 0.05; // Nearly horizontal
      const width = 0.5 + Math.random() * 1.5;
      const depth = 5 + Math.random() * 15;
      
      ctx.save();
      ctx.translate(x, y);
      ctx.rotate(angle);
      
      const grad = ctx.createLinearGradient(0, -width/2, length, width/2);
      grad.addColorStop(0, `rgb(${128-depth}, ${128-depth}, ${255})`);
      grad.addColorStop(0.5, `rgb(${128+depth}, ${128+depth}, ${255})`);
      grad.addColorStop(1, `rgb(${128-depth}, ${128-depth}, ${255})`);
      
      ctx.fillStyle = grad;
      ctx.fillRect(0, -width/2, length, width);
      ctx.restore();
    }
    
    const tex = new THREE.CanvasTexture(canvas);
    tex.wrapS = tex.wrapT = THREE.RepeatWrapping;
    tex.repeat.set(1, 30); // Stretched along edge
    tex.colorSpace = THREE.SRGBColorSpace;
    tex.name = 'edgeGildFacetsDetail';
    return tex;
  }
  
  _createEmbossToolDetail() {
    const { size } = this.config;
    const canvas = document.createElement('canvas');
    canvas.width = canvas.height = size;
    const ctx = canvas.getContext('2d');
    
    // Embossing tool marks: subtle concentric rings from die pressure
    const baseColor = [128, 128, 255];
    ctx.fillStyle = `rgb(${baseColor[0]}, ${baseColor[1]}, ${baseColor[2]})`;
    ctx.fillRect(0, 0, size, size);
    
    const ringCount = 12;
    for (let i = 0; i < ringCount; i++) {
      const r = (i / ringCount) * size * 0.5;
      const width = 1 + Math.random() * 2;
      const depth = 3 + Math.random() * 8;
      
      ctx.strokeStyle = `rgba(${128-depth}, ${128-depth}, ${255}, 0.3)`;
      ctx.lineWidth = width;
      ctx.beginPath();
      ctx.arc(size/2, size/2, r, 0, Math.PI * 2);
      ctx.stroke();
    }
    
    const tex = new THREE.CanvasTexture(canvas);
    tex.wrapS = tex.wrapT = THREE.RepeatWrapping;
    tex.repeat.set(1, 1);
    tex.colorSpace = THREE.SRGBColorSpace;
    tex.name = 'embossToolDetail';
    return tex;
  }
  
  /**
   * Get detail map by name
   */
  get(name) {
    return this.detailMaps.get(name);
  }
  
  /**
   * Get all detail maps as object for shader uniforms
   */
  getAllUniforms() {
    const uniforms = {};
    this.detailMaps.forEach((tex, name) => {
      uniforms[`uDetail_${name}`] = { value: tex };
      uniforms[`uDetail_${name}Scale`] = { value: 1.0 };
    });
    return uniforms;
  }
  
  /**
   * Create custom detail map from configuration
   */
  createCustom(name, generator) {
    const { size } = this.config;
    const canvas = document.createElement('canvas');
    canvas.width = canvas.height = size;
    const ctx = canvas.getContext('2d');
    
    generator(ctx, size);
    
    const tex = new THREE.CanvasTexture(canvas);
    tex.wrapS = tex.wrapT = THREE.RepeatWrapping;
    tex.colorSpace = THREE.SRGBColorSpace;
    tex.name = name;
    
    this.detailMaps.set(name, tex);
    return tex;
  }
  
  dispose() {
    this.detailMaps.forEach(tex => tex.dispose());
    this.detailMaps.clear();
  }
}