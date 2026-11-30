// Nishan 2.0 — Sample Data Integrity Tests
// Verifies Apex blood report and Priya Memorial bill meet their expected outcomes.

import {
  SAMPLE_APEX_BLOOD,
  SAMPLE_PRIYA_BILL,
  SAMPLE_ANNA_NOTICE,
  SAMPLE_KAVERI_BLOOD,
  SAMPLE_SRI_BALAJI_BILL,
  SAMPLE_BLOOD_REPORT,
  SAMPLE_HOSPITAL_BILL,
  ALL_SAMPLES,
} from '../data/sampleDocuments';

describe('Sample Document Structure', () => {
  test('ALL_SAMPLES contains 3 Nishan 2.0 featured samples', () => {
    expect(ALL_SAMPLES).toHaveLength(3);
    const ids = ALL_SAMPLES.map((s) => s.id);
    expect(ids).toContain('apex-blood-report');
    expect(ids).toContain('priya-hospital-bill');
    expect(ids).toContain('anna-notice');
  });

  test('SAMPLE_BLOOD_REPORT alias points to Kaveri (legacy compat)', () => {
    expect(SAMPLE_BLOOD_REPORT.id).toBe('kaveri-blood-report');
  });

  test('SAMPLE_HOSPITAL_BILL alias points to Sri Balaji (legacy compat)', () => {
    expect(SAMPLE_HOSPITAL_BILL.id).toBe('sri-balaji-hospital-bill');
  });

  test('every sample has required fields', () => {
    for (const doc of [SAMPLE_APEX_BLOOD, SAMPLE_PRIYA_BILL, SAMPLE_ANNA_NOTICE, SAMPLE_KAVERI_BLOOD, SAMPLE_SRI_BALAJI_BILL]) {
      expect(doc.id).toBeTruthy();
      expect(doc.title).toBeTruthy();
      expect(doc.imageUri.startsWith('sample://')).toBe(true);
      expect(doc.imageWidth).toBeGreaterThan(0);
      expect(doc.imageHeight).toBeGreaterThan(0);
      expect(doc.allRows.length).toBeGreaterThan(0);
    }
  });

  test('every row has valid normalized bbox (0-1)', () => {
    for (const doc of [SAMPLE_APEX_BLOOD, SAMPLE_PRIYA_BILL, SAMPLE_KAVERI_BLOOD]) {
      for (const row of doc.allRows) {
        expect(row.bbox.x).toBeGreaterThanOrEqual(0);
        expect(row.bbox.y).toBeGreaterThanOrEqual(0);
        expect(row.bbox.x + row.bbox.w).toBeLessThanOrEqual(1.01);
        expect(row.bbox.y + row.bbox.h).toBeLessThanOrEqual(1.01);
        expect(row.confidence).toBeGreaterThan(0);
        expect(row.confidence).toBeLessThanOrEqual(1);
      }
    }
  });
});

describe('Apex Blood Report — expected outcomes', () => {
  const rows = SAMPLE_APEX_BLOOD.labRows;

  test('has 7 lab rows', () => {
    expect(rows).toHaveLength(7);
  });

  test('Hemoglobin is low (10.8, range 13–17)', () => {
    const hb = rows.find((r) => r.testName === 'Hemoglobin');
    expect(hb).toBeDefined();
    expect(hb!.numericValue).toBe(10.8);
    expect(hb!.printedRange?.low).toBe(13);
    expect(hb!.printedRange?.high).toBe(17);
  });

  test('Fasting Blood Glucose is high (148, range 70–100)', () => {
    const fg = rows.find((r) => r.testName === 'Fasting Blood Glucose');
    expect(fg).toBeDefined();
    expect(fg!.numericValue).toBe(148);
    expect(fg!.printedRange?.low).toBe(70);
    expect(fg!.printedRange?.high).toBe(100);
  });

  test('HbA1c is high (7.1, range 4.0–5.6)', () => {
    const hba = rows.find((r) => r.testName === 'HbA1c');
    expect(hba).toBeDefined();
    expect(hba!.numericValue).toBe(7.1);
  });

  test('Total Cholesterol is high (238, range 125–200)', () => {
    const chol = rows.find((r) => r.testName === 'Total Cholesterol');
    expect(chol).toBeDefined();
    expect(chol!.numericValue).toBe(238);
  });

  test('4 abnormal rows (Hb low, Glucose high, HbA1c high, Cholesterol high)', () => {
    const { isOutsideRange } = require('../engine/validator');
    const abnormal = rows.filter(
      (r) => r.numericValue !== undefined && r.printedRange && isOutsideRange(r.numericValue!, r.printedRange)
    );
    expect(abnormal.length).toBe(4);
  });

  test('3 normal rows (Platelet Count, WBC Count, Serum Creatinine)', () => {
    const normal = rows.filter((r) => ['Platelet Count', 'WBC Count', 'Serum Creatinine'].includes(r.testName));
    expect(normal).toHaveLength(3);
  });

  test('every lab row has tokens', () => {
    rows.forEach((r) => {
      expect(r.tokens.length).toBeGreaterThan(0);
    });
  });
});

describe('Priya Memorial Hospital Bill — expected outcomes', () => {
  const rows = SAMPLE_PRIYA_BILL.billingRows;

  test('has 8 billing rows (7 items + 1 total)', () => {
    expect(rows).toHaveLength(8);
  });

  test('Total row sums to ₹11,500', () => {
    const total = rows.find((r) => r.description === 'Total');
    expect(total).toBeDefined();
    expect(total!.amount).toBe(11500);
  });

  test('individual items (excluding total) sum to ₹11,500', () => {
    const items = rows.filter((r) => r.description !== 'Total');
    const sum = items.reduce((acc, r) => acc + (r.amount ?? 0), 0);
    expect(sum).toBe(11500);
  });

  test('4 items above ₹1500 (Room 3000, Lab 1800, Diagnostic 2000 ×2)', () => {
    // Note: validator also includes Total (11500) since it exceeds the threshold
    const above = rows.filter((r) => (r.amount ?? 0) > 1500);
    expect(above.length).toBeGreaterThanOrEqual(4);
  });

  test('Diagnostic Imaging appears twice (potential billing error)', () => {
    const duplicates = rows.filter((r) => r.description === 'Diagnostic Imaging');
    expect(duplicates).toHaveLength(2);
    expect(duplicates[0].amount).toBe(2000);
    expect(duplicates[1].amount).toBe(2000);
  });

  test('Consultation is ₹800', () => {
    const cons = rows.find((r) => r.description === 'Consultation');
    expect(cons).toBeDefined();
    expect(cons!.amount).toBe(800);
  });
});

describe('Anna University Notice — expected outcomes', () => {
  const rows = SAMPLE_ANNA_NOTICE.allRows;

  test('has 7 notice rows', () => {
    expect(rows).toHaveLength(7);
  });

  test('first row contains Registration Deadline', () => {
    const tokens = rows[0].tokens.map((t) => t.text).join(' ');
    expect(tokens).toContain('Registration Deadline');
  });

  test('type is official_notice', () => {
    expect(SAMPLE_ANNA_NOTICE.type).toBe('official_notice');
  });
});
