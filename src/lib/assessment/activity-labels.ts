import type { ActivityType } from "../types";

export const activityLabels:Record<ActivityType,string>={
  completion:"Melengkapi kode",
  debugging:"Memperbaiki kesalahan",
  restructuring:"Menyusun ulang kode",
  modification:"Memodifikasi kode",
  from_scratch:"Menulis dari awal",
  analysis:"Analisis kode",
};
