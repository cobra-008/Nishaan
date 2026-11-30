import { parseCommand, parseCommandWithFallback } from '../engine/parser';
import { validate } from '../engine/validator';
import { SAMPLE_APEX_BLOOD, SAMPLE_PRIYA_BILL } from '../data/sampleDocuments';

describe('Runtime Integration Regression Tests', () => {
  test('Blood Report — all required commands and entities', async () => {
    const labRows = SAMPLE_APEX_BLOOD.labRows;
    const allRows = SAMPLE_APEX_BLOOD.allRows;
    const tokens = SAMPLE_APEX_BLOOD.allRows.flatMap((r) => r.tokens.map((t) => t.text));
    const entities = SAMPLE_APEX_BLOOD.labRows.map((r) => r.testName);

    // 1. Abnormal values: 4 rows
    const cmdAbnormal = await parseCommandWithFallback('abnormal values', tokens, entities, 'blood_report');
    const resAbnormal = validate(cmdAbnormal, labRows, [], allRows, 'en-IN', 'blood_report');
    expect(resAbnormal.drawCount).toBe(4);

    // 2. High values: 3 rows
    const cmdHigh = await parseCommandWithFallback('high values', tokens, entities, 'blood_report');
    const resHigh = validate(cmdHigh, labRows, [], allRows, 'en-IN', 'blood_report');
    expect(resHigh.drawCount).toBe(3);

    // 3. Low values: 1 row
    const cmdLow = await parseCommandWithFallback('low values', tokens, entities, 'blood_report');
    const resLow = validate(cmdLow, labRows, [], allRows, 'en-IN', 'blood_report');
    expect(resLow.drawCount).toBe(1);

    // 4. Hemoglobin: 1 row
    const cmdHb = await parseCommandWithFallback('Hemoglobin', tokens, entities, 'blood_report');
    const resHb = validate(cmdHb, labRows, [], allRows, 'en-IN', 'blood_report');
    expect(resHb.drawCount).toBe(1);

    // 5. Glucose and cholesterol: 2 rows
    const cmdBoth = await parseCommandWithFallback('glucose and cholesterol', tokens, entities, 'blood_report');
    const resBoth = validate(cmdBoth, labRows, [], allRows, 'en-IN', 'blood_report');
    expect(resBoth.drawCount).toBe(2);
  });

  test('Hospital Bill — all required commands and entities', async () => {
    const billingRows = SAMPLE_PRIYA_BILL.billingRows;
    const allRows = SAMPLE_PRIYA_BILL.allRows;
    const tokens = SAMPLE_PRIYA_BILL.allRows.flatMap((r) => r.tokens.map((t) => t.text));
    const entities = SAMPLE_PRIYA_BILL.billingRows.map((r) => r.description);

    // 1. Charges above ₹1500: 4 individual line items (excludes Total)
    const cmdCharges = await parseCommandWithFallback('Charges above 1500', tokens, entities, 'hospital_bill');
    const resCharges = validate(cmdCharges, [], billingRows, allRows, 'en-IN', 'hospital_bill');
    expect(resCharges.drawCount).toBe(4);

    // 2. Potential duplicate diagnostic charges: 2 entries
    const cmdDup = await parseCommandWithFallback('Duplicate entries', tokens, entities, 'hospital_bill');
    const resDup = validate(cmdDup, [], billingRows, allRows, 'en-IN', 'hospital_bill');
    expect(resDup.drawCount).toBe(2);

    // 3. Room charges: 1 row
    const cmdRoom = await parseCommandWithFallback('Room charges', tokens, entities, 'hospital_bill');
    const resRoom = validate(cmdRoom, [], billingRows, allRows, 'en-IN', 'hospital_bill');
    expect(resRoom.drawCount).toBe(1);

    // 4. Total amount: ₹11,500
    const cmdTotal = await parseCommandWithFallback('Total amount', tokens, entities, 'hospital_bill');
    const resTotal = validate(cmdTotal, [], billingRows, allRows, 'en-IN', 'hospital_bill');
    expect(resTotal.drawCount).toBe(1);
    expect(resTotal.findings[0].value).toContain('11,500');
  });
});
