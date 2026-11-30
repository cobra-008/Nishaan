// Nishan 2.0 — Priya Memorial Hospital Bill Tests
// Tests billing queries against SAMPLE_PRIYA_BILL.

import { parseCommand } from '../engine/parser';
import { validate, getDrawFindings, getRefuseFindings } from '../engine/validator';
import { SAMPLE_PRIYA_BILL } from '../data/sampleDocuments';
import { BillingRow } from '../engine/validator';

const billingRows = SAMPLE_PRIYA_BILL.billingRows as BillingRow[];
const allRows = SAMPLE_PRIYA_BILL.allRows;

describe('Priya Bill — amount_filter commands', () => {
  test('"Mark charges above 1500 rupees" flags line items above threshold', () => {
    const cmd = parseCommand('mark charges above 1500 rupees');
    expect(cmd.intent).toBe('amount_filter');
    expect(cmd.params.threshold).toBe(1500);
    const result = validate(cmd, [], billingRows, allRows, 'en-IN', 'hospital_bill');
    const draws = getDrawFindings(result);
    // Room (3000), Lab (1800), Diagnostic (2000) ×2, Total (11500) = 5 draws
    expect(draws.length).toBeGreaterThanOrEqual(4);
  });

  test('"Charges above 1500" flags Room (3000), Lab (1800), Diagnostic (2000) ×2', () => {
    const cmd = parseCommand('charges above 1500');
    const result = validate(cmd, [], billingRows, allRows, 'en-IN', 'hospital_bill');
    const draws = getDrawFindings(result);
    const labels = draws.map((d) => d.label ?? '');
    expect(labels.some((l) => l.includes('Room'))).toBe(true);
    expect(labels.some((l) => l.includes('Laboratory') || l.includes('Lab'))).toBe(true);
    expect(labels.filter((l) => l.includes('Diagnostic')).length).toBe(2);
  });

  test('"Mark charges above 1500" does NOT flag Consultation (₹800)', () => {
    const cmd = parseCommand('mark charges above 1500 rupees');
    const result = validate(cmd, [], billingRows, allRows, 'en-IN', 'hospital_bill');
    const draws = getDrawFindings(result);
    expect(draws.some((d) => d.label === 'Consultation')).toBe(false);
  });

  test('"Mark charges above 1500" does NOT flag Pharmacy (₹1250)', () => {
    const cmd = parseCommand('mark charges above 1500 rupees');
    const result = validate(cmd, [], billingRows, allRows, 'en-IN', 'hospital_bill');
    const draws = getDrawFindings(result);
    expect(draws.some((d) => d.label === 'Pharmacy')).toBe(false);
  });

  test('"Mark charges above 1500" does NOT flag Nursing Care (₹650)', () => {
    const cmd = parseCommand('mark charges above 1500 rupees');
    const result = validate(cmd, [], billingRows, allRows, 'en-IN', 'hospital_bill');
    const draws = getDrawFindings(result);
    expect(draws.some((d) => d.label === 'Nursing Care')).toBe(false);
  });

  test('reason text contains the threshold amount', () => {
    const cmd = parseCommand('mark charges above 1500 rupees');
    const result = validate(cmd, [], billingRows, allRows, 'en-IN', 'hospital_bill');
    getDrawFindings(result).forEach((f) => {
      expect(f.reason ?? '').toContain('1,500');
    });
  });
});

describe('Priya Bill — repeated_entry_group commands', () => {
  test('"Show duplicate entries" flags both Diagnostic Imaging rows', () => {
    const cmd = parseCommand('show duplicate entries');
    expect(cmd.intent).toBe('repeated_entry_group');
    const result = validate(cmd, [], billingRows, allRows, 'en-IN', 'hospital_bill');
    const draws = getDrawFindings(result);
    const diagnostics = draws.filter((d) => d.label === 'Diagnostic Imaging');
    expect(diagnostics.length).toBe(2);
  });

  test('"Show duplicate entries" does NOT flag unique items', () => {
    const cmd = parseCommand('show duplicate entries');
    const result = validate(cmd, [], billingRows, allRows, 'en-IN', 'hospital_bill');
    const draws = getDrawFindings(result);
    expect(draws.some((d) => d.label === 'Consultation')).toBe(false);
    expect(draws.some((d) => d.label === 'Room Charges')).toBe(false);
  });

  test('duplicate reason mentions number of occurrences', () => {
    const cmd = parseCommand('show duplicate entries');
    const result = validate(cmd, [], billingRows, allRows, 'en-IN', 'hospital_bill');
    getDrawFindings(result).forEach((f) => {
      expect(f.reason ?? '').toContain('2 times');
    });
  });
});

describe('Priya Bill — guidance text', () => {
  test('English guidance says "Review at billing desk" for billing findings', () => {
    const cmd = parseCommand('mark charges above 1000');
    const result = validate(cmd, [], billingRows, allRows, 'en-IN');
    getDrawFindings(result).forEach((f) => {
      expect(f.guidance).toBe('Review at billing desk.');
    });
  });
});

describe('Priya Bill — document incompatibility', () => {
  test('range check command on hospital bill is refused', () => {
    const cmd = parseCommand('highlight all values outside reference range');
    const result = validate(cmd, [], billingRows, allRows, 'en-IN', 'hospital_bill');
    expect(result.drawCount).toBe(0);
    expect(result.refuseCount).toBe(1);
    expect(result.findings[0].refusalMessage ?? '').toContain('hospital bill');
  });
});
