// Nishan Universal Document Intelligence & Visual Highlighting Test Suite
// Verifies arbitrary document representations, universal voice commands,
// multi-page support, multilingual intent parsing, and deterministic evidence validation.

import { sampleToUniversalDocument, rawOcrToUniversalDocument, geminiResponseToUniversalDocument } from '../engine/universalAdapter';
import { parseCommand, formatConfirmationText } from '../engine/parser';
import { validateUniversal } from '../engine/universalValidator';
import { getDynamicSuggestions, getNoMatchSuggestions } from '../engine/suggestions';
import { UniversalDocument, DocumentEvidenceBlock } from '../types/document';
import {
  SAMPLE_APEX_BLOOD,
  SAMPLE_PRIYA_BILL,
  SAMPLE_ANNA_NOTICE,
} from '../data/sampleDocuments';

describe('Universal Document Adaptation & Representation', () => {
  test('converts Apex blood report sample to medical_report UniversalDocument', () => {
    const doc = sampleToUniversalDocument(SAMPLE_APEX_BLOOD);
    expect(doc.docType).toBe('medical_report');
    expect(doc.totalPages).toBe(1);
    expect(doc.evidenceBlocks.length).toBe(7);
    expect(doc.entities).toContain('Hemoglobin');
    expect(doc.evidenceBlocks[0].page).toBe(1);
    expect(doc.evidenceBlocks[0].evidenceId).toBe('p1_row_1');
    expect(doc.evidenceBlocks[0].bbox.w).toBeGreaterThan(0);
  });

  test('converts Priya hospital bill sample to hospital_bill UniversalDocument', () => {
    const doc = sampleToUniversalDocument(SAMPLE_PRIYA_BILL);
    expect(doc.docType).toBe('hospital_bill');
    expect(doc.totalPages).toBe(1);
    expect(doc.evidenceBlocks.length).toBe(8);
    expect(doc.entities.some((e) => e.includes('Room Charges'))).toBe(true);
    expect(doc.evidenceBlocks[1].numericValue).toBe(3000);
  });

  test('converts Anna University notice sample to government_notice UniversalDocument', () => {
    const doc = sampleToUniversalDocument(SAMPLE_ANNA_NOTICE);
    expect(doc.docType).toBe('government_notice');
    expect(doc.totalPages).toBe(1);
    expect(doc.evidenceBlocks.length).toBeGreaterThan(0);
  });

  test('transforms structured Gemini response for utility bill into UniversalDocument', () => {
    const mockGeminiJson = {
      documentType: 'utility_bill',
      title: 'Electricity Bill - TNEB',
      subtitle: 'Consumer No: 04-201-002-140',
      totalPages: 1,
      summary: 'Electricity bill for the month of October 2024.',
      entities: ['Electricity Consumption', 'Total Amount Payable', 'Due Date', 'Meter Reading'],
      blocks: [
        {
          evidenceId: 'p1_row_1',
          page: 1,
          type: 'key_value',
          text: 'Consumer Number: 04-201-002-140',
          label: 'Consumer Number',
          value: '04-201-002-140',
          box_2d: [120, 50, 150, 450],
          confidence: 0.98,
        },
        {
          evidenceId: 'p1_row_2',
          page: 1,
          type: 'date_deadline',
          text: 'Due Date: 15-Nov-2024',
          label: 'Due Date',
          value: '15-Nov-2024',
          date: '2024-11-15',
          box_2d: [160, 50, 190, 400],
          confidence: 0.99,
        },
        {
          evidenceId: 'p1_row_3',
          page: 1,
          type: 'key_value',
          text: 'Electricity Consumption: 320 kWh Units',
          label: 'Electricity Consumption',
          value: '320 kWh',
          numericValue: 320,
          unit: 'kWh',
          box_2d: [250, 50, 290, 600],
          confidence: 0.97,
        },
        {
          evidenceId: 'p1_row_4',
          page: 1,
          type: 'amount_currency',
          text: 'Total Amount Payable: ₹1,850.00',
          label: 'Total Amount Payable',
          value: '₹1,850.00',
          numericValue: 1850,
          currency: 'INR',
          box_2d: [350, 50, 400, 700],
          confidence: 0.99,
        },
      ],
    };

    const { universalDoc, ocrResult } = geminiResponseToUniversalDocument(
      mockGeminiJson,
      'file:///test/bill.jpg',
      'image/jpeg',
      'TNEB_Bill.jpg'
    );

    expect(universalDoc.docType).toBe('utility_bill');
    expect(universalDoc.title).toBe('Electricity Bill - TNEB');
    expect(universalDoc.evidenceBlocks.length).toBe(4);
    expect(universalDoc.evidenceBlocks[3].numericValue).toBe(1850);
    expect(ocrResult.documentType).toBe('hospital_bill'); // mapped legacy category
  });
});

describe('Universal Natural Language Commands & Intent Parsing', () => {
  test('parses "Highlight all expenses above 500 rupees"', () => {
    const cmd = parseCommand('Highlight all expenses above 500 rupees');
    expect(cmd.intent).toBe('amount_filter');
    expect(cmd.params.threshold).toBe(500);
    expect(cmd.params.direction).toBe('above');
  });

  test('parses "Show all deadlines"', () => {
    const cmd = parseCommand('Show all deadlines');
    expect(cmd.intent).toBe('find_deadlines');
  });

  test('parses "Find duplicate charges"', () => {
    const cmd = parseCommand('Find duplicate charges');
    expect(cmd.intent).toBe('repeated_entry_group');
  });

  test('parses "Highlight the cancellation policy"', () => {
    const cmd = parseCommand('Highlight the cancellation policy');
    expect(cmd.intent).toBe('highlight_section');
    expect(cmd.params.targetSection).toContain('cancellation');
  });

  test('parses "Mark all eight-mark questions"', () => {
    const cmd = parseCommand('Mark all eight-mark questions');
    expect(cmd.intent).toBe('highlight_marked_questions');
    expect(cmd.params.targetMarks).toBe(8);
  });

  test('parses "Show where I need to sign"', () => {
    const cmd = parseCommand('Show where I need to sign');
    expect(cmd.intent).toBe('find_signature_blocks');
  });

  test('parses "Highlight the account number"', () => {
    const cmd = parseCommand('Highlight the account number');
    expect(cmd.intent).toBe('find_account_info');
  });

  test('parses "Find the total amount payable"', () => {
    const cmd = parseCommand('Find the total amount payable');
    expect(cmd.intent).toBe('find_total_amount');
  });

  test('parses "Show the documents required for this application"', () => {
    const cmd = parseCommand('Show the documents required for this application');
    expect(cmd.intent).toBe('highlight_section');
    expect(cmd.params.targetSection).toContain('documents');
  });

  test('parses "Highlight important instructions"', () => {
    const cmd = parseCommand('Highlight important instructions');
    expect(cmd.intent).toBe('highlight_section');
    expect(cmd.params.targetSection).toContain('instruction');
  });

  test('parses "Find everything related to electricity consumption"', () => {
    const cmd = parseCommand('Find everything related to electricity consumption');
    expect(cmd.intent).toBe('highlight_section');
    expect(cmd.params.targetSection).toContain('electricity consumption');
  });

  test('parses "Highlight values outside the reference range"', () => {
    const cmd = parseCommand('Highlight values outside the reference range');
    expect(cmd.intent).toBe('range_check');
    expect(cmd.params.direction).toBe('outside');
  });
});

describe('Multilingual Universal Commands (Hindi & Tamil)', () => {
  test('Hindi: "500 rupay se zyada ke kharche" -> amount_filter', () => {
    const cmd = parseCommand('500 rupay se zyada ke kharche');
    expect(cmd.intent).toBe('amount_filter');
    expect(cmd.params.threshold).toBe(500);
  });

  test('Tamil: "500 ku meela ullavai" -> amount_filter', () => {
    const cmd = parseCommand('500 ku meela ullavai');
    expect(cmd.intent).toBe('amount_filter');
    expect(cmd.params.threshold).toBe(500);
  });

  test('Hindi: "Aakhri tareeq dikhao" -> find_deadlines', () => {
    const cmd = parseCommand('Aakhri tareeq dikhao');
    expect(cmd.intent).toBe('find_deadlines');
  });

  test('Tamil: "Kadaisi thedi kaattu" -> find_deadlines', () => {
    const cmd = parseCommand('Kadaisi thedi kaattu');
    expect(cmd.intent).toBe('find_deadlines');
  });

  test('Hindi: "Sign kahan karna hai" -> find_signature_blocks', () => {
    const cmd = parseCommand('Sign kahan karna hai');
    expect(cmd.intent).toBe('find_signature_blocks');
  });

  test('Tamil: "Sign panna vendiya edam" -> find_signature_blocks', () => {
    const cmd = parseCommand('Sign panna vendiya edam');
    expect(cmd.intent).toBe('find_signature_blocks');
  });

  test('Hindi: "Kul rashi kitni hai" -> find_total_amount', () => {
    const cmd = parseCommand('Kul rashi kitni hai');
    expect(cmd.intent).toBe('find_total_amount');
  });

  test('Tamil: "Moththa amount kaattu" -> find_total_amount', () => {
    const cmd = parseCommand('Moththa amount kaattu');
    expect(cmd.intent).toBe('find_total_amount');
  });
});

describe('Universal Document Validation Engine (validateUniversal)', () => {
  const sampleQuestionPaper: UniversalDocument = {
    id: 'qp_101',
    title: 'Computer Science Mid-Term Exam',
    docType: 'question_paper',
    sourceUri: 'file:///docs/cs_exam.pdf',
    totalPages: 2,
    pages: [],
    entities: ['Question 1', 'Question 2', 'Question 3', 'Question 4'],
    evidenceBlocks: [
      {
        evidenceId: 'p1_q1',
        page: 1,
        type: 'question_item',
        text: '1. Define Polymorphism in Object-Oriented Programming. (2 marks)',
        label: 'Question 1',
        numericValue: 2,
        bbox: { x: 0.1, y: 0.2, w: 0.8, h: 0.05 },
        confidence: 0.98,
      },
      {
        evidenceId: 'p1_q2',
        page: 1,
        type: 'question_item',
        text: '2. Explain Dijkstra shortest path algorithm with an example graph. (8 marks)',
        label: 'Question 2',
        numericValue: 8,
        bbox: { x: 0.1, y: 0.35, w: 0.8, h: 0.08 },
        confidence: 0.99,
      },
      {
        evidenceId: 'p2_q3',
        page: 2,
        type: 'question_item',
        text: '3. Derive the time complexity of QuickSort best and worst cases. (8 marks)',
        label: 'Question 3',
        numericValue: 8,
        bbox: { x: 0.1, y: 0.15, w: 0.8, h: 0.08 },
        confidence: 0.98,
      },
    ],
  };

  test('marks all eight-mark questions on question paper across pages', () => {
    const cmd = parseCommand('Mark all eight-mark questions');
    const result = validateUniversal(cmd, sampleQuestionPaper);
    expect(result.drawCount).toBe(2);
    expect(result.findings[0].label).toBe('Question 2');
    expect(result.findings[0].page).toBe(1);
    expect(result.findings[1].label).toBe('Question 3');
    expect(result.findings[1].page).toBe(2);
  });

  const sampleContract: UniversalDocument = {
    id: 'lease_2024',
    title: 'Residential Lease Agreement',
    docType: 'legal_contract',
    sourceUri: 'file:///docs/lease.pdf',
    totalPages: 3,
    pages: [],
    entities: ['Cancellation Policy', 'Tenant Signature', 'Landlord Signature'],
    evidenceBlocks: [
      {
        evidenceId: 'p1_sec_cancellation',
        page: 2,
        type: 'paragraph',
        text: 'Section 14. Cancellation Policy: Either party may terminate this agreement with 30 days written notice.',
        sectionHeading: 'Cancellation Policy',
        bbox: { x: 0.05, y: 0.4, w: 0.9, h: 0.12 },
        confidence: 0.99,
      },
      {
        evidenceId: 'p3_sign_tenant',
        page: 3,
        type: 'signature_block',
        text: 'Signature of Tenant: _______________________ Date: _________',
        label: 'Tenant Signature',
        bbox: { x: 0.1, y: 0.75, w: 0.4, h: 0.06 },
        confidence: 0.98,
      },
    ],
  };

  test('highlights cancellation policy in legal agreement', () => {
    const cmd = parseCommand('Highlight the cancellation policy');
    const result = validateUniversal(cmd, sampleContract);
    expect(result.drawCount).toBe(1);
    expect(result.findings[0].ocrSource).toContain('Section 14. Cancellation Policy');
    expect(result.findings[0].page).toBe(2);
  });

  test('highlights signature block in legal agreement', () => {
    const cmd = parseCommand('Show where I need to sign');
    const result = validateUniversal(cmd, sampleContract);
    expect(result.drawCount).toBe(1);
    expect(result.findings[0].ocrSource).toContain('Signature of Tenant');
    expect(result.findings[0].page).toBe(3);
  });

  test('returns 0 findings gracefully when query has zero matches', () => {
    const cmd = parseCommand('Find unlisted entity xyz');
    const result = validateUniversal(cmd, sampleContract);
    expect(result.drawCount).toBe(0);
    expect(result.refuseCount).toBe(0);
  });

  test('medical advice request on legal contract does not trigger false medical refusal', () => {
    const cmd = parseCommand('Which medicine should I take for headache?');
    const result = validateUniversal(cmd, sampleContract);
    // On a contract, medical advice refusal should NOT fire
    expect(result.refuseCount).toBe(0);
  });

  test('medical advice request on medical_report strictly refuses with safe clinical disclaimer', () => {
    const bloodDoc = sampleToUniversalDocument(SAMPLE_APEX_BLOOD);
    const cmd = parseCommand('Which medicine should I take for high glucose?');
    const result = validateUniversal(cmd, bloodDoc);
    expect(result.refuseCount).toBe(1);
    expect(result.findings[0].refusalMessage).toContain('Nishan only highlights printed document values');
  });
});

describe('Dynamic Suggestions Engine Across All Document Types', () => {
  test('generates utility bill suggestions with consumption and total amount', () => {
    const suggestions = getDynamicSuggestions('utility_bill', ['Electricity Consumption', 'TNEB']);
    expect(suggestions).toContain('Total amount payable');
    expect(suggestions).toContain('Electricity consumption');
  });

  test('generates legal contract suggestions with cancellation policy and signature', () => {
    const suggestions = getDynamicSuggestions('legal_contract');
    expect(suggestions).toContain('Highlight cancellation policy');
    expect(suggestions).toContain('Show where I need to sign');
  });

  test('generates question paper suggestions with eight-mark questions', () => {
    const suggestions = getDynamicSuggestions('question_paper');
    expect(suggestions).toContain('Mark all eight-mark questions');
  });

  test('generates neutral suggestions when document type is unknown/general', () => {
    const suggestions = getDynamicSuggestions('general');
    expect(suggestions.length).toBeGreaterThan(0);
  });
});
