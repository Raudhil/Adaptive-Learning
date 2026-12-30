export type Role = "student" | "lecturer" | "admin" | "researcher";
export type Module = "HTML" | "CSS" | "JavaScript" | "React";
export type Level = "pemula" | "menengah" | "mahir";
export type Code = { html: string; css: string; js: string };
export type User = { id: string; email: string; name: string; role: Role; consent_at: string | null; created_at: string };
export type KC = { id: string; code: string; name: string; module: Module; position: number; prerequisites: { id: string; weight: number }[];
 curriculum_version?:string; description?:string; importance_weight?:number; weight_reason?:string; difficulty_level?:"Beginner"|"Intermediate"|"Advanced";
 sources?:string[]; external_prerequisites?:string[]; assessment_ready?:boolean; assessment_note?:string };
export type TestCase = { id: string; description: string; script: string; timeout_ms: number };
export type ActivityType = "completion" | "debugging" | "restructuring" | "modification" | "from_scratch" | "analysis";
export type AnalysisPrompt = {
 snippet:string;
 questions:{prompt:string; options:[string,string,string]}[];
};
export type Exercise = { activity_type?:ActivityType; analysis?:AnalysisPrompt; id: string; title: string; instructions: string; starter_code: Code; difficulty: number; hints: string[]; kcs: { id: string; weight: number }[]; tests: TestCase[];
 curriculum_version?:string; evaluator?:"dom"|"js"|"source"; assessment_ready?:boolean; assessment_note?:string; sources?:string[] };
export type BKTParams = { initial: number; learn: number; guess: number; slip: number };
export type TrainingRow = { id: string; features: number[]; label: Level; pilot_label_id?: string; instrument_version?:string };
export type FallbackThresholds = { intermediate: number; advanced: number };
export type DatasetProvenance = { source: "pilot" | "manual"; kind: "real" | "simulation" | "unverified"; rubricVersions: string[] };
/** Rules that combine BKT mastery with practice KNN. `reviewAfter` counts failures in a row. */
export type FusionSettings = { k: number; low: number; high: number; minSupport: number; minSuccess: number; reviewAfter: number };
export type ModelConfig = {
  instrumentVersion?:string;
  bkt: BKTParams; bktByKc: Record<string, BKTParams>; initialByLevel: Record<Level, number>;
  masteryThreshold: number; readinessThreshold: number; targetCorrect: number;
  bnLeak: number; bnRoot: number; k: number; minTraining: number; training: TrainingRow[];
  fallbackThresholds?: FallbackThresholds; dataset?: DatasetProvenance; fusion?: FusionSettings;
  recentSessions: number; failureThreshold: number; inactiveDays: number;
};
export type TestResult = { id: string; passed: boolean; error?: string };
export type IndicatorScore = 0 | 0.5 | 1;
export type AssessmentComponent = "correctness" | "efficiency" | "quality";
export type RubricWeights = Record<AssessmentComponent,number>;
export type RubricConfig = { version:string;criteria_version:string;weights:RubricWeights;created_at?:string|null };
export type RubricIndicator = { id:string; title:string; description:string };
export type IndicatorAssessment = RubricIndicator & { score:IndicatorScore; checks:{key?:string;description:string;passed:boolean}[] };
export type CodeAssessment = {
 version:string; criteria_version?:string; kc_id:string; source:"server-static-analysis"; total:number;
 components:{key:AssessmentComponent;label:string;weight:number;score:number;points:number;indicators:IndicatorAssessment[]}[];
};
