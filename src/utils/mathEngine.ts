import type {
  ColumnCount,
  DivisionMode,
  GeneratedSheet,
  GradePresetId,
  LayoutStyle,
  MathOperation,
  MathProblem,
  MathWorksheetFormState,
  OperationSelection,
  ProblemsPerPage,
  RegroupingMode,
  WorksheetGenerationResult,
} from '../types/math';

export interface GradePresetDefinition {
  id: Exclude<GradePresetId, 'custom'>;
  shortLabel: string;
  label: string;
  summary: string;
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
  problemsPerPage: ProblemsPerPage;
  columns: ColumnCount;
}

export const GRADE_PRESETS: GradePresetDefinition[] = [
  {
    id: 'grade-1',
    shortLabel: 'Grade 1',
    label: 'Grade 1 · Within 20',
    summary: 'Addition & subtraction up to 20, horizontal equations, no regrouping',
    operations: { add: true, sub: true, mul: false, div: false },
    op1Min: 1,
    op1Max: 19,
    op2Min: 1,
    op2Max: 9,
    carryMode: 'none',
    borrowMode: 'none',
    allowNegatives: false,
    divisionMode: 'exact',
    layoutStyle: 'horizontal',
    problemsPerPage: 20,
    columns: 2,
  },
  {
    id: 'grade-2',
    shortLabel: 'Grade 2',
    label: 'Grade 2 · Two-Digit',
    summary: 'Two-digit vertical addition & subtraction with regrouping',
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
    problemsPerPage: 20,
    columns: 4,
  },
  {
    id: 'grade-3',
    shortLabel: 'Grade 3',
    label: 'Grade 3 · Mul & Div Facts',
    summary: 'Times tables & exact division facts from 2 to 12',
    operations: { add: false, sub: false, mul: true, div: true },
    op1Min: 2,
    op1Max: 12,
    op2Min: 2,
    op2Max: 12,
    carryMode: 'any',
    borrowMode: 'any',
    allowNegatives: false,
    divisionMode: 'exact',
    layoutStyle: 'horizontal',
    problemsPerPage: 24,
    columns: 3,
  },
  {
    id: 'grade-4-5',
    shortLabel: 'Grade 4–5',
    label: 'Grade 4–5 · Multi-Digit Mix',
    summary: 'All 4 operations, multi-digit vertical practice with remainders',
    operations: { add: true, sub: true, mul: true, div: true },
    op1Min: 25,
    op1Max: 450,
    op2Min: 3,
    op2Max: 45,
    carryMode: 'any',
    borrowMode: 'any',
    allowNegatives: false,
    divisionMode: 'remainder',
    layoutStyle: 'vertical',
    problemsPerPage: 16,
    columns: 4,
  },
];

const OPERATION_SYMBOLS: Record<MathOperation, '+' | '−' | '×' | '÷'> = {
  add: '+',
  sub: '−',
  mul: '×',
  div: '÷',
};

/**
 * Mulberry32 deterministic PRNG for stable, reproducible problem sets across reloads.
 */
function createSeededRng(seed: number): () => number {
  let state = seed >>> 0;
  return () => {
    state = (state + 0x6d2b79f5) >>> 0;
    let t = Math.imul(state ^ (state >>> 15), 1 | state);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

function randInt(rng: () => number, min: number, max: number): number {
  if (max <= min) return min;
  return Math.floor(rng() * (max - min + 1)) + min;
}

/**
 * Returns true if standard column addition of non-negative integers a + b
 * triggers at least one base-10 carry.
 */
export function hasAdditionCarry(a: number, b: number): boolean {
  let x = Math.abs(Math.trunc(a));
  let y = Math.abs(Math.trunc(b));
  let carry = 0;
  while (x > 0 || y > 0) {
    const sum = (x % 10) + (y % 10) + carry;
    if (sum >= 10) return true;
    carry = 0;
    x = Math.floor(x / 10);
    y = Math.floor(y / 10);
  }
  return false;
}

/**
 * Returns true if standard column subtraction a - b (with a >= b >= 0)
 * requires at least one base-10 borrow.
 */
export function hasSubtractionBorrow(a: number, b: number): boolean {
  let x = Math.abs(Math.trunc(a));
  let y = Math.abs(Math.trunc(b));
  if (x < y) return false;
  let borrow = 0;
  while (x > 0 || y > 0) {
    const digitX = (x % 10) - borrow;
    const digitY = y % 10;
    if (digitX < digitY) return true;
    borrow = 0;
    x = Math.floor(x / 10);
    y = Math.floor(y / 10);
  }
  return false;
}

export function getActiveOperations(ops: OperationSelection): MathOperation[] {
  const active: MathOperation[] = [];
  if (ops.add) active.push('add');
  if (ops.sub) active.push('sub');
  if (ops.mul) active.push('mul');
  if (ops.div) active.push('div');
  return active.length > 0 ? active : ['add'];
}

export function createRandomSeed(): number {
  if (typeof crypto !== 'undefined' && typeof crypto.getRandomValues === 'function') {
    const buf = new Uint32Array(1);
    crypto.getRandomValues(buf);
    return (buf[0] % 89999999) + 10000000;
  }
  return Math.floor(Math.random() * 89999999) + 10000000;
}

function generateSingleProblem(
  rng: () => number,
  operation: MathOperation,
  config: MathWorksheetFormState,
  seenKeys: Set<string>
): { problem: Omit<MathProblem, 'id' | 'number'>; relaxed: boolean } {
  const min1 = Math.min(config.op1Min, config.op1Max);
  const max1 = Math.max(config.op1Min, config.op1Max);
  const min2 = Math.min(config.op2Min, config.op2Max);
  const max2 = Math.max(config.op2Min, config.op2Max);

  const MAX_ATTEMPTS = 72;
  let fallbackCandidate: Omit<MathProblem, 'id' | 'number'> | null = null;

  for (let attempt = 0; attempt < MAX_ATTEMPTS; attempt++) {
    let a = randInt(rng, min1, max1);
    let b = randInt(rng, min2, max2);
    let answer = 0;
    let remainder = 0;
    let matchesRules = true;

    if (operation === 'add') {
      const hasCarry = hasAdditionCarry(a, b);
      if (config.carryMode === 'none' && hasCarry) matchesRules = false;
      if (config.carryMode === 'required' && !hasCarry) matchesRules = false;
      answer = a + b;
    } else if (operation === 'sub') {
      if (!config.allowNegatives && a < b) {
        // Swap if both ranges overlap, otherwise clamp cleanly
        if (b >= min1 && b <= max1 && a >= min2 && a <= max2) {
          const temp = a;
          a = b;
          b = temp;
        } else if (max1 >= min2) {
          a = randInt(rng, Math.max(min1, min2), max1);
          b = randInt(rng, min2, Math.min(max2, a));
        } else {
          // Operand 1 range is strictly below Operand 2 range; swap operands to keep non-negative
          const temp = a;
          a = b;
          b = temp;
        }
      }

      if (a >= b) {
        const hasBorrow = hasSubtractionBorrow(a, b);
        if (config.borrowMode === 'none' && hasBorrow) matchesRules = false;
        if (config.borrowMode === 'required' && !hasBorrow) matchesRules = false;
      } else if (!config.allowNegatives) {
        matchesRules = false;
      }
      answer = a - b;
    } else if (operation === 'mul') {
      answer = a * b;
    } else {
      // Division: guarantee non-zero divisor
      const safeDivMin = Math.max(1, min2);
      const safeDivMax = Math.max(safeDivMin, max2);
      const divisor = randInt(rng, safeDivMin, safeDivMax);

      if (config.divisionMode === 'exact') {
        // Pedagogical exact division:
        // If max1 is small (like multiplication facts 2..12), treat op1 as quotient range so 72 ÷ 8 = 9 works cleanly.
        // If max1 >= safeDivMax * 2, pick dividend cleanly as a multiple of divisor within [min1, max1] whenever possible.
        const minQuotientInRange = Math.ceil(Math.max(1, min1) / divisor);
        const maxQuotientInRange = Math.floor(max1 / divisor);

        if (max1 <= 15 && max2 <= 15) {
          const q = randInt(rng, Math.max(1, min1), Math.max(1, max1));
          a = divisor * q;
          b = divisor;
          answer = q;
          remainder = 0;
        } else if (maxQuotientInRange >= Math.max(1, minQuotientInRange)) {
          const q = randInt(rng, Math.max(1, minQuotientInRange), maxQuotientInRange);
          a = divisor * q;
          b = divisor;
          answer = q;
          remainder = 0;
        } else {
          const q = randInt(rng, 1, Math.max(2, Math.min(12, max1 || 12)));
          a = divisor * q;
          b = divisor;
          answer = q;
          remainder = 0;
        }
      } else {
        // Allow remainders: ensure dividend >= divisor so quotient >= 1
        const minDividend = Math.max(min1, divisor);
        const maxDividend = Math.max(max1, divisor * 2);
        const dividend = randInt(rng, minDividend, maxDividend);
        a = dividend;
        b = divisor;
        answer = Math.floor(a / b);
        remainder = a % b;
      }
    }

    const candidate: Omit<MathProblem, 'id' | 'number'> = {
      operation,
      symbol: OPERATION_SYMBOLS[operation],
      a,
      b,
      answer,
      remainder,
    };

    const dedupeKey = `${operation}:${a}:${b}`;
    if (matchesRules) {
      if (!seenKeys.has(dedupeKey) || attempt > 42) {
        seenKeys.add(dedupeKey);
        return { problem: candidate, relaxed: false };
      }
      if (!fallbackCandidate) {
        fallbackCandidate = candidate;
      }
    } else if (!fallbackCandidate && attempt > 40) {
      fallbackCandidate = candidate;
    }
  }

  // Fallback if rule combination was mathematically impossible for the selected bounds
  if (fallbackCandidate) {
    return { problem: fallbackCandidate, relaxed: true };
  }

  const safeA = Math.max(min1, max1);
  const safeB = operation === 'div' ? Math.max(1, min2) : min2;
  const fallback: Omit<MathProblem, 'id' | 'number'> = {
    operation,
    symbol: OPERATION_SYMBOLS[operation],
    a: operation === 'sub' && !config.allowNegatives ? Math.max(safeA, safeB) : safeA,
    b: operation === 'sub' && !config.allowNegatives ? Math.min(safeA, safeB) : safeB,
    answer:
      operation === 'add'
        ? safeA + safeB
        : operation === 'sub'
          ? (config.allowNegatives ? safeA - safeB : Math.abs(safeA - safeB))
          : operation === 'mul'
            ? safeA * safeB
            : Math.floor(safeA / safeB),
    remainder: operation === 'div' ? safeA % safeB : 0,
  };

  return { problem: fallback, relaxed: true };
}

export function generateWorksheetPacket(
  config: MathWorksheetFormState
): WorksheetGenerationResult {
  const activeOperations = getActiveOperations(config.operations);
  const totalSets = Math.min(5, Math.max(1, Math.round(config.worksheetCount)));
  const totalPages = totalSets * (config.includeAnswerKey ? 2 : 1);
  const rng = createSeededRng(config.seed || 20260401);

  const worksheetSets: MathProblem[][] = [];
  let relaxedCount = 0;

  for (let setIdx = 0; setIdx < totalSets; setIdx++) {
    const seenKeys = new Set<string>();
    const problems: MathProblem[] = [];

    // Distribute operations evenly across the page, then shuffle order for natural mixed drills
    const opQueue: MathOperation[] = [];
    for (let i = 0; i < config.problemsPerPage; i++) {
      opQueue.push(activeOperations[i % activeOperations.length]);
    }
    for (let i = opQueue.length - 1; i > 0; i--) {
      const j = Math.floor(rng() * (i + 1));
      const tmp = opQueue[i];
      opQueue[i] = opQueue[j];
      opQueue[j] = tmp;
    }

    for (let i = 0; i < config.problemsPerPage; i++) {
      const { problem, relaxed } = generateSingleProblem(
        rng,
        opQueue[i],
        config,
        seenKeys
      );
      if (relaxed) relaxedCount += 1;
      problems.push({
        ...problem,
        id: `s${setIdx + 1}-p${i + 1}`,
        number: i + 1,
      });
    }

    worksheetSets.push(problems);
  }

  const sheets: GeneratedSheet[] = [];

  // Worksheet pages first (ideal for printing pages 1..N for students)
  worksheetSets.forEach((problems, idx) => {
    sheets.push({
      pageNumber: idx + 1,
      totalPages,
      kind: 'worksheet',
      setNumber: idx + 1,
      totalSets,
      problems,
    });
  });

  // Matching Answer Key pages immediately after (for teachers/parents)
  if (config.includeAnswerKey) {
    worksheetSets.forEach((problems, idx) => {
      sheets.push({
        pageNumber: totalSets + idx + 1,
        totalPages,
        kind: 'answer-key',
        setNumber: idx + 1,
        totalSets,
        problems,
      });
    });
  }

  return {
    sheets,
    relaxedCount,
    activeOperations,
  };
}

export function formatAnswerString(problem: MathProblem): string {
  if (problem.operation === 'div' && problem.remainder > 0) {
    return `${problem.answer} R${problem.remainder}`;
  }
  return String(problem.answer);
}
