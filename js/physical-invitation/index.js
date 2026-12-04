/**
 * PhysicalInvitation — Luxury Wedding Invitation System
 * Main entry point and all submodules
 */

export { PhysicalInvitation } from './PhysicalInvitation.js';

// Geometry
export { InvitationBook } from './geometry/InvitationBook.js';
export { Page } from './geometry/Page.js';
export { Hinge } from './geometry/Hinge.js';
export { Embellishment, InvitationShapes } from './geometry/Embellishment.js';

// Physics
export { SpringDamper, VectorSpringDamper, QuaternionSpringDamper } from './physics/SpringDamper.js';
export { PagePhysics } from './physics/PagePhysics.js';
export { CameraPhysics } from './physics/CameraPhysics.js';

// Materials
export { InvitationMaterials } from './materials/InvitationMaterials.js';
export { PBRTextureLoader, TextureStreamer } from './materials/TextureLoader.js';
export { DetailMaps } from './materials/DetailMaps.js';

// Camera
export { CinematicCamera } from './camera/CinematicCamera.js';
export { FocusPull } from './camera/FocusPull.js';
export { OrbitController } from './camera/OrbitController.js';

// Lighting
export { StudioLighting } from './lighting/StudioLighting.js';
export { EnvironmentProbe, StaticEnvironmentProbe } from './lighting/EnvironmentProbe.js';

// Choreography
export { OpeningSequence } from './choreography/OpeningSequence.js';
export { DetailSequence } from './choreography/DetailSequence.js';
export { ClosingSequence } from './choreography/ClosingSequence.js';