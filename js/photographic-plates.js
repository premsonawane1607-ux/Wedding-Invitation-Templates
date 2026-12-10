/**
 * Photographic Plates Module
 * Handles loading and management of photographic image plates for cinematic sequences
 */

import * as THREE from 'three';

/**
 * Creates a photographic plate from a texture with feathered edges
 * A hard-edged rectangle sitting in the haze is the clearest tell that a
 * scene is a set; this dissolves it into the atmosphere.
 */
export function createPhotographicPlate(texture, width, height, options = {}) {
  const {
    color = 0xffffff,
    feather = 0.55,
    blur = 0
  } = options;

  const canvas = document.createElement('canvas');
  canvas.width = 1024;
  canvas.height = Math.round(1024 * height / width);
  const ctx = canvas.getContext('2d');

  const img = texture.image;
  if (img) {
    if (blur) ctx.filter = `blur(${blur}px)`;
    ctx.drawImage(img, 0, 0, canvas.width, canvas.height);
    ctx.filter = 'none';
  }

  // Feathered alpha mask
  ctx.globalCompositeOperation = 'destination-in';
  ctx.save();
  ctx.translate(canvas.width / 2, canvas.height / 2);
  ctx.scale(1, canvas.height / canvas.width);
  const radius = canvas.width * 0.62;
  const grad = ctx.createRadialGradient(0, 0, radius * feather, 0, 0, radius);
  grad.addColorStop(0, 'rgba(255,255,255,1)');
  grad.addColorStop(0.7, 'rgba(255,255,255,0.92)');
  grad.addColorStop(1, 'rgba(255,255,255,0)');
  ctx.fillStyle = grad;
  ctx.fillRect(-canvas.width, -canvas.width, canvas.width * 2, canvas.width * 2);
  ctx.restore();

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 16;

  const plate = new THREE.Mesh(
    new THREE.PlaneGeometry(width, height),
    new THREE.MeshBasicMaterial({
      map: tex,
      color,
      transparent: true,
      depthWrite: false,
      fog: true,
      side: THREE.DoubleSide
    })
  );

  plate.userData = { isPhotographicPlate: true };
  return plate;
}

/**
 * Creates a cinematic light shaft
 */
export function createLightShaft(width, height, options = {}) {
  const { color = 0xffd9a0, opacity = 0.1 } = options;

  const canvas = document.createElement('canvas');
  canvas.width = 32;
  canvas.height = 256;
  const ctx = canvas.getContext('2d');

  const gradient = ctx.createLinearGradient(0, 0, 0, 256);
  gradient.addColorStop(0, 'rgba(255,255,255,0.95)');
  gradient.addColorStop(0.45, 'rgba(255,255,255,0.42)');
  gradient.addColorStop(1, 'rgba(255,255,255,0)');
  ctx.fillStyle = gradient;
  ctx.fillRect(0, 0, 32, 256);

  // Taper the sides
  ctx.globalCompositeOperation = 'destination-in';
  const sideGradient = ctx.createLinearGradient(0, 0, 32, 0);
  sideGradient.addColorStop(0, 'rgba(255,255,255,0)');
  sideGradient.addColorStop(0.5, 'rgba(255,255,255,1)');
  sideGradient.addColorStop(1, 'rgba(255,255,255,0)');
  ctx.fillStyle = sideGradient;
  ctx.fillRect(0, 0, 32, 256);

  const texture = new THREE.CanvasTexture(canvas);
  texture.colorSpace = THREE.SRGBColorSpace;

  const shaft = new THREE.Mesh(
    new THREE.PlaneGeometry(width, height),
    new THREE.MeshBasicMaterial({
      map: texture,
      color,
      transparent: true,
      opacity,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
      fog: false,
      side: THREE.DoubleSide
    })
  );

  shaft.renderOrder = 2;
  return shaft;
}

/**
 * Creates a soft contact shadow
 */
export function createContactShadow(width, depth, options = {}) {
  const { opacity = 0.55, color = 0x000000, softness = 0.55 } = options;

  const canvas = document.createElement('canvas');
  canvas.width = canvas.height = 256;
  const ctx = canvas.getContext('2d');

  const gradient = ctx.createRadialGradient(128, 128, 4, 128, 128, 128);
  gradient.addColorStop(0, 'rgba(0,0,0,1)');
  gradient.addColorStop(softness, 'rgba(0,0,0,0.55)');
  gradient.addColorStop(0.82, 'rgba(0,0,0,0.12)');
  gradient.addColorStop(1, 'rgba(0,0,0,0)');
  ctx.fillStyle = gradient;
  ctx.fillRect(0, 0, 256, 256);

  const texture = new THREE.CanvasTexture(canvas);
  texture.colorSpace = THREE.SRGBColorSpace;

  const material = new THREE.MeshBasicMaterial({
    map: texture,
    color,
    transparent: true,
    opacity,
    depthWrite: false,
    fog: true
  });

  const shadow = new THREE.Mesh(
    new THREE.PlaneGeometry(width, depth),
    material
  );
  shadow.rotation.x = -Math.PI / 2;
  shadow.renderOrder = 1;
  return shadow;
}

/**
 * Creates a procedural studio environment for PBR materials
 * The HDRI skies are the only environment the scenes had, and a night sky makes
 * gold and brass read as black. This gives metal and polished stone something
 * to reflect: a warm key panel, a cool fill, a bright horizon strip and a soft bounce.
 */
export function createStudioEnvironment(renderer, palette = {}) {
  const {
    key = 0xffe0b4,
    fill = 0xc7d6e8,
    bounce = 0xffcf9e,
    horizon = 0xffd9b0,
    sky = 0x8a9aae,
    keyPower = 7.5,
    fillPower = 2.4,
  } = palette;

  const env = new THREE.Scene();

  const panel = (w, h, color, power, x, y, z, rx = 0, ry = 0) => {
    const mat = new THREE.MeshBasicMaterial({
      color: new THREE.Color(color),
      side: THREE.DoubleSide
    });
    mat.color.multiplyScalar(power);
    const mesh = new THREE.Mesh(new THREE.PlaneGeometry(w, h), mat);
    mesh.position.set(x, y, z);
    mesh.rotation.set(rx, ry, 0);
    env.add(mesh);
  };

  // Warm key high on one side, cool fill opposite
  panel(9, 9, key, keyPower, 8, 9.5, 3, 0, -Math.PI / 3.4);
  panel(7, 11, fill, fillPower, -9, 6, -2, 0, Math.PI / 3.0);

  // Bright horizon ring — the long soft highlight that sells polished stone
  panel(30, 2.6, horizon, 3.4, 0, 2.2, -11, 0, 0);
  panel(24, 2.0, horizon, 2.2, 5, 2.0, 11, 0, Math.PI);

  // Warm floor bounce and a dim ceiling
  panel(20, 20, bounce, 1.15, 0, -0.2, 0, -Math.PI / 2, 0);
  panel(16, 16, sky, 0.5, 0, 13, 0, Math.PI / 2, 0);

  const pmrem = new THREE.PMREMGenerator(renderer);
  pmrem.compileEquirectangularShader();
  const target = pmrem.fromScene(env, 0.035);
  pmrem.dispose();

  // Clean up
  env.traverse((obj) => {
    if (obj.geometry) obj.geometry.dispose();
    if (obj.material) obj.material.dispose();
  });

  return target.texture;
}

/**
 * Creates a soft contact shadow decal
 */
export function createContactShadow(width, depth, options = {}) {
  const { opacity = 0.55, color = 0x000000, softness = 0.55 } = options;

  const canvas = document.createElement('canvas');
  canvas.width = canvas.height = 128;
  const ctx = canvas.getContext('2d');

  const gradient = ctx.createRadialGradient(64, 64, 4, 64, 64, 64);
  gradient.addColorStop(0, 'rgba(0,0,0,1)');
  gradient.addColorStop(softness, 'rgba(0,0,0,0.55)');
  gradient.addColorStop(0.82, 'rgba(0,0,0,0.12)');
  gradient.addColorStop(1, 'rgba(0,0,0,0)');
  ctx.fillStyle = gradient;
  ctx.fillRect(0, 0, 128, 128);

  const texture = new THREE.CanvasTexture(canvas);
  texture.colorSpace = THREE.SRGBColorSpace;

  const material = new THREE.MeshBasicMaterial({
    map: texture,
    color,
    transparent: true,
    opacity,
    depthWrite: false,
    fog: true
  });

  const mesh = new THREE.Mesh(
    new THREE.PlaneGeometry(width, depth),
    material
  );
  mesh.rotation.x = -Math.PI / 2;
  mesh.renderOrder = 1;
  return mesh;
}

/**
 * Creates a vertical light shaft
 */
export function createLightShaft(width, height, options = {}) {
  const { color = 0xffd9a0, opacity = 0.1 } = options;

  const canvas = document.createElement('canvas');
  canvas.width = 32;
  canvas.height = 256;
  const ctx = canvas.getContext('2d');

  const gradient = ctx.createLinearGradient(0, 0, 0, 256);
  gradient.addColorStop(0, 'rgba(255,255,255,0.95)');
  gradient.addColorStop(0.45, 'rgba(255,255,255,0.42)');
  gradient.addColorStop(1, 'rgba(255,255,255,0)');
  ctx.fillStyle = gradient;
  ctx.fillRect(0, 0, 32, 256);

  // Taper the sides
  ctx.globalCompositeOperation = 'destination-in';
  const sideGradient = ctx.createLinearGradient(0, 0, 32, 0);
  sideGradient.addColorStop(0, 'rgba(255,255,255,0)');
  sideGradient.addColorStop(0.5, 'rgba(255,255,255,1)');
  sideGradient.addColorStop(1, 'rgba(255,255,255,0)');
  ctx.fillStyle = sideGradient;
  ctx.fillRect(0, 0, 32, 256);

  const texture = new THREE.CanvasTexture(canvas);
  texture.colorSpace = THREE.SRGBColorSpace;

  const mesh = new THREE.Mesh(
    new THREE.PlaneGeometry(width, height),
    new THREE.MeshBasicMaterial({
      map: texture,
      color,
      transparent: true,
      opacity,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
      fog: false,
      side: THREE.DoubleSide
    })
  );

  mesh.renderOrder = 2;
  return mesh;
}

/**
 * Creates a cinematic sky dome from HDRI
 */
export async function createSkyDome(renderer, hdrPath, options = {}) {
  const { radius = 700, color = 0xffffff, rotation = 0 } = options;

  const loader = new THREE.RGBELoader();
  const hdr = await new Promise((resolve, reject) => {
    new THREE.RGBELoader().load(hdrPath, resolve, undefined, reject);
  });

  hdr.mapping = THREE.EquirectangularReflectionMapping;

  const skyGeo = new THREE.SphereGeometry(radius, 64, 40);
  const skyMat = new THREE.MeshBasicMaterial({
    map: hdr,
    color: options.color || 0xffffff,
    side: THREE.BackSide,
    fog: false,
    depthWrite: false
  });

  const sky = new THREE.Mesh(skyGeo, skyMat);
  sky.rotation.y = options.rotation || 0;
  return sky;
}

/**
 * Creates a procedural studio environment as a fallback
 */
export function createStudioEnvironment(renderer, palette = {}) {
  const {
    key = 0xffe0b4,
    fill = 0xc7d6e8,
    bounce = 0xffcf9e,
    horizon = 0xffd9b0,
    sky = 0x8a9aae,
    keyPower = 7.5,
    fillPower = 2.4,
  } = palette;

  const env = new THREE.Scene();

  const panel = (w, h, color, power, x, y, z, rx = 0, ry = 0) => {
    const mat = new THREE.MeshBasicMaterial({
      color: new THREE.Color(color).multiplyScalar(power),
      side: THREE.DoubleSide
    });
    const mesh = new THREE.Mesh(new THREE.PlaneGeometry(w, h), mat);
    mesh.position.set(x, y, z);
    mesh.rotation.set(rx, ry, 0);
    env.add(mesh);
  };

  // Key light panel
  panel(4, 4, key, keyPower, 5, 5, 2, 0, -Math.PI / 3);
  // Fill panel
  panel(3, 6, fill, fillPower, -5, 3, -1.5, 0, Math.PI / 3);
  // Horizon strip
  panel(15, 1.5, horizon, 2.5, 0, 1.5, -7, 0, 0);
  // Floor bounce
  panel(12, 12, bounce, 0.8, 0, -0.3, 0, -Math.PI / 2, 0);
  // Ceiling
  panel(10, 10, sky, 0.3, 0, 10, 0, Math.PI / 2, 0);

  const pmrem = new THREE.PMREMGenerator(renderer);
  pmrem.compileEquirectangularShader();
  const target = pmrem.fromScene(env, 0.01);
  pmrem.dispose();

  env.traverse((obj) => {
    if (obj.geometry) obj.geometry.dispose();
    if (obj.material) obj.material.dispose();
  });

  return target.texture;
}

/**
 * Creates a cinematic light shaft
 */
export function createLightShaft(width, height, options = {}) {
  const { color = 0xffd9a0, opacity = 0.1 } = options;

  const canvas = document.createElement('canvas');
  canvas.width = 32;
  canvas.height = 256;
  const ctx = canvas.getContext('2d');

  const gradient = ctx.createLinearGradient(0, 0, 0, 256);
  gradient.addColorStop(0, 'rgba(255,255,255,0.95)');
  gradient.addColorStop(0.45, 'rgba(255,255,255,0.42)');
  gradient.addColorStop(1, 'rgba(255,255,255,0)');
  ctx.fillStyle = gradient;
  ctx.fillRect(0, 0, 32, 256);

  // Taper the sides
  ctx.globalCompositeOperation = 'destination-in';
  const side = ctx.createLinearGradient(0, 0, 32, 0);
  side.addColorStop(0, 'rgba(255,255,255,0)');
  side.addColorStop(0.5, 'rgba(255,255,255,1)');
  side.addColorStop(1, 'rgba(255,255,255,0)');
  ctx.fillStyle = side;
  ctx.fillRect(0, 0, 32, 256);

  const texture = new THREE.CanvasTexture(canvas);
  texture.colorSpace = THREE.SRGBColorSpace;

  const shaft = new THREE.Mesh(
    new THREE.PlaneGeometry(width, height),
    new THREE.MeshBasicMaterial({
      map: texture,
      color,
      transparent: true,
      opacity,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
      fog: false,
      side: THREE.DoubleSide
    })
  );
  shaft.renderOrder = 2;
  return shaft;
}

/**
 * Creates a soft contact shadow
 */
export function groundContact(width, depth, options = {}) {
  const { opacity = 0.55, softness = 0.55, color = 0x000000 } = options;

  const canvas = document.createElement('canvas');
  canvas.width = canvas.height = 128;
  const ctx = canvas.getContext('2d');

  const gradient = ctx.createRadialGradient(64, 64, 4, 64, 64, 64);
  gradient.addColorStop(0, 'rgba(0,0,0,1)');
  gradient.addColorStop(softness, 'rgba(0,0,0,0.55)');
  gradient.addColorStop(0.82, 'rgba(0,0,0,0.12)');
  gradient.addColorStop(1, 'rgba(0,0,0,0)');
  ctx.fillStyle = gradient;
  ctx.fillRect(0, 0, 128, 128);

  const texture = new THREE.CanvasTexture(canvas);
  texture.colorSpace = THREE.SRGBColorSpace;

  const material = new THREE.MeshBasicMaterial({
    map: texture,
    color,
    transparent: true,
    opacity,
    depthWrite: false,
    fog: true
  });

  const mesh = new THREE.Mesh(
    new THREE.PlaneGeometry(width, depth),
    material
  );
  mesh.rotation.x = -Math.PI / 2;
  mesh.renderOrder = 1;
  return mesh;
}

/**
 * Creates a volumetric light shaft (god rays)
 */
export function lightShaft(width, height, options = {}) {
  const { color = 0xffd9a0, opacity = 0.1 } = options;

  const canvas = document.createElement('canvas');
  canvas.width = 32;
  canvas.height = 256;
  const ctx = canvas.getContext('2d');

  const gradient = ctx.createLinearGradient(0, 0, 0, 256);
  gradient.addColorStop(0, 'rgba(255,255,255,0.95)');
  gradient.addColorStop(0.45, 'rgba(255,255,255,0.42)');
  gradient.addColorStop(1, 'rgba(255,255,255,0)');
  ctx.fillStyle = gradient;
  ctx.fillRect(0, 0, 32, 256);

  ctx.globalCompositeOperation = 'destination-in';
  const side = ctx.createLinearGradient(0, 0, 32, 0);
  side.addColorStop(0, 'rgba(255,255,255,0)');
  side.addColorStop(0.5, 'rgba(255,255,255,1)');
  side.addColorStop(1, 'rgba(255,255,255,0)');
  ctx.fillStyle = side;
  ctx.fillRect(0, 0, 32, 256);

  const texture = new THREE.CanvasTexture(canvas);
  texture.colorSpace = THREE.SRGBColorSpace;

  const mesh = new THREE.Mesh(
    new THREE.PlaneGeometry(width, height),
    new THREE.MeshBasicMaterial({
      map: texture,
      color,
      transparent: true,
      opacity,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
      fog: false,
      side: THREE.DoubleSide
    })
  );
  mesh.renderOrder = 2;
  return mesh;
}

/**
 * Additive billboard glow - candle flames, lanterns, chips of light
 */
export function glowSprite(size = 1, color = 0xffc07a, opacity = 0.9) {
  const canvas = document.createElement('canvas');
  canvas.width = canvas.height = 64;
  const ctx = canvas.getContext('2d');
  const grad = ctx.createRadialGradient(32, 32, 0, 32, 32, 32);
  grad.addColorStop(0, 'rgba(255,240,210,1)');
  grad.addColorStop(0.4, 'rgba(255,206,150,0.5)');
  grad.addColorStop(1, 'rgba(255,200,140,0)');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, 64, 64);

  const texture = new THREE.CanvasTexture(canvas);
  texture.colorSpace = THREE.SRGBColorSpace;

  const material = new THREE.SpriteMaterial({
    map: texture,
    color,
    transparent: true,
    opacity,
    depthWrite: false,
    blending: THREE.AdditiveBlending,
    fog: false
  });

  const sprite = new THREE.Sprite(material);
  sprite.scale.setScalar(size);
  return sprite;
}

export { THREE };