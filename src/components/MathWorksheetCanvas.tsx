import type { HostTier, PaperConfig, ThemeId, ThemeOption } from '../types/print';
import type {
  ColumnCount,
  GeneratedSheet,
  HorizontalBlankStyle,
  LayoutStyle,
  MathProblem,
} from '../types/math';
import { formatAnswerString } from '../utils/mathEngine';

export const THEME_OPTIONS: ThemeOption[] = [
  {
    id: 'ink-saver',
    name: 'Ink Saver',
    description: 'Crisp black & white minimalist layout for low-ink printing',
    isPro: false,
    swatchClasses: ['bg-[#FFFFFF]', 'bg-[#111111]', 'bg-[#666666]'],
  },
  {
    id: 'classroom-chalkboard',
    name: 'Classroom Chalkboard',
    description: 'Rounded pine chalkboard header on clean borderless paper',
    isPro: true,
    swatchClasses: ['bg-[#FFFFFF]', 'bg-[#1E4D3B]', 'bg-[#5B8A75]'],
  },
  {
    id: 'warm-studio',
    name: 'Warm Studio',
    description: 'Soft ivory paper with terracotta accents & espresso ink',
    isPro: true,
    swatchClasses: ['bg-[#FAF6F0]', 'bg-[#B85D43]', 'bg-[#2E241F]'],
  },
  {
    id: 'classic-academic',
    name: 'Classic Academic',
    description: 'Oxford navy double border, gold rules & classic serif titles',
    isPro: true,
    swatchClasses: ['bg-[#FFFFFF]', 'bg-[#1B365D]', 'bg-[#9E7B3B]'],
  },
];

interface WorksheetThemePalette {
  pageFill: string;
  outerBorderStroke: string | null;
  outerBorderWidth: number;
  innerBorderStroke: string | null;
  headerBandFill: string | null;
  headerBandAccent: string | null;
  headerTitleFill: string;
  headerSubtitleFill: string;
  headerMetaFill: string;
  headerRuleStroke: string;
  headerRuleWidth: number;
  studentLabelFill: string;
  studentLineStroke: string;
  problemBadgeFill: string;
  problemBadgeStroke: string;
  problemNumberFill: string;
  mathInkFill: string;
  operatorFill: string;
  ruleStroke: string;
  blankStroke: string;
  answerFill: string;
  answerKeyLabelFill: string;
  footerRuleStroke: string;
  footerTextFill: string;
  titleFont: string;
  bodyFont: string;
  mathFont: string;
}

const THEME_PALETTES: Record<ThemeId, WorksheetThemePalette> = {
  'ink-saver': {
    pageFill: '#FFFFFF',
    outerBorderStroke: null,
    outerBorderWidth: 0,
    innerBorderStroke: null,
    headerBandFill: null,
    headerBandAccent: null,
    headerTitleFill: '#111111',
    headerSubtitleFill: '#4A4A4A',
    headerMetaFill: '#555555',
    headerRuleStroke: '#111111',
    headerRuleWidth: 1.1,
    studentLabelFill: '#333333',
    studentLineStroke: '#777777',
    problemBadgeFill: '#EFEFEF',
    problemBadgeStroke: '#D0D0D0',
    problemNumberFill: '#333333',
    mathInkFill: '#111111',
    operatorFill: '#222222',
    ruleStroke: '#111111',
    blankStroke: '#555555',
    answerFill: '#111111',
    answerKeyLabelFill: '#111111',
    footerRuleStroke: '#D4D4D4',
    footerTextFill: '#666666',
    titleFont: '"Helvetica", Arial, sans-serif',
    bodyFont: '"Helvetica", Arial, sans-serif',
    mathFont: '"Courier", monospace',
  },
  'classroom-chalkboard': {
    pageFill: '#FFFFFF',
    outerBorderStroke: null,
    outerBorderWidth: 0,
    innerBorderStroke: null,
    headerBandFill: '#1E4D3B',
    headerBandAccent: null,
    headerTitleFill: '#FFFFFF',
    headerSubtitleFill: '#D4E6DE',
    headerMetaFill: '#E6F2EC',
    headerRuleStroke: '#5B8A75',
    headerRuleWidth: 1.5,
    studentLabelFill: '#2A4A3E',
    studentLineStroke: '#8FB0A2',
    problemBadgeFill: '#E5F0EB',
    problemBadgeStroke: 'none',
    problemNumberFill: '#1E4D3B',
    mathInkFill: '#142921',
    operatorFill: '#2C5C49',
    ruleStroke: '#1E4D3B',
    blankStroke: '#739989',
    answerFill: '#1E6B4F',
    answerKeyLabelFill: '#F4DF9B',
    footerRuleStroke: '#D3E2DB',
    footerTextFill: '#557568',
    titleFont: '"Helvetica", Arial, sans-serif',
    bodyFont: '"Helvetica", Arial, sans-serif',
    mathFont: '"Courier", monospace',
  },
  'warm-studio': {
    pageFill: '#FAF6F0',
    outerBorderStroke: null,
    outerBorderWidth: 0,
    innerBorderStroke: null,
    headerBandFill: null,
    headerBandAccent: null,
    headerTitleFill: '#2E241F',
    headerSubtitleFill: '#6C594E',
    headerMetaFill: '#7D6659',
    headerRuleStroke: '#B85D43',
    headerRuleWidth: 2.2,
    studentLabelFill: '#4E3E35',
    studentLineStroke: '#BBA795',
    problemBadgeFill: '#EFE1D6',
    problemBadgeStroke: 'none',
    problemNumberFill: '#A3482E',
    mathInkFill: '#2B211C',
    operatorFill: '#8F4733',
    ruleStroke: '#3F3029',
    blankStroke: '#9E8876',
    answerFill: '#B24C30',
    answerKeyLabelFill: '#B24C30',
    footerRuleStroke: '#E2D6C8',
    footerTextFill: '#7A675B',
    titleFont: '"Helvetica", Arial, sans-serif',
    bodyFont: '"Helvetica", Arial, sans-serif',
    mathFont: '"Courier", monospace',
  },
  'classic-academic': {
    pageFill: '#FFFFFF',
    outerBorderStroke: '#1B365D',
    outerBorderWidth: 1.15,
    innerBorderStroke: '#1B365D',
    headerBandFill: null,
    headerBandAccent: '#9E7B3B',
    headerTitleFill: '#1B365D',
    headerSubtitleFill: '#4D5F7A',
    headerMetaFill: '#5F708A',
    headerRuleStroke: '#9E7B3B',
    headerRuleWidth: 1,
    studentLabelFill: '#2C4366',
    studentLineStroke: '#94A3B8',
    problemBadgeFill: '#EAEFF6',
    problemBadgeStroke: '#CFD9E6',
    problemNumberFill: '#1B365D',
    mathInkFill: '#142642',
    operatorFill: '#2E4970',
    ruleStroke: '#1B365D',
    blankStroke: '#7B8FA8',
    answerFill: '#1B4D89',
    answerKeyLabelFill: '#8C6B2F',
    footerRuleStroke: '#D5DEE8',
    footerTextFill: '#5E708A',
    titleFont: '"Times", Georgia, serif',
    bodyFont: '"Times", Georgia, serif',
    mathFont: '"Courier", monospace',
  },
};

function clampText(text: string, maxChars: number): string {
  const cleaned = text.trim();
  if (cleaned.length <= maxChars) {
    return cleaned;
  }
  return `${cleaned.slice(0, maxChars - 1).trimEnd()}…`;
}

export interface MathWorksheetCanvasProps {
  title: string;
  subtitle: string;
  showNameField: boolean;
  showDateField: boolean;
  showScoreField: boolean;
  layoutStyle: LayoutStyle;
  horizontalBlankStyle: HorizontalBlankStyle;
  columns: ColumnCount;
  showProblemNumbers: boolean;
  sheets: GeneratedSheet[];
  paper: PaperConfig;
  themeId: ThemeId;
  hostTier?: HostTier;
  sheetWidthClass?: string;
  onRegisterSvg: (pageIndex: number, el: SVGSVGElement | null) => void;
}

export function MathWorksheetCanvas({
  title,
  subtitle,
  showNameField,
  showDateField,
  showScoreField,
  layoutStyle,
  horizontalBlankStyle,
  columns,
  showProblemNumbers,
  sheets,
  paper,
  themeId,
  hostTier = 'free',
  sheetWidthClass = 'sheet-fit-letter',
  onRegisterSvg,
}: MathWorksheetCanvasProps) {
  const palette = THEME_PALETTES[themeId];
  const activeTheme =
    THEME_OPTIONS.find((option) => option.id === themeId) ?? THEME_OPTIONS[0];
  const showFreeWatermark = hostTier !== 'pro' && !activeTheme.isPro;

  const { widthPt, heightPt, marginPt } = paper;
  const innerX = marginPt;
  const innerY = marginPt;
  const innerW = widthPt - marginPt * 2;
  const innerH = heightPt - marginPt * 2;
  const centerX = widthPt / 2;

  // Content horizontal inset (extra breathing room inside bordered themes)
  const contentInset = themeId === 'classic-academic' ? 18 : 4;
  const contentX = innerX + contentInset;
  const contentW = innerW - contentInset * 2;
  const contentRightX = contentX + contentW;
  const headerTextX = themeId === 'classroom-chalkboard' ? innerX + 16 : contentX;
  const headerTextRightX =
    themeId === 'classroom-chalkboard' ? innerX + innerW - 16 : contentRightX;

  const displayTitle = clampText(title || 'Daily Math Practice', 46);
  const displaySubtitle = clampText(subtitle, 74);
  const aspectClass =
    paper.id === 'a4' ? 'aspect-[595.28/841.89]' : 'aspect-[612/792]';

  // Compute max digit/character widths across all sheets so typography stays consistent
  let maxOperandChars = 2;
  let maxAnswerChars = 2;
  let maxDivisorChars = 1;
  let maxDividendChars = 2;

  for (const sheet of sheets) {
    for (const p of sheet.problems) {
      maxOperandChars = Math.max(maxOperandChars, String(p.a).length, String(p.b).length);
      maxAnswerChars = Math.max(maxAnswerChars, formatAnswerString(p).length);
      if (p.operation === 'div') {
        maxDivisorChars = Math.max(maxDivisorChars, String(p.b).length);
        maxDividendChars = Math.max(maxDividendChars, String(p.a).length);
      }
    }
  }

  return (
    <>
      {sheets.map((sheet, sheetIndex) => {
        const isAnswerKey = sheet.kind === 'answer-key';
        const showStudentRow =
          !isAnswerKey && (showNameField || showDateField || showScoreField);

        // Header geometry per theme
        const headerTopY =
          themeId === 'classic-academic' ? innerY + 14 : innerY;

        const hasSubtitle = displaySubtitle.length > 0;
        const headerHeight =
          themeId === 'classroom-chalkboard'
            ? hasSubtitle
              ? 56
              : 44
            : hasSubtitle
              ? 46
              : 34;

        const headerBottomY = headerTopY + headerHeight;

        const metaBarY = headerBottomY + (showStudentRow ? 22 : 18);
        const gridTopY =
          showStudentRow || isAnswerKey ? metaBarY + 20 : headerBottomY + 18;
        const footerY =
          innerY + innerH - (themeId === 'classic-academic' ? 14 : 8);
        const footerRuleY = footerY - 14;
        const gridBottomY = footerRuleY - 12;
        const gridHeight = Math.max(200, gridBottomY - gridTopY);

        const rows = Math.max(1, Math.ceil(sheet.problems.length / columns));
        const cellW = contentW / columns;
        const cellH = gridHeight / rows;

        // Calculate safe uniform font sizes for this page
        const stackMaxChars = Math.max(maxOperandChars, maxAnswerChars) + 2.2;
        const divMaxChars =
          maxDivisorChars + Math.max(maxDividendChars, maxAnswerChars) + 2.6;
        const verticalMaxChars = Math.max(stackMaxChars, divMaxChars);

        const verticalFontByWidth = (cellW * 0.72) / (verticalMaxChars * 0.6);
        const verticalFontByHeight = (cellH * 0.72) / 4.25;
        const verticalFontSize = Math.max(
          9.5,
          Math.min(17, verticalFontByWidth, verticalFontByHeight)
        );

        const horizontalEqChars =
          maxOperandChars * 2 + 6 + Math.max(3, maxAnswerChars) + (showProblemNumbers ? 3.5 : 0);
        const horizontalFontByWidth = (cellW * 0.9) / (horizontalEqChars * 0.6);
        const horizontalFontByHeight = cellH * 0.38;
        const horizontalFontSize = Math.max(
          9,
          Math.min(15.5, horizontalFontByWidth, horizontalFontByHeight)
        );

        const setDescriptor =
          sheet.totalSets > 1
            ? `Set ${sheet.setNumber} of ${sheet.totalSets}`
            : `${sheet.problems.length} Problems`;

        const rightHeaderBadge = isAnswerKey
          ? sheet.totalSets > 1
            ? `ANSWER KEY · SET ${sheet.setNumber}`
            : 'ANSWER KEY'
          : sheet.totalSets > 1
            ? `SET ${sheet.setNumber} OF ${sheet.totalSets}`
            : '';

        // Student info fields proportional layout
        const activeStudentFields: Array<'name' | 'date' | 'score'> = [];
        if (showNameField) activeStudentFields.push('name');
        if (showDateField) activeStudentFields.push('date');
        if (showScoreField) activeStudentFields.push('score');

        const fieldWeights: Record<'name' | 'date' | 'score', number> = {
          name: 2.3,
          date: 1.25,
          score: 1.15,
        };
        const totalWeight = activeStudentFields.reduce(
          (acc, f) => acc + fieldWeights[f],
          0
        );
        const studentGap = 18;
        const usableStudentW =
          contentW - studentGap * Math.max(0, activeStudentFields.length - 1);

        let cursorStudentX = contentX;
        const studentFieldBoxes = activeStudentFields.map((field) => {
          const w = (usableStudentW * fieldWeights[field]) / totalWeight;
          const box = { field, x: cursorStudentX, width: w };
          cursorStudentX += w + studentGap;
          return box;
        });

        return (
          <div
            key={`${paper.id}-${sheet.kind}-${sheet.setNumber}-${sheetIndex}`}
            className={`print-sheet-frame mx-auto shrink-0 overflow-hidden ${aspectClass} ${sheetWidthClass} bg-white shadow-[0_12px_32px_rgba(15,23,42,0.12),0_2px_6px_rgba(15,23,42,0.06)] ring-1 ring-slate-900/8`}
          >
            <svg
              ref={(el) => onRegisterSvg(sheetIndex, el)}
              xmlns="http://www.w3.org/2000/svg"
              width={widthPt}
              height={heightPt}
              viewBox={`0 0 ${widthPt} ${heightPt}`}
              preserveAspectRatio="xMidYMid meet"
              className="w-full h-auto block"
              role="img"
              aria-label={`${displayTitle} - ${isAnswerKey ? 'Answer Key' : 'Worksheet'} - Page ${sheet.pageNumber} of ${sheet.totalPages}`}
            >
              {/* Flat sheet background */}
              <rect x={0} y={0} width={widthPt} height={heightPt} fill={palette.pageFill} />

              {/* Theme-specific subtle page border (only when part of theme design) */}
              {palette.outerBorderStroke ? (
                <rect
                  x={innerX}
                  y={innerY}
                  width={innerW}
                  height={innerH}
                  fill="none"
                  stroke={palette.outerBorderStroke}
                  strokeWidth={palette.outerBorderWidth}
                />
              ) : null}

              {palette.innerBorderStroke ? (
                <rect
                  x={innerX + 3.5}
                  y={innerY + 3.5}
                  width={innerW - 7}
                  height={innerH - 7}
                  fill="none"
                  stroke={palette.innerBorderStroke}
                  strokeWidth={0.45}
                />
              ) : null}

              {/* Classroom Chalkboard rounded pine header band */}
              {themeId === 'classroom-chalkboard' && palette.headerBandFill ? (
                <rect
                  x={innerX}
                  y={innerY}
                  width={innerW}
                  height={headerHeight}
                  rx={6}
                  ry={6}
                  fill={palette.headerBandFill}
                />
              ) : null}

              {/* Page Header Content */}
              <g>
                <text
                  x={headerTextX}
                  y={
                    themeId === 'classroom-chalkboard'
                      ? headerTopY + (hasSubtitle ? 26 : 27)
                      : headerTopY + 21
                  }
                  fill={palette.headerTitleFill}
                  fontFamily={palette.titleFont}
                  fontSize={themeId === 'classic-academic' ? 20 : 18.5}
                  fontWeight={700}
                  dominantBaseline="alphabetic"
                >
                  {displayTitle}
                </text>

                {hasSubtitle ? (
                  <text
                    x={headerTextX}
                    y={
                      themeId === 'classroom-chalkboard'
                        ? headerTopY + 43
                        : headerTopY + 36
                    }
                    fill={palette.headerSubtitleFill}
                    fontFamily={palette.bodyFont}
                    fontSize={9.5}
                    fontWeight={400}
                    dominantBaseline="alphabetic"
                  >
                    {displaySubtitle}
                  </text>
                ) : null}

                {rightHeaderBadge ? (
                  <text
                    x={headerTextRightX}
                    y={
                      themeId === 'classroom-chalkboard'
                        ? headerTopY + 25
                        : headerTopY + 20
                    }
                    fill={
                      isAnswerKey ? palette.answerKeyLabelFill : palette.headerMetaFill
                    }
                    fontFamily={palette.bodyFont}
                    fontSize={9.5}
                    fontWeight={700}
                    letterSpacing={0.6}
                    textAnchor="end"
                    dominantBaseline="alphabetic"
                  >
                    {rightHeaderBadge}
                  </text>
                ) : null}

                {/* Header Divider Rule for non-band themes */}
                {themeId !== 'classroom-chalkboard' ? (
                  <line
                    x1={contentX}
                    y1={headerBottomY}
                    x2={contentRightX}
                    y2={headerBottomY}
                    stroke={palette.headerRuleStroke}
                    strokeWidth={palette.headerRuleWidth}
                  />
                ) : null}
              </g>

              {/* Student Information Strip (Worksheet Pages) OR Summary Metadata (Answer Key) */}
              {showStudentRow ? (
                <g>
                  {studentFieldBoxes.map(({ field, x, width }) => {
                    const labelText =
                      field === 'name'
                        ? 'Name:'
                        : field === 'date'
                          ? 'Date:'
                          : 'Score:';
                    const labelWidth =
                      field === 'name' ? 34 : field === 'date' ? 28 : 34;
                    const suffixText =
                      field === 'score' ? `/ ${sheet.problems.length}` : '';
                    const suffixWidth =
                      field === 'score' ? (sheet.problems.length >= 10 ? 22 : 16) : 0;

                    const lineX1 = x + labelWidth;
                    const lineX2 = Math.max(lineX1 + 24, x + width - suffixWidth);

                    return (
                      <g key={field}>
                        <text
                          x={x}
                          y={metaBarY}
                          fill={palette.studentLabelFill}
                          fontFamily={palette.bodyFont}
                          fontSize={9.5}
                          fontWeight={600}
                          dominantBaseline="alphabetic"
                        >
                          {labelText}
                        </text>
                        <line
                          x1={lineX1}
                          y1={metaBarY + 1.5}
                          x2={lineX2}
                          y2={metaBarY + 1.5}
                          stroke={palette.studentLineStroke}
                          strokeWidth={0.75}
                        />
                        {suffixText ? (
                          <text
                            x={x + width}
                            y={metaBarY}
                            fill={palette.studentLabelFill}
                            fontFamily={palette.bodyFont}
                            fontSize={9.5}
                            fontWeight={600}
                            textAnchor="end"
                            dominantBaseline="alphabetic"
                          >
                            {suffixText}
                          </text>
                        ) : null}
                      </g>
                    );
                  })}
                </g>
              ) : isAnswerKey ? (
                <g>
                  <text
                    x={contentX}
                    y={metaBarY}
                    fill={palette.answerFill}
                    fontFamily={palette.bodyFont}
                    fontSize={9.5}
                    fontWeight={700}
                    dominantBaseline="alphabetic"
                  >
                    {`Teacher Answer Key · ${setDescriptor} · ${layoutStyle === 'vertical' ? 'Vertical' : 'Horizontal'} Format`}
                  </text>
                </g>
              ) : null}

              {/* Problem Grid */}
              <g>
                {sheet.problems.map((problem, problemIndex) => {
                  const row = Math.floor(problemIndex / columns);
                  const col = problemIndex % columns;
                  const cellX = contentX + col * cellW;
                  const cellY = gridTopY + row * cellH;

                  if (layoutStyle === 'vertical') {
                    return (
                      <VerticalProblemCell
                        key={problem.id}
                        problem={problem}
                        cellX={cellX}
                        cellY={cellY}
                        cellW={cellW}
                        cellH={cellH}
                        fontSize={verticalFontSize}
                        showProblemNumbers={showProblemNumbers}
                        isAnswerKey={isAnswerKey}
                        palette={palette}
                      />
                    );
                  }

                  return (
                    <HorizontalProblemCell
                      key={problem.id}
                      problem={problem}
                      cellX={cellX}
                      cellY={cellY}
                      cellW={cellW}
                      cellH={cellH}
                      fontSize={horizontalFontSize}
                      maxOperandChars={maxOperandChars}
                      maxAnswerChars={maxAnswerChars}
                      showProblemNumbers={showProblemNumbers}
                      blankStyle={horizontalBlankStyle}
                      isAnswerKey={isAnswerKey}
                      palette={palette}
                    />
                  );
                })}
              </g>

              {/* Footer Divider & Metadata */}
              <line
                x1={contentX}
                y1={footerRuleY}
                x2={contentRightX}
                y2={footerRuleY}
                stroke={palette.footerRuleStroke}
                strokeWidth={0.6}
              />

              <text
                x={contentX}
                y={footerY}
                fill={palette.footerTextFill}
                fontFamily={palette.bodyFont}
                fontSize={8}
                dominantBaseline="alphabetic"
              >
                {isAnswerKey
                  ? `Answer Key · ${setDescriptor}`
                  : `Worksheet · ${setDescriptor}`}
              </text>

              {showFreeWatermark ? (
                <text
                  x={centerX}
                  y={footerY}
                  fill="#999999"
                  fontFamily={palette.bodyFont}
                  fontSize={8}
                  fontWeight={400}
                  letterSpacing={0.4}
                  textAnchor="middle"
                  dominantBaseline="alphabetic"
                >
                  PrintReadyTool.com
                </text>
              ) : null}

              <text
                x={contentRightX}
                y={footerY}
                fill={palette.footerTextFill}
                fontFamily={palette.bodyFont}
                fontSize={8}
                fontWeight={600}
                textAnchor="end"
                dominantBaseline="alphabetic"
              >
                {`Page ${sheet.pageNumber} of ${sheet.totalPages}`}
              </text>
            </svg>
          </div>
        );
      })}
    </>
  );
}

function ProblemNumberBadge({
  number,
  cx,
  cy,
  radius,
  palette,
}: {
  number: number;
  cx: number;
  cy: number;
  radius: number;
  palette: WorksheetThemePalette;
}) {
  const label = String(number);
  const labelFontSize = label.length >= 2 ? radius * 0.96 : radius * 1.1;

  return (
    <g>
      <circle
        cx={cx}
        cy={cy}
        r={radius}
        fill={palette.problemBadgeFill}
        stroke={palette.problemBadgeStroke}
        strokeWidth={palette.problemBadgeStroke === 'none' ? 0 : 0.6}
      />
      <text
        x={cx}
        y={cy + labelFontSize * 0.35}
        fill={palette.problemNumberFill}
        fontFamily='"Helvetica", Arial, sans-serif'
        fontSize={labelFontSize}
        fontWeight={700}
        textAnchor="middle"
        dominantBaseline="alphabetic"
      >
        {label}
      </text>
    </g>
  );
}

interface VerticalProblemCellProps {
  problem: MathProblem;
  cellX: number;
  cellY: number;
  cellW: number;
  cellH: number;
  fontSize: number;
  showProblemNumbers: boolean;
  isAnswerKey: boolean;
  palette: WorksheetThemePalette;
}

function VerticalProblemCell({
  problem,
  cellX,
  cellY,
  cellW,
  cellH,
  fontSize,
  showProblemNumbers,
  isAnswerKey,
  palette,
}: VerticalProblemCellProps) {
  const badgeRadius = Math.max(6, Math.min(7.4, fontSize * 0.48));
  const badgeReserveW = showProblemNumbers ? badgeRadius * 2 + 10 : 8;
  const charW = fontSize * 0.6;
  const answerText = formatAnswerString(problem);

  // Classic US Long Division Bracket for vertical division problems
  if (problem.operation === 'div') {
    const divisorStr = String(problem.b);
    const dividendStr = String(problem.a);

    const divisorW = divisorStr.length * charW;
    const dividendSpanChars = Math.max(dividendStr.length, answerText.length);
    const houseW = dividendSpanChars * charW + 10;
    const totalBlockW = divisorW + 7 + houseW;

    const blockStartX =
      cellX + Math.max(badgeReserveW, (cellW - totalBlockW) / 2);
    const bracketX = blockStartX + divisorW + 6;
    const houseRightX = bracketX + houseW;

    // Vertically balance the long-division house inside the cell
    const verticalCenterY = cellY + cellH * 0.44;
    const dividendBaselineY = verticalCenterY + fontSize * 0.55;
    const bracketTopY = dividendBaselineY - fontSize * 0.96;
    const bracketBottomY = dividendBaselineY + fontSize * 0.16;

    const bracketPath = `M ${bracketX - 1.5} ${bracketBottomY} Q ${bracketX + 2.5} ${(bracketTopY + bracketBottomY) / 2} ${bracketX + 1.2} ${bracketTopY} L ${houseRightX} ${bracketTopY}`;

    return (
      <g>
        {showProblemNumbers ? (
          <ProblemNumberBadge
            number={problem.number}
            cx={cellX + badgeRadius + 3}
            cy={bracketTopY + badgeRadius * 0.35}
            radius={badgeRadius}
            palette={palette}
          />
        ) : null}

        {/* Quotient & remainder rendered above the bracket roof on Answer Key pages */}
        {isAnswerKey ? (
          <text
            x={bracketX + 5.5}
            y={bracketTopY - 4}
            fill={palette.answerFill}
            fontFamily={palette.mathFont}
            fontSize={fontSize * 0.92}
            fontWeight={700}
            dominantBaseline="alphabetic"
          >
            {answerText}
          </text>
        ) : null}

        {/* Divisor (left of bracket) */}
        <text
          x={bracketX - 4.5}
          y={dividendBaselineY}
          fill={palette.mathInkFill}
          fontFamily={palette.mathFont}
          fontSize={fontSize}
          fontWeight={400}
          textAnchor="end"
          dominantBaseline="alphabetic"
        >
          {divisorStr}
        </text>

        {/* Pure vector long-division bracket */}
        <path
          d={bracketPath}
          fill="none"
          stroke={palette.ruleStroke}
          strokeWidth={1.15}
          strokeLinecap="round"
          strokeLinejoin="round"
        />

        {/* Dividend (inside bracket) */}
        <text
          x={bracketX + 5.5}
          y={dividendBaselineY}
          fill={palette.mathInkFill}
          fontFamily={palette.mathFont}
          fontSize={fontSize}
          fontWeight={400}
          dominantBaseline="alphabetic"
        >
          {dividendStr}
        </text>
      </g>
    );
  }

  // Standard right-aligned stacked column problem (+, −, ×)
  const aStr = String(problem.a);
  const bStr = String(problem.b);
  const maxCols = Math.max(aStr.length, bStr.length, answerText.length);
  const blockW = (maxCols + 1.8) * charW;

  const blockLeftX =
    cellX + Math.max(badgeReserveW, (cellW - blockW) / 2);
  const rightX = blockLeftX + blockW;
  const lineStep = fontSize * 1.24;

  // Position top row comfortably in the upper half so generous work space sits below the rule
  const topNumY = cellY + Math.max(fontSize + 8, cellH * 0.28);
  const botNumY = topNumY + lineStep;
  const ruleY = botNumY + fontSize * 0.32;
  const answerY = ruleY + fontSize * 1.12;

  return (
    <g>
      {showProblemNumbers ? (
        <ProblemNumberBadge
          number={problem.number}
          cx={cellX + badgeRadius + 3}
          cy={topNumY - fontSize * 0.34}
          radius={badgeRadius}
          palette={palette}
        />
      ) : null}

      {/* Top Operand */}
      <text
        x={rightX}
        y={topNumY}
        fill={palette.mathInkFill}
        fontFamily={palette.mathFont}
        fontSize={fontSize}
        fontWeight={400}
        textAnchor="end"
        dominantBaseline="alphabetic"
      >
        {aStr}
      </text>

      {/* Operator Symbol */}
      <text
        x={blockLeftX + charW * 0.15}
        y={botNumY}
        fill={palette.operatorFill}
        fontFamily={palette.mathFont}
        fontSize={fontSize}
        fontWeight={700}
        dominantBaseline="alphabetic"
      >
        {problem.symbol}
      </text>

      {/* Bottom Operand */}
      <text
        x={rightX}
        y={botNumY}
        fill={palette.mathInkFill}
        fontFamily={palette.mathFont}
        fontSize={fontSize}
        fontWeight={400}
        textAnchor="end"
        dominantBaseline="alphabetic"
      >
        {bStr}
      </text>

      {/* Answer Rule */}
      <line
        x1={blockLeftX - 2}
        y1={ruleY}
        x2={rightX + 2}
        y2={ruleY}
        stroke={palette.ruleStroke}
        strokeWidth={1.15}
      />

      {/* Solved Answer (Answer Key Only) */}
      {isAnswerKey ? (
        <text
          x={rightX}
          y={answerY}
          fill={palette.answerFill}
          fontFamily={palette.mathFont}
          fontSize={fontSize}
          fontWeight={700}
          textAnchor="end"
          dominantBaseline="alphabetic"
        >
          {answerText}
        </text>
      ) : null}
    </g>
  );
}

interface HorizontalProblemCellProps {
  problem: MathProblem;
  cellX: number;
  cellY: number;
  cellW: number;
  cellH: number;
  fontSize: number;
  maxOperandChars: number;
  maxAnswerChars: number;
  showProblemNumbers: boolean;
  blankStyle: HorizontalBlankStyle;
  isAnswerKey: boolean;
  palette: WorksheetThemePalette;
}

function HorizontalProblemCell({
  problem,
  cellX,
  cellY,
  cellW,
  cellH,
  fontSize,
  maxOperandChars,
  maxAnswerChars,
  showProblemNumbers,
  blankStyle,
  isAnswerKey,
  palette,
}: HorizontalProblemCellProps) {
  const badgeRadius = Math.max(5.8, Math.min(7.2, fontSize * 0.5));
  const charW = fontSize * 0.6;
  const baselineY = cellY + cellH * 0.56;

  const numColW = showProblemNumbers ? badgeRadius * 2 + 9 : 4;
  const eqStartX = cellX + 4 + numColW;

  const eqText = `${problem.a} ${problem.symbol} ${problem.b} =`;
  const eqWidth = eqText.length * charW;
  const answerText = formatAnswerString(problem);

  const blankStartX = eqStartX + eqWidth + 5;
  const idealBlankW = Math.max(
    charW * (Math.max(maxAnswerChars, maxOperandChars) + 1.6),
    28
  );
  const maxAvailableBlankW = Math.max(22, cellX + cellW - 10 - blankStartX);
  const blankW = Math.min(idealBlankW, maxAvailableBlankW);
  const blankCenterX = blankStartX + blankW / 2;

  const boxHeight = fontSize * 1.48;
  const boxTopY = baselineY - fontSize * 1.08;

  return (
    <g>
      {showProblemNumbers ? (
        <ProblemNumberBadge
          number={problem.number}
          cx={cellX + badgeRadius + 3}
          cy={baselineY - fontSize * 0.3}
          radius={badgeRadius}
          palette={palette}
        />
      ) : null}

      <text
        x={eqStartX}
        y={baselineY}
        fill={palette.mathInkFill}
        fontFamily={palette.mathFont}
        fontSize={fontSize}
        fontWeight={400}
        dominantBaseline="alphabetic"
      >
        {eqText}
      </text>

      {blankStyle === 'box' ? (
        <rect
          x={blankStartX}
          y={boxTopY}
          width={blankW}
          height={boxHeight}
          rx={2}
          fill="none"
          stroke={palette.blankStroke}
          strokeWidth={0.85}
        />
      ) : (
        <line
          x1={blankStartX}
          y1={baselineY + 2.5}
          x2={blankStartX + blankW}
          y2={baselineY + 2.5}
          stroke={palette.blankStroke}
          strokeWidth={0.9}
        />
      )}

      {isAnswerKey ? (
        <text
          x={blankCenterX}
          y={baselineY}
          fill={palette.answerFill}
          fontFamily={palette.mathFont}
          fontSize={fontSize * 0.96}
          fontWeight={700}
          textAnchor="middle"
          dominantBaseline="alphabetic"
        >
          {answerText}
        </text>
      ) : null}
    </g>
  );
}
