// Nishan 2.0 — Apex Blood Report NLP Command Tests
// Tests all required natural-language commands from spec §15 against SAMPLE_APEX_BLOOD.

import { parseCommand } from '../engine/parser';
import { validate, getDrawFindings, getRefuseFindings } from '../engine/validator';
import { SAMPLE_APEX_BLOOD } from '../data/sampleDocuments';
import { LabRow } from '../engine/validator';

const labRows = SAMPLE_APEX_BLOOD.labRows as LabRow[];
const allRows = SAMPLE_APEX_BLOOD.allRows;

describe('Apex Blood Report — range_check commands', () => {
  test('"Show values outside the reference range" flags 4 abnormal', () => {
    const cmd = parseCommand('Show values outside the reference range');
    const result = validate(cmd, labRows, [], allRows, 'en-IN', 'blood_report');
    const draws = getDrawFindings(result);
    expect(draws.length).toBe(4);
    const labels = draws.map((d) => d.label ?? '');
    expect(labels.some((l) => l.includes('Hemoglobin'))).toBe(true);
    expect(labels.some((l) => l.includes('Fasting Blood Glucose') || l.includes('Glucose'))).toBe(true);
    expect(labels.some((l) => l.includes('HbA1c'))).toBe(true);
    expect(labels.some((l) => l.includes('Cholesterol'))).toBe(true);
  });

  test('"Abnormal values" flags Hemoglobin as below reference range', () => {
    const cmd = parseCommand('abnormal values');
    const result = validate(cmd, labRows, [], allRows, 'hi-IN', 'blood_report');
    const draws = getDrawFindings(result);
    const hb = draws.find((d) => (d.label ?? '').includes('Hemoglobin'));
    expect(hb).toBeDefined();
    // Hemoglobin 10.8 is below 13–17 → reason contains a "below/kam" indicator
    expect(hb!.reason ?? '').toMatch(/below|kam|low|se kam/i);
  });

  test('"Show everything above the printed reference range" flags 3 high', () => {
    const cmd = parseCommand('Show everything above the printed reference range');
    expect(cmd.params.direction).toBe('above');
    const result = validate(cmd, labRows, [], allRows, 'en-IN', 'blood_report');
    const draws = getDrawFindings(result);
    expect(draws.length).toBe(3); // Glucose, HbA1c, Cholesterol
  });

  test('"Show everything below the printed reference range" flags Hemoglobin only', () => {
    const cmd = parseCommand('Show everything below the printed reference range');
    expect(cmd.params.direction).toBe('below');
    const result = validate(cmd, labRows, [], allRows, 'en-IN', 'blood_report');
    const draws = getDrawFindings(result);
    expect(draws.length).toBe(1);
    expect(draws[0].label ?? '').toContain('Hemoglobin');
  });
});

describe('Apex Blood Report — isolate_value_only commands', () => {
  test('"Only hemoglobin value" isolates Hemoglobin with value 10.8 g/dL', () => {
    const cmd = parseCommand('only hemoglobin value');
    expect(cmd.intent).toBe('isolate_value_only');
    const result = validate(cmd, labRows, [], allRows, 'en-IN', 'blood_report');
    expect(result.drawCount).toBe(1);
    expect(result.findings[0].label ?? '').toContain('Hemoglobin');
    expect(result.findings[0].value ?? '').toContain('10.8');
  });

  test('Tamil "Sugar value mattum highlight pannu" isolates Fasting Blood Glucose', () => {
    const cmd = parseCommand('Sugar value mattum highlight pannu');
    expect(cmd.intent).toBe('isolate_value_only');
    const result = validate(cmd, labRows, [], allRows, 'ta-IN', 'blood_report');
    expect(result.drawCount).toBe(1);
    expect(result.findings[0].label ?? '').toContain('Glucose');
    expect(result.findings[0].value ?? '').toContain('148');
  });

  test('"Sirf HbA1c dikhao" (Hinglish) isolates HbA1c', () => {
    const cmd = parseCommand('Sirf HbA1c dikhao');
    expect(cmd.intent).toBe('isolate_value_only');
    const result = validate(cmd, labRows, [], allRows, 'hi-IN', 'blood_report');
    expect(result.drawCount).toBe(1);
    expect(result.findings[0].label ?? '').toContain('HbA1c');
  });
});

describe('Apex Blood Report — conversational remove / reset', () => {
  test('"Remove glucose from highlights" removes Glucose, keeps others', () => {
    // First, run full range check
    const initialCmd = parseCommand('abnormal values');
    const initialResult = validate(initialCmd, labRows, [], allRows, 'en-IN', 'blood_report');
    expect(initialResult.drawCount).toBe(4);

    // Now remove glucose
    const removeCmd = parseCommand('Remove glucose from the highlights');
    expect(removeCmd.intent).toBe('remove_highlight');
    const updated = validate(removeCmd, labRows, [], allRows, 'en-IN', 'blood_report', initialResult.findings);
    expect(updated.drawCount).toBe(3);
    const labels = getDrawFindings(updated).map((f) => f.label ?? '');
    expect(labels.some((l) => l.toLowerCase().includes('glucose'))).toBe(false);
    expect(labels.some((l) => l.includes('Hemoglobin'))).toBe(true);
  });

  test('"Actually, show only hemoglobin" resets to 1 finding', () => {
    const cmd = parseCommand('Actually, show only hemoglobin');
    expect(cmd.intent).toBe('reset_to');
    const result = validate(cmd, labRows, [], allRows, 'en-IN', 'blood_report');
    expect(result.drawCount).toBe(1);
    expect(result.findings[0].label ?? '').toContain('Hemoglobin');
    expect(result.findings[0].value ?? '').toContain('10.8');
  });
});

describe('Apex Blood Report — include_range command', () => {
  test('"Show glucose along with its reference range" includes range in finding', () => {
    const cmd = parseCommand('Show glucose along with its reference range');
    expect(cmd.intent).toBe('include_range');
    const result = validate(cmd, labRows, [], allRows, 'en-IN', 'blood_report');
    expect(result.drawCount).toBe(1);
    expect(result.findings[0].value ?? '').toContain('70');
  });
});

describe('Apex Blood Report — guidance text', () => {
  test('English guidance says "Discuss with your doctor" for lab findings', () => {
    const cmd = parseCommand('flag out of range values');
    const result = validate(cmd, labRows, [], allRows, 'en-IN');
    getDrawFindings(result).forEach((f) => {
      expect(f.guidance).toBe('Discuss with your doctor.');
    });
  });

  test('Hindi guidance uses Doctor se baat karein', () => {
    const cmd = parseCommand('abnormal values');
    const result = validate(cmd, labRows, [], allRows, 'hi-IN');
    getDrawFindings(result).forEach((f) => {
      expect(f.guidance).toContain('Doctor se baat karein');
    });
  });
});

describe('Apex Blood Report — document incompatibility', () => {
  test('billing command on blood report is refused', () => {
    const cmd = parseCommand('charges above 1500');
    const result = validate(cmd, labRows, [], allRows, 'en-IN', 'blood_report');
    expect(result.drawCount).toBe(0);
    expect(result.refuseCount).toBe(1);
    expect(result.findings[0].refusalMessage ?? '').toContain('blood test report');
  });
});
