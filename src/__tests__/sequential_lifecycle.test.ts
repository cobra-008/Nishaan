// Nishan Sequential Lifecycle & Multi-Document Integration Test Suite
// Verifies all 5 Critical Fixes:
// 1. Reset document-specific state when switching documents.
// 2. Repeated instruction execution without restarting the app.
// 3. Correct semantic reasoning for highest, lowest, numerical comparisons and grade matching.
// 4. Return actual entity names and values with accurate visual highlights (never generic labels).
// 5. Generate suggestions exclusively from the current document.

import { parseCommand } from '../engine/parser';
import { validateUniversal } from '../engine/universalValidator';
import { generateAnswer } from '../engine/answerGenerator';
import { getDynamicSuggestions } from '../engine/suggestions';
import { UniversalDocument } from '../types/document';
import { useAppStore } from '../store/appStore';

// Document A: Marksheet fixture
const MARKSHEET_DOC: UniversalDocument = {
  id: 'doc_marksheet_seq_001',
  title: 'Department of Computer Science - Semester Marksheet',
  subtitle: 'Final Examination Results 2026',
  docType: 'general',
  sourceUri: 'file:///data/marksheet.jpg',
  totalPages: 1,
  pages: [{ pageNumber: 1, width: 1000, height: 1414, evidenceBlocks: [] }],
  entities: ['Student Name', 'Marks', 'Grade', 'Percentage'],
  evidenceBlocks: [
    // Header
    {
      evidenceId: 'b_hdr',
      page: 1,
      type: 'heading',
      text: 'Department of Computer Science - Semester Marksheet',
      label: 'Title',
      bbox: { x: 0.1, y: 0.05, w: 0.8, h: 0.04 },
      confidence: 0.99,
    },
    // Row 1: Hanna Arnolds - 98 - A+
    {
      evidenceId: 'b_row1_name',
      page: 1,
      type: 'table_cell',
      text: 'Hanna Arnolds',
      label: 'Student Name',
      value: 'Hanna Arnolds',
      bbox: { x: 0.05, y: 0.2, w: 0.3, h: 0.03 },
      confidence: 0.99,
    },
    {
      evidenceId: 'b_row1_marks',
      page: 1,
      type: 'table_cell',
      text: '98',
      label: 'Marks',
      value: '98',
      numericValue: 98,
      bbox: { x: 0.4, y: 0.2, w: 0.15, h: 0.03 },
      confidence: 0.99,
    },
    {
      evidenceId: 'b_row1_grade',
      page: 1,
      type: 'table_cell',
      text: 'A+',
      label: 'Grade',
      value: 'A+',
      bbox: { x: 0.6, y: 0.2, w: 0.1, h: 0.03 },
      confidence: 0.99,
    },
    // Row 2: Anne Edwards - 99 - A+
    {
      evidenceId: 'b_row2_name',
      page: 1,
      type: 'table_cell',
      text: 'Anne Edwards',
      label: 'Student Name',
      value: 'Anne Edwards',
      bbox: { x: 0.05, y: 0.25, w: 0.3, h: 0.03 },
      confidence: 0.99,
    },
    {
      evidenceId: 'b_row2_marks',
      page: 1,
      type: 'table_cell',
      text: '99',
      label: 'Marks',
      value: '99',
      numericValue: 99,
      bbox: { x: 0.4, y: 0.25, w: 0.15, h: 0.03 },
      confidence: 0.99,
    },
    {
      evidenceId: 'b_row2_grade',
      page: 1,
      type: 'table_cell',
      text: 'A+',
      label: 'Grade',
      value: 'A+',
      bbox: { x: 0.6, y: 0.25, w: 0.1, h: 0.03 },
      confidence: 0.99,
    },
    // Row 3: Harry Jones - 100 - A+ (HIGHEST)
    {
      evidenceId: 'b_row3_name',
      page: 1,
      type: 'table_cell',
      text: 'Harry Jones',
      label: 'Student Name',
      value: 'Harry Jones',
      bbox: { x: 0.05, y: 0.3, w: 0.3, h: 0.03 },
      confidence: 0.99,
    },
    {
      evidenceId: 'b_row3_marks',
      page: 1,
      type: 'table_cell',
      text: '100',
      label: 'Marks',
      value: '100',
      numericValue: 100,
      bbox: { x: 0.4, y: 0.3, w: 0.15, h: 0.03 },
      confidence: 0.99,
    },
    {
      evidenceId: 'b_row3_grade',
      page: 1,
      type: 'table_cell',
      text: 'A+',
      label: 'Grade',
      value: 'A+',
      bbox: { x: 0.6, y: 0.3, w: 0.1, h: 0.03 },
      confidence: 0.99,
    },
    // Row 4: Jason Hawthorne - 97 - A+
    {
      evidenceId: 'b_row4_name',
      page: 1,
      type: 'table_cell',
      text: 'Jason Hawthorne',
      label: 'Student Name',
      value: 'Jason Hawthorne',
      bbox: { x: 0.05, y: 0.35, w: 0.3, h: 0.03 },
      confidence: 0.99,
    },
    {
      evidenceId: 'b_row4_marks',
      page: 1,
      type: 'table_cell',
      text: '97',
      label: 'Marks',
      value: '97',
      numericValue: 97,
      bbox: { x: 0.4, y: 0.35, w: 0.15, h: 0.03 },
      confidence: 0.99,
    },
    {
      evidenceId: 'b_row4_grade',
      page: 1,
      type: 'table_cell',
      text: 'A+',
      label: 'Grade',
      value: 'A+',
      bbox: { x: 0.6, y: 0.35, w: 0.1, h: 0.03 },
      confidence: 0.99,
    },
    // Row 5: Bob Miller - 85 - A
    {
      evidenceId: 'b_row5_name',
      page: 1,
      type: 'table_cell',
      text: 'Bob Miller',
      label: 'Student Name',
      value: 'Bob Miller',
      bbox: { x: 0.05, y: 0.4, w: 0.3, h: 0.03 },
      confidence: 0.99,
    },
    {
      evidenceId: 'b_row5_marks',
      page: 1,
      type: 'table_cell',
      text: '85',
      label: 'Marks',
      value: '85',
      numericValue: 85,
      bbox: { x: 0.4, y: 0.4, w: 0.15, h: 0.03 },
      confidence: 0.99,
    },
    {
      evidenceId: 'b_row5_grade',
      page: 1,
      type: 'table_cell',
      text: 'A',
      label: 'Grade',
      value: 'A',
      bbox: { x: 0.6, y: 0.4, w: 0.1, h: 0.03 },
      confidence: 0.99,
    },
    // Row 6: Clara Oswald - 72 - B+ (LOWEST)
    {
      evidenceId: 'b_row6_name',
      page: 1,
      type: 'table_cell',
      text: 'Clara Oswald',
      label: 'Student Name',
      value: 'Clara Oswald',
      bbox: { x: 0.05, y: 0.45, w: 0.3, h: 0.03 },
      confidence: 0.99,
    },
    {
      evidenceId: 'b_row6_marks',
      page: 1,
      type: 'table_cell',
      text: '72',
      label: 'Marks',
      value: '72',
      numericValue: 72,
      bbox: { x: 0.4, y: 0.45, w: 0.15, h: 0.03 },
      confidence: 0.99,
    },
    {
      evidenceId: 'b_row6_grade',
      page: 1,
      type: 'table_cell',
      text: 'B+',
      label: 'Grade',
      value: 'B+',
      bbox: { x: 0.6, y: 0.45, w: 0.1, h: 0.03 },
      confidence: 0.99,
    },
  ],
};

// Document B: Shopping Receipt fixture
const RECEIPT_DOC: UniversalDocument = {
  id: 'doc_receipt_seq_002',
  title: 'Supermarket Grocery Receipt',
  subtitle: 'Store #412 - Cashier Sarah',
  docType: 'grocery_bill',
  sourceUri: 'file:///data/receipt.jpg',
  totalPages: 1,
  pages: [{ pageNumber: 1, width: 800, height: 1200, evidenceBlocks: [] }],
  entities: ['Consectetur adipiscing', 'Lorem ipsum item', 'Dolor sit amet', 'Subtotal', 'Discount', 'Tax', 'Total'],
  evidenceBlocks: [
    // Item 1: Consectetur adipiscing (Most expensive: $167.92, unit price $20.99)
    {
      evidenceId: 'b_rec_item1',
      page: 1,
      type: 'table_row',
      text: 'Consectetur adipiscing 8 @ $20.99 $167.92',
      label: 'Consectetur adipiscing',
      value: '$167.92',
      numericValue: 167.92,
      currency: 'USD',
      bbox: { x: 0.05, y: 0.2, w: 0.9, h: 0.04 },
      confidence: 0.98,
    },
    // Item 2: Lorem ipsum item ($45.00)
    {
      evidenceId: 'b_rec_item2',
      page: 1,
      type: 'table_row',
      text: 'Lorem ipsum item 3 @ $15.00 $45.00',
      label: 'Lorem ipsum item',
      value: '$45.00',
      numericValue: 45.0,
      currency: 'USD',
      bbox: { x: 0.05, y: 0.25, w: 0.9, h: 0.04 },
      confidence: 0.98,
    },
    // Item 3: Dolor sit amet ($5.94 - cheapest)
    {
      evidenceId: 'b_rec_item3',
      page: 1,
      type: 'table_row',
      text: 'Dolor sit amet 2 @ $2.97 $5.94',
      label: 'Dolor sit amet',
      value: '$5.94',
      numericValue: 5.94,
      currency: 'USD',
      bbox: { x: 0.05, y: 0.3, w: 0.9, h: 0.04 },
      confidence: 0.98,
    },
    // Subtotal: $218.86
    {
      evidenceId: 'b_rec_subtotal',
      page: 1,
      type: 'key_value',
      text: 'Subtotal: $218.86',
      label: 'Subtotal',
      value: '$218.86',
      numericValue: 218.86,
      currency: 'USD',
      bbox: { x: 0.4, y: 0.6, w: 0.55, h: 0.03 },
      confidence: 0.99,
    },
    // Discount: $28.40
    {
      evidenceId: 'b_rec_discount',
      page: 1,
      type: 'key_value',
      text: 'Discount: -$28.40',
      label: 'Discount',
      value: '$28.40',
      numericValue: 28.4,
      currency: 'USD',
      bbox: { x: 0.4, y: 0.65, w: 0.55, h: 0.03 },
      confidence: 0.99,
    },
    // Tax: $25.56
    {
      evidenceId: 'b_rec_tax',
      page: 1,
      type: 'key_value',
      text: 'Sales Tax (10%): $25.56',
      label: 'Tax',
      value: '$25.56',
      numericValue: 25.56,
      currency: 'USD',
      bbox: { x: 0.4, y: 0.7, w: 0.55, h: 0.03 },
      confidence: 0.99,
    },
    // Total: $281.20
    {
      evidenceId: 'b_rec_total',
      page: 1,
      type: 'amount_currency',
      text: 'Total Amount Payable: $281.20',
      label: 'Total Amount',
      value: '$281.20',
      numericValue: 281.2,
      currency: 'USD',
      bbox: { x: 0.4, y: 0.75, w: 0.55, h: 0.04 },
      confidence: 0.99,
    },
  ],
};

// Document C: Blood Report fixture
const BLOOD_REPORT_DOC: UniversalDocument = {
  id: 'doc_blood_seq_003',
  title: 'Metropolis Diagnostics - Complete Blood Count',
  subtitle: 'Patient: Rajesh Kumar, Age 45',
  docType: 'medical_report',
  sourceUri: 'file:///data/blood.jpg',
  totalPages: 1,
  pages: [{ pageNumber: 1, width: 800, height: 1100, evidenceBlocks: [] }],
  entities: ['Hemoglobin', 'Fasting Blood Sugar', 'Platelet Count'],
  evidenceBlocks: [
    {
      evidenceId: 'b_hb',
      page: 1,
      type: 'table_row',
      text: 'Hemoglobin 9.2 g/dL (13.0 - 17.0)',
      label: 'Hemoglobin',
      value: '9.2',
      numericValue: 9.2,
      unit: 'g/dL',
      printedRange: { low: 13.0, high: 17.0, raw: '13.0 - 17.0' },
      isAbnormal: true,
      bbox: { x: 0.1, y: 0.2, w: 0.8, h: 0.03 },
      confidence: 0.99,
    },
    {
      evidenceId: 'b_glucose',
      page: 1,
      type: 'table_row',
      text: 'Fasting Blood Sugar 145 mg/dL (70 - 100)',
      label: 'Fasting Blood Sugar',
      value: '145',
      numericValue: 145,
      unit: 'mg/dL',
      printedRange: { low: 70, high: 100, raw: '70 - 100' },
      isAbnormal: true,
      bbox: { x: 0.1, y: 0.25, w: 0.8, h: 0.03 },
      confidence: 0.99,
    },
    {
      evidenceId: 'b_platelet',
      page: 1,
      type: 'table_row',
      text: 'Platelet Count 250000 /mcL (150000 - 450000)',
      label: 'Platelet Count',
      value: '250000',
      numericValue: 250000,
      unit: '/mcL',
      printedRange: { low: 150000, high: 450000, raw: '150000 - 450000' },
      isAbnormal: false,
      bbox: { x: 0.1, y: 0.3, w: 0.8, h: 0.03 },
      confidence: 0.99,
    },
  ],
};

describe('Nishan Sequential Multi-Document Lifecycle Integration Test', () => {
  beforeEach(() => {
    useAppStore.getState().resetDocument();
  });

  // ==========================================
  // PHASE 1: Document A (College Marksheet)
  // ==========================================
  describe('Phase 1: Marksheet Document Execution (7 turns)', () => {
    beforeEach(() => {
      useAppStore.getState().loadUniversalDocument(MARKSHEET_DOC, {
        documentType: 'general',
        labRows: [],
        billingRows: [],
        allRows: [],
        tokens: [],
        sections: [],
        availableEntities: MARKSHEET_DOC.entities,
        imageWidth: 1000,
        imageHeight: 1414,
        isMock: false,
      });
    });

    test('Turn 1: "Who all got A+?" returns 4 real students (Hanna Arnolds, Anne Edwards, Harry Jones, Jason Hawthorne)', () => {
      const store = useAppStore.getState();
      const cmd = parseCommand('Who all got A+?');
      expect(cmd.intent).toBe('filter_by_field');
      expect(cmd.params.targetValue).toBe('A+');

      const result = validateUniversal(cmd, store.universalDoc!);
      expect(result.drawCount).toBe(4);

      // Verify actual student names in findings (not generic placeholders)
      const labels = result.findings.map((f) => f.label);
      expect(labels).toContain('Hanna Arnolds');
      expect(labels).toContain('Anne Edwards');
      expect(labels).toContain('Harry Jones');
      expect(labels).toContain('Jason Hawthorne');

      // Verify no generic labels exposed
      expect(labels).not.toContain('Student Marksheet Row');
      expect(labels).not.toContain('Table Row');

      // Verify answer text
      const answer = generateAnswer(result, 'en-IN', cmd.raw);
      expect(answer.spokenText).toContain('4');
      expect(answer.spokenText).toContain('A+');
    });

    test('Turn 2: "Who scored the highest?" returns Harry Jones with 100 marks', () => {
      const store = useAppStore.getState();
      const cmd = parseCommand('Who scored the highest?');
      expect(cmd.intent).toBe('find_extremum');
      expect(cmd.params.extremumDirection).toBe('max');

      const result = validateUniversal(cmd, store.universalDoc!);
      expect(result.drawCount).toBeGreaterThanOrEqual(1);

      const topFinding = result.findings[0];
      expect(topFinding.reason).toContain('Harry Jones');
      expect(topFinding.reason).toContain('100');

      const answer = generateAnswer(result, 'en-IN', cmd.raw);
      expect(answer.spokenText).toContain('Harry Jones');
      expect(answer.spokenText).toContain('100');
    });

    test('Turn 3: "Show marks above 90" returns students above 90', () => {
      const store = useAppStore.getState();
      const cmd = parseCommand('Show marks above 90');
      expect(cmd.intent).toBe('amount_filter');
      expect(cmd.params.threshold).toBe(90);

      const result = validateUniversal(cmd, store.universalDoc!);
      // Hanna (98), Anne (99), Harry (100), Jason (97) are above 90
      expect(result.drawCount).toBe(4);
    });

    test('Turn 4: "Who scored the lowest?" returns Clara Oswald with 72 marks', () => {
      const store = useAppStore.getState();
      const cmd = parseCommand('Who scored the lowest?');
      expect(cmd.intent).toBe('find_extremum');
      expect(cmd.params.extremumDirection).toBe('min');

      const result = validateUniversal(cmd, store.universalDoc!);
      expect(result.drawCount).toBeGreaterThanOrEqual(1);

      const lowestFinding = result.findings[0];
      expect(lowestFinding.reason).toContain('Clara Oswald');
      expect(lowestFinding.reason).toContain('72');

      const answer = generateAnswer(result, 'en-IN', cmd.raw);
      expect(answer.spokenText).toContain('Clara Oswald');
      expect(answer.spokenText).toContain('72');
    });

    test('Turn 5: "Calculate average marks" returns calculated mean', () => {
      const store = useAppStore.getState();
      const cmd = parseCommand('Calculate average marks');
      expect(cmd.intent).toBe('calculate_aggregate');
      expect(cmd.params.aggregateOp).toBe('average');

      const result = validateUniversal(cmd, store.universalDoc!);
      expect(result.drawCount).toBeGreaterThan(0);
      expect(result.findings[0].reason).toContain('average');

      const answer = generateAnswer(result, 'en-IN', cmd.raw);
      expect(answer.spokenText).toContain('average');
    });

    test('Turn 6: "Show A+ students again" executes repeatedly without state lock', () => {
      const store = useAppStore.getState();
      const cmd = parseCommand('Who got A+?');
      const result = validateUniversal(cmd, store.universalDoc!);
      expect(result.drawCount).toBe(4);
      expect(result.findings.some((f) => f.label === 'Harry Jones')).toBe(true);
    });

    test('Turn 7: "Who got the highest score?" executes again and matches Harry Jones', () => {
      const store = useAppStore.getState();
      const cmd = parseCommand('Who got the highest score?');
      expect(cmd.intent).toBe('find_extremum');
      const result = validateUniversal(cmd, store.universalDoc!);
      expect(result.findings[0].reason).toContain('Harry Jones');
    });
  });

  // ==========================================
  // PHASE 2: Switch to Document B (Receipt)
  // ==========================================
  describe('Phase 2: Receipt Document Switching & Execution without restart (6 turns)', () => {
    beforeEach(() => {
      // User switches document: reset document state and load receipt
      const store = useAppStore.getState();
      store.resetDocument();
      store.loadUniversalDocument(RECEIPT_DOC, {
        documentType: 'grocery_bill',
        labRows: [],
        billingRows: [],
        allRows: [],
        tokens: [],
        sections: [],
        availableEntities: RECEIPT_DOC.entities,
        imageWidth: 800,
        imageHeight: 1200,
        isMock: false,
      });
    });

    test('Fix 5 & Fix 1: Suggestions for Receipt contain ZERO marksheet chips', () => {
      const store = useAppStore.getState();
      const suggestions = getDynamicSuggestions(
        store.universalDoc!.docType,
        store.availableEntities,
        [],
        [],
        store.universalDoc
      );

      // Must contain receipt suggestions
      expect(suggestions).toContain('Most expensive item');
      expect(suggestions).toContain('Total amount');
      expect(suggestions).toContain('Show discount');
      expect(suggestions).toContain('Show tax');

      // MUST NOT contain stale marksheet suggestions
      expect(suggestions).not.toContain('Who all got A+ grade');
      expect(suggestions).not.toContain('Marks above 90');
      expect(suggestions).not.toContain('Highest marks');
    });

    test('Turn 8: "Which item is the most expensive?" finds Consectetur adipiscing ($167.92)', () => {
      const store = useAppStore.getState();
      const cmd = parseCommand('Which item is the most expensive?');
      expect(cmd.intent).toBe('find_extremum');
      expect(cmd.params.extremumDirection).toBe('max');

      const result = validateUniversal(cmd, store.universalDoc!);
      expect(result.drawCount).toBe(1);

      const finding = result.findings[0];
      expect(finding.label).toBe('Consectetur adipiscing');
      expect(finding.reason).toContain('Consectetur adipiscing');
      expect(finding.reason).toContain('167.92');

      const answer = generateAnswer(result, 'en-IN', cmd.raw);
      expect(answer.spokenText).toContain('Consectetur adipiscing');
    });

    test('Turn 9: "What is the total?" finds $281.20', () => {
      const store = useAppStore.getState();
      const cmd = parseCommand('What is the total?');
      expect(cmd.intent).toBe('find_total_amount');

      const result = validateUniversal(cmd, store.universalDoc!);
      expect(result.drawCount).toBeGreaterThanOrEqual(1);

      const answer = generateAnswer(result, 'en-IN', cmd.raw);
      expect(answer.spokenText).toContain('281.20');
    });

    test('Turn 10: "Show the discount" finds $28.40', () => {
      const store = useAppStore.getState();
      const cmd = parseCommand('Show the discount');
      expect(cmd.intent).toBe('find_receipt_field');
      expect(cmd.params.receiptField).toBe('discount');

      const result = validateUniversal(cmd, store.universalDoc!);
      expect(result.drawCount).toBe(1);

      const answer = generateAnswer(result, 'en-IN', cmd.raw);
      expect(answer.spokenText).toContain('28.40');
    });

    test('Turn 11: "Show the tax" finds $25.56', () => {
      const store = useAppStore.getState();
      const cmd = parseCommand('Show the tax');
      expect(cmd.intent).toBe('find_receipt_field');
      expect(cmd.params.receiptField).toBe('tax');

      const result = validateUniversal(cmd, store.universalDoc!);
      expect(result.drawCount).toBe(1);

      const answer = generateAnswer(result, 'en-IN', cmd.raw);
      expect(answer.spokenText).toContain('25.56');
    });

    test('Turn 12: "Which item is the cheapest?" finds Dolor sit amet ($5.94)', () => {
      const store = useAppStore.getState();
      const cmd = parseCommand('Which item is the cheapest?');
      expect(cmd.intent).toBe('find_extremum');
      expect(cmd.params.extremumDirection).toBe('min');

      const result = validateUniversal(cmd, store.universalDoc!);
      expect(result.drawCount).toBe(1);
      expect(result.findings[0].label).toBe('Dolor sit amet');
      expect(result.findings[0].reason).toContain('Dolor sit amet');
    });

    test('Turn 13: "Which item is the most expensive?" repeatedly executes accurately', () => {
      const store = useAppStore.getState();
      const cmd = parseCommand('Which item is the most expensive?');
      const result = validateUniversal(cmd, store.universalDoc!);
      expect(result.findings[0].label).toBe('Consectetur adipiscing');
    });
  });

  // ==========================================
  // PHASE 3: Switch to Document C (Blood Report)
  // ==========================================
  describe('Phase 3: Blood Report Document Switching & Execution', () => {
    beforeEach(() => {
      const store = useAppStore.getState();
      store.resetDocument();
      store.loadUniversalDocument(BLOOD_REPORT_DOC, {
        documentType: 'medical_report',
        labRows: [],
        billingRows: [],
        allRows: [],
        tokens: [],
        sections: [],
        availableEntities: BLOOD_REPORT_DOC.entities,
        imageWidth: 800,
        imageHeight: 1100,
        isMock: false,
      });
    });

    test('Turn 14: "Values outside reference range" finds abnormal lab tests (Hb & Sugar)', () => {
      const store = useAppStore.getState();
      const cmd = parseCommand('Values outside reference range');
      expect(cmd.intent).toBe('range_check');

      const result = validateUniversal(cmd, store.universalDoc!);
      expect(result.drawCount).toBe(2);

      const labels = result.findings.map((f) => f.label);
      expect(labels).toContain('Hemoglobin');
      expect(labels).toContain('Fasting Blood Sugar');
      expect(labels).not.toContain('Platelet Count');
    });

    test('Turn 15: "Hemoglobin" highlights hemoglobin', () => {
      const store = useAppStore.getState();
      const cmd = parseCommand('Hemoglobin', ['Hemoglobin', 'Sugar', 'Platelet']);
      expect(cmd.intent).toBe('semantic_search');

      const result = validateUniversal(cmd, store.universalDoc!);
      expect(result.drawCount).toBe(1);
      expect(result.findings[0].label).toBe('Hemoglobin');
    });

    test('Turn 16: Tamil query "Hemoglobin mattum" isolates hemoglobin value', () => {
      const store = useAppStore.getState();
      const cmd = parseCommand('Hemoglobin mattum');
      expect(cmd.intent).toBe('isolate_value_only');

      const result = validateUniversal(cmd, store.universalDoc!);
      expect(result.drawCount).toBe(1);
      expect(result.findings[0].label).toBe('Hemoglobin');
    });
  });

  // ==========================================
  // PHASE 4: Switch back to Document A (Marksheet)
  // ==========================================
  describe('Phase 4: Return to Marksheet Document (Zero Contamination)', () => {
    test('Turn 17: Switching back to Marksheet immediately works with zero contamination', () => {
      useAppStore.getState().resetDocument();
      useAppStore.getState().loadUniversalDocument(MARKSHEET_DOC, {
        documentType: 'general',
        labRows: [],
        billingRows: [],
        allRows: [],
        tokens: [],
        sections: [],
        availableEntities: MARKSHEET_DOC.entities,
        imageWidth: 1000,
        imageHeight: 1414,
        isMock: false,
      });

      const store = useAppStore.getState();
      expect(store.universalDoc).not.toBeNull();

      // Verify suggestions are marksheets again
      const suggestions = getDynamicSuggestions(
        store.universalDoc!.docType,
        store.availableEntities,
        [],
        [],
        store.universalDoc
      );
      expect(suggestions).toContain('Who all got A+ grade');
      expect(suggestions).not.toContain('Most expensive item');

      // Verify instruction execution
      const cmd = parseCommand('Who got the highest score?');
      const result = validateUniversal(cmd, store.universalDoc!);
      expect(result.findings[0].reason).toContain('Harry Jones');
    });
  });
});
