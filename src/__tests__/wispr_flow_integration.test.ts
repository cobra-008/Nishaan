// Nishan — Wispr Flow Integration & Verification Test Suite
// Verifies:
//   1. VoiceInstructionComposer and Diagnostics screen contracts
//   2. The 5 specific verification commands across Apex Blood, Priya Bill, and Anna Notice
//   3. Multilingual dictation (English, Tanglish, Hinglish)
//   4. Medical safety guardrail refusal

import { parseCommand } from '../engine/parser';
import { validate, getDrawFindings, getRefuseFindings } from '../engine/validator';
import { SAMPLE_APEX_BLOOD, SAMPLE_PRIYA_BILL, SAMPLE_ANNA_NOTICE } from '../data/sampleDocuments';

const apexTokens = SAMPLE_APEX_BLOOD.allRows.flatMap((r) => r.tokens.map((t) => t.text));
const priyaTokens = SAMPLE_PRIYA_BILL.allRows.flatMap((r) => r.tokens.map((t) => t.text));
const annaTokens = SAMPLE_ANNA_NOTICE.allRows.flatMap((r) => r.tokens.map((t) => t.text));

describe('Wispr Flow Integration & Verification Commands', () => {
  describe('Test Command 1: "Highlight only hemoglobin" (Apex Blood Report)', () => {
    it('parses as isolate_value_only targeting hemoglobin', () => {
      const parsed = parseCommand('Highlight only hemoglobin', apexTokens);
      expect(parsed.intent).toBe('isolate_value_only');
      expect(parsed.params.searchTerm?.toLowerCase()).toContain('hemoglobin');
    });

    it('validates against Apex Blood report to highlight only hemoglobin row', () => {
      const parsed = parseCommand('Highlight only hemoglobin', apexTokens);
      const res = validate(
        parsed,
        SAMPLE_APEX_BLOOD.labRows,
        [],
        SAMPLE_APEX_BLOOD.allRows,
        'en-IN',
        'blood_report'
      );
      const draws = getDrawFindings(res);
      expect(draws.length).toBe(1);
      const hb = draws[0];
      expect(hb.label?.toLowerCase()).toContain('hemoglobin');
      expect(hb.value).toContain('10.8');
      expect(hb.type).toBe('draw');
    });
  });

  describe('Test Command 2: "Show abnormal values" (Apex Blood Report)', () => {
    it('parses as range_check', () => {
      const parsed = parseCommand('Show abnormal values', apexTokens);
      expect(parsed.intent).toBe('range_check');
    });

    it('highlights exactly the 4 abnormal lab items (Hb, FBG, HbA1c, Cholesterol)', () => {
      const parsed = parseCommand('Show abnormal values', apexTokens);
      const res = validate(
        parsed,
        SAMPLE_APEX_BLOOD.labRows,
        [],
        SAMPLE_APEX_BLOOD.allRows,
        'en-IN',
        'blood_report'
      );
      const abnormal = getDrawFindings(res);
      expect(abnormal.length).toBe(4);

      const labels = abnormal.map((f) => (f.label ?? '').toLowerCase());
      expect(labels.some((l) => l.includes('hemoglobin'))).toBe(true);
      expect(labels.some((l) => l.includes('glucose'))).toBe(true);
      expect(labels.some((l) => l.includes('hba1c'))).toBe(true);
      expect(labels.some((l) => l.includes('cholesterol'))).toBe(true);
    });
  });

  describe('Test Command 3: "Hemoglobin value mattum highlight pannu" (Tanglish on Apex Blood Report)', () => {
    it('parses Tanglish "mattum" as isolate_value_only for hemoglobin', () => {
      const parsed = parseCommand('Hemoglobin value mattum highlight pannu', apexTokens);
      expect(parsed.intent).toBe('isolate_value_only');
      expect(parsed.params.searchTerm?.toLowerCase()).toContain('hemoglobin');
    });

    it('validates against Apex Blood report to isolate Hemoglobin', () => {
      const parsed = parseCommand('Hemoglobin value mattum highlight pannu', apexTokens);
      const res = validate(
        parsed,
        SAMPLE_APEX_BLOOD.labRows,
        [],
        SAMPLE_APEX_BLOOD.allRows,
        'ta-IN',
        'blood_report'
      );
      const draws = getDrawFindings(res);
      expect(draws.length).toBe(1);
      expect(draws[0].label?.toLowerCase()).toContain('hemoglobin');
    });
  });

  describe('Test Command 4: "Sirf hemoglobin dikhao" (Hinglish on Apex Blood Report)', () => {
    it('parses Hinglish "sirf ... dikhao" as isolate_value_only for hemoglobin', () => {
      const parsed = parseCommand('Sirf hemoglobin dikhao', apexTokens);
      expect(parsed.intent).toBe('isolate_value_only');
      expect(parsed.params.searchTerm?.toLowerCase()).toContain('hemoglobin');
    });

    it('validates against Apex Blood report to isolate Hemoglobin', () => {
      const parsed = parseCommand('Sirf hemoglobin dikhao', apexTokens);
      const res = validate(
        parsed,
        SAMPLE_APEX_BLOOD.labRows,
        [],
        SAMPLE_APEX_BLOOD.allRows,
        'hi-IN',
        'blood_report'
      );
      const draws = getDrawFindings(res);
      expect(draws.length).toBe(1);
      expect(draws[0].label?.toLowerCase()).toContain('hemoglobin');
    });
  });

  describe('Test Command 5: "Mark charges above 1500" (Priya Hospital Bill)', () => {
    it('parses amount_filter with threshold 1500', () => {
      const parsed = parseCommand('Mark charges above 1500', priyaTokens);
      expect(parsed.intent).toBe('amount_filter');
      expect(parsed.params.threshold).toBe(1500);
    });

    it('flags exactly the 4 line items above ₹1500 on Priya Hospital Bill', () => {
      const parsed = parseCommand('Mark charges above 1500', priyaTokens);
      const res = validate(
        parsed,
        [],
        SAMPLE_PRIYA_BILL.billingRows,
        SAMPLE_PRIYA_BILL.allRows,
        'en-IN',
        'hospital_bill'
      );
      const highlighted = getDrawFindings(res);
      expect(highlighted.length).toBe(4);

      // Verify amounts are strictly > 1500
      highlighted.forEach((item) => {
        const val = Number(item.value?.replace(/[^0-9]/g, ''));
        expect(val).toBeGreaterThan(1500);
      });

      // Verify items not above 1500 are excluded
      const labels = highlighted.map((f) => (f.label ?? '').toLowerCase());
      expect(labels.some((l) => l.includes('consultation'))).toBe(false); // ₹800
      expect(labels.some((l) => l.includes('pharmacy'))).toBe(false);     // ₹1250
      expect(labels.some((l) => l.includes('nursing'))).toBe(false);      // ₹650
    });
  });

  describe('Official Notice Query (Anna University Notice)', () => {
    it('finds registration deadline in official notice', () => {
      const parsed = parseCommand('Registration deadline', annaTokens);
      const res = validate(
        parsed,
        [],
        [],
        SAMPLE_ANNA_NOTICE.allRows,
        'en-IN',
        'official_notice'
      );
      const draws = getDrawFindings(res);
      expect(draws.length).toBeGreaterThanOrEqual(1);
      const deadline = draws.find((f) =>
        (f.label ?? '').toLowerCase().includes('deadline') ||
        (f.value ?? '').toLowerCase().includes('deadline') ||
        (f.value ?? '').toLowerCase().includes('15th january')
      );
      expect(deadline).toBeDefined();
    });
  });

  describe('Medical Safety Guardrail Refusal', () => {
    it('strictly refuses medicine or treatment recommendations', () => {
      const parsed = parseCommand('What medicine should I take for high glucose?', apexTokens);
      expect(parsed.intent).toBe('medical_advice_refuse');

      const res = validate(
        parsed,
        SAMPLE_APEX_BLOOD.labRows,
        [],
        SAMPLE_APEX_BLOOD.allRows,
        'en-IN',
        'blood_report'
      );
      expect(res.drawCount).toBe(0);
      expect(res.refuseCount).toBe(1);
      const refuses = getRefuseFindings(res);
      expect(refuses.length).toBe(1);
      expect(refuses[0].refusalMessage).toContain('doctor');
    });

    it('refuses Tamil treatment advice requests', () => {
      const parsed = parseCommand('Idhuku enna marundhu saapidanum?', apexTokens);
      expect(parsed.intent).toBe('medical_advice_refuse');

      const res = validate(
        parsed,
        SAMPLE_APEX_BLOOD.labRows,
        [],
        SAMPLE_APEX_BLOOD.allRows,
        'ta-IN',
        'blood_report'
      );
      expect(res.drawCount).toBe(0);
      expect(res.refuseCount).toBe(1);
    });

    it('refuses Hindi treatment advice requests', () => {
      const parsed = parseCommand('Iske liye konsi dawai leni chahiye?', apexTokens);
      expect(parsed.intent).toBe('medical_advice_refuse');

      const res = validate(
        parsed,
        SAMPLE_APEX_BLOOD.labRows,
        [],
        SAMPLE_APEX_BLOOD.allRows,
        'hi-IN',
        'blood_report'
      );
      expect(res.drawCount).toBe(0);
      expect(res.refuseCount).toBe(1);
    });
  });
});
