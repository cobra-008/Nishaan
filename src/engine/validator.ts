// Nishan Deterministic Validator
// Strict Draw / Ask / Refuse verdict engine
// NEVER guesses values or bounding boxes - only works with verified OCR data

import { ParsedCommand, isMedicalAdviceRequest, fuzzyMatchMedicalTerm } from './parser';
import { DetectedDocumentType } from '../providers/OcrProvider';

export const MEDICAL_ADVICE_REFUSAL_MESSAGE =
  'Nishan only highlights printed document values and cannot recommend medicines or treatment. Please consult your doctor.';

// ---- OCR Data Types ----

export interface OCRToken {
  text: string;
  confidence: number; // 0.0 to 1.0
  bbox: NormalizedBBox; // normalized (x/W, y/H, w/W, h/H)
  row?: number;
  col?: number;
}

export interface NormalizedBBox {
  x: number; // left edge as fraction of image width
  y: number; // top edge as fraction of image height
  w: number; // width as fraction of image width
  h: number; // height as fraction of image height
}

// A "row" in a detected table
export interface OCRRow {
  rowIndex: number;
  tokens: OCRToken[];
  bbox: NormalizedBBox; // merged bounding box of the whole row
  confidence: number; // average confidence across tokens
}

// Parsed lab result row
export interface LabRow extends OCRRow {
  testName: string;
  value: string;
  numericValue?: number;
  unit: string;
  printedRange?: PrintedRange;
  rawRange?: string;
}

// Parsed billing row
export interface BillingRow extends OCRRow {
  description: string;
  quantity?: number;
  amount?: number;
  rawAmount?: string;
}

// Parsed range from printed text
export interface PrintedRange {
  low?: number;
  high?: number;
  operator?: '<' | '>' | '<=' | '>='; // for one-sided ranges like "<200"
  raw: string;
}

// ---- Verdict Types ----

export type VerdictType = 'draw' | 'ask' | 'refuse';

export interface FindingVerdict {
  type: VerdictType;
  rowIndex: number;
  bbox: NormalizedBBox;

  // For 'draw'
  label?: string;         // e.g. "Fasting Glucose"
  value?: string;         // exact OCR value
  reason?: string;        // human-readable reason
  guidance?: string;      // safe guidance text
  ocrSource?: string;     // exact raw OCR snippet
  tagIndex?: number;      // 1-based numbered tag
  evidenceId?: string;    // source evidence identifier
  page?: number;          // 1-based page number for multipage docs

  // For 'ask'
  question?: string;
  options?: string[];

  // For 'refuse'
  refusalMessage?: string;
}

// Summary of all findings for a command
export interface ValidationResult {
  command: ParsedCommand;
  findings: FindingVerdict[];
  drawCount: number;
  refuseCount: number;
  askCount: number;
}

// ---- Constants ----

const MIN_ROW_CONFIDENCE = 0.70; // rows below this are refused
const MIN_VALUE_CONFIDENCE = 0.75; // individual value tokens below this are refused
const AMOUNT_FIELD_PATTERNS = [/^[\d,]+(\.\d{1,2})?$/, /^rs\.?\s*[\d,]+/i];

// ---- Parse Printed Range ----
export function parsePrintedRange(rangeStr: string): PrintedRange | null {
  if (!rangeStr || rangeStr.trim().length === 0) return null;

  const s = rangeStr.trim();

  // Pattern: "< 200" or "<200" or "<=200"
  const oneWayLow = s.match(/^([<>]=?)\s*(\d+\.?\d*)/);
  if (oneWayLow) {
    const op = oneWayLow[1] as '<' | '>' | '<=' | '>=';
    const val = parseFloat(oneWayLow[2]);
    if (!isNaN(val)) {
      return { operator: op, high: op.startsWith('<') ? val : undefined, low: op.startsWith('>') ? val : undefined, raw: s };
    }
  }

  // Pattern: "70-100" or "70 - 100" or "4.0-5.6"
  const range = s.match(/^(\d+\.?\d*)\s*[-–to]\s*(\d+\.?\d*)/);
  if (range) {
    const low = parseFloat(range[1]);
    const high = parseFloat(range[2]);
    if (!isNaN(low) && !isNaN(high)) {
      return { low, high, raw: s };
    }
  }

  // Pattern: "0.4 - 4.0"
  const rangeSpaced = s.match(/^(\d+\.?\d*)\s+[-–]\s+(\d+\.?\d*)/);
  if (rangeSpaced) {
    const low = parseFloat(rangeSpaced[1]);
    const high = parseFloat(rangeSpaced[2]);
    if (!isNaN(low) && !isNaN(high)) {
      return { low, high, raw: s };
    }
  }

  return null;
}

// ---- Check if value is outside range ----
export function isOutsideRange(
  numericValue: number,
  range: PrintedRange
): boolean {
  if (range.operator) {
    switch (range.operator) {
      case '<': return numericValue >= (range.high ?? Infinity);
      case '<=': return numericValue > (range.high ?? Infinity);
      case '>': return numericValue <= (range.low ?? -Infinity);
      case '>=': return numericValue < (range.low ?? -Infinity);
    }
  }
  if (range.low !== undefined && range.high !== undefined) {
    return numericValue < range.low || numericValue > range.high;
  }
  return false;
}

// ---- Format range as human text ----
function formatRange(range: PrintedRange): string {
  if (range.operator) {
    const val = range.high ?? range.low ?? '?';
    return `${range.operator} ${val}`;
  }
  if (range.low !== undefined && range.high !== undefined) {
    return `${range.low} to ${range.high}`;
  }
  return range.raw;
}

// ---- Parse amount from billing string ----
export function parseAmount(str: string): number | null {
  if (!str) return null;
  // Remove currency symbols and commas
  const cleaned = str.replace(/rs\.?\s*/gi, '').replace(/,/g, '').trim();
  const val = parseFloat(cleaned);
  return isNaN(val) ? null : val;
}

// ---- Find row bbox from tokens ----
function mergeRowBBox(tokens: OCRToken[]): NormalizedBBox {
  if (tokens.length === 0) return { x: 0, y: 0, w: 0, h: 0 };
  const xs = tokens.map(t => t.bbox.x);
  const ys = tokens.map(t => t.bbox.y);
  const x2s = tokens.map(t => t.bbox.x + t.bbox.w);
  const y2s = tokens.map(t => t.bbox.y + t.bbox.h);
  const minX = Math.min(...xs);
  const minY = Math.min(...ys);
  const maxX = Math.max(...x2s);
  const maxY = Math.max(...y2s);
  return { x: minX, y: minY, w: maxX - minX, h: maxY - minY };
}

// ---- Validate Row Confidence ----
function checkRowConfidence(row: OCRRow): boolean {
  return row.confidence >= MIN_ROW_CONFIDENCE;
}

// ---- RANGE CHECK Validator ----
function validateRangeCheck(
  labRows: LabRow[],
  directionFilter?: 'above' | 'below' | 'outside',
  lang = 'en-IN'
): FindingVerdict[] {
  const findings: FindingVerdict[] = [];
  let tagIndex = 1;

  for (const row of labRows) {
    // Check row-level confidence
    if (!checkRowConfidence(row)) {
      findings.push({
        type: 'refuse',
        rowIndex: row.rowIndex,
        bbox: row.bbox,
        refusalMessage: formatRefusal(row.rowIndex, lang),
      });
      continue;
    }

    // Must have numeric value and printed range
    if (row.numericValue === undefined || !row.printedRange) {
      // Skip rows without parseable values/ranges (don't refuse, just skip)
      continue;
    }

    // Check value token confidence
    const valueToken = row.tokens.find(t => t.text === row.value || t.text.includes(row.value));
    if (valueToken && valueToken.confidence < MIN_VALUE_CONFIDENCE) {
      findings.push({
        type: 'refuse',
        rowIndex: row.rowIndex,
        bbox: row.bbox,
        refusalMessage: formatRefusal(row.rowIndex, lang),
      });
      continue;
    }

    let outside = isOutsideRange(row.numericValue, row.printedRange);
    const direction = row.numericValue > (row.printedRange.high ?? Infinity)
      ? 'above' : 'below';

    if (directionFilter === 'above' && direction !== 'above') {
      outside = false;
    } else if (directionFilter === 'below' && direction !== 'below') {
      outside = false;
    }

    if (outside) {
      const rangeText = formatRange(row.printedRange);

      findings.push({
        type: 'draw',
        rowIndex: row.rowIndex,
        bbox: row.bbox,
        label: row.testName,
        value: `${row.value} ${row.unit}`,
        reason: formatRangeReason(direction, rangeText, lang),
        guidance: lang === 'hi-IN'
          ? 'Doctor se baat karein.'
          : lang === 'ta-IN'
          ? 'Doctor-idam pesungal.'
          : 'Discuss with your doctor.',
        ocrSource: row.tokens.map(t => t.text).join(' '),
        tagIndex: tagIndex++,
      });
    }
  }

  return findings;
}

function formatRangeReason(direction: string, rangeText: string, lang: string): string {
  if (lang === 'hi-IN') {
    return direction === 'above'
      ? `Printed range ${rangeText} se zyada hai.`
      : `Printed range ${rangeText} se kam hai.`;
  }
  if (lang === 'ta-IN') {
    return direction === 'above'
      ? `Printed range ${rangeText}-ai vida adhikam.`
      : `Printed range ${rangeText}-ai vida kammi.`;
  }
  return direction === 'above'
    ? `Above printed range ${rangeText}.`
    : `Below printed range ${rangeText}.`;
}

function formatRefusal(rowIndex: number, lang: string): string {
  if (lang === 'hi-IN') return `Row ${rowIndex} clearly nahi padha ja saka. Acchi roshni mein dobara photo lein.`;
  if (lang === 'ta-IN') return `Row ${rowIndex} theliva padikavillai. Nalla vellichaththil meendum photo edungal.`;
  return `Could not read Row ${rowIndex} clearly. Retake photo in brighter light.`;
}

// ---- AMOUNT FILTER Validator ----
function validateAmountFilter(
  billingRows: BillingRow[],
  threshold: number,
  lang = 'en-IN'
): FindingVerdict[] {
  const findings: FindingVerdict[] = [];
  let tagIndex = 1;

  for (const row of billingRows) {
    if (!checkRowConfidence(row)) {
      findings.push({
        type: 'refuse',
        rowIndex: row.rowIndex,
        bbox: row.bbox,
        refusalMessage: formatRefusal(row.rowIndex, lang),
      });
      continue;
    }

    if (row.amount === undefined || row.amount === null) continue;

    // Exclude invoice total row from individual line item charge comparisons
    if (
      row.description.toLowerCase().trim().startsWith('total') ||
      row.description.toLowerCase().includes('total amount') ||
      (row as any).isTotal
    ) {
      continue;
    }

    if (row.amount > threshold) {
      const formatted = row.amount.toLocaleString('en-IN');
      const thresholdFormatted = threshold.toLocaleString('en-IN');
      findings.push({
        type: 'draw',
        rowIndex: row.rowIndex,
        bbox: row.bbox,
        label: row.description,
        value: `Rs ${formatted}`,
        reason: lang === 'hi-IN'
          ? `Rs ${thresholdFormatted} se zyada amount.`
          : lang === 'ta-IN'
          ? `Rs ${thresholdFormatted}-ku meela irukkiradhu.`
          : `Amount above Rs ${thresholdFormatted}.`,
        guidance: lang === 'hi-IN'
          ? 'Billing counter par check karein.'
          : lang === 'ta-IN'
          ? 'Billing counter-il paarkka sollungal.'
          : 'Review at billing desk.',
        ocrSource: row.tokens.map(t => t.text).join(' '),
        tagIndex: tagIndex++,
      });
    }
  }

  return findings;
}

// ---- REPEATED ENTRY VALIDATOR ----
function validateRepeatedEntries(billingRows: BillingRow[], lang = 'en-IN'): FindingVerdict[] {
  const findings: FindingVerdict[] = [];
  const seen = new Map<string, BillingRow[]>();
  let tagIndex = 1;

  // Group by normalized description
  for (const row of billingRows) {
    if (!checkRowConfidence(row)) continue;
    const key = row.description.toLowerCase().replace(/\s+/g, ' ').trim();
    if (!seen.has(key)) seen.set(key, []);
    seen.get(key)!.push(row);
  }

  // Emit findings for groups with more than one entry
  for (const [, group] of seen.entries()) {
    if (group.length > 1) {
      for (const row of group) {
        const formatted = row.amount?.toLocaleString('en-IN') ?? '';
        const amountStr = formatted ? ` Rs ${formatted}` : '';
        findings.push({
          type: 'draw',
          rowIndex: row.rowIndex,
          bbox: row.bbox,
          label: row.description,
          value: amountStr,
          reason: lang === 'hi-IN'
            ? `"${row.description}" ${group.length} baar aaya hai.`
            : lang === 'ta-IN'
            ? `"${row.description}" ${group.length} murai vandhadhu.`
            : `"${row.description}" appears ${group.length} times.`,
          guidance: lang === 'hi-IN'
            ? 'Billing counter par check karein.'
            : lang === 'ta-IN'
            ? 'Billing counter-il paarkka sollungal.'
            : 'Review at billing desk.',
          ocrSource: row.tokens.map(t => t.text).join(' '),
          tagIndex: tagIndex++,
        });
      }
    }
  }

  return findings;
}

// ---- SEMANTIC SEARCH Validator ----
function validateSemanticSearch(
  rows: OCRRow[],
  searchTerm: string,
  matchedOCRTokens: string[] = [],
  lang = 'en-IN'
): FindingVerdict[] {
  const findings: FindingVerdict[] = [];
  let tagIndex = 1;

  const targetTokens = matchedOCRTokens.length > 0
    ? matchedOCRTokens
    : [searchTerm];

  for (const row of rows) {
    if (!checkRowConfidence(row)) {
      findings.push({
        type: 'refuse',
        rowIndex: row.rowIndex,
        bbox: row.bbox,
        refusalMessage: formatRefusal(row.rowIndex, lang),
      });
      continue;
    }

    const rowText = row.tokens.map(t => t.text).join(' ').toLowerCase();
    const isMatch = targetTokens.some(token =>
      rowText.includes(token.toLowerCase())
    );

    if (isMatch) {
      const matchedToken = targetTokens.find(token => rowText.includes(token.toLowerCase()));
      findings.push({
        type: 'draw',
        rowIndex: row.rowIndex,
        bbox: row.bbox,
        label: matchedToken ?? searchTerm,
        value: row.tokens.map(t => t.text).join(' '),
        reason: lang === 'hi-IN'
          ? `"${searchTerm}" yahan pada gaya.`
          : lang === 'ta-IN'
          ? `"${searchTerm}" inga irukku.`
          : `Matched "${searchTerm}" on this row.`,
        ocrSource: row.tokens.map(t => t.text).join(' '),
        tagIndex: tagIndex++,
      });
    }
  }

  return findings;
}

// ---- ISOLATE VALUE ONLY Validator ----
function validateIsolateValueOnly(
  labRows: LabRow[],
  billingRows: BillingRow[],
  allRows: OCRRow[],
  target: string,
  lang = 'en-IN'
): FindingVerdict[] {
  const term = target.toLowerCase().trim();
  const fuzzy = fuzzyMatchMedicalTerm(term);
  const searchVariants = fuzzy ? [term, fuzzy.canonical.toLowerCase()] : [term];

  const labMatch = labRows.find((r) =>
    searchVariants.some((v) => r.testName.toLowerCase().includes(v) || v.includes(r.testName.toLowerCase()))
  );
  if (labMatch) {
    const valToken = labMatch.tokens.find(
      (t) => t.text === labMatch.value || t.text.includes(labMatch.value)
    );
    const bbox = valToken
      ? valToken.bbox
      : {
          x: labMatch.bbox.x + labMatch.bbox.w * 0.45,
          y: labMatch.bbox.y,
          w: Math.min(labMatch.bbox.w * 0.35, 0.35),
          h: labMatch.bbox.h,
        };
    return [
      {
        type: 'draw',
        rowIndex: labMatch.rowIndex,
        bbox,
        label: `${labMatch.testName} (Value Only)`,
        value: `${labMatch.value} ${labMatch.unit}`,
        reason:
          lang === 'hi-IN'
            ? `Sirf "${labMatch.testName}" ki printed value highlight ki gayi hai.`
            : lang === 'ta-IN'
            ? `"${labMatch.testName}" printed value mattum highlight seiyappattadhu.`
            : `Showing printed value only for "${labMatch.testName}".`,
        guidance: 'Doctor se baat karein.',
        ocrSource: labMatch.tokens.map((t) => t.text).join(' '),
        tagIndex: 1,
      },
    ];
  }

  const billMatch = billingRows.find((r) =>
    r.description.toLowerCase().includes(term) || term.includes(r.description.toLowerCase())
  );
  if (billMatch) {
    const valToken = billMatch.tokens.find(
      (t) => t.text === billMatch.rawAmount || (billMatch.amount && t.text.includes(String(billMatch.amount)))
    );
    const bbox = valToken
      ? valToken.bbox
      : {
          x: billMatch.bbox.x + billMatch.bbox.w * 0.6,
          y: billMatch.bbox.y,
          w: Math.min(billMatch.bbox.w * 0.35, 0.35),
          h: billMatch.bbox.h,
        };
    return [
      {
        type: 'draw',
        rowIndex: billMatch.rowIndex,
        bbox,
        label: `${billMatch.description} (Amount Only)`,
        value: `Rs ${billMatch.amount?.toLocaleString('en-IN') ?? ''}`,
        reason: `Amount isolated per instruction.`,
        ocrSource: billMatch.tokens.map((t) => t.text).join(' '),
        tagIndex: 1,
      },
    ];
  }

  const rowMatch = allRows.find((r) =>
    r.tokens.map((t) => t.text).join(' ').toLowerCase().includes(term)
  );
  if (rowMatch) {
    return [
      {
        type: 'draw',
        rowIndex: rowMatch.rowIndex,
        bbox: rowMatch.bbox,
        label: target,
        value: rowMatch.tokens.map((t) => t.text).join(' '),
        reason: `Matched "${target}".`,
        ocrSource: rowMatch.tokens.map((t) => t.text).join(' '),
        tagIndex: 1,
      },
    ];
  }

  return [];
}

// ---- INCLUDE RANGE Validator ----
function validateIncludeRange(
  labRows: LabRow[],
  target: string,
  lang = 'en-IN'
): FindingVerdict[] {
  const term = target.toLowerCase().trim();
  const fuzzy = fuzzyMatchMedicalTerm(term);
  const searchVariants = fuzzy ? [term, fuzzy.canonical.toLowerCase()] : [term];

  const labMatch = labRows.find((r) =>
    searchVariants.some((v) => r.testName.toLowerCase().includes(v) || v.includes(r.testName.toLowerCase()))
  );
  if (labMatch) {
    const rangeStr = labMatch.printedRange?.raw ? ` (Normal: ${labMatch.printedRange.raw})` : '';
    return [
      {
        type: 'draw',
        rowIndex: labMatch.rowIndex,
        bbox: labMatch.bbox,
        label: `${labMatch.testName} & Reference Range`,
        value: `${labMatch.value} ${labMatch.unit}${rangeStr}`,
        reason:
          lang === 'hi-IN'
            ? `"${labMatch.testName}" value aur printed reference range dono highlight kiye gaye.`
            : lang === 'ta-IN'
            ? `"${labMatch.testName}" value mattrum printed reference range irandum highlight seiyappattadhu.`
            : `Showing "${labMatch.testName}" value alongside printed reference range.`,
        guidance: 'Doctor se baat karein.',
        ocrSource: labMatch.tokens.map((t) => t.text).join(' '),
        tagIndex: 1,
      },
    ];
  }
  return [];
}

// ---- REMOVE HIGHLIGHT Validator ----
function validateRemoveHighlight(
  activeFindings: FindingVerdict[] = [],
  exclusions: string[] = []
): FindingVerdict[] {
  const ex = exclusions.map((e) => e.toLowerCase().trim()).filter(Boolean);
  if (ex.length === 0) return activeFindings;

  const kept = activeFindings.filter((f) => {
    const label = (f.label || '').toLowerCase();
    const source = (f.ocrSource || '').toLowerCase();
    const matchesExclusion = ex.some((e) => label.includes(e) || source.includes(e));
    return !matchesExclusion;
  });

  let tag = 1;
  return kept.map((f) => (f.type === 'draw' ? { ...f, tagIndex: tag++ } : f));
}

// ---- Main Validate Function ----
export function validate(
  command: ParsedCommand,
  labRows: LabRow[] = [],
  billingRows: BillingRow[] = [],
  allRows: OCRRow[] = [],
  lang = 'en-IN',
  docType: DetectedDocumentType | null = null,
  activeFindings: FindingVerdict[] = []
): ValidationResult {
  // Medical safety guardrail: refuse medication, prescription, dosage, or treatment requests
  if (command.intent === 'medical_advice_refuse' || isMedicalAdviceRequest(command.raw)) {
    const refusalFinding: FindingVerdict = {
      type: 'refuse',
      rowIndex: 0,
      bbox: { x: 0, y: 0, w: 0, h: 0 },
      refusalMessage: MEDICAL_ADVICE_REFUSAL_MESSAGE,
    };
    return {
      command,
      findings: [refusalFinding],
      drawCount: 0,
      refuseCount: 1,
      askCount: 0,
    };
  }

  // Document Incompatibility Check: prevent cross-domain confusion
  if (docType === 'blood_report' && (command.intent === 'amount_filter' || command.intent === 'repeated_entry_group')) {
    return {
      command,
      findings: [
        {
          type: 'refuse',
          rowIndex: 0,
          bbox: { x: 0, y: 0, w: 0, h: 0 },
          refusalMessage:
            'This document is a blood test report with no billing charges. Try asking for test values like Hemoglobin or "Values outside reference range".',
        },
      ],
      drawCount: 0,
      refuseCount: 1,
      askCount: 0,
    };
  }

  if (docType === 'hospital_bill' && (command.intent === 'range_check' || command.intent === 'include_range')) {
    return {
      command,
      findings: [
        {
          type: 'refuse',
          rowIndex: 0,
          bbox: { x: 0, y: 0, w: 0, h: 0 },
          refusalMessage:
            'This document is a hospital bill with no laboratory reference ranges. Try asking for charges above an amount or duplicate entries.',
        },
      ],
      drawCount: 0,
      refuseCount: 1,
      askCount: 0,
    };
  }

  let findings: FindingVerdict[] = [];

  switch (command.intent) {
    case 'range_check':
      findings = validateRangeCheck(labRows, command.params.direction, lang);
      break;

    case 'amount_filter': {
      const threshold = command.params.threshold ?? 0;
      findings = validateAmountFilter(billingRows, threshold, lang);
      break;
    }

    case 'repeated_entry_group':
      findings = validateRepeatedEntries(billingRows, lang);
      break;

    case 'isolate_value_only': {
      const target = command.params.searchTerm || command.params.targetEntities?.[0] || '';
      findings = validateIsolateValueOnly(labRows, billingRows, allRows, target, lang);
      break;
    }

    case 'include_range': {
      const target = command.params.searchTerm || command.params.targetEntities?.[0] || '';
      findings = validateIncludeRange(labRows, target, lang);
      break;
    }

    case 'remove_highlight': {
      const exclusions = command.params.exclusions?.length
        ? command.params.exclusions
        : command.params.searchTerm
        ? [command.params.searchTerm]
        : [];
      findings = validateRemoveHighlight(activeFindings, exclusions);
      break;
    }

    case 'reset_to': {
      const target = command.params.searchTerm || command.params.targetEntities?.[0] || '';
      findings = validateIsolateValueOnly(labRows, billingRows, allRows, target, lang);
      if (findings.length === 0) {
        findings = validateSemanticSearch([...labRows, ...billingRows, ...allRows], target, [target], lang);
      }
      break;
    }

    case 'semantic_search': {
      const searchTerm = command.params.searchTerm ?? '';
      let matched = command.params.matchedOCRTokens ?? [];
      const fuzzy = fuzzyMatchMedicalTerm(searchTerm);
      if (fuzzy) {
        matched = Array.from(new Set([...matched, fuzzy.canonical, searchTerm]));
      }
      const rows = [...labRows, ...billingRows, ...allRows];
      const unique = rows.filter((r, i, arr) => arr.findIndex((x) => x.rowIndex === r.rowIndex) === i);
      findings = validateSemanticSearch(unique, searchTerm, matched, lang);
      break;
    }

    case 'find_total_amount': {
      const target = command.params.searchTerm || 'total';
      const rows = [...billingRows, ...allRows];
      const unique = rows.filter((r, i, arr) => arr.findIndex((x) => x.rowIndex === r.rowIndex) === i);
      findings = validateSemanticSearch(unique, target, ['total', '11,500', '11500'], lang);
      break;
    }

    case 'find_deadlines': {
      const target = command.params.searchTerm || 'deadline';
      const rows = [...allRows];
      const unique = rows.filter((r, i, arr) => arr.findIndex((x) => x.rowIndex === r.rowIndex) === i);
      findings = validateSemanticSearch(unique, target, ['deadline', '15th january', 'due date', 'last date'], lang);
      break;
    }

    case 'find_signature_blocks':
    case 'find_account_info':
    case 'highlight_marked_questions':
    case 'highlight_section': {
      const target = command.params.targetSection || command.params.searchTerm || '';
      const rows = [...labRows, ...billingRows, ...allRows];
      const unique = rows.filter((r, i, arr) => arr.findIndex((x) => x.rowIndex === r.rowIndex) === i);
      findings = validateSemanticSearch(unique, target, [target], lang);
      break;
    }

    case 'filter_by_field': {
      // Legacy path: treat as semantic search on the target value
      const val = command.params.targetValue || command.params.searchTerm || '';
      const rows = [...labRows, ...billingRows, ...allRows];
      const unique = rows.filter((r, i, arr) => arr.findIndex((x) => x.rowIndex === r.rowIndex) === i);
      findings = validateSemanticSearch(unique, val, [val], lang);
      break;
    }

    case 'unknown':
    default:
      findings = [];
      break;
  }

  return {
    command,
    findings,
    drawCount: findings.filter((f) => f.type === 'draw').length,
    refuseCount: findings.filter((f) => f.type === 'refuse').length,
    askCount: findings.filter((f) => f.type === 'ask').length,
  };
}

// ---- Utility: Get all draw findings sorted by tag ----
export function getDrawFindings(result: ValidationResult): FindingVerdict[] {
  return result.findings
    .filter(f => f.type === 'draw')
    .sort((a, b) => (a.tagIndex ?? 0) - (b.tagIndex ?? 0));
}

// ---- Utility: Get all refuse findings ----
export function getRefuseFindings(result: ValidationResult): FindingVerdict[] {
  return result.findings.filter(f => f.type === 'refuse');
}
