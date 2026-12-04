/* The flagship palace film keeps its own engine, but it should share the
   same lighting vocabulary as the three collection films. This re-exports
   the helpers from film-core.js so there is a single implementation. */

export {
  studioEnvironment,
  groundContact,
  lightShaft,
  glowSprite,
  softPlate,
} from "./film-core.js";
