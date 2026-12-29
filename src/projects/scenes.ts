/** The scene of each project, for the browser. A project without one is a type error. */
import type { SceneFactory } from '../scripts/scene/types';
import { createAcmScene } from './acm/scene';
import { createContactScene } from './contact/scene';
import { createInfraestudioScene } from './infraestudio/scene';
import { createNidoScene } from './nido/scene';
import { createNuxxoScene } from './nuxxo/scene';
import type { SceneId } from './registry';
import { createTimegenScene } from './timegen/scene';

export const SCENE_FACTORIES: Record<SceneId, SceneFactory> = {
  nuxxo: createNuxxoScene,
  acm: createAcmScene,
  nido: createNidoScene,
  infraestudio: createInfraestudioScene,
  timegen: createTimegenScene,
  contacto: createContactScene,
};
