import type { PaperSize, ThemeId } from './print';

export type MathOperation = 'add' | 'sub' | 'mul' | 'div';

export type GradePresetId = 'grade-1' | 'grade-2' | 'grade-3' | 'grade-4-5' | 'custom';

export type RegroupingMode = 'any' | 'none' | 'required';

export type DivisionMode = 'exact' | 'remainder';

export type LayoutStyle = 'vertical' | 'horizontal';

export type HorizontalBlankStyle = 'line' | 'box';

export type ProblemsPerPage = 12 | 16 | 20 | 24 | 30;

export type ColumnCount = 2 | 3 | 4;

export interface OperationSelection {
  add: boolean;
  sub: boolean;
  mul: boolean;
  div: boolean;
}

export interface MathWorksheetFormState extends Record<string, unknown> {
  title: string;
  subtitle: string;
  showNameField: boolean;
  showDateField: boolean;
  showScoreField: boolean;
  paperSize: PaperSize;
  themeId: ThemeId;
  presetId: GradePresetId;
  operations: OperationSelection;
  op1Min: number;
  op1Max: number;
  op2Min: number;
  op2Max: number;
  carryMode: RegroupingMode;
  borrowMode: RegroupingMode;
  allowNegatives: boolean;
  divisionMode: DivisionMode;
  layoutStyle: LayoutStyle;
  horizontalBlankStyle: HorizontalBlankStyle;
  problemsPerPage: ProblemsPerPage;
  columns: ColumnCount;
  showProblemNumbers: boolean;
  worksheetCount: number;
  includeAnswerKey: boolean;
  seed: number;
}

export interface MathProblem {
  id: string;
  number: number;
  operation: MathOperation;
  symbol: '+' | '−' | '×' | '÷';
  a: number;
  b: number;
  answer: number;
  remainder: number;
}

export interface GeneratedSheet {
  pageNumber: number;
  totalPages: number;
  kind: 'worksheet' | 'answer-key';
  setNumber: number;
  totalSets: number;
  problems: MathProblem[];
}

export interface WorksheetGenerationResult {
  sheets: GeneratedSheet[];
  relaxedCount: number;
  activeOperations: MathOperation[];
}
