// Nishan Sample Documents — Nishan 2.0
// FICTIONAL DATA — Not real medical or financial information.
// Three high-fidelity synthetic samples for offline demo and testing.

import { LabRow, BillingRow, OCRRow } from '../engine/validator';

// ---- Document Types ----

export type DocumentType = 'blood_report' | 'hospital_bill' | 'official_notice';

export interface SampleDocument {
  id: string;
  title: string;
  subtitle: string;
  type: DocumentType;
  imageUri: string;
  imageWidth: number;
  imageHeight: number;
  labRows: LabRow[];
  billingRows: BillingRow[];
  allRows: OCRRow[];
  sectionHeadings: string[];
}

// ---- Helper: Build OCR token ----
function tok(text: string, x: number, y: number, w: number, h: number, confidence = 0.97) {
  return { text, confidence, bbox: { x, y, w, h } };
}

// ============================================================
// SAMPLE A — Apex Diagnostics Lab Blood Report (Fictional)
// 7 data rows, A4 portrait, normalized 0.0–1.0
// imageWidth: 794, imageHeight: 1123 (A4 @ 96dpi)
//
// EXPECTED OUTCOMES:
//   abnormal = 4: Hemoglobin (low), Fasting Blood Glucose (high),
//                 HbA1c (high), Total Cholesterol (high)
//   high = 3: Fasting Blood Glucose, HbA1c, Total Cholesterol
//   low = 1: Hemoglobin
//   normal = 3: Platelet Count, WBC Count, Serum Creatinine
// ============================================================

const apexLabRows: LabRow[] = [
  {
    rowIndex: 1,
    testName: 'Hemoglobin',
    value: '10.8',
    numericValue: 10.8,
    unit: 'g/dL',
    rawRange: '13–17',
    printedRange: { low: 13, high: 17, raw: '13–17' },
    bbox: { x: 0.05, y: 0.22, w: 0.90, h: 0.047 },
    confidence: 0.97,
    tokens: [
      tok('Hemoglobin', 0.05, 0.22, 0.28, 0.047),
      tok('10.8', 0.38, 0.22, 0.10, 0.047),
      tok('g/dL', 0.50, 0.22, 0.10, 0.047),
      tok('13–17', 0.70, 0.22, 0.20, 0.047),
    ],
  },
  {
    rowIndex: 2,
    testName: 'Fasting Blood Glucose',
    value: '148',
    numericValue: 148,
    unit: 'mg/dL',
    rawRange: '70–100',
    printedRange: { low: 70, high: 100, raw: '70–100' },
    bbox: { x: 0.05, y: 0.274, w: 0.90, h: 0.047 },
    confidence: 0.98,
    tokens: [
      tok('Fasting Blood Glucose', 0.05, 0.274, 0.28, 0.047),
      tok('148', 0.38, 0.274, 0.10, 0.047),
      tok('mg/dL', 0.50, 0.274, 0.10, 0.047),
      tok('70–100', 0.70, 0.274, 0.20, 0.047),
    ],
  },
  {
    rowIndex: 3,
    testName: 'HbA1c',
    value: '7.1',
    numericValue: 7.1,
    unit: '%',
    rawRange: '4.0–5.6',
    printedRange: { low: 4.0, high: 5.6, raw: '4.0–5.6' },
    bbox: { x: 0.05, y: 0.328, w: 0.90, h: 0.047 },
    confidence: 0.96,
    tokens: [
      tok('HbA1c', 0.05, 0.328, 0.28, 0.047),
      tok('7.1', 0.38, 0.328, 0.10, 0.047),
      tok('%', 0.50, 0.328, 0.05, 0.047),
      tok('4.0–5.6', 0.70, 0.328, 0.20, 0.047),
    ],
  },
  {
    rowIndex: 4,
    testName: 'Total Cholesterol',
    value: '238',
    numericValue: 238,
    unit: 'mg/dL',
    rawRange: '125–200',
    printedRange: { low: 125, high: 200, raw: '125–200' },
    bbox: { x: 0.05, y: 0.382, w: 0.90, h: 0.047 },
    confidence: 0.97,
    tokens: [
      tok('Total Cholesterol', 0.05, 0.382, 0.28, 0.047),
      tok('238', 0.38, 0.382, 0.10, 0.047),
      tok('mg/dL', 0.50, 0.382, 0.10, 0.047),
      tok('125–200', 0.70, 0.382, 0.20, 0.047),
    ],
  },
  {
    rowIndex: 5,
    testName: 'Platelet Count',
    value: '245000',
    numericValue: 245000,
    unit: '/cumm',
    rawRange: '150000–410000',
    printedRange: { low: 150000, high: 410000, raw: '150000–410000' },
    bbox: { x: 0.05, y: 0.436, w: 0.90, h: 0.047 },
    confidence: 0.97,
    tokens: [
      tok('Platelet Count', 0.05, 0.436, 0.28, 0.047),
      tok('245000', 0.38, 0.436, 0.12, 0.047),
      tok('/cumm', 0.52, 0.436, 0.10, 0.047),
      tok('150000–410000', 0.68, 0.436, 0.22, 0.047),
    ],
  },
  {
    rowIndex: 6,
    testName: 'WBC Count',
    value: '7400',
    numericValue: 7400,
    unit: '/cumm',
    rawRange: '4000–11000',
    printedRange: { low: 4000, high: 11000, raw: '4000–11000' },
    bbox: { x: 0.05, y: 0.490, w: 0.90, h: 0.047 },
    confidence: 0.96,
    tokens: [
      tok('WBC Count', 0.05, 0.490, 0.28, 0.047),
      tok('7400', 0.38, 0.490, 0.10, 0.047),
      tok('/cumm', 0.50, 0.490, 0.10, 0.047),
      tok('4000–11000', 0.70, 0.490, 0.20, 0.047),
    ],
  },
  {
    rowIndex: 7,
    testName: 'Serum Creatinine',
    value: '0.9',
    numericValue: 0.9,
    unit: 'mg/dL',
    rawRange: '0.7–1.3',
    printedRange: { low: 0.7, high: 1.3, raw: '0.7–1.3' },
    bbox: { x: 0.05, y: 0.544, w: 0.90, h: 0.047 },
    confidence: 0.97,
    tokens: [
      tok('Serum Creatinine', 0.05, 0.544, 0.28, 0.047),
      tok('0.9', 0.38, 0.544, 0.10, 0.047),
      tok('mg/dL', 0.50, 0.544, 0.10, 0.047),
      tok('0.7–1.3', 0.70, 0.544, 0.20, 0.047),
    ],
  },
];

export const SAMPLE_APEX_BLOOD: SampleDocument = {
  id: 'apex-blood-report',
  title: 'Apex Diagnostics — Blood Report',
  subtitle: 'Comprehensive Panel · 7 tests · FICTIONAL SAMPLE',
  type: 'blood_report',
  imageUri: 'sample://apex-blood-report',
  imageWidth: 794,
  imageHeight: 1123,
  labRows: apexLabRows,
  billingRows: [],
  allRows: apexLabRows as OCRRow[],
  sectionHeadings: ['Haematology', 'Biochemistry', 'Thyroid'],
};

// ============================================================
// SAMPLE B — Priya Memorial Hospital Invoice (Fictional)
// 8 billing rows (7 items + 1 total), A4 portrait
//
// EXPECTED OUTCOMES:
//   charges above ₹1500 = 4 items: Room (3000), Laboratory (1800),
//                                    Diagnostic (2000), Diagnostic (2000)
//   duplicate rows = 2: both "Diagnostic Imaging" rows
//   consultation = 1: ₹800
//   total sum: 800+3000+1800+1250+650+2000+2000 = 11500 ✓
// ============================================================

const priyaBillingRows: BillingRow[] = [
  {
    rowIndex: 1,
    description: 'Consultation',
    quantity: 1,
    amount: 800,
    rawAmount: '800',
    bbox: { x: 0.05, y: 0.22, w: 0.90, h: 0.047 },
    confidence: 0.97,
    tokens: [
      tok('Consultation', 0.05, 0.22, 0.45, 0.047),
      tok('1', 0.52, 0.22, 0.08, 0.047),
      tok('800', 0.75, 0.22, 0.20, 0.047),
    ],
  },
  {
    rowIndex: 2,
    description: 'Room Charges',
    quantity: 1,
    amount: 3000,
    rawAmount: '3,000',
    bbox: { x: 0.05, y: 0.274, w: 0.90, h: 0.047 },
    confidence: 0.97,
    tokens: [
      tok('Room Charges', 0.05, 0.274, 0.45, 0.047),
      tok('1', 0.52, 0.274, 0.08, 0.047),
      tok('3,000', 0.75, 0.274, 0.20, 0.047),
    ],
  },
  {
    rowIndex: 3,
    description: 'Laboratory Services',
    quantity: 1,
    amount: 1800,
    rawAmount: '1,800',
    bbox: { x: 0.05, y: 0.328, w: 0.90, h: 0.047 },
    confidence: 0.96,
    tokens: [
      tok('Laboratory Services', 0.05, 0.328, 0.45, 0.047),
      tok('1', 0.52, 0.328, 0.08, 0.047),
      tok('1,800', 0.75, 0.328, 0.20, 0.047),
    ],
  },
  {
    rowIndex: 4,
    description: 'Pharmacy',
    quantity: 1,
    amount: 1250,
    rawAmount: '1,250',
    bbox: { x: 0.05, y: 0.382, w: 0.90, h: 0.047 },
    confidence: 0.97,
    tokens: [
      tok('Pharmacy', 0.05, 0.382, 0.45, 0.047),
      tok('1', 0.52, 0.382, 0.08, 0.047),
      tok('1,250', 0.75, 0.382, 0.20, 0.047),
    ],
  },
  {
    rowIndex: 5,
    description: 'Nursing Care',
    quantity: 1,
    amount: 650,
    rawAmount: '650',
    bbox: { x: 0.05, y: 0.436, w: 0.90, h: 0.047 },
    confidence: 0.97,
    tokens: [
      tok('Nursing Care', 0.05, 0.436, 0.45, 0.047),
      tok('1', 0.52, 0.436, 0.08, 0.047),
      tok('650', 0.75, 0.436, 0.20, 0.047),
    ],
  },
  // DUPLICATE ENTRY — Diagnostic Imaging appears twice (potential billing error to review)
  {
    rowIndex: 6,
    description: 'Diagnostic Imaging',
    quantity: 1,
    amount: 2000,
    rawAmount: '2,000',
    bbox: { x: 0.05, y: 0.490, w: 0.90, h: 0.047 },
    confidence: 0.97,
    tokens: [
      tok('Diagnostic Imaging', 0.05, 0.490, 0.45, 0.047),
      tok('1', 0.52, 0.490, 0.08, 0.047),
      tok('2,000', 0.75, 0.490, 0.20, 0.047),
    ],
  },
  {
    rowIndex: 7,
    description: 'Diagnostic Imaging',
    quantity: 1,
    amount: 2000,
    rawAmount: '2,000',
    bbox: { x: 0.05, y: 0.544, w: 0.90, h: 0.047 },
    confidence: 0.97,
    tokens: [
      tok('Diagnostic Imaging', 0.05, 0.544, 0.45, 0.047),
      tok('1', 0.52, 0.544, 0.08, 0.047),
      tok('2,000', 0.75, 0.544, 0.20, 0.047),
    ],
  },
  // TOTAL ROW — not a line item; excluded from "charges above ₹1500" unless explicitly requested
  {
    rowIndex: 8,
    description: 'Total',
    quantity: 1,
    amount: 11500,
    rawAmount: '11,500',
    bbox: { x: 0.05, y: 0.598, w: 0.90, h: 0.047 },
    confidence: 0.98,
    tokens: [
      tok('Total', 0.05, 0.598, 0.45, 0.047),
      tok('11,500', 0.75, 0.598, 0.20, 0.047),
    ],
  },
];

export const SAMPLE_PRIYA_BILL: SampleDocument = {
  id: 'priya-hospital-bill',
  title: 'Priya Memorial Hospital — Invoice',
  subtitle: 'Inpatient Services · 8 entries · FICTIONAL SAMPLE',
  type: 'hospital_bill',
  imageUri: 'sample://priya-hospital-bill',
  imageWidth: 794,
  imageHeight: 1123,
  labRows: [],
  billingRows: priyaBillingRows,
  allRows: priyaBillingRows as OCRRow[],
  sectionHeadings: ['Hospital Services', 'Summary'],
};

// ============================================================
// SAMPLE C — Anna University Notice (Fictional)
// Official notice with dates, venue, requirements
//
// EXPECTED HIGHLIGHTS:
//   deadline, event date, reporting time, venue,
//   required documents, important instructions
// ============================================================

const annaNoticeRows: OCRRow[] = [
  {
    rowIndex: 1,
    bbox: { x: 0.05, y: 0.22, w: 0.90, h: 0.047 },
    confidence: 0.97,
    tokens: [
      tok('Registration Deadline:', 0.05, 0.22, 0.38, 0.047),
      tok('15th January 2025', 0.45, 0.22, 0.50, 0.047),
    ],
  },
  {
    rowIndex: 2,
    bbox: { x: 0.05, y: 0.274, w: 0.90, h: 0.047 },
    confidence: 0.97,
    tokens: [
      tok('Event Date:', 0.05, 0.274, 0.38, 0.047),
      tok('23rd–25th January 2025', 0.45, 0.274, 0.50, 0.047),
    ],
  },
  {
    rowIndex: 3,
    bbox: { x: 0.05, y: 0.328, w: 0.90, h: 0.047 },
    confidence: 0.97,
    tokens: [
      tok('Reporting Time:', 0.05, 0.328, 0.38, 0.047),
      tok('8:30 AM on 23rd January', 0.45, 0.328, 0.50, 0.047),
    ],
  },
  {
    rowIndex: 4,
    bbox: { x: 0.05, y: 0.382, w: 0.90, h: 0.047 },
    confidence: 0.96,
    tokens: [
      tok('Venue:', 0.05, 0.382, 0.38, 0.047),
      tok('Main Auditorium, Block C', 0.45, 0.382, 0.50, 0.047),
    ],
  },
  {
    rowIndex: 5,
    bbox: { x: 0.05, y: 0.436, w: 0.90, h: 0.060 },
    confidence: 0.96,
    tokens: [
      tok('Required Documents:', 0.05, 0.436, 0.38, 0.060),
      tok('Student ID card, Fee receipt, Department NOC', 0.45, 0.436, 0.50, 0.060),
    ],
  },
  {
    rowIndex: 6,
    bbox: { x: 0.05, y: 0.506, w: 0.90, h: 0.047 },
    confidence: 0.97,
    tokens: [
      tok('Contact:', 0.05, 0.506, 0.38, 0.047),
      tok('notices@annauniv.edu.fake', 0.45, 0.506, 0.50, 0.047),
    ],
  },
  {
    rowIndex: 7,
    bbox: { x: 0.05, y: 0.560, w: 0.90, h: 0.060 },
    confidence: 0.97,
    tokens: [
      tok('Important Instructions:', 0.05, 0.560, 0.38, 0.060),
      tok('Late registrations will not be accepted. Dress code: formal.', 0.45, 0.560, 0.50, 0.060),
    ],
  },
];

export const SAMPLE_ANNA_NOTICE: SampleDocument = {
  id: 'anna-notice',
  title: 'Student Registration Notice',
  subtitle: 'Annual Cultural Festival · FICTIONAL SAMPLE',
  type: 'official_notice',
  imageUri: 'sample://anna-notice',
  imageWidth: 794,
  imageHeight: 1123,
  labRows: [],
  billingRows: [],
  allRows: annaNoticeRows,
  sectionHeadings: ['Event Details', 'Requirements', 'Instructions'],
};

// ============================================================
// SAMPLE D — Kaveri Diagnostics Blood Report (Fictional — Legacy)
// Preserved for test suite backward-compatibility.
// Row 9 has confidence 0.42 to exercise the strict refusal policy.
// ============================================================

function tok2(text: string, x: number, y: number, w: number, h: number, confidence = 0.97) {
  return { text, confidence, bbox: { x, y, w, h } };
}

const kaveriLabRows: LabRow[] = [
  {
    rowIndex: 1,
    testName: 'Hemoglobin',
    value: '13.8',
    numericValue: 13.8,
    unit: 'g/dL',
    rawRange: '13.0–17.0',
    printedRange: { low: 13.0, high: 17.0, raw: '13.0–17.0' },
    bbox: { x: 0.05, y: 0.14, w: 0.90, h: 0.047 },
    confidence: 0.97,
    tokens: [
      tok2('Hemoglobin', 0.05, 0.14, 0.28, 0.047),
      tok2('13.8', 0.38, 0.14, 0.10, 0.047),
      tok2('g/dL', 0.50, 0.14, 0.10, 0.047),
      tok2('13.0–17.0', 0.70, 0.14, 0.20, 0.047),
    ],
  },
  {
    rowIndex: 2,
    testName: 'Fasting Glucose',
    value: '126',
    numericValue: 126,
    unit: 'mg/dL',
    rawRange: '70–100',
    printedRange: { low: 70, high: 100, raw: '70–100' },
    bbox: { x: 0.05, y: 0.195, w: 0.90, h: 0.047 },
    confidence: 0.98,
    tokens: [
      tok2('Fasting Glucose', 0.05, 0.195, 0.28, 0.047),
      tok2('126', 0.38, 0.195, 0.10, 0.047),
      tok2('mg/dL', 0.50, 0.195, 0.10, 0.047),
      tok2('70–100', 0.70, 0.195, 0.20, 0.047),
    ],
  },
  {
    rowIndex: 3,
    testName: 'HbA1c',
    value: '6.8',
    numericValue: 6.8,
    unit: '%',
    rawRange: '4.0–5.6',
    printedRange: { low: 4.0, high: 5.6, raw: '4.0–5.6' },
    bbox: { x: 0.05, y: 0.249, w: 0.90, h: 0.047 },
    confidence: 0.96,
    tokens: [
      tok2('HbA1c', 0.05, 0.249, 0.28, 0.047),
      tok2('6.8', 0.38, 0.249, 0.10, 0.047),
      tok2('%', 0.50, 0.249, 0.05, 0.047),
      tok2('4.0–5.6', 0.70, 0.249, 0.20, 0.047),
    ],
  },
  {
    rowIndex: 4,
    testName: 'Total Cholesterol',
    value: '182',
    numericValue: 182,
    unit: 'mg/dL',
    rawRange: '<200',
    printedRange: { operator: '<', high: 200, raw: '<200' },
    bbox: { x: 0.05, y: 0.303, w: 0.90, h: 0.047 },
    confidence: 0.97,
    tokens: [
      tok2('Total Cholesterol', 0.05, 0.303, 0.28, 0.047),
      tok2('182', 0.38, 0.303, 0.10, 0.047),
      tok2('mg/dL', 0.50, 0.303, 0.10, 0.047),
      tok2('<200', 0.70, 0.303, 0.20, 0.047),
    ],
  },
  {
    rowIndex: 5,
    testName: 'TSH',
    value: '2.4',
    numericValue: 2.4,
    unit: 'mIU/L',
    rawRange: '0.4–4.0',
    printedRange: { low: 0.4, high: 4.0, raw: '0.4–4.0' },
    bbox: { x: 0.05, y: 0.357, w: 0.90, h: 0.047 },
    confidence: 0.97,
    tokens: [
      tok2('TSH', 0.05, 0.357, 0.28, 0.047),
      tok2('2.4', 0.38, 0.357, 0.10, 0.047),
      tok2('mIU/L', 0.50, 0.357, 0.10, 0.047),
      tok2('0.4–4.0', 0.70, 0.357, 0.20, 0.047),
    ],
  },
  {
    rowIndex: 6,
    testName: 'RBC Count',
    value: '5.2',
    numericValue: 5.2,
    unit: 'million/cumm',
    rawRange: '4.5–5.5',
    printedRange: { low: 4.5, high: 5.5, raw: '4.5–5.5' },
    bbox: { x: 0.05, y: 0.411, w: 0.90, h: 0.047 },
    confidence: 0.97,
    tokens: [
      tok2('RBC Count', 0.05, 0.411, 0.28, 0.047),
      tok2('5.2', 0.38, 0.411, 0.10, 0.047),
      tok2('million/cumm', 0.50, 0.411, 0.12, 0.047),
      tok2('4.5–5.5', 0.70, 0.411, 0.20, 0.047),
    ],
  },
  {
    rowIndex: 7,
    testName: 'WBC Count',
    value: '8200',
    numericValue: 8200,
    unit: '/cumm',
    rawRange: '4000–11000',
    printedRange: { low: 4000, high: 11000, raw: '4000–11000' },
    bbox: { x: 0.05, y: 0.465, w: 0.90, h: 0.047 },
    confidence: 0.96,
    tokens: [
      tok2('WBC Count', 0.05, 0.465, 0.28, 0.047),
      tok2('8200', 0.38, 0.465, 0.10, 0.047),
      tok2('/cumm', 0.50, 0.465, 0.10, 0.047),
      tok2('4000–11000', 0.70, 0.465, 0.20, 0.047),
    ],
  },
  {
    rowIndex: 8,
    testName: 'Platelet Count',
    value: '210000',
    numericValue: 210000,
    unit: '/cumm',
    rawRange: '150000–410000',
    printedRange: { low: 150000, high: 410000, raw: '150000–410000' },
    bbox: { x: 0.05, y: 0.519, w: 0.90, h: 0.047 },
    confidence: 0.97,
    tokens: [
      tok2('Platelet Count', 0.05, 0.519, 0.28, 0.047),
      tok2('210000', 0.38, 0.519, 0.12, 0.047),
      tok2('/cumm', 0.52, 0.519, 0.10, 0.047),
      tok2('150000–410000', 0.68, 0.519, 0.22, 0.047),
    ],
  },
  {
    // ROW 9 — LOW CONFIDENCE (smudged print): triggers strict Refuse verdict
    rowIndex: 9,
    testName: 'SGPT / ALT',
    value: '??',
    numericValue: undefined,
    unit: 'U/L',
    rawRange: '7–56',
    printedRange: { low: 7, high: 56, raw: '7–56' },
    bbox: { x: 0.05, y: 0.573, w: 0.90, h: 0.047 },
    confidence: 0.42, // BELOW 0.70 threshold → Refuse
    tokens: [
      tok2('SGPT / ALT', 0.05, 0.573, 0.28, 0.047, 0.55),
      tok2('??', 0.38, 0.573, 0.10, 0.047, 0.30),
      tok2('U/L', 0.50, 0.573, 0.10, 0.047, 0.60),
      tok2('7–56', 0.70, 0.573, 0.20, 0.047, 0.65),
    ],
  },
];

export const SAMPLE_KAVERI_BLOOD: SampleDocument = {
  id: 'kaveri-blood-report',
  title: 'Kaveri Diagnostics — Blood Report',
  subtitle: 'Comprehensive Panel · 9 tests · FICTIONAL SAMPLE',
  type: 'blood_report',
  imageUri: 'sample://kaveri-blood-report',
  imageWidth: 794,
  imageHeight: 1123,
  labRows: kaveriLabRows,
  billingRows: [],
  allRows: kaveriLabRows as OCRRow[],
  sectionHeadings: ['Haematology', 'Biochemistry', 'Thyroid'],
};

// ============================================================
// SAMPLE E — Sri Balaji Hospital Bill (Fictional — Legacy)
// Preserved for test suite backward-compatibility.
// Contains 2× Consultation Fee duplicate for repeated_entry_group tests.
// ============================================================

const sriBalajiBillingRows: BillingRow[] = [
  {
    rowIndex: 1,
    description: 'Consultation Fee',
    quantity: 1,
    amount: 500,
    rawAmount: '500',
    bbox: { x: 0.05, y: 0.14, w: 0.90, h: 0.047 },
    confidence: 0.97,
    tokens: [
      tok2('Consultation Fee', 0.05, 0.14, 0.45, 0.047),
      tok2('1', 0.52, 0.14, 0.08, 0.047),
      tok2('500', 0.75, 0.14, 0.20, 0.047),
    ],
  },
  {
    rowIndex: 2,
    description: 'Blood Test Panel',
    quantity: 1,
    amount: 1800,
    rawAmount: '1,800',
    bbox: { x: 0.05, y: 0.195, w: 0.90, h: 0.047 },
    confidence: 0.97,
    tokens: [
      tok2('Blood Test Panel', 0.05, 0.195, 0.45, 0.047),
      tok2('1', 0.52, 0.195, 0.08, 0.047),
      tok2('1,800', 0.75, 0.195, 0.20, 0.047),
    ],
  },
  {
    rowIndex: 3,
    description: 'ECG',
    quantity: 1,
    amount: 350,
    rawAmount: '350',
    bbox: { x: 0.05, y: 0.249, w: 0.90, h: 0.047 },
    confidence: 0.97,
    tokens: [
      tok2('ECG', 0.05, 0.249, 0.45, 0.047),
      tok2('1', 0.52, 0.249, 0.08, 0.047),
      tok2('350', 0.75, 0.249, 0.20, 0.047),
    ],
  },
  {
    rowIndex: 4,
    description: 'Ultrasound Abdomen',
    quantity: 1,
    amount: 2500,
    rawAmount: '2,500',
    bbox: { x: 0.05, y: 0.303, w: 0.90, h: 0.047 },
    confidence: 0.97,
    tokens: [
      tok2('Ultrasound Abdomen', 0.05, 0.303, 0.45, 0.047),
      tok2('1', 0.52, 0.303, 0.08, 0.047),
      tok2('2,500', 0.75, 0.303, 0.20, 0.047),
    ],
  },
  {
    rowIndex: 5,
    description: 'Room Charges (1 day)',
    quantity: 1,
    amount: 3200,
    rawAmount: '3,200',
    bbox: { x: 0.05, y: 0.357, w: 0.90, h: 0.047 },
    confidence: 0.97,
    tokens: [
      tok2('Room Charges (1 day)', 0.05, 0.357, 0.45, 0.047),
      tok2('1', 0.52, 0.357, 0.08, 0.047),
      tok2('3,200', 0.75, 0.357, 0.20, 0.047),
    ],
  },
  {
    rowIndex: 6,
    description: 'Medicines',
    quantity: 1,
    amount: 875,
    rawAmount: '875',
    bbox: { x: 0.05, y: 0.411, w: 0.90, h: 0.047 },
    confidence: 0.97,
    tokens: [
      tok2('Medicines', 0.05, 0.411, 0.45, 0.047),
      tok2('1', 0.52, 0.411, 0.08, 0.047),
      tok2('875', 0.75, 0.411, 0.20, 0.047),
    ],
  },
  // DUPLICATE ENTRY — Consultation Fee appears twice (potential billing error)
  {
    rowIndex: 7,
    description: 'Consultation Fee',
    quantity: 1,
    amount: 500,
    rawAmount: '500',
    bbox: { x: 0.05, y: 0.465, w: 0.90, h: 0.047 },
    confidence: 0.97,
    tokens: [
      tok2('Consultation Fee', 0.05, 0.465, 0.45, 0.047),
      tok2('1', 0.52, 0.465, 0.08, 0.047),
      tok2('500', 0.75, 0.465, 0.20, 0.047),
    ],
  },
];

export const SAMPLE_SRI_BALAJI_BILL: SampleDocument = {
  id: 'sri-balaji-hospital-bill',
  title: 'Sri Balaji Hospital — Invoice',
  subtitle: 'Outpatient Services · 7 entries · FICTIONAL SAMPLE',
  type: 'hospital_bill',
  imageUri: 'sample://sri-balaji-hospital-bill',
  imageWidth: 794,
  imageHeight: 1123,
  labRows: [],
  billingRows: sriBalajiBillingRows,
  allRows: sriBalajiBillingRows as OCRRow[],
  sectionHeadings: ['Hospital Services', 'Summary'],
};

// ---- All samples array (Nishan 2.0 featured samples) ----
export const ALL_SAMPLES: SampleDocument[] = [
  SAMPLE_APEX_BLOOD,
  SAMPLE_PRIYA_BILL,
  SAMPLE_ANNA_NOTICE,
];

// ---- Legacy samples array (all samples including originals) ----
export const ALL_SAMPLES_LEGACY: SampleDocument[] = [
  SAMPLE_KAVERI_BLOOD,
  SAMPLE_SRI_BALAJI_BILL,
  SAMPLE_APEX_BLOOD,
  SAMPLE_PRIYA_BILL,
  SAMPLE_ANNA_NOTICE,
];

// ---- Backward-compatible export aliases ----
// IMPORTANT: These point to the ORIGINAL Kaveri/Sri Balaji samples to preserve test suite integrity.
// Tests were written against these exact row values and smudged-row indices.
export const SAMPLE_BLOOD_REPORT = SAMPLE_KAVERI_BLOOD;
export const SAMPLE_HOSPITAL_BILL = SAMPLE_SRI_BALAJI_BILL;
export const SAMPLE_OFFICIAL_NOTICE = SAMPLE_ANNA_NOTICE;
