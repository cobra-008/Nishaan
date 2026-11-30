// Regression Tests: Nishan Document Intelligence & Natural Language Engine
// Validates:
// 1. Natural language intent understanding (English, Hindi, Hinglish, Tamil, Tanglish)
// 2. Value-only isolation ("only hemoglobin value", "sugar value mattum highlight pannu")
// 3. Directional range checking ("show everything above the printed reference range")
// 4. Conversation context & exclusions ("remove cholesterol from the highlights")
// 5. Revision & reset ("actually, show only hemoglobin")
// 6. Including reference range ("show glucose along with its reference range")
// 7. Dynamic instruction suggestions (blood report vs hospital bill separation)
// 8. Document incompatibility refusal handling
// 9. Document recognition from actual OCR evidence

import { parseCommand, formatConfirmationText } from '../engine/parser';
import { validate, getDrawFindings } from '../engine/validator';
import { getDynamicSuggestions, getNoMatchSuggestions } from '../engine/suggestions';
import { OcrProvider } from '../providers/OcrProvider';
import { SAMPLE_BLOOD_REPORT, SAMPLE_HOSPITAL_BILL } from '../data/sampleDocuments';

describe('Document Intelligence - Conversational & Natural Language Queries', () => {
  test('parses "only hemoglobin value" as isolate_value_only', () => {
    const cmd = parseCommand('only hemoglobin value');
    expect(cmd.intent).toBe('isolate_value_only');
    expect(cmd.params.searchTerm).toBe('hemoglobin');
    expect(cmd.params.isolateValueOnly).toBe(true);

    const val = validate(cmd, SAMPLE_BLOOD_REPORT.labRows, [], SAMPLE_BLOOD_REPORT.allRows, 'en-IN', 'blood_report');
    expect(val.drawCount).toBe(1);
    expect(val.findings[0].label).toContain('Hemoglobin');
    expect(val.findings[0].value).toContain('13.8 g/dL');
    expect(val.findings[0].bbox.w).toBeLessThan(0.4); // Narrowed bbox for value-only
  });

  test('parses "Highlight hemoglobin value only."', () => {
    const cmd = parseCommand('Highlight hemoglobin value only.');
    expect(cmd.intent).toBe('isolate_value_only');
    expect(cmd.params.searchTerm).toBe('hemoglobin');

    const val = validate(cmd, SAMPLE_BLOOD_REPORT.labRows, [], SAMPLE_BLOOD_REPORT.allRows, 'en-IN', 'blood_report');
    expect(val.drawCount).toBe(1);
    expect(val.findings[0].label).toContain('Hemoglobin');
  });

  test('parses Tanglish "Sugar value mattum highlight pannu."', () => {
    const cmd = parseCommand('Sugar value mattum highlight pannu.');
    expect(cmd.intent).toBe('isolate_value_only');
    expect(cmd.params.searchTerm).toBe('sugar');

    const val = validate(cmd, SAMPLE_BLOOD_REPORT.labRows, [], SAMPLE_BLOOD_REPORT.allRows, 'ta-IN', 'blood_report');
    expect(val.drawCount).toBe(1);
    expect(val.findings[0].label).toContain('Fasting Glucose');
    expect(val.findings[0].value).toContain('126 mg/dL');
  });

  test('parses Hinglish "Sirf hemoglobin value dikhao"', () => {
    const cmd = parseCommand('Sirf hemoglobin value dikhao');
    expect(cmd.intent).toBe('isolate_value_only');
    expect(cmd.params.searchTerm).toBe('hemoglobin');

    const val = validate(cmd, SAMPLE_BLOOD_REPORT.labRows, [], SAMPLE_BLOOD_REPORT.allRows, 'hi-IN', 'blood_report');
    expect(val.drawCount).toBe(1);
    expect(val.findings[0].label).toContain('Hemoglobin');
  });

  test('parses "Show everything above the printed reference range."', () => {
    const cmd = parseCommand('Show everything above the printed reference range.');
    expect(cmd.intent).toBe('range_check');
    expect(cmd.params.direction).toBe('above');

    const val = validate(cmd, SAMPLE_BLOOD_REPORT.labRows, [], SAMPLE_BLOOD_REPORT.allRows, 'en-IN', 'blood_report');
    expect(val.drawCount).toBeGreaterThan(0);
    // Glucose is 126 (normal 70-100) -> above!
    const glucose = val.findings.find(f => f.label === 'Fasting Glucose');
    expect(glucose).toBeDefined();
    expect(glucose?.reason).toContain('Above printed range');
  });

  test('parses "Remove glucose from the highlights."', () => {
    const cmd = parseCommand('Remove glucose from the highlights.');
    expect(cmd.intent).toBe('remove_highlight');
    expect(cmd.params.exclusions).toContain('glucose');

    // Simulate an initial range_check that flagged multiple tests
    const initialCmd = parseCommand('abnormal values');
    const initialVal = validate(initialCmd, SAMPLE_BLOOD_REPORT.labRows, [], SAMPLE_BLOOD_REPORT.allRows, 'en-IN', 'blood_report');
    expect(initialVal.drawCount).toBe(2); // Fasting Glucose & HbA1c

    // Now remove glucose from the active highlights
    const removedVal = validate(
      cmd,
      SAMPLE_BLOOD_REPORT.labRows,
      [],
      SAMPLE_BLOOD_REPORT.allRows,
      'en-IN',
      'blood_report',
      initialVal.findings
    );
    expect(removedVal.drawCount).toBe(1);
    const glucose = removedVal.findings.find(f => f.label === 'Fasting Glucose');
    expect(glucose).toBeUndefined();
    // HbA1c should still be present
    expect(removedVal.findings.find(f => f.label === 'HbA1c')).toBeDefined();
  });

  test('parses "Actually, show only hemoglobin."', () => {
    const cmd = parseCommand('Actually, show only hemoglobin.');
    expect(cmd.intent).toBe('reset_to');
    expect(cmd.params.searchTerm).toBe('hemoglobin');

    const val = validate(cmd, SAMPLE_BLOOD_REPORT.labRows, [], SAMPLE_BLOOD_REPORT.allRows, 'en-IN', 'blood_report');
    expect(val.drawCount).toBe(1);
    expect(val.findings[0].label).toContain('Hemoglobin');
    expect(val.findings[0].value).toContain('13.8 g/dL');
  });

  test('parses "Show glucose along with its reference range."', () => {
    const cmd = parseCommand('Show glucose along with its reference range.');
    expect(cmd.intent).toBe('include_range');
    expect(cmd.params.searchTerm).toBe('glucose');

    const val = validate(cmd, SAMPLE_BLOOD_REPORT.labRows, [], SAMPLE_BLOOD_REPORT.allRows, 'en-IN', 'blood_report');
    expect(val.drawCount).toBe(1);
    expect(val.findings[0].label).toContain('Fasting Glucose & Reference Range');
    expect(val.findings[0].value).toContain('70');
  });
});

describe('Document Recognition & Mock Evidence Extraction', () => {
  test('identifies blood report documentType and preserves rows', () => {
    const res = OcrProvider.getMockResult('sample://kaveri-blood-report');
    expect(res.documentType).toBe('blood_report');
    expect(res.labRows.length).toBeGreaterThan(0);
    expect(res.availableEntities).toContain('Hemoglobin');
    expect(res.availableEntities).toContain('Fasting Glucose');
    expect(res.availableEntities).toContain('Total Cholesterol');
  });

  test('identifies hospital bill documentType and preserves rows', () => {
    const res = OcrProvider.getMockResult('sample://sri-balaji-hospital-bill');
    expect(res.documentType).toBe('hospital_bill');
    expect(res.billingRows.length).toBeGreaterThan(0);
    expect(res.availableEntities.some(e => e.includes('Consultation Fee'))).toBe(true);
  });
});

describe('Dynamic Instruction Suggestions', () => {
  test('never displays hospital billing suggestions for blood reports', () => {
    const bloodRes = OcrProvider.getMockResult('sample://kaveri-blood-report');
    const suggestions = getDynamicSuggestions(
      bloodRes.documentType,
      bloodRes.availableEntities,
      bloodRes.labRows,
      bloodRes.billingRows
    );

    expect(suggestions).toContain('Values outside reference range');
    expect(suggestions.some(s => s.toLowerCase().includes('charge'))).toBe(false);
    expect(suggestions.some(s => s.toLowerCase().includes('duplicate'))).toBe(false);
    expect(suggestions.some(s => s.includes('Hemoglobin'))).toBe(true);
  });

  test('never displays laboratory range suggestions for hospital bills', () => {
    const billRes = OcrProvider.getMockResult('sample://sri-balaji-hospital-bill');
    const suggestions = getDynamicSuggestions(
      billRes.documentType,
      billRes.availableEntities,
      billRes.labRows,
      billRes.billingRows
    );

    expect(suggestions.some(s => s.toLowerCase().includes('reference range'))).toBe(false);
    expect(suggestions.some(s => s.toLowerCase().includes('abnormal'))).toBe(false);
    expect(suggestions.some(s => s.toLowerCase().includes('charges above'))).toBe(true);
    expect(suggestions.some(s => s.toLowerCase().includes('duplicate'))).toBe(true);
  });

  test('generates no-match suggestions from actual extracted document entities', () => {
    const bloodRes = OcrProvider.getMockResult('sample://kaveri-blood-report');
    const noMatch = getNoMatchSuggestions(bloodRes.documentType, bloodRes.availableEntities);

    expect(noMatch).toContain('Hemoglobin');
    expect(noMatch).toContain('Fasting Glucose');
    expect(noMatch).not.toContain('General Findings'); // Not a generic section heading!
  });
});

describe('Document Incompatibility Protection', () => {
  test('strictly refuses billing commands on blood test reports', () => {
    const cmd = parseCommand('charges above 1500');
    const val = validate(cmd, SAMPLE_BLOOD_REPORT.labRows, [], SAMPLE_BLOOD_REPORT.allRows, 'en-IN', 'blood_report');
    expect(val.drawCount).toBe(0);
    expect(val.refuseCount).toBe(1);
    expect(val.findings[0].refusalMessage).toContain('blood test report with no billing charges');
  });

  test('strictly refuses range check commands on hospital bills', () => {
    const cmd = parseCommand('highlight all values outside reference range');
    const val = validate(cmd, [], SAMPLE_HOSPITAL_BILL.billingRows, SAMPLE_HOSPITAL_BILL.allRows, 'en-IN', 'hospital_bill');
    expect(val.drawCount).toBe(0);
    expect(val.refuseCount).toBe(1);
    expect(val.findings[0].refusalMessage).toContain('hospital bill with no laboratory reference ranges');
  });
});
