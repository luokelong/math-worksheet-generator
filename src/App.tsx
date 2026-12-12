import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { Download, Lock, Shuffle } from 'lucide-react';
import { WorkspaceLayout } from './components/WorkspaceLayout';
import { MathWorksheetCanvas, THEME_OPTIONS } from './components/MathWorksheetCanvas';
import type { HostContext, HostTier, PaperSize, ThemeId, ToastNotice } from './types/print';
import type {
  ColumnCount,
  DivisionMode,
  GradePresetId,
  HorizontalBlankStyle,
  LayoutStyle,
  MathOperation,
  MathWorksheetFormState,
  OperationSelection,
  ProblemsPerPage,
  RegroupingMode,
} from './types/math';
import {
  DEFAULT_HOST_CONTEXT,
  PAPER_CONFIGS,
  exportSvgStream,
  formatBytes,
  isStandaloneWindow,
  subscribeHostInit,
} from './utils/printBridge';
import { buildStorageKey, usePersistedFormState } from './utils/formStorage';
import {
  GRADE_PRESETS,
  createRandomSeed,
  generateWorksheetPacket,
  type GradePresetDefinition,
} from './utils/mathEngine';

const TOOL_SLUG = 'math-worksheet-generator';
const FORM_STORAGE_KEY = buildStorageKey(TOOL_SLUG, 1);

const DEFAULT_FORM_STATE: MathWorksheetFormState = {
  title: 'Daily Math Practice',
  subtitle: 'Solve each problem carefully and show your work.',
  showNameField: true,
  showDateField: true,
  showScoreField: true,
  paperSize: 'letter',
  themeId: 'ink-saver',
  presetId: 'grade-2',
  operations: { add: true, sub: true, mul: false, div: false },
  op1Min: 12,
  op1Max: 99,
  op2Min: 10,
  op2Max: 89,
  carryMode: 'any',
  borrowMode: 'any',
  allowNegatives: false,
  divisionMode: 'exact',
  layoutStyle: 'vertical',
  horizontalBlankStyle: 'line',
  problemsPerPage: 20,
  columns: 4,
  showProblemNumbers: true,
  worksheetCount: 1,
  includeAnswerKey: true,
  seed: 48291731,
};

const VALID_THEME_IDS = new Set<ThemeId>(THEME_OPTIONS.map((option) => option.id));
const VALID_PRESET_IDS = new Set<GradePresetId>([
  'grade-1',
  'grade-2',
  'grade-3',
  'grade-4-5',
  'custom',
]);
const VALID_REGROUPING_MODES = new Set<RegroupingMode>(['any', 'none', 'required']);
const VALID_PROBLEMS_PER_PAGE = new Set<ProblemsPerPage>([12, 16, 20, 24, 30]);
const VALID_COLUMNS = new Set<ColumnCount>([2, 3, 4]);

const OPERATION_ITEMS: Array<{
  id: MathOperation;
  symbol: string;
  label: string;
}> = [
  { id: 'add', symbol: '+', label: 'Add' },
  { id: 'sub', symbol: '−', label: 'Sub' },
  { id: 'mul', symbol: '×', label: 'Mul' },
  { id: 'div', symbol: '÷', label: 'Div' },
];

const PROBLEMS_PER_PAGE_OPTIONS: ProblemsPerPage[] = [12, 16, 20, 24, 30];
const COLUMN_OPTIONS: ColumnCount[] = [2, 3, 4];
const WORKSHEET_COUNT_OPTIONS = [1, 2, 3, 4, 5] as const;

function clampInt(value: unknown, fallback: number, min: number, max: number): number {
  if (typeof value !== 'number' || !Number.isFinite(value)) {
    return fallback;
  }
  return Math.min(max, Math.max(min, Math.round(value)));
}

function sanitizeOperations(
  raw: unknown,
  fallback: OperationSelection
): OperationSelection {
  if (!raw || typeof raw !== 'object' || Array.isArray(raw)) {
    return { ...fallback };
  }
  const obj = raw as Record<string, unknown>;
  const next: OperationSelection = {
    add: typeof obj.add === 'boolean' ? obj.add : fallback.add,
    sub: typeof obj.sub === 'boolean' ? obj.sub : fallback.sub,
    mul: typeof obj.mul === 'boolean' ? obj.mul : fallback.mul,
    div: typeof obj.div === 'boolean' ? obj.div : fallback.div,
  };
  if (!next.add && !next.sub && !next.mul && !next.div) {
    return { ...fallback };
  }
  return next;
}

function sanitizeFormState(
  raw: Record<string, unknown>,
  defaults: MathWorksheetFormState
): MathWorksheetFormState {
  const title =
    typeof raw.title === 'string' ? raw.title.slice(0, 80) : defaults.title;
  const subtitle =
    typeof raw.subtitle === 'string' ? raw.subtitle.slice(0, 110) : defaults.subtitle;
  const showNameField =
    typeof raw.showNameField === 'boolean' ? raw.showNameField : defaults.showNameField;
  const showDateField =
    typeof raw.showDateField === 'boolean' ? raw.showDateField : defaults.showDateField;
  const showScoreField =
    typeof raw.showScoreField === 'boolean' ? raw.showScoreField : defaults.showScoreField;
  const paperSize: PaperSize =
    raw.paperSize === 'letter' || raw.paperSize === 'a4'
      ? raw.paperSize
      : defaults.paperSize;
  const themeId: ThemeId =
    typeof raw.themeId === 'string' && VALID_THEME_IDS.has(raw.themeId as ThemeId)
      ? (raw.themeId as ThemeId)
      : defaults.themeId;
  const presetId: GradePresetId =
    typeof raw.presetId === 'string' && VALID_PRESET_IDS.has(raw.presetId as GradePresetId)
      ? (raw.presetId as GradePresetId)
      : defaults.presetId;
  const operations = sanitizeOperations(raw.operations, defaults.operations);

  const op1Min = clampInt(raw.op1Min, defaults.op1Min, 0, 9999);
  const op1Max = clampInt(raw.op1Max, defaults.op1Max, 0, 9999);
  const op2Min = clampInt(raw.op2Min, defaults.op2Min, 0, 9999);
  const op2Max = clampInt(raw.op2Max, defaults.op2Max, 0, 9999);

  const carryMode: RegroupingMode =
    typeof raw.carryMode === 'string' &&
    VALID_REGROUPING_MODES.has(raw.carryMode as RegroupingMode)
      ? (raw.carryMode as RegroupingMode)
      : defaults.carryMode;
  const borrowMode: RegroupingMode =
    typeof raw.borrowMode === 'string' &&
    VALID_REGROUPING_MODES.has(raw.borrowMode as RegroupingMode)
      ? (raw.borrowMode as RegroupingMode)
      : defaults.borrowMode;
  const allowNegatives =
    typeof raw.allowNegatives === 'boolean' ? raw.allowNegatives : defaults.allowNegatives;
  const divisionMode: DivisionMode =
    raw.divisionMode === 'exact' || raw.divisionMode === 'remainder'
      ? raw.divisionMode
      : defaults.divisionMode;
  const layoutStyle: LayoutStyle =
    raw.layoutStyle === 'vertical' || raw.layoutStyle === 'horizontal'
      ? raw.layoutStyle
      : defaults.layoutStyle;
  const horizontalBlankStyle: HorizontalBlankStyle =
    raw.horizontalBlankStyle === 'line' || raw.horizontalBlankStyle === 'box'
      ? raw.horizontalBlankStyle
      : defaults.horizontalBlankStyle;
  const problemsPerPage: ProblemsPerPage =
    typeof raw.problemsPerPage === 'number' &&
    VALID_PROBLEMS_PER_PAGE.has(raw.problemsPerPage as ProblemsPerPage)
      ? (raw.problemsPerPage as ProblemsPerPage)
      : defaults.problemsPerPage;
  const columns: ColumnCount =
    typeof raw.columns === 'number' && VALID_COLUMNS.has(raw.columns as ColumnCount)
      ? (raw.columns as ColumnCount)
      : defaults.columns;
  const showProblemNumbers =
    typeof raw.showProblemNumbers === 'boolean'
      ? raw.showProblemNumbers
      : defaults.showProblemNumbers;
  const worksheetCount = clampInt(raw.worksheetCount, defaults.worksheetCount, 1, 5);
  const includeAnswerKey =
    typeof raw.includeAnswerKey === 'boolean'
      ? raw.includeAnswerKey
      : defaults.includeAnswerKey;
  const seed = clampInt(raw.seed, defaults.seed, 1, 999999999);

  return {
    title,
    subtitle,
    showNameField,
    showDateField,
    showScoreField,
    paperSize,
    themeId,
    presetId,
    operations,
    op1Min,
    op1Max,
    op2Min,
    op2Max,
    carryMode,
    borrowMode,
    allowNegatives,
    divisionMode,
    layoutStyle,
    horizontalBlankStyle,
    problemsPerPage,
    columns,
    showProblemNumbers,
    worksheetCount,
    includeAnswerKey,
    seed,
  };
}

function toSafeFilename(rawTitle: string): string {
  const slug = rawTitle
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '')
    .slice(0, 48);
  return `${slug || TOOL_SLUG}.pdf`;
}

export default function App() {
  const [formState, setFormState] = usePersistedFormState(
    FORM_STORAGE_KEY,
    DEFAULT_FORM_STATE,
    sanitizeFormState
  );

  const {
    title,
    subtitle,
    showNameField,
    showDateField,
    showScoreField,
    paperSize,
    themeId,
    presetId,
    operations,
    op1Min,
    op1Max,
    op2Min,
    op2Max,
    carryMode,
    borrowMode,
    allowNegatives,
    divisionMode,
    layoutStyle,
    horizontalBlankStyle,
    problemsPerPage,
    columns,
    showProblemNumbers,
    worksheetCount,
    includeAnswerKey,
  } = formState;

  const updateFormField = useCallback(
    <K extends keyof MathWorksheetFormState>(
      field: K,
      value: MathWorksheetFormState[K]
    ) => {
      setFormState((prev) =>
        prev[field] === value ? prev : { ...prev, [field]: value }
      );
    },
    [setFormState]
  );

  const updateCustomRule = useCallback(
    <K extends keyof MathWorksheetFormState>(
      field: K,
      value: MathWorksheetFormState[K]
    ) => {
      setFormState((prev) => ({
        ...prev,
        [field]: value,
        presetId: 'custom',
      }));
    },
    [setFormState]
  );

  const [hostContext, setHostContext] = useState<HostContext>(DEFAULT_HOST_CONTEXT);
  const showDevTierToggle = useMemo(
    () => import.meta.env.DEV && isStandaloneWindow(),
    []
  );
  const [devTierOverride, setDevTierOverride] = useState<HostTier | null>(null);
  const [toast, setToast] = useState<ToastNotice | null>(null);

  const svgRefs = useRef<(SVGSVGElement | null)[]>([]);
  const toastTimerRef = useRef<number | null>(null);

  const generatedPacket = useMemo(
    () => generateWorksheetPacket(formState),
    [formState]
  );
  const pageCount = generatedPacket.sheets.length;

  useEffect(() => {
    return subscribeHostInit((incoming) => {
      setHostContext(incoming);
    });
  }, []);

  useEffect(() => {
    svgRefs.current.length = pageCount;
  }, [pageCount]);

  useEffect(() => {
    return () => {
      if (toastTimerRef.current !== null) {
        window.clearTimeout(toastTimerRef.current);
      }
    };
  }, []);

  const showToast = useCallback((notice: Omit<ToastNotice, 'id'>) => {
    if (toastTimerRef.current !== null) {
      window.clearTimeout(toastTimerRef.current);
    }
    setToast({ id: Date.now(), ...notice });
    toastTimerRef.current = window.setTimeout(() => {
      setToast(null);
      toastTimerRef.current = null;
    }, 5500);
  }, []);

  const dismissToast = useCallback(() => {
    if (toastTimerRef.current !== null) {
      window.clearTimeout(toastTimerRef.current);
      toastTimerRef.current = null;
    }
    setToast(null);
  }, []);

  const handleRegisterSvg = useCallback((pageIndex: number, el: SVGSVGElement | null) => {
    svgRefs.current[pageIndex] = el;
  }, []);

  const handleApplyPreset = useCallback(
    (preset: GradePresetDefinition) => {
      setFormState((prev) => ({
        ...prev,
        presetId: preset.id,
        operations: { ...preset.operations },
        op1Min: preset.op1Min,
        op1Max: preset.op1Max,
        op2Min: preset.op2Min,
        op2Max: preset.op2Max,
        carryMode: preset.carryMode,
        borrowMode: preset.borrowMode,
        allowNegatives: preset.allowNegatives,
        divisionMode: preset.divisionMode,
        layoutStyle: preset.layoutStyle,
        problemsPerPage: preset.problemsPerPage,
        columns: preset.columns,
        seed: createRandomSeed(),
      }));
    },
    [setFormState]
  );

  const handleToggleOperation = useCallback(
    (op: MathOperation) => {
      setFormState((prev) => {
        const nextOps = { ...prev.operations, [op]: !prev.operations[op] };
        const enabledCount = Object.values(nextOps).filter(Boolean).length;
        if (enabledCount === 0) {
          showToast({
            tone: 'info',
            title: 'At least one operation required',
            detail: 'Keep one or more arithmetic operations enabled to generate problems.',
          });
          return prev;
        }
        return {
          ...prev,
          operations: nextOps,
          presetId: 'custom',
        };
      });
    },
    [setFormState, showToast]
  );

  const handleLayoutStyleChange = useCallback(
    (nextLayout: LayoutStyle) => {
      setFormState((prev) => {
        if (prev.layoutStyle === nextLayout) return prev;
        // Adjust column count gently if switching to horizontal with 5 columns (keep crisp legibility)
        const adjustedColumns: ColumnCount =
          nextLayout === 'horizontal' && prev.columns > 3
            ? 3
            : nextLayout === 'vertical' && prev.columns < 3
              ? 4
              : prev.columns;
        return {
          ...prev,
          layoutStyle: nextLayout,
          columns: adjustedColumns,
        };
      });
    },
    [setFormState]
  );

  const handleRangeChange = useCallback(
    (field: 'op1Min' | 'op1Max' | 'op2Min' | 'op2Max', rawValue: string) => {
      const parsed = rawValue === '' ? 0 : Number.parseInt(rawValue, 10);
      if (Number.isNaN(parsed)) return;
      const clamped = Math.min(9999, Math.max(0, parsed));
      updateCustomRule(field, clamped);
    },
    [updateCustomRule]
  );

  const handleNormalizeRanges = useCallback(() => {
    setFormState((prev) => {
      const nextOp1Min = Math.min(prev.op1Min, prev.op1Max);
      const nextOp1Max = Math.max(prev.op1Min, prev.op1Max);
      const nextOp2Min = Math.min(prev.op2Min, prev.op2Max);
      const nextOp2Max = Math.max(prev.op2Min, prev.op2Max);
      if (
        nextOp1Min === prev.op1Min &&
        nextOp1Max === prev.op1Max &&
        nextOp2Min === prev.op2Min &&
        nextOp2Max === prev.op2Max
      ) {
        return prev;
      }
      return {
        ...prev,
        op1Min: nextOp1Min,
        op1Max: nextOp1Max,
        op2Min: nextOp2Min,
        op2Max: nextOp2Max,
      };
    });
  }, [setFormState]);

  const handleShuffleProblems = useCallback(() => {
    setFormState((prev) => ({
      ...prev,
      seed: createRandomSeed(),
    }));
    showToast({
      tone: 'success',
      title: 'Generated fresh problem set',
      detail: `Created ${worksheetCount} ${worksheetCount === 1 ? 'worksheet' : 'worksheets'}${includeAnswerKey ? ' with matching answer keys' : ''}.`,
    });
  }, [setFormState, showToast, worksheetCount, includeAnswerKey]);

  const handleReset = useCallback(() => {
    setFormState({
      ...DEFAULT_FORM_STATE,
      seed: createRandomSeed(),
    });
    showToast({
      tone: 'info',
      title: 'Workspace reset',
      detail: 'Restored default Grade 2 vertical practice settings, US Letter, and Ink Saver.',
    });
  }, [setFormState, showToast]);

  const paper = PAPER_CONFIGS[paperSize];
  const activeTheme =
    THEME_OPTIONS.find((option) => option.id === themeId) ?? THEME_OPTIONS[0];
  const effectiveTier: HostTier =
    showDevTierToggle && devTierOverride !== null ? devTierOverride : hostContext.tier;
  const showProLock = activeTheme.isPro && effectiveTier === 'free';

  const handleExport = () => {
    const activeRefs = svgRefs.current.slice(0, pageCount);
    const result = exportSvgStream(activeRefs, {
      pageSize: paper.id,
      widthPt: paper.widthPt,
      heightPt: paper.heightPt,
      filename: toSafeFilename(title),
      isProTheme: activeTheme.isPro,
    });

    if (result.pageCount === 0) {
      showToast({
        tone: 'error',
        title: 'No printable vector sheets found',
        detail: 'Unable to serialize SVG stream from the preview stage.',
      });
      return;
    }

    const sizeLabel = formatBytes(result.totalBytes);
    const proFlag = activeTheme.isPro ? 'Pro theme' : 'Free theme';

    if (result.mode === 'standalone') {
      showToast({
        tone: 'success',
        title: 'Vector SVG stream generated',
        detail: `${result.pageCount} ${result.pageCount === 1 ? 'page' : 'pages'} · ${paper.shortLabel} · ${proFlag} · ${sizeLabel}`,
      });
    } else if (result.mode === 'iframe') {
      showToast({
        tone: 'info',
        title: 'Sent to PrintReady host',
        detail: `${result.pageCount} ${result.pageCount === 1 ? 'page' : 'pages'} · ${paper.shortLabel} · ${sizeLabel}`,
      });
    } else if (result.mode === 'android') {
      showToast({
        tone: 'info',
        title: 'Sent to Android print bridge',
        detail: `${result.pageCount} ${result.pageCount === 1 ? 'page' : 'pages'} · ${paper.shortLabel} · ${sizeLabel}`,
      });
    } else {
      showToast({
        tone: 'info',
        title: 'Sent to iOS print bridge',
        detail: `${result.pageCount} ${result.pageCount === 1 ? 'page' : 'pages'} · ${paper.shortLabel} · ${sizeLabel}`,
      });
    }
  };

  const headerActions = (
    <>
      <span className="text-xs font-medium text-slate-500 sm:hidden">Paper Size</span>

      <div className="flex items-center gap-2 sm:gap-2.5 shrink-0">
        {showDevTierToggle ? (
          <div
            role="group"
            aria-label="Simulate host tier"
            className="inline-flex items-center gap-0.5 p-1 bg-slate-200/70 sm:bg-slate-100 border border-slate-200/90 sm:border-slate-200/80 rounded-xl shrink-0"
          >
            {(['free', 'pro'] as const).map((tierValue) => {
              const active = effectiveTier === tierValue;
              return (
                <button
                  key={tierValue}
                  type="button"
                  aria-pressed={active}
                  onClick={() => setDevTierOverride(tierValue)}
                  className={`min-h-[28px] sm:min-h-[30px] px-2.5 py-1 rounded-lg text-xs font-medium capitalize transition-colors whitespace-nowrap cursor-pointer focus-visible:outline-2 focus-visible:outline-slate-900 ${
                    active
                      ? 'bg-white text-slate-900 shadow-[0_1px_2px_rgba(15,23,42,0.08)]'
                      : 'text-slate-600 hover:text-slate-900'
                  }`}
                >
                  {tierValue}
                </button>
              );
            })}
          </div>
        ) : null}

        {/* Paper Size Selector (top bar across desktop & mobile) */}
        <div
          role="group"
          aria-label="Paper size"
          className="inline-flex items-center gap-0.5 p-1 bg-slate-200/70 sm:bg-slate-100 border border-slate-200/90 sm:border-slate-200/80 rounded-xl shrink-0"
        >
          {(['letter', 'a4'] as PaperSize[]).map((sizeKey) => {
            const cfg = PAPER_CONFIGS[sizeKey];
            const isSelected = paperSize === sizeKey;
            return (
              <button
                key={sizeKey}
                type="button"
                aria-pressed={isSelected}
                onClick={() => updateFormField('paperSize', sizeKey)}
                className={`min-h-[28px] sm:min-h-[30px] px-2.5 sm:px-3 py-1 rounded-lg text-xs font-medium whitespace-nowrap transition-colors cursor-pointer focus-visible:outline-2 focus-visible:outline-slate-900 ${
                  isSelected
                    ? 'bg-white text-slate-900 shadow-[0_1px_2px_rgba(15,23,42,0.08)]'
                    : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                {cfg.shortLabel}
              </button>
            );
          })}
        </div>
      </div>
    </>
  );

  const primaryAction = (
    <button
      type="button"
      onClick={handleExport}
      className="w-full lg:w-auto min-h-[42px] lg:min-h-[40px] px-4 py-2 rounded-xl bg-slate-900 text-white text-sm font-semibold hover:bg-slate-800 active:bg-slate-950 shadow-xs transition-colors inline-flex items-center justify-center gap-2 whitespace-nowrap touch-manipulation cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-slate-900"
    >
      {showProLock ? (
        <Lock className="w-4 h-4 text-slate-300 shrink-0" aria-hidden="true" />
      ) : (
        <Download className="w-4 h-4 text-slate-200 shrink-0" aria-hidden="true" />
      )}
      <span className="truncate">Download Vector PDF</span>
    </button>
  );

  const controls = (
    <>
      {/* 1. Sheet Header */}
      <section aria-labelledby="section-header" className="space-y-3.5">
        <div className="flex items-center justify-between gap-2">
          <h2 id="section-header" className="text-xs font-semibold text-slate-900">
            1. Sheet Header
          </h2>
          <button
            type="button"
            onClick={handleReset}
            className="text-xs font-medium text-slate-400 hover:text-slate-900 transition-colors whitespace-nowrap cursor-pointer focus-visible:outline-2 focus-visible:outline-slate-900 rounded px-1 py-0.5"
          >
            Reset
          </button>
        </div>

        <div className="space-y-1.5">
          <div className="flex items-center justify-between gap-2">
            <label htmlFor="sheet-title" className="text-xs font-medium text-slate-700">
              Worksheet Title
            </label>
            <span className="text-[11px] text-slate-400 font-mono font-tabular">
              {title.length}/80
            </span>
          </div>
          <input
            id="sheet-title"
            type="text"
            value={title}
            maxLength={80}
            onChange={(e) => updateFormField('title', e.target.value)}
            placeholder="Daily Math Practice"
            className="w-full min-h-[40px] px-3 py-2 text-base lg:text-sm text-slate-900 bg-slate-50/70 border border-slate-300 rounded-xl placeholder:text-slate-400 hover:border-slate-400 focus:bg-white focus:border-slate-900 focus:ring-2 focus:ring-slate-900/10 focus:outline-none transition-colors"
          />
        </div>

        <div className="space-y-1.5">
          <div className="flex items-center justify-between gap-2">
            <label htmlFor="sheet-subtitle" className="text-xs font-medium text-slate-700">
              Instructions
            </label>
            <span className="text-[11px] text-slate-400 font-mono font-tabular">
              {subtitle.length}/110
            </span>
          </div>
          <input
            id="sheet-subtitle"
            type="text"
            value={subtitle}
            maxLength={110}
            onChange={(e) => updateFormField('subtitle', e.target.value)}
            placeholder="Solve each problem carefully and show your work."
            className="w-full min-h-[40px] px-3 py-2 text-base lg:text-sm text-slate-900 bg-slate-50/70 border border-slate-300 rounded-xl placeholder:text-slate-400 hover:border-slate-400 focus:bg-white focus:border-slate-900 focus:ring-2 focus:ring-slate-900/10 focus:outline-none transition-colors"
          />
        </div>

        <div className="space-y-1.5">
          <span className="text-xs font-medium text-slate-700 block">
            Student Info Bar
          </span>
          <div className="grid grid-cols-3 gap-1.5">
            {(
              [
                { field: 'showNameField', label: 'Name', active: showNameField },
                { field: 'showDateField', label: 'Date', active: showDateField },
                { field: 'showScoreField', label: 'Score', active: showScoreField },
              ] as const
            ).map((item) => (
              <button
                key={item.field}
                type="button"
                aria-pressed={item.active}
                onClick={() => updateFormField(item.field, !item.active)}
                className={`min-h-[34px] px-2.5 py-1.5 rounded-lg border text-xs font-medium transition-colors whitespace-nowrap cursor-pointer focus-visible:outline-2 focus-visible:outline-slate-900 ${
                  item.active
                    ? 'bg-slate-900 text-white border-slate-900'
                    : 'bg-white text-slate-600 border-slate-200 hover:border-slate-300 hover:text-slate-900'
                }`}
              >
                {item.label}
              </button>
            ))}
          </div>
        </div>
      </section>

      <div className="border-t border-slate-100" />

      {/* 2. Skill Presets & Operations */}
      <section aria-labelledby="section-operations" className="space-y-3.5">
        <div className="flex items-center justify-between gap-2">
          <h2 id="section-operations" className="text-xs font-semibold text-slate-900">
            2. Grade Preset &amp; Operations
          </h2>
          <span className="text-[11px] text-slate-500 whitespace-nowrap">
            {presetId === 'custom'
              ? 'Custom rules'
              : GRADE_PRESETS.find((p) => p.id === presetId)?.shortLabel}
          </span>
        </div>

        <div
          role="group"
          aria-label="Quick grade presets"
          className="grid grid-cols-2 gap-1.5"
        >
          {GRADE_PRESETS.map((preset) => {
            const isSelected = presetId === preset.id;
            return (
              <button
                key={preset.id}
                type="button"
                aria-pressed={isSelected}
                onClick={() => handleApplyPreset(preset)}
                className={`min-w-0 px-3 py-2 rounded-xl border text-left transition-colors cursor-pointer focus-visible:outline-2 focus-visible:outline-slate-900 ${
                  isSelected
                    ? 'border-slate-900 bg-slate-900 text-white'
                    : 'border-slate-200 bg-slate-50/70 text-slate-800 hover:border-slate-300 hover:bg-slate-50'
                }`}
              >
                <span className="text-xs font-semibold block leading-tight whitespace-nowrap truncate">
                  {preset.shortLabel}
                </span>
                <span
                  className={`text-[11px] block mt-0.5 leading-tight truncate ${
                    isSelected ? 'text-slate-300' : 'text-slate-500'
                  }`}
                >
                  {preset.label.split(' · ')[1]}
                </span>
              </button>
            );
          })}
        </div>

        <div className="space-y-1.5">
          <span className="text-xs font-medium text-slate-700 block">
            Operations (Select 1 or more)
          </span>
          <div className="grid grid-cols-4 gap-1.5" role="group" aria-label="Arithmetic operations">
            {OPERATION_ITEMS.map((item) => {
              const isSelected = operations[item.id];
              return (
                <button
                  key={item.id}
                  type="button"
                  aria-pressed={isSelected}
                  onClick={() => handleToggleOperation(item.id)}
                  className={`min-h-[40px] px-2 py-1.5 rounded-xl border text-xs font-semibold transition-colors flex flex-col items-center justify-center leading-tight cursor-pointer focus-visible:outline-2 focus-visible:outline-slate-900 ${
                    isSelected
                      ? 'bg-slate-900 text-white border-slate-900 shadow-xs'
                      : 'bg-white text-slate-600 border-slate-200 hover:border-slate-300 hover:text-slate-900'
                  }`}
                >
                  <span className="text-sm leading-none font-mono">{item.symbol}</span>
                  <span className="text-[10px] font-medium mt-0.5">{item.label}</span>
                </button>
              );
            })}
          </div>
        </div>
      </section>

      <div className="border-t border-slate-100" />

      {/* 3. Number Ranges & Math Rules */}
      <section aria-labelledby="section-ranges" className="space-y-3.5">
        <div className="flex items-center justify-between gap-2">
          <h2 id="section-ranges" className="text-xs font-semibold text-slate-900">
            3. Number Ranges &amp; Rules
          </h2>
          <span className="text-[11px] text-slate-500 font-tabular whitespace-nowrap">
            0 – 9,999
          </span>
        </div>

        {/* Operand 1 Range */}
        <div className="space-y-1.5">
          <span className="text-xs font-medium text-slate-700 block">
            First Number (Top / Left)
          </span>
          <div className="grid grid-cols-2 gap-2">
            <div className="min-w-0">
              <label
                htmlFor="op1-min"
                className="text-[11px] text-slate-500 block mb-1"
              >
                Min
              </label>
              <input
                id="op1-min"
                type="number"
                inputMode="numeric"
                min={0}
                max={9999}
                value={op1Min}
                onChange={(e) => handleRangeChange('op1Min', e.target.value)}
                onBlur={handleNormalizeRanges}
                className="w-full min-w-0 max-w-full min-h-[38px] px-3 py-1.5 text-base lg:text-sm font-mono font-tabular text-slate-900 bg-slate-50/70 border border-slate-300 rounded-xl hover:border-slate-400 focus:bg-white focus:border-slate-900 focus:ring-2 focus:ring-slate-900/10 focus:outline-none transition-colors"
              />
            </div>
            <div className="min-w-0">
              <label
                htmlFor="op1-max"
                className="text-[11px] text-slate-500 block mb-1"
              >
                Max
              </label>
              <input
                id="op1-max"
                type="number"
                inputMode="numeric"
                min={0}
                max={9999}
                value={op1Max}
                onChange={(e) => handleRangeChange('op1Max', e.target.value)}
                onBlur={handleNormalizeRanges}
                className="w-full min-w-0 max-w-full min-h-[38px] px-3 py-1.5 text-base lg:text-sm font-mono font-tabular text-slate-900 bg-slate-50/70 border border-slate-300 rounded-xl hover:border-slate-400 focus:bg-white focus:border-slate-900 focus:ring-2 focus:ring-slate-900/10 focus:outline-none transition-colors"
              />
            </div>
          </div>
        </div>

        {/* Operand 2 Range */}
        <div className="space-y-1.5">
          <span className="text-xs font-medium text-slate-700 block">
            Second Number (Bottom / Divisor)
          </span>
          <div className="grid grid-cols-2 gap-2">
            <div className="min-w-0">
              <label
                htmlFor="op2-min"
                className="text-[11px] text-slate-500 block mb-1"
              >
                Min
              </label>
              <input
                id="op2-min"
                type="number"
                inputMode="numeric"
                min={0}
                max={9999}
                value={op2Min}
                onChange={(e) => handleRangeChange('op2Min', e.target.value)}
                onBlur={handleNormalizeRanges}
                className="w-full min-w-0 max-w-full min-h-[38px] px-3 py-1.5 text-base lg:text-sm font-mono font-tabular text-slate-900 bg-slate-50/70 border border-slate-300 rounded-xl hover:border-slate-400 focus:bg-white focus:border-slate-900 focus:ring-2 focus:ring-slate-900/10 focus:outline-none transition-colors"
              />
            </div>
            <div className="min-w-0">
              <label
                htmlFor="op2-max"
                className="text-[11px] text-slate-500 block mb-1"
              >
                Max
              </label>
              <input
                id="op2-max"
                type="number"
                inputMode="numeric"
                min={0}
                max={9999}
                value={op2Max}
                onChange={(e) => handleRangeChange('op2Max', e.target.value)}
                onBlur={handleNormalizeRanges}
                className="w-full min-w-0 max-w-full min-h-[38px] px-3 py-1.5 text-base lg:text-sm font-mono font-tabular text-slate-900 bg-slate-50/70 border border-slate-300 rounded-xl hover:border-slate-400 focus:bg-white focus:border-slate-900 focus:ring-2 focus:ring-slate-900/10 focus:outline-none transition-colors"
              />
            </div>
          </div>
        </div>

        {/* Contextual Addition Rule */}
        {operations.add ? (
          <div className="space-y-1.5">
            <span className="text-xs font-medium text-slate-700 block">
              Addition Carry (Regrouping)
            </span>
            <div
              role="group"
              aria-label="Addition carry rule"
              className="grid grid-cols-3 gap-1 p-1 bg-slate-100 rounded-xl border border-slate-200/80"
            >
              {(
                [
                  { id: 'any', label: 'Any' },
                  { id: 'none', label: 'No Carry' },
                  { id: 'required', label: 'Carry Only' },
                ] as const
              ).map((opt) => {
                const active = carryMode === opt.id;
                return (
                  <button
                    key={opt.id}
                    type="button"
                    aria-pressed={active}
                    onClick={() => updateCustomRule('carryMode', opt.id)}
                    className={`min-w-0 min-h-[30px] px-1.5 sm:px-2 py-1 rounded-lg text-xs font-medium truncate transition-colors cursor-pointer focus-visible:outline-2 focus-visible:outline-slate-900 ${
                      active
                        ? 'bg-white text-slate-900 shadow-[0_1px_2px_rgba(15,23,42,0.08)]'
                        : 'text-slate-600 hover:text-slate-900'
                    }`}
                  >
                    {opt.label}
                  </button>
                );
              })}
            </div>
          </div>
        ) : null}

        {/* Contextual Subtraction Rules */}
        {operations.sub ? (
          <div className="space-y-2.5">
            <div className="space-y-1.5">
              <span className="text-xs font-medium text-slate-700 block">
                Subtraction Borrow (Regrouping)
              </span>
              <div
                role="group"
                aria-label="Subtraction borrow rule"
                className="grid grid-cols-3 gap-1 p-1 bg-slate-100 rounded-xl border border-slate-200/80"
              >
                {(
                  [
                    { id: 'any', label: 'Any' },
                    { id: 'none', label: 'No Borrow' },
                    { id: 'required', label: 'Borrow Only' },
                  ] as const
                ).map((opt) => {
                  const active = borrowMode === opt.id;
                  return (
                    <button
                      key={opt.id}
                      type="button"
                      aria-pressed={active}
                      onClick={() => updateCustomRule('borrowMode', opt.id)}
                      className={`min-w-0 min-h-[30px] px-1.5 sm:px-2 py-1 rounded-lg text-xs font-medium truncate transition-colors cursor-pointer focus-visible:outline-2 focus-visible:outline-slate-900 ${
                        active
                          ? 'bg-white text-slate-900 shadow-[0_1px_2px_rgba(15,23,42,0.08)]'
                          : 'text-slate-600 hover:text-slate-900'
                      }`}
                    >
                      {opt.label}
                    </button>
                  );
                })}
              </div>
            </div>

            <label className="flex items-center justify-between gap-3 py-1 cursor-pointer">
              <span className="text-xs font-medium text-slate-700">
                Allow negative subtraction answers
              </span>
              <input
                type="checkbox"
                checked={allowNegatives}
                onChange={(e) => updateCustomRule('allowNegatives', e.target.checked)}
                className="w-4 h-4 rounded border-slate-300 accent-slate-900 cursor-pointer"
              />
            </label>
          </div>
        ) : null}

        {/* Contextual Division Rule */}
        {operations.div ? (
          <div className="space-y-1.5">
            <span className="text-xs font-medium text-slate-700 block">
              Division Remainders
            </span>
            <div
              role="group"
              aria-label="Division remainder rule"
              className="grid grid-cols-2 gap-1 p-1 bg-slate-100 rounded-xl border border-slate-200/80"
            >
              {(
                [
                  { id: 'exact', label: 'Exact Division Only' },
                  { id: 'remainder', label: 'Allow Remainders' },
                ] as const
              ).map((opt) => {
                const active = divisionMode === opt.id;
                return (
                  <button
                    key={opt.id}
                    type="button"
                    aria-pressed={active}
                    onClick={() => updateCustomRule('divisionMode', opt.id)}
                    className={`min-w-0 min-h-[30px] px-1.5 sm:px-2 py-1 rounded-lg text-xs font-medium truncate transition-colors cursor-pointer focus-visible:outline-2 focus-visible:outline-slate-900 ${
                      active
                        ? 'bg-white text-slate-900 shadow-[0_1px_2px_rgba(15,23,42,0.08)]'
                        : 'text-slate-600 hover:text-slate-900'
                    }`}
                  >
                    {opt.label}
                  </button>
                );
              })}
            </div>
          </div>
        ) : null}

        {generatedPacket.relaxedCount > 0 ? (
          <p className="text-[11px] text-amber-800 bg-amber-50 border border-amber-200/80 rounded-lg px-2.5 py-2 leading-snug">
            Some carry/borrow constraints were relaxed automatically because the selected number
            range cannot satisfy them on every problem.
          </p>
        ) : null}
      </section>

      <div className="border-t border-slate-100" />

      {/* 4. Layout, Pages & Answer Key */}
      <section aria-labelledby="section-layout" className="space-y-3.5">
        <div className="flex items-center justify-between gap-2">
          <h2 id="section-layout" className="text-xs font-semibold text-slate-900">
            4. Layout &amp; Answer Key
          </h2>
          <span className="text-[11px] text-slate-500 font-tabular whitespace-nowrap">
            {pageCount} {pageCount === 1 ? 'total page' : 'total pages'}
          </span>
        </div>

        {/* Vertical vs Horizontal Format */}
        <div className="space-y-1.5">
          <span className="text-xs font-medium text-slate-700 block">
            Problem Format
          </span>
          <div
            role="group"
            aria-label="Problem layout format"
            className="grid grid-cols-2 gap-1 p-1 bg-slate-100 rounded-xl border border-slate-200/80"
          >
            {(
              [
                { id: 'vertical', label: 'Vertical (Stacked)' },
                { id: 'horizontal', label: 'Horizontal (Equation)' },
              ] as const
            ).map((opt) => {
              const active = layoutStyle === opt.id;
              return (
                <button
                  key={opt.id}
                  type="button"
                  aria-pressed={active}
                  onClick={() => handleLayoutStyleChange(opt.id)}
                  className={`min-w-0 min-h-[32px] px-2 sm:px-2.5 py-1 rounded-lg text-xs font-medium truncate transition-colors cursor-pointer focus-visible:outline-2 focus-visible:outline-slate-900 ${
                    active
                      ? 'bg-white text-slate-900 shadow-[0_1px_2px_rgba(15,23,42,0.08)]'
                      : 'text-slate-600 hover:text-slate-900'
                  }`}
                >
                  {opt.label}
                </button>
              );
            })}
          </div>
        </div>

        {/* Horizontal Answer Blank Style */}
        {layoutStyle === 'horizontal' ? (
          <div className="space-y-1.5">
            <span className="text-xs font-medium text-slate-700 block">
              Answer Blank Style
            </span>
            <div
              role="group"
              aria-label="Horizontal answer blank style"
              className="grid grid-cols-2 gap-1 p-1 bg-slate-100 rounded-xl border border-slate-200/80"
            >
              {(
                [
                  { id: 'line', label: 'Underline (____)' },
                  { id: 'box', label: 'Answer Box (☐)' },
                ] as const
              ).map((opt) => {
                const active = horizontalBlankStyle === opt.id;
                return (
                  <button
                    key={opt.id}
                    type="button"
                    aria-pressed={active}
                    onClick={() => updateFormField('horizontalBlankStyle', opt.id)}
                    className={`min-w-0 min-h-[30px] px-1.5 sm:px-2 py-1 rounded-lg text-xs font-medium truncate transition-colors cursor-pointer focus-visible:outline-2 focus-visible:outline-slate-900 ${
                      active
                        ? 'bg-white text-slate-900 shadow-[0_1px_2px_rgba(15,23,42,0.08)]'
                        : 'text-slate-600 hover:text-slate-900'
                    }`}
                  >
                    {opt.label}
                  </button>
                );
              })}
            </div>
          </div>
        ) : null}

        {/* Problems Per Page */}
        <div className="space-y-1.5">
          <span className="text-xs font-medium text-slate-700 block">
            Problems Per Page
          </span>
          <div
            role="group"
            aria-label="Problems per page"
            className="grid grid-cols-5 gap-1 p-1 bg-slate-100 rounded-xl border border-slate-200/80"
          >
            {PROBLEMS_PER_PAGE_OPTIONS.map((count) => {
              const active = problemsPerPage === count;
              return (
                <button
                  key={count}
                  type="button"
                  aria-pressed={active}
                  onClick={() => updateFormField('problemsPerPage', count)}
                  className={`min-h-[30px] px-1.5 py-1 rounded-lg text-xs font-medium font-tabular whitespace-nowrap transition-colors cursor-pointer focus-visible:outline-2 focus-visible:outline-slate-900 ${
                    active
                      ? 'bg-white text-slate-900 shadow-[0_1px_2px_rgba(15,23,42,0.08)]'
                      : 'text-slate-600 hover:text-slate-900'
                  }`}
                >
                  {count}
                </button>
              );
            })}
          </div>
        </div>

        {/* Columns */}
        <div className="space-y-1.5">
          <span className="text-xs font-medium text-slate-700 block">
            Columns
          </span>
          <div
            role="group"
            aria-label="Columns per page"
            className="grid grid-cols-3 gap-1 p-1 bg-slate-100 rounded-xl border border-slate-200/80"
          >
            {COLUMN_OPTIONS.map((colCount) => {
              const active = columns === colCount;
              return (
                <button
                  key={colCount}
                  type="button"
                  aria-pressed={active}
                  onClick={() => updateFormField('columns', colCount)}
                  className={`min-h-[30px] px-2 py-1 rounded-lg text-xs font-medium font-tabular whitespace-nowrap transition-colors cursor-pointer focus-visible:outline-2 focus-visible:outline-slate-900 ${
                    active
                      ? 'bg-white text-slate-900 shadow-[0_1px_2px_rgba(15,23,42,0.08)]'
                      : 'text-slate-600 hover:text-slate-900'
                  }`}
                >
                  {colCount} Col
                </button>
              );
            })}
          </div>
        </div>

        {/* Worksheet Pages (1-5) */}
        <div className="space-y-1.5">
          <div className="flex items-center justify-between gap-2">
            <span className="text-xs font-medium text-slate-700">
              Worksheet Pages
            </span>
            <span className="text-[11px] text-slate-500 font-tabular">
              {worksheetCount} {worksheetCount === 1 ? 'unique set' : 'unique sets'}
            </span>
          </div>
          <div
            role="group"
            aria-label="Number of worksheet pages"
            className="grid grid-cols-5 gap-1 p-1 bg-slate-100 rounded-xl border border-slate-200/80"
          >
            {WORKSHEET_COUNT_OPTIONS.map((numPages) => {
              const active = worksheetCount === numPages;
              return (
                <button
                  key={numPages}
                  type="button"
                  aria-pressed={active}
                  onClick={() => updateFormField('worksheetCount', numPages)}
                  className={`min-h-[30px] px-1.5 py-1 rounded-lg text-xs font-medium font-tabular whitespace-nowrap transition-colors cursor-pointer focus-visible:outline-2 focus-visible:outline-slate-900 ${
                    active
                      ? 'bg-white text-slate-900 shadow-[0_1px_2px_rgba(15,23,42,0.08)]'
                      : 'text-slate-600 hover:text-slate-900'
                  }`}
                >
                  {numPages}
                </button>
              );
            })}
          </div>
        </div>

        {/* Toggle checkboxes */}
        <div className="space-y-1.5 pt-0.5">
          <label className="flex items-center justify-between gap-3 py-1 cursor-pointer">
            <span className="text-xs font-medium text-slate-700">
              Include matching Answer Key pages
            </span>
            <input
              type="checkbox"
              checked={includeAnswerKey}
              onChange={(e) => updateFormField('includeAnswerKey', e.target.checked)}
              className="w-4 h-4 rounded border-slate-300 accent-slate-900 cursor-pointer"
            />
          </label>

          <label className="flex items-center justify-between gap-3 py-1 cursor-pointer">
            <span className="text-xs font-medium text-slate-700">
              Show problem numbers (1., 2., 3.)
            </span>
            <input
              type="checkbox"
              checked={showProblemNumbers}
              onChange={(e) => updateFormField('showProblemNumbers', e.target.checked)}
              className="w-4 h-4 rounded border-slate-300 accent-slate-900 cursor-pointer"
            />
          </label>
        </div>

        {/* Shuffle Problems Action */}
        <button
          type="button"
          onClick={handleShuffleProblems}
          className="w-full min-h-[38px] px-3 py-2 rounded-xl border border-slate-300 bg-white text-slate-900 text-xs font-semibold hover:bg-slate-50 hover:border-slate-400 active:bg-slate-100 transition-colors inline-flex items-center justify-center gap-2 whitespace-nowrap cursor-pointer focus-visible:outline-2 focus-visible:outline-slate-900"
        >
          <Shuffle className="w-3.5 h-3.5 text-slate-600 shrink-0" aria-hidden="true" />
          <span>Shuffle Problems (New Numbers)</span>
        </button>
      </section>

      <div className="border-t border-slate-100" />

      {/* 5. Print Themes */}
      <section aria-labelledby="section-theme" className="space-y-3">
        <div className="flex items-center justify-between gap-2">
          <h2 id="section-theme" className="text-xs font-semibold text-slate-900">
            5. Print Themes
          </h2>
          <span className="text-[11px] text-slate-500 whitespace-nowrap">
            Live preview
          </span>
        </div>

        <div role="radiogroup" aria-label="Print theme" className="space-y-2.5">
          {THEME_OPTIONS.map((option) => {
            const isSelected = themeId === option.id;
            return (
              <button
                key={option.id}
                type="button"
                role="radio"
                aria-checked={isSelected}
                onClick={() => updateFormField('themeId', option.id)}
                className={`w-full p-3 rounded-xl border-2 text-left transition-colors flex items-center gap-3 cursor-pointer focus-visible:outline-2 focus-visible:outline-slate-900 ${
                  isSelected
                    ? 'border-slate-900 bg-slate-50/90 shadow-[0_1px_2px_rgba(15,23,42,0.06)]'
                    : 'border-slate-200 bg-white hover:border-slate-300 hover:bg-slate-50/50'
                }`}
              >
                {/* Left Swatch Preview Tile */}
                <div
                  className="w-10 h-10 rounded-lg border border-slate-200 bg-white flex items-center justify-center shrink-0"
                  aria-hidden="true"
                >
                  <div className="flex items-center gap-1">
                    {option.swatchClasses.map((bgClass, idx) => (
                      <span
                        key={idx}
                        className={`w-2 h-5 rounded-xs border border-slate-900/10 block ${bgClass}`}
                      />
                    ))}
                  </div>
                </div>

                <div className="min-w-0 flex-1">
                  <div className="flex items-center gap-2 text-xs">
                    <span className="font-semibold text-slate-900 whitespace-nowrap">
                      {option.name}
                    </span>
                    <span aria-hidden="true" className="text-slate-300">
                      ·
                    </span>
                    <span
                      className={`text-[11px] font-medium whitespace-nowrap ${
                        option.isPro ? 'text-slate-700' : 'text-slate-500'
                      }`}
                    >
                      {option.isPro ? 'Pro' : 'Free'}
                    </span>
                  </div>
                  <p className="mt-0.5 text-[11px] text-slate-500 leading-snug">
                    {option.description}
                  </p>
                </div>
              </button>
            );
          })}
        </div>
      </section>
    </>
  );

  const proNotice = showProLock ? (
    <div className="bg-amber-50/90 border-b border-amber-200/90 px-4 sm:px-6 py-2 flex items-center gap-2 text-xs text-amber-950">
      <Lock className="w-3.5 h-3.5 text-amber-700 shrink-0" aria-hidden="true" />
      <p className="leading-snug min-w-0">
        <span className="font-semibold">Pro Theme</span>
        <span aria-hidden="true" className="mx-1.5 text-amber-400">
          ·
        </span>
        <span>Free to preview, Pro required to download.</span>
      </p>
    </div>
  ) : undefined;

  const printGuide = (
    <section
      aria-labelledby="print-guide-heading"
      className="bg-white border border-slate-200 rounded-2xl p-4 sm:p-5 text-xs text-slate-600"
    >
      <div className="flex flex-wrap items-center justify-between gap-2 pb-3 mb-3 border-b border-slate-100">
        <h2 id="print-guide-heading" className="text-sm font-semibold text-slate-900">
          Print &amp; Classroom Guide
        </h2>
        <span className="text-[11px] text-slate-500 font-tabular">
          Recommended · 20–24 lb (75–90 gsm) copy paper
        </span>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 leading-relaxed">
        <div>
          <strong className="text-slate-900 font-semibold block mb-0.5">
            1. Print Student Pages First
          </strong>
          Student worksheets always appear first (pages 1–{worksheetCount}), followed by matching
          Answer Keys—making it easy to print student copies separately.
        </div>
        <div>
          <strong className="text-slate-900 font-semibold block mb-0.5">
            2. Print at 100% / Actual Size
          </strong>
          Choose &ldquo;Actual Size&rdquo; in your PDF viewer to preserve 36 pt safe margins and
          generous pencil work space between columns.
        </div>
        <div>
          <strong className="text-slate-900 font-semibold block mb-0.5">
            3. Crisp Vector Numerals
          </strong>
          Every digit, long-division bracket, and rule exports as pure vector math typography for
          razor-sharp classroom photocopies.
        </div>
      </div>
    </section>
  );

  return (
    <WorkspaceLayout
      toolTitle="Math Worksheet Generator"
      toolSubtitle="Custom vertical & horizontal arithmetic sheets with answer keys"
      paper={paper}
      pageCount={pageCount}
      controls={controls}
      headerActions={headerActions}
      primaryAction={primaryAction}
      proNotice={proNotice}
      printGuide={printGuide}
      toast={toast}
      onDismissToast={dismissToast}
      renderPreview={(sheetWidthClass) => (
        <MathWorksheetCanvas
          title={title}
          subtitle={subtitle}
          showNameField={showNameField}
          showDateField={showDateField}
          showScoreField={showScoreField}
          layoutStyle={layoutStyle}
          horizontalBlankStyle={horizontalBlankStyle}
          columns={columns}
          showProblemNumbers={showProblemNumbers}
          sheets={generatedPacket.sheets}
          paper={paper}
          themeId={themeId}
          hostTier={effectiveTier}
          sheetWidthClass={sheetWidthClass}
          onRegisterSvg={handleRegisterSvg}
        />
      )}
    />
  );
}
