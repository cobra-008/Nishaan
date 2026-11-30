// Marksheet Universal Document & Intelligence Test Suite
// Verifies Bug 1 (Marksheet A+ grade table filtering) and Bug 2 (Document-grounded suggestions)

import { parseCommand } from '../engine/parser';
import { validateUniversal } from '../engine/universalValidator';
import { getDynamicSuggestions } from '../engine/suggestions';
import { UniversalDocument } from '../types/document';
import { generateAnswer } from '../engine/answerGenerator';

// Photographed college marksheet fixture matching user specification:
// 4 students with A+ (Hanna Arnolds: 98, Anne Edwards: 99, Harry Jones: 100, Jason Hawthorne: 97)
// Other students with A, B+, B, C
const MOCK_MARKSHEET_DOC: UniversalDocument = {
  id: 'doc_marksheet_001',
  title: 'Department of Computer Science - Semester Marksheet',
  subtitle: 'Final Examination Results 2026',
  docType: 'general',
  sourceUri: 'file:///data/marksheet.jpg',
  totalPages: 1,
  pages: [
    {
      pageNumber: 1,
      width: 1000,
      height: 1414,
      evidenceBlocks: [],
    },
  ],
  entities: ['Student Name', 'Marks', 'Grade', 'Percentage', 'Result'],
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
    // Row 3: Harry Jones - 100 - A+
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
    // Row 5: Bob Miller - 85 - A (MUST NOT MATCH A+)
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
    // Row 6: Clara Oswald - 72 - B+ (MUST NOT MATCH A+)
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

describe('Marksheet A+ Grade Intent Parsing & Validation (Bug 1)', () => {
  test('parses "Highlight who all got A+ grade" as filter_by_field with targetValue "A+"', () => {
    const cmd = parseCommand('Highlight who all got A+ grade');
    expect(cmd.intent).toBe('filter_by_field');
    expect(cmd.params.targetValue).toBe('A+');
  });

  test('parses "Who got A+" as filter_by_field', () => {
    const cmd = parseCommand('Who got A+');
    expect(cmd.intent).toBe('filter_by_field');
    expect(cmd.params.targetValue).toBe('A+');
  });

  test('parses "students with grade A+" as filter_by_field', () => {
    const cmd = parseCommand('students with grade A+');
    expect(cmd.intent).toBe('filter_by_field');
    expect(cmd.params.targetValue).toBe('A+');
  });

  test('parses Hindi "A+ grade wale kaun hain" as filter_by_field', () => {
    const cmd = parseCommand('A+ grade wale kaun hain');
    expect(cmd.intent).toBe('filter_by_field');
    expect(cmd.params.targetValue).toBe('A+');
  });

  test('parses Tamil "A+ grade patha students" as filter_by_field', () => {
    const cmd = parseCommand('A+ grade patha students');
    expect(cmd.intent).toBe('filter_by_field');
    expect(cmd.params.targetValue).toBe('A+');
  });

  test('identifies all 4 students with A+ grade and excludes Bob Miller (A) and Clara Oswald (B+)', () => {
    const cmd = parseCommand('Highlight who all got A+ grade');
    const result = validateUniversal(cmd, MOCK_MARKSHEET_DOC, 'en-IN');

    // Must find all 4 A+ grade blocks
    expect(result.drawCount).toBe(4);
    expect(result.refuseCount).toBe(0);

    // Verify all 4 are the A+ blocks
    result.findings.forEach((f) => {
      expect(f.value).toBe('A+');
    });

    // Verify Bob Miller's grade 'A' is NOT included
    const hasGradeA = result.findings.some((f) => f.value === 'A' && f.evidenceId === 'b_row5_grade');
    expect(hasGradeA).toBe(false);

    // Verify Clara Oswald's grade 'B+' is NOT included
    const hasGradeBPlus = result.findings.some((f) => f.value === 'B+');
    expect(hasGradeBPlus).toBe(false);
  });

  test('generates document-grounded answer stating 4 students got A+ grade', () => {
    const cmd = parseCommand('Highlight who all got A+ grade');
    const result = validateUniversal(cmd, MOCK_MARKSHEET_DOC, 'en-IN');
    const answer = generateAnswer(result, 'en-IN', cmd.raw);

    expect(answer.matchCount).toBe(4);
    expect(answer.spokenText).toContain('4');
    expect(answer.spokenText).toContain('A+');
  });

  test('generates Hindi document-grounded answer for A+ grade', () => {
    const cmd = parseCommand('A+ grade wale kaun hain');
    const result = validateUniversal(cmd, MOCK_MARKSHEET_DOC, 'hi-IN');
    const answer = generateAnswer(result, 'hi-IN', cmd.raw);

    expect(answer.matchCount).toBe(4);
    expect(answer.spokenText).toContain('4');
    expect(answer.spokenText).toContain('A+');
  });

  test('generates Tamil document-grounded answer for A+ grade', () => {
    const cmd = parseCommand('A+ grade patha students');
    const result = validateUniversal(cmd, MOCK_MARKSHEET_DOC, 'ta-IN');
    const answer = generateAnswer(result, 'ta-IN', cmd.raw);

    expect(answer.matchCount).toBe(4);
    expect(answer.spokenText).toContain('4');
    expect(answer.spokenText).toContain('A+');
  });
});

describe('Marksheet Context-Aware Suggestions (Bug 2)', () => {
  test('generates marksheet-grounded suggestions instead of irrelevant question-paper chips', () => {
    const suggestions = getDynamicSuggestions(
      'general',
      MOCK_MARKSHEET_DOC.entities,
      [],
      [],
      MOCK_MARKSHEET_DOC
    );

    // Must contain marksheet-relevant suggestions
    expect(suggestions).toContain('Who all got A+ grade');
    expect(suggestions).toContain('Marks above 90');

    // MUST NOT contain irrelevant question paper, medical, or notice suggestions
    expect(suggestions).not.toContain('Mark all eight-mark questions');
    expect(suggestions).not.toContain('Values outside reference range');
    expect(suggestions).not.toContain('Registration deadline');
    expect(suggestions).not.toContain('Charges above 1500');
  });

  test('noMatchSuggestions for marksheet provides marksheet options', () => {
    const suggestions = getDynamicSuggestions(
      'general',
      ['Student Name', 'Marks', 'Grade'],
      [],
      [],
      MOCK_MARKSHEET_DOC
    );
    expect(suggestions).toContain('Who all got A+ grade');
  });
});
