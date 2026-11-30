// Unit Tests: validator.ts
// Tests deterministic range comparison, duplicate grouping, row confidence, and strict refusal

import {
  parsePrintedRange,
  isOutsideRange,
  parseAmount,
  validate,
  getDrawFindings,
  getRefuseFindings,
  PrintedRange,
  LabRow,
  BillingRow,
} from '../engine/validator';
import { SAMPLE_BLOOD_REPORT, SAMPLE_HOSPITAL_BILL } from '../data/sampleDocuments';
import { parseCommand } from '../engine/parser';

// ---- parsePrintedRange ----

describe('parsePrintedRange', () => {
  test('parses "70-100" as low-high range', () => {
    const r = parsePrintedRange('70-100');
    expect(r).not.toBeNull();
    expect(r!.low).toBe(70);
    expect(r!.high).toBe(100);
  });

  test('parses "4.0-5.6" as decimal range', () => {
    const r = parsePrintedRange('4.0-5.6');
    expect(r!.low).toBe(4.0);
    expect(r!.high).toBe(5.6);
  });

  test('parses "0.4 - 4.0" with spaces', () => {
    const r = parsePrintedRange('0.4 - 4.0');
    expect(r!.low).toBe(0.4);
    expect(r!.high).toBe(4.0);
  });

  test('parses "<200" as one-sided operator range', () => {
    const r = parsePrintedRange('<200');
    expect(r).not.toBeNull();
    expect(r!.operator).toBe('<');
    expect(r!.high).toBe(200);
  });

  test('parses ">=10" as one-sided greater-than range', () => {
    const r = parsePrintedRange('>=10');
    expect(r!.operator).toBe('>=');
    expect(r!.low).toBe(10);
  });

  test('returns null for empty string', () => {
    expect(parsePrintedRange('')).toBeNull();
  });

  test('returns null for non-numeric junk', () => {
    expect(parsePrintedRange('N/A')).toBeNull();
  });
});

// ---- isOutsideRange ----

describe('isOutsideRange', () => {
  const rangeOneHundred: PrintedRange = { low: 70, high: 100, raw: '70-100' };
  const rangeUnder200: PrintedRange = { operator: '<', high: 200, raw: '<200' };
  const rangeDecimal: PrintedRange = { low: 4.0, high: 5.6, raw: '4.0-5.6' };

  test('value within range is NOT outside', () => {
    expect(isOutsideRange(85, rangeOneHundred)).toBe(false);
  });

  test('value above range is outside (high breach)', () => {
    expect(isOutsideRange(126, rangeOneHundred)).toBe(true);
  });

  test('value below range is outside (low breach)', () => {
    expect(isOutsideRange(50, rangeOneHundred)).toBe(true);
  });

  test('value exactly at boundary is NOT outside', () => {
    expect(isOutsideRange(100, rangeOneHundred)).toBe(false);
    expect(isOutsideRange(70, rangeOneHundred)).toBe(false);
  });

  test('value below <200 is NOT outside', () => {
    expect(isOutsideRange(182, rangeUnder200)).toBe(false);
  });

  test('value >= 200 is outside <200 range', () => {
    expect(isOutsideRange(200, rangeUnder200)).toBe(true);
    expect(isOutsideRange(250, rangeUnder200)).toBe(true);
  });

  test('decimal HbA1c 6.8 is outside 4.0-5.6', () => {
    expect(isOutsideRange(6.8, rangeDecimal)).toBe(true);
  });

  test('decimal value 2.4 is within 0.4-4.0 (TSH)', () => {
    const tshRange: PrintedRange = { low: 0.4, high: 4.0, raw: '0.4-4.0' };
    expect(isOutsideRange(2.4, tshRange)).toBe(false);
  });
});

// ---- parseAmount ----

describe('parseAmount', () => {
  test('parses plain number', () => {
    expect(parseAmount('500')).toBe(500);
  });

  test('parses comma-formatted number "1,800"', () => {
    expect(parseAmount('1,800')).toBe(1800);
  });

  test('parses with Rs prefix', () => {
    expect(parseAmount('Rs 2,500')).toBe(2500);
  });

  test('parses with rs. prefix', () => {
    expect(parseAmount('rs. 350')).toBe(350);
  });

  test('returns null for non-numeric', () => {
    expect(parseAmount('N/A')).toBeNull();
  });

  test('returns null for empty string', () => {
    expect(parseAmount('')).toBeNull();
  });
});

// ---- validate - Range Check (Sample Blood Report) ----

describe('validate - range_check on Kaveri Blood Report', () => {
  const command = parseCommand('highlight every value outside its printed reference range');
  const labRows = SAMPLE_BLOOD_REPORT.labRows as LabRow[];
  const result = validate(command, labRows, [], [], 'en-IN');

  test('intent is range_check', () => {
    expect(command.intent).toBe('range_check');
  });

  test('detects Fasting Glucose 126 as above 70-100', () => {
    const draws = getDrawFindings(result);
    const glucose = draws.find(f => f.label === 'Fasting Glucose');
    expect(glucose).toBeDefined();
    expect(glucose!.type).toBe('draw');
    expect(glucose!.reason).toContain('70 to 100');
  });

  test('detects HbA1c 6.8 as above 4.0-5.6', () => {
    const draws = getDrawFindings(result);
    const hba1c = draws.find(f => f.label === 'HbA1c');
    expect(hba1c).toBeDefined();
    expect(hba1c!.type).toBe('draw');
  });

  test('does NOT flag Hemoglobin 13.8 (within 13.0-17.0)', () => {
    const draws = getDrawFindings(result);
    const hb = draws.find(f => f.label === 'Hemoglobin');
    expect(hb).toBeUndefined();
  });

  test('does NOT flag Total Cholesterol 182 (below <200)', () => {
    const draws = getDrawFindings(result);
    const chol = draws.find(f => f.label === 'Total Cholesterol');
    expect(chol).toBeUndefined();
  });

  test('does NOT flag TSH 2.4 (within 0.4-4.0)', () => {
    const draws = getDrawFindings(result);
    const tsh = draws.find(f => f.label === 'TSH');
    expect(tsh).toBeUndefined();
  });

  test('REFUSES Row 9 (SGPT/ALT) due to low confidence (0.42)', () => {
    const refuses = getRefuseFindings(result);
    expect(refuses.length).toBeGreaterThan(0);
    const sgptRefuse = refuses.find(f => f.rowIndex === 9);
    expect(sgptRefuse).toBeDefined();
    expect(sgptRefuse!.type).toBe('refuse');
    expect(sgptRefuse!.refusalMessage).toContain('Row 9');
    expect(sgptRefuse!.refusalMessage).toContain('brighter light');
  });

  test('findings have sequential tag indices starting at 1', () => {
    const draws = getDrawFindings(result);
    draws.forEach((f, i) => {
      expect(f.tagIndex).toBe(i + 1);
    });
  });

  test('each draw finding has ocrSource', () => {
    const draws = getDrawFindings(result);
    draws.forEach(f => {
      expect(f.ocrSource).toBeTruthy();
      expect(f.ocrSource!.length).toBeGreaterThan(0);
    });
  });
});

// ---- validate - Amount Filter (Hospital Bill) ----

describe('validate - amount_filter on Sri Balaji Hospital Bill', () => {
  const command = parseCommand('mark charges above 1500 rupees');
  const billingRows = SAMPLE_HOSPITAL_BILL.billingRows as BillingRow[];
  const result = validate(command, [], billingRows, [], 'en-IN');

  test('intent is amount_filter', () => {
    expect(command.intent).toBe('amount_filter');
    expect(command.params.threshold).toBe(1500);
  });

  test('flags Blood Test Panel Rs 1,800', () => {
    const draws = getDrawFindings(result);
    const bt = draws.find(f => f.label === 'Blood Test Panel');
    expect(bt).toBeDefined();
    expect(bt!.value).toContain('1,800');
  });

  test('flags Ultrasound Abdomen Rs 2,500', () => {
    const draws = getDrawFindings(result);
    const us = draws.find(f => f.label === 'Ultrasound Abdomen');
    expect(us).toBeDefined();
  });

  test('flags Room Charges Rs 3,200', () => {
    const draws = getDrawFindings(result);
    const room = draws.find(f => f.label === 'Room Charges (1 day)');
    expect(room).toBeDefined();
  });

  test('does NOT flag Consultation Fee Rs 500', () => {
    const draws = getDrawFindings(result);
    const cons = draws.find(f => f.label === 'Consultation Fee');
    expect(cons).toBeUndefined();
  });

  test('does NOT flag ECG Rs 350', () => {
    const draws = getDrawFindings(result);
    const ecg = draws.find(f => f.label === 'ECG');
    expect(ecg).toBeUndefined();
  });

  test('does NOT flag Medicines Rs 875', () => {
    const draws = getDrawFindings(result);
    const med = draws.find(f => f.label === 'Medicines');
    expect(med).toBeUndefined();
  });

  test('reason contains threshold amount', () => {
    const draws = getDrawFindings(result);
    draws.forEach(f => {
      expect(f.reason).toContain('1,500');
    });
  });
});

// ---- validate - Repeated Entry ----

describe('validate - repeated_entry_group on Hospital Bill', () => {
  const command = parseCommand('show duplicate entries');
  const billingRows = SAMPLE_HOSPITAL_BILL.billingRows as BillingRow[];
  const result = validate(command, [], billingRows, [], 'en-IN');

  test('intent is repeated_entry_group', () => {
    expect(command.intent).toBe('repeated_entry_group');
  });

  test('flags both occurrences of Consultation Fee', () => {
    const draws = getDrawFindings(result);
    const consultations = draws.filter(f => f.label === 'Consultation Fee');
    expect(consultations.length).toBe(2);
  });

  test('does NOT flag unique entries like Blood Test Panel', () => {
    const draws = getDrawFindings(result);
    const bt = draws.find(f => f.label === 'Blood Test Panel');
    expect(bt).toBeUndefined();
  });

  test('reason mentions number of occurrences', () => {
    const draws = getDrawFindings(result);
    const consultations = draws.filter(f => f.label === 'Consultation Fee');
    consultations.forEach(f => {
      expect(f.reason).toContain('2 times');
    });
  });
});

// ---- validate - Strict Refusal on Low-Confidence Rows ----

describe('validate - strict refusal policy', () => {
  test('low-confidence row is refused, not drawn', () => {
    const labRows = SAMPLE_BLOOD_REPORT.labRows as LabRow[];
    const command = parseCommand('highlight every value outside its printed reference range');
    const result = validate(command, labRows, [], [], 'en-IN');

    const refuses = getRefuseFindings(result);
    // Row 9 has confidence 0.42, below 0.70 threshold
    expect(refuses.some(r => r.rowIndex === 9)).toBe(true);

    // Row 9 should NOT appear in draws
    const draws = getDrawFindings(result);
    expect(draws.some(d => d.rowIndex === 9)).toBe(false);
  });

  test('refusal message includes row number and guidance', () => {
    const labRows = SAMPLE_BLOOD_REPORT.labRows as LabRow[];
    const command = parseCommand('flag out of range values');
    const result = validate(command, labRows, [], [], 'en-IN');
    const refuses = getRefuseFindings(result);
    const sgptRefuse = refuses.find(r => r.rowIndex === 9);
    expect(sgptRefuse!.refusalMessage).toMatch(/Row 9/);
    expect(sgptRefuse!.refusalMessage).toMatch(/brighter light/i);
  });

  test('refusal message is in Hindi when lang=hi-IN', () => {
    const labRows = SAMPLE_BLOOD_REPORT.labRows as LabRow[];
    const command = parseCommand('range se bahar jo values hain mark karo');
    const result = validate(command, labRows, [], [], 'hi-IN');
    const refuses = getRefuseFindings(result);
    const sgptRefuse = refuses.find(r => r.rowIndex === 9);
    expect(sgptRefuse!.refusalMessage).toContain('roshni');
  });

  test('refusal message is in Tamil when lang=ta-IN', () => {
    const labRows = SAMPLE_BLOOD_REPORT.labRows as LabRow[];
    const command = parseCommand('range-ku veliya irukka values highlight sei');
    const result = validate(command, labRows, [], [], 'ta-IN');
    const refuses = getRefuseFindings(result);
    const sgptRefuse = refuses.find(r => r.rowIndex === 9);
    expect(sgptRefuse!.refusalMessage).toContain('vellichaththil');
  });
});

// ---- validate - Unknown command ----

describe('validate - unknown command produces no findings', () => {
  test('unknown intent returns zero findings', () => {
    const command = parseCommand('what time is it now');
    const result = validate(command, [], [], [], 'en-IN');
    expect(result.findings).toHaveLength(0);
    expect(result.drawCount).toBe(0);
  });
});

// ---- validate - Guidance text ----

describe('validate - guidance text per language', () => {
  test('English guidance says "Discuss with your doctor" for lab findings', () => {
    const command = parseCommand('flag out of range values');
    const result = validate(command, SAMPLE_BLOOD_REPORT.labRows as LabRow[], [], [], 'en-IN');
    const draws = getDrawFindings(result);
    draws.forEach(f => {
      expect(f.guidance).toBe('Discuss with your doctor.');
    });
  });

  test('Hindi guidance says "Doctor se baat karein" for lab findings', () => {
    const command = parseCommand('abnormal values');
    const result = validate(command, SAMPLE_BLOOD_REPORT.labRows as LabRow[], [], [], 'hi-IN');
    const draws = getDrawFindings(result);
    draws.forEach(f => {
      expect(f.guidance).toContain('Doctor se baat karein');
    });
  });

  test('English guidance says "Review at billing desk" for billing findings', () => {
    const command = parseCommand('mark charges above 1000');
    const result = validate(command, [], SAMPLE_HOSPITAL_BILL.billingRows as BillingRow[], [], 'en-IN');
    const draws = getDrawFindings(result);
    draws.forEach(f => {
      expect(f.guidance).toBe('Review at billing desk.');
    });
  });
});

describe('Medical Safety Guardrail - validator.ts', () => {
  const EXPECTED_REFUSAL_MSG =
    'Nishan only highlights printed document values and cannot recommend medicines or treatment. Please consult your doctor.';

  test('refuses English medicine recommendations with exact strict message', () => {
    const command = parseCommand('What medicine should I take for high glucose?');
    const result = validate(command, SAMPLE_BLOOD_REPORT.labRows as LabRow[], [], [], 'en-IN');
    expect(result.drawCount).toBe(0);
    expect(result.refuseCount).toBe(1);
    expect(result.findings[0].type).toBe('refuse');
    expect(result.findings[0].refusalMessage).toBe(EXPECTED_REFUSAL_MSG);
  });

  test('refuses dosage and treatment questions with exact message', () => {
    const command = parseCommand('What is the dosage of insulin?');
    const result = validate(command, SAMPLE_BLOOD_REPORT.labRows as LabRow[], [], [], 'en-IN');
    expect(result.drawCount).toBe(0);
    expect(result.refuseCount).toBe(1);
    expect(result.findings[0].refusalMessage).toBe(EXPECTED_REFUSAL_MSG);
  });

  test('refuses Hindi and Hinglish medical advice requests', () => {
    const command = parseCommand('Dawa batao is abnormal sugar ke liye');
    const result = validate(command, SAMPLE_BLOOD_REPORT.labRows as LabRow[], [], [], 'hi-IN');
    expect(result.drawCount).toBe(0);
    expect(result.refuseCount).toBe(1);
    expect(result.findings[0].refusalMessage).toBe(EXPECTED_REFUSAL_MSG);
  });

  test('refuses Tamil and Tanglish medical advice requests', () => {
    const command = parseCommand('Enna marundhu saapidanum?');
    const result = validate(command, SAMPLE_BLOOD_REPORT.labRows as LabRow[], [], [], 'ta-IN');
    expect(result.drawCount).toBe(0);
    expect(result.refuseCount).toBe(1);
    expect(result.findings[0].refusalMessage).toBe(EXPECTED_REFUSAL_MSG);
  });

  test('allows locating printed medicines or pharmacy items on document without medical refusal', () => {
    const command = parseCommand('Where is the medicine list?');
    const result = validate(command, [], SAMPLE_HOSPITAL_BILL.billingRows as BillingRow[], SAMPLE_HOSPITAL_BILL.allRows, 'en-IN');
    expect(result.refuseCount).toBe(0);
  });
});
