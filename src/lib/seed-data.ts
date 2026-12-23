import { curriculumKCs } from "./curriculum-data";
import { curriculumExercises,curriculumSolutions } from "./curriculum-exercises";
import { htmlExercises,htmlSolutions } from "./assessment/html-exercises";
import { HTML_KC_DEFINITIONS,isHtmlKC } from "./assessment/html-rubrics";
export const seedKCs=curriculumKCs.map(k=>isHtmlKC(k.id)?{...k,description:HTML_KC_DEFINITIONS[k.id].description}:k);
export const seedExercises=[...htmlExercises,...curriculumExercises.filter(e=>!e.kcs.some(k=>isHtmlKC(k.id)))];
export const seedSolutions={...curriculumSolutions,...htmlSolutions};
export { curriculumMaterials } from "./curriculum-materials";
export { PRETEST_INSTRUMENT_VERSION } from "./curriculum";
import { defaultConfig as legacyConfig } from "./legacy-seed-data";
import { PRETEST_INSTRUMENT_VERSION } from "./curriculum";
import type { ModelConfig } from "./types";
// Preserve existing pilot probabilities. No fabricated training data.
export const defaultConfig:ModelConfig={...legacyConfig,instrumentVersion:PRETEST_INSTRUMENT_VERSION,training:[],bktByKc:{}};
export { pretestQuestions } from "./pretest-data";
