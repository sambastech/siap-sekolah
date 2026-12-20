import { CORE_FLOWCHARTS } from './guide-flowcharts-core';
import { EXTRA_FLOWCHARTS } from './guide-flowcharts-extra';
import type { ModuleFlowchartDef } from './module-flowchart';

export const MODULE_FLOWCHARTS: Record<string, ModuleFlowchartDef> = {
  ...CORE_FLOWCHARTS,
  ...EXTRA_FLOWCHARTS,
};
