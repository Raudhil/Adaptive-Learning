/** Versioned contracts. Changing questions/features requires another instrument version. */
export const CURRICULUM_VERSION = "simpus-web-2026-v1";
export const LEGACY_CURRICULUM_VERSION = "legacy-srs-v1";
/** Temporary development scope. The full catalog and historical evidence stay stored. */
export const ACTIVE_MODULES = ["HTML"] as const;
export const DEVELOPMENT_FOCUS_KC = "H01";
export const PRETEST_INSTRUMENT_VERSION = "simpus-html-mcq-v1";
export const H01_SIMULATION_PREFIX = "sim-h01-";
export const PRETEST_MODULES = ACTIVE_MODULES;
// Module scores, module durations (seconds), experience, prerequisite mark.
export const FEATURE_BOUNDS = [
 ...PRETEST_MODULES.map(() => [0,1]),
 ...PRETEST_MODULES.map(() => [0,1800]),
 [1,5],[0,100],
];
export const legacyMapping: Record<string,string[]> = {
 H1:["H01"],H2:["H03","H02"],H3:["H05"],H4:["H02"],
 C1:["C01"],C2:["C02"],C3:["C03"],C4:["C04"],C5:["C07","C08","C09"],
 J1:["J01"],J2:["J02"],J3:["J03"],J4:["J04"],J5:["J05"],J6:["J06","J09"],J7:["J07"],J8:["J10","J11"],
 R1:[],R2:[],R3:[],
};
