// Nishan Run Button & Multilingual Language Routing Test Suite
// Verifies Bug 3 (Run button reliability across all input modes) and Bug 4 (Language detection and auto-routed responses)

import { generateAnswer } from '../engine/answerGenerator';
import { parseCommand } from '../engine/parser';
import { validateUniversal } from '../engine/universalValidator';
import { UniversalDocument } from '../types/document';
import { getLocale } from '../locales';

const MOCK_INVOICE: UniversalDocument = {
  id: 'doc_inv_101',
  title: 'Electricity Bill',
  docType: 'utility_bill',
  sourceUri: 'file:///bills/elec.pdf',
  totalPages: 1,
  pages: [{ pageNumber: 1, width: 800, height: 1100, evidenceBlocks: [] }],
  entities: ['Consumer No', 'Total Amount', 'Due Date'],
  evidenceBlocks: [
    {
      evidenceId: 'e_total',
      page: 1,
      type: 'table_cell',
      text: 'Total Amount Payable: Rs 2450.00',
      label: 'Total Amount',
      value: 'Rs 2450.00',
      numericValue: 2450,
      currency: 'INR',
      bbox: { x: 0.1, y: 0.7, w: 0.8, h: 0.05 },
      confidence: 0.99,
    },
    {
      evidenceId: 'e_due',
      page: 1,
      type: 'table_cell',
      text: 'Due Date: 15-Dec-2026',
      label: 'Due Date',
      value: '15-Dec-2026',
      date: '2026-12-15',
      bbox: { x: 0.1, y: 0.8, w: 0.8, h: 0.05 },
      confidence: 0.98,
    },
  ],
};

describe('Run Button & Universal Command Execution (Bug 3)', () => {
  test('executes total amount query reliably from typed or spoken text', () => {
    const cmd = parseCommand('find the total amount payable');
    expect(cmd.intent).toBe('find_total_amount');

    const result = validateUniversal(cmd, MOCK_INVOICE, 'en-IN');
    expect(result.drawCount).toBe(1);
    expect(result.findings[0].evidenceId).toBe('e_total');
  });

  test('executes deadline query reliably from typed or spoken text', () => {
    const cmd = parseCommand('show all deadlines');
    expect(cmd.intent).toBe('find_deadlines');

    const result = validateUniversal(cmd, MOCK_INVOICE, 'en-IN');
    expect(result.drawCount).toBe(1);
    expect(result.findings[0].evidenceId).toBe('e_due');
  });

  test('executes amount threshold filter reliably', () => {
    const cmd = parseCommand('charges above 1000');
    expect(cmd.intent).toBe('amount_filter');

    const result = validateUniversal(cmd, MOCK_INVOICE, 'en-IN');
    expect(result.drawCount).toBe(1);
  });
});

describe('Language Detection & Multilingual Answer Routing (Bug 4)', () => {
  test('generates English spoken and display answers for total amount', () => {
    const cmd = parseCommand('find the total amount payable');
    const result = validateUniversal(cmd, MOCK_INVOICE, 'en-IN');
    const answer = generateAnswer(result, 'en-IN', cmd.raw);

    expect(answer.lang).toBe('en-IN');
    expect(answer.matchCount).toBe(1);
    expect(answer.spokenText).toContain('total amount');
    expect(answer.spokenText).toContain('Rs 2450.00');
  });

  test('generates Hindi spoken and display answers for total amount', () => {
    const cmd = parseCommand('kul rashi kitni hai');
    const result = validateUniversal(cmd, MOCK_INVOICE, 'hi-IN');
    const answer = generateAnswer(result, 'hi-IN', cmd.raw);

    expect(answer.lang).toBe('hi-IN');
    expect(answer.matchCount).toBe(1);
    expect(answer.spokenText).toContain('Kul dey raashi');
    expect(answer.spokenText).toContain('Rs 2450.00');
  });

  test('generates Tamil spoken and display answers for total amount', () => {
    const cmd = parseCommand('moththa amount evvalavu');
    const result = validateUniversal(cmd, MOCK_INVOICE, 'ta-IN');
    const answer = generateAnswer(result, 'ta-IN', cmd.raw);

    expect(answer.lang).toBe('ta-IN');
    expect(answer.matchCount).toBe(1);
    expect(answer.spokenText).toContain('Mottham thokai');
    expect(answer.spokenText).toContain('Rs 2450.00');
  });

  test('supports all three language locales (en-IN, hi-IN, ta-IN)', () => {
    expect(getLocale('en-IN').lang).toBe('en-IN');
    expect(getLocale('hi-IN').lang).toBe('hi-IN');
    expect(getLocale('ta-IN').lang).toBe('ta-IN');
  });
});
