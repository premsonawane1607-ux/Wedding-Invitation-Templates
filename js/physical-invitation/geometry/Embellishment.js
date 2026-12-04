/**
 * Embellishment — Foil stamping, embossing, debossing, edge gilding, spot UV
 * All the luxury details that make a wedding invitation feel premium
 */

import * as THREE from 'three';

export class Embellishment {
  static createFoilStamp(config = {}) {
    const {
      shape, // THREE.Shape or path data
      position = new THREE.Vector3(0, 0, 0),
      rotation = new THREE.Euler(0, 0, 0),
      scale = new THREE.Vector3(1, 1, 1),
      foilType = 'gold', // 'gold', 'silver', 'copper', 'rose-gold'
      depth = 0.0003, // 0.3mm foil thickness
      microTexture = true
    } = config;
    
    const group = new THREE.Group();
    group.position.copy(position);
    group.rotation.copy(rotation);
    group.scale.copy(scale);
    
    // Extrude shape for foil thickness
    const extrudeSettings = {
      depth: depth,
      bevelEnabled: false,
      steps: 1
    };
    
    let geometry;
    if (shape instanceof THREE.Shape) {
      geometry = new THREE.ExtrudeGeometry(shape, extrudeSettings);
    } else if (shape && shape.paths) {
      // SVG path data
      const combinedShape = new THREE.Shape();
      // Convert paths to shape (simplified)
      geometry = new THREE.ExtrudeGeometry(combinedShape, extrudeSettings);
    } else {
      // Default: simple rectangle
      const rectShape = new THREE.Shape();
      const w = config.width || 5;
      const h = config.height || 1;
      rectShape.moveTo(-w/2, -h/2);
      rectShape.lineTo(w/2, -h/2);
      rectShape.lineTo(w/2, h/2);
      rectShape.lineTo(-w/2, h/2);
      geometry = new THREE.ExtrudeGeometry(rectShape, extrudeSettings);
    }
    
    geometry.center();
    
    // Foil material will be applied by InvitationMaterials
    const foil = new THREE.Mesh(geometry);
    foil.userData = {
      type: 'embellishment',
      subtype: 'foilStamp',
      foilType,
      microTexture
    };
    group.add(foil);
    
    // Micro-texture geometry for foil catch-light
    if (microTexture) {
      const microGeo = geometry.clone();
      microGeo.scale(1.002, 1.002, 1.002);
      const micro = new THREE.Mesh(microGeo);
      micro.userData = {
        type: 'embellishment',
        subtype: 'foilMicro',
        foilType
      };
      group.add(micro);
    }
    
    return group;
  }
  
  static createEmboss(config = {}) {
    const {
      shape,
      position = new THREE.Vector3(0, 0, 0),
      rotation = new THREE.Euler(0, 0, 0),
      scale = new THREE.Vector3(1, 1, 1),
      depth = 0.0008, // 0.8mm raise
      bevelAngle = Math.PI / 4,
      bevelSize = 0.0004
    } = config;
    
    const group = new THREE.Group();
    group.position.copy(position);
    group.rotation.copy(rotation);
    group.scale.copy(scale);
    
    if (shape instanceof THREE.Shape) {
      const extrudeSettings = {
        depth: depth,
        bevelEnabled: true,
        bevelThickness: bevelSize,
        bevelSize: bevelSize,
        bevelSegments: 4,
        steps: 1
      };
      
      const geometry = new THREE.ExtrudeGeometry(shape, extrudeSettings);
      geometry.center();
      
      const emboss = new THREE.Mesh(geometry);
      emboss.userData = {
        type: 'embellishment',
        subtype: 'emboss',
        depth
      };
      group.add(emboss);
    }
    
    return group;
  }
  
  static createDeboss(config = {}) {
    const {
      shape,
      position = new THREE.Vector3(0, 0, 0),
      rotation = new THREE.Euler(0, 0, 0),
      scale = new THREE.Vector3(1, 1, 1),
      depth = 0.0006, // 0.6mm depress
      bevelAngle = Math.PI / 4,
      bevelSize = 0.0003
    } = config;
    
    // Deboss is like emboss but inverted and on the back side
    const group = new THREE.Group();
    group.position.copy(position);
    group.rotation.copy(rotation);
    group.scale.copy(scale);
    
    if (shape instanceof THREE.Shape) {
      const extrudeSettings = {
        depth: depth,
        bevelEnabled: true,
        bevelThickness: bevelSize,
        bevelSize: bevelSize,
        bevelSegments: 4,
        steps: 1
      };
      
      const geometry = new THREE.ExtrudeGeometry(shape, extrudeSettings);
      geometry.center();
      geometry.scale(1, 1, -1); // Invert for deboss
      
      const deboss = new THREE.Mesh(geometry);
      deboss.userData = {
        type: 'embellishment',
        subtype: 'deboss',
        depth
      };
      group.add(deboss);
    }
    
    return group;
  }
  
  static createBlindEmboss(config = {}) {
    // Blind emboss: raised without foil, same color as paper
    return Embellishment.createEmboss({
      ...config,
      foilType: 'none'
    });
  }
  
  static createSpotUV(config = {}) {
    const {
      shape,
      position = new THREE.Vector3(0, 0, 0),
      rotation = new THREE.Euler(0, 0, 0),
      scale = new THREE.Vector3(1, 1, 1),
      thickness = 0.00015 // 0.15mm UV coating
    } = config;
    
    const group = new THREE.Group();
    group.position.copy(position);
    group.rotation.copy(rotation);
    group.scale.copy(scale);
    
    if (shape instanceof THREE.Shape) {
      const extrudeSettings = {
        depth: thickness,
        bevelEnabled: false,
        steps: 1
      };
      
      const geometry = new THREE.ExtrudeGeometry(shape, extrudeSettings);
      geometry.center();
      
      const spotUV = new THREE.Mesh(geometry);
      spotUV.userData = {
        type: 'embellishment',
        subtype: 'spotUV',
        thickness
      };
      group.add(spotUV);
    }
    
    return group;
  }
  
  static createEdgeGild(config = {}) {
    const {
      width = 15,
      height = 21,
      thickness = 0.35,
      gildThickness = 0.004,
      cornerRadius = 0.15,
      foilType = 'gold'
    } = config;
    
    const group = new THREE.Group();
    
    // Three edges: top, bottom, fore-edge
    // Using thin boxes with rounded corners
    
    const edges = [
      { name: 'top', size: [width, gildThickness, thickness], pos: [0, height/2 + gildThickness/2, 0] },
      { name: 'bottom', size: [width, gildThickness, thickness], pos: [0, -height/2 - gildThickness/2, 0] },
      { name: 'fore', size: [gildThickness, height, thickness], pos: [width/2 + gildThickness/2, 0, 0] }
    ];
    
    edges.forEach(edge => {
      const geo = new THREE.BoxGeometry(...edge.size);
      // Round corners on the long edges
      Embellishment._roundBoxCorners(geo, cornerRadius, edge.name);
      
      const mesh = new THREE.Mesh(geo);
      mesh.position.set(...edge.pos);
      mesh.userData = {
        type: 'embellishment',
        subtype: 'edgeGild',
        edge: edge.name,
        foilType
      };
      group.add(mesh);
    });
    
    return group;
  }
  
  static createRibbon(config = {}) {
    const {
      width = 1.2,
      length = 25,
      thickness = 0.02,
      position = new THREE.Vector3(0, 0, 0),
      tied = true // Whether to show a bow
    } = config;
    
    const group = new THREE.Group();
    group.position.copy(position);
    
    // Ribbon body
    const ribbonGeo = new THREE.BoxGeometry(width, length, thickness, 4, 32, 2);
    const ribbon = new THREE.Mesh(ribbonGeo);
    ribbon.userData = { type: 'embellishment', subtype: 'ribbon', part: 'body' };
    group.add(ribbon);
    
    if (tied) {
      // Bow geometry (simplified)
      const bowGeo = new THREE.TorusGeometry(width * 1.2, width * 0.3, 8, 16, Math.PI);
      const bowLeft = new THREE.Mesh(bowGeo);
      bowLeft.position.set(-width * 0.9, 0, thickness);
      bowLeft.rotation.y = Math.PI / 2;
      bowLeft.userData = { type: 'embellishment', subtype: 'ribbon', part: 'bow' };
      group.add(bowLeft);
      
      const bowRight = new THREE.Mesh(bowGeo);
      bowRight.position.set(width * 0.9, 0, thickness);
      bowRight.rotation.y = -Math.PI / 2;
      bowRight.userData = { type: 'embellishment', subtype: 'ribbon', part: 'bow' };
      group.add(bowRight);
      
      // Knot
      const knotGeo = new THREE.CylinderGeometry(width * 0.25, width * 0.25, width * 0.6, 12);
      const knot = new THREE.Mesh(knotGeo);
      knot.position.set(0, 0, thickness + width * 0.3);
      knot.userData = { type: 'embellishment', subtype: 'ribbon', part: 'knot' };
      group.add(knot);
    }
    
    return group;
  }
  
  static createWaxSeal(config = {}) {
    const {
      diameter = 2.5,
      thickness = 0.35,
      position = new THREE.Vector3(0, 0, 0),
      design = 'monogram' // 'monogram', 'crest', 'initials', 'custom'
    } = config;
    
    const group = new THREE.Group();
    group.position.copy(position);
    
    // Seal body
    const sealGeo = new THREE.CylinderGeometry(diameter/2, diameter/2 * 0.95, thickness, 32);
    const seal = new THREE.Mesh(sealGeo);
    seal.userData = { type: 'embellishment', subtype: 'waxSeal', part: 'body' };
    group.add(seal);
    
    // Impression (raised design)
    const impressionGeo = new THREE.CylinderGeometry(diameter/2 * 0.85, diameter/2 * 0.8, 0.15, 32);
    const impression = new THREE.Mesh(impressionGeo);
    impression.position.y = thickness / 2 + 0.075;
    impression.userData = { type: 'embellishment', subtype: 'waxSeal', part: 'impression', design };
    group.add(impression);
    
    // Drip/irregular edge
    const dripCount = 8;
    for (let i = 0; i < dripCount; i++) {
      const angle = (i / dripCount) * Math.PI * 2;
      const dripGeo = new THREE.ConeGeometry(
        diameter * 0.04 * (0.7 + Math.random() * 0.6),
        diameter * 0.1 * (0.5 + Math.random() * 0.5),
        6
      );
      const drip = new THREE.Mesh(dripGeo);
      drip.position.set(
        Math.cos(angle) * diameter/2 * 1.02,
        thickness/2 + diameter * 0.02,
        Math.sin(angle) * diameter/2 * 1.02
      );
      drip.rotation.x = -Math.PI / 2;
      drip.userData = { type: 'embellishment', subtype: 'waxSeal', part: 'drip' };
      group.add(drip);
    }
    
    return group;
  }
  
  static _roundBoxCorners(geometry, radius, edgeType) {
    const position = geometry.attributes.position;
    const params = geometry.parameters;
    
    let wx = params.width / 2;
    let wy = params.height / 2;
    let wz = params.depth / 2;
    
    // Determine which axes to round based on edge type
    let roundAxes = [];
    if (edgeType === 'top' || edgeType === 'bottom') {
      roundAxes = ['x', 'z']; // Round width and depth corners
    } else if (edgeType === 'fore') {
      roundAxes = ['y', 'z']; // Round height and depth corners
    }
    
    for (let i = 0; i < position.count; i++) {
      const x = position.getX(i);
      const y = position.getY(i);
      const z = position.getZ(i);
      
      let nx = x, ny = y, nz = z;
      let modified = false;
      
      // Simplified corner rounding for thin boxes
      // Just round the outer corners
      if (roundAxes.includes('x') && Math.abs(x) > wx - radius) {
        if (roundAxes.includes('z') && Math.abs(z) > wz - radius) {
          const dx = Math.abs(x) - (wx - radius);
          const dz = Math.abs(z) - (wz - radius);
          const dist = Math.sqrt(dx * dx + dz * dz);
          if (dist < radius) {
            const scale = (radius - dist) / radius * 0.5;
            nx = Math.sign(x) * (wx - radius + dx * (1 - scale));
            nz = Math.sign(z) * (wz - radius + dz * (1 - scale));
            modified = true;
          }
        }
      }
      if (roundAxes.includes('y') && Math.abs(y) > wy - radius) {
        if (roundAxes.includes('z') && Math.abs(z) > wz - radius) {
          const dy = Math.abs(y) - (wy - radius);
          const dz = Math.abs(z) - (wz - radius);
          const dist = Math.sqrt(dy * dy + dz * dz);
          if (dist < radius) {
            const scale = (radius - dist) / radius * 0.5;
            ny = Math.sign(y) * (wy - radius + dy * (1 - scale));
            nz = Math.sign(z) * (wz - radius + dz * (1 - scale));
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
}

// Common shape generators for wedding invitations
export const InvitationShapes = {
  // Monogram: intertwined initials
  monogram: (initials = 'A&A', size = 3) => {
    const shape = new THREE.Shape();
    // This would be replaced with actual font-generated paths
    // For now, a placeholder decorative shape
    const w = size;
    const h = size * 0.7;
    shape.moveTo(-w/2, -h/2);
    shape.bezierCurveTo(-w/2, h/4, w/2, h/4, w/2, h/2);
    shape.bezierCurveTo(w/2, h/4, -w/2, -h/4, -w/2, -h/2);
    return shape;
  },
  
  // Floral corner motif
  floralCorner: (size = 2.5) => {
    const shape = new THREE.Shape();
    const r = size / 2;
    // Simplified floral shape
    for (let i = 0; i < 8; i++) {
      const angle = (i / 8) * Math.PI * 2;
      const petalR = r * (0.5 + 0.5 * Math.sin(i * 0.5));
      const x = Math.cos(angle) * petalR;
      const y = Math.sin(angle) * petalR;
      if (i === 0) shape.moveTo(x, y);
      else shape.lineTo(x, y);
    }
    shape.closePath();
    return shape;
  },
  
  // Decorative border
  decorativeBorder: (width, height, margin = 0.8) => {
    const shape = new THREE.Shape();
    const hw = width/2 - margin;
    const hh = height/2 - margin;
    const cornerR = 0.3;
    
    shape.moveTo(-hw + cornerR, -hh);
    shape.lineTo(hw - cornerR, -hh);
    shape.quadraticCurveTo(hw, -hh, hw, -hh + cornerR);
    shape.lineTo(hw, hh - cornerR);
    shape.quadraticCurveTo(hw, hh, hw - cornerR, hh);
    shape.lineTo(-hw + cornerR, hh);
    shape.quadraticCurveTo(-hw, hh, -hw, hh - cornerR);
    shape.lineTo(-hw, -hh + cornerR);
    shape.quadraticCurveTo(-hw, -hh, -hw + cornerR, -hh);
    
    return shape;
  },
  
  // Calligraphy flourish
  flourish: (width = 4, height = 1.5) => {
    const shape = new THREE.Shape();
    const hw = width / 2;
    const hh = height / 2;
    
    shape.moveTo(-hw, 0);
    shape.bezierCurveTo(-hw/2, -hh, hw/2, hh, hw, 0);
    shape.bezierCurveTo(hw/2, -hh, -hw/2, hh, -hw, 0);
    
    return shape;
  }
};