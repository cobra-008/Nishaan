// Nishan Dynamic Instruction Suggestion Engine
// Generates document-aware voice & touch chips based on actual OCR-extracted evidence.
// Uses neutral suggestions before classification and document-specific suggestions afterward.

import { DetectedDocumentType } from '../providers/OcrProvider';
import { UniversalDocType, UniversalDocument } from '../types/document';
import { LabRow, BillingRow } from './validator';

/**
 * Detects whether the document is an academic marksheet, score report, or grade sheet
 * from its entities, title, or evidence blocks.
 */
function isMarksheetDocument(
  entities: string[],
  doc?: UniversalDocument | null
): boolean {
  if (
    doc?.docType &&
    [
      'grocery_bill',
      'restaurant_bill',
      'gst_invoice',
      'utility_bill',
      'medical_report',
      'prescription',
      'hospital_bill',
      'bank_statement',
    ].includes(doc.docType)
  ) {
    return false;
  }

  const textPool = [
    ...entities,
    doc?.title || '',
    doc?.subtitle || '',
    ...(doc?.evidenceBlocks?.slice(0, 35).map((b) => `${b.label || ''} ${b.value || ''} ${b.text}`) || []),
  ]
    .join(' ')
    .toLowerCase();

  const hasAcademicContext = /student|candidate|roll\s*no|register\s*no|reg\s*no|exam|semester|marksheet|mark\s*sheet|transcript|grade\s*sheet|report\s*card|school|college|university/i.test(
    textPool
  );
  const hasGradesOrMarks = /grade|marks|percentage|cgpa|gpa|score|result/i.test(textPool);

  return (
    (hasAcademicContext && hasGradesOrMarks) ||
    /marksheet|mark\s*sheet|report\s*card|grade\s*sheet/i.test(textPool)
  );
}

export function getDynamicSuggestions(
  documentType: DetectedDocumentType | UniversalDocType | string | null,
  availableEntities: string[] = [],
  labRows: LabRow[] = [],
  billingRows: BillingRow[] = [],
  universalDoc?: UniversalDocument | null
): string[] {
  // 0. Academic Marksheet / Score Report (Bug 2 fix: ground suggestions in real document evidence)
  if (isMarksheetDocument(availableEntities, universalDoc)) {
    const suggestions: string[] = [];

    // Check if "A+" or other grade is in evidence
    const allText = [
      ...availableEntities,
      ...(universalDoc?.evidenceBlocks?.map((b) => `${b.value || ''} ${b.text}`) || []),
    ].join(' ');

    if (/A\+/i.test(allText) || /grade/i.test(allText)) {
      suggestions.push('Who all got A+ grade');
    } else {
      suggestions.push('Who all got A+ grade');
    }

    suggestions.push('Marks above 90', 'Highest marks', 'Pass percentage');

    // Add up to 1 real entity if available (e.g., student name or subject)
    const unique = Array.from(new Set(availableEntities)).filter(
      (e) => !/grade|marks|percentage|total|roll/i.test(e)
    );
    if (unique.length > 0) {
      suggestions.push(unique[0]);
    }

    return suggestions.slice(0, 5);
  }
  // 1. Blood / Medical report: strictly lab-focused, ZERO billing chips
  if (documentType === 'blood_report' || documentType === 'medical_report') {
    // Lead with concise natural label "Abnormal values", retain "Values outside reference range" for full query matching
    const suggestions: string[] = ['Abnormal values', 'Values outside reference range'];

    // Add up to 2 real test names extracted from the document
    const entities = availableEntities.length > 0
      ? availableEntities
      : labRows.map((r) => r.testName).filter(Boolean);

    const uniqueTests = Array.from(new Set(entities));
    for (let i = 0; i < Math.min(2, uniqueTests.length); i++) {
      suggestions.push(uniqueTests[i]);
    }

    if (uniqueTests.length > 0) {
      suggestions.push(`Only ${uniqueTests[0]} value`);
    } else {
      suggestions.push('Hemoglobin', 'Only Hemoglobin value');
    }

    return suggestions.slice(0, 5);
  }

  // 2. Prescription
  if (documentType === 'prescription') {
    const suggestions = ['Medications prescribed', 'Dosage instructions', 'Doctor details'];
    const unique = Array.from(new Set(availableEntities));
    for (let i = 0; i < Math.min(2, unique.length); i++) {
      suggestions.push(unique[i]);
    }
    return suggestions.slice(0, 5);
  }

  // 3. Hospital / Medical bill: strictly billing-focused, ZERO lab chips
  if (documentType === 'hospital_bill') {
    const suggestions: string[] = [];

    // Dynamically calculate threshold based on bill amounts if available
    const amounts = billingRows.map((r) => r.amount).filter((a): a is number => typeof a === 'number' && a > 0);
    if (amounts.length > 0) {
      const max = Math.max(...amounts);
      const threshold = max > 3000 ? 1500 : max > 1000 ? 500 : 250;
      suggestions.push(`Charges above ${threshold}`);
    } else {
      suggestions.push('Charges above 1500');
    }

    suggestions.push('Duplicate entries', 'Total amount');

    const entities = availableEntities.length > 0
      ? availableEntities
      : billingRows.map((r) => r.description).filter(Boolean);

    const uniqueItems = Array.from(new Set(entities));
    for (let i = 0; i < Math.min(2, uniqueItems.length); i++) {
      suggestions.push(uniqueItems[i]);
    }

    return suggestions.slice(0, 5);
  }

  // 4. Utility bill (Electricity, Water, Gas)
  if (documentType === 'utility_bill') {
    const suggestions = [
      'Total amount payable',
      'Electricity consumption',
      'Due date',
      'Consumer number',
    ];
    const unique = Array.from(new Set(availableEntities));
    for (let i = 0; i < Math.min(1, unique.length); i++) {
      suggestions.push(unique[i]);
    }
    return suggestions.slice(0, 5);
  }

  // 5. Invoices, Receipts & Commercial Bills
  if (
    documentType === 'gst_invoice' ||
    documentType === 'grocery_bill' ||
    documentType === 'restaurant_bill' ||
    /receipt|invoice|supermarket|mart|store|billing/i.test(universalDoc?.title || '') ||
    /receipt|subtotal|tax\s*invoice/i.test(availableEntities.join(' '))
  ) {
    const suggestions = ['Most expensive item', 'Total amount', 'Show discount', 'Show tax'];
    const unique = Array.from(new Set(availableEntities)).filter(
      (e) => !/total|tax|discount|subtotal|gst/i.test(e)
    );
    for (let i = 0; i < Math.min(1, unique.length); i++) {
      suggestions.push(unique[i]);
    }
    return suggestions.slice(0, 5);
  }

  // 6. Bank statement & Financial Documents
  if (documentType === 'bank_statement' || documentType === 'financial_doc') {
    const suggestions = ['Debits above 1000', 'Total amount', 'Account number'];
    const unique = Array.from(new Set(availableEntities));
    for (let i = 0; i < Math.min(2, unique.length); i++) {
      suggestions.push(unique[i]);
    }
    return suggestions.slice(0, 5);
  }

  // 7. Insurance policy
  if (documentType === 'insurance_policy') {
    const suggestions = ['Policy number', 'Coverage amount', 'Premium due date', 'Exclusions'];
    const unique = Array.from(new Set(availableEntities));
    for (let i = 0; i < Math.min(1, unique.length); i++) {
      suggestions.push(unique[i]);
    }
    return suggestions.slice(0, 5);
  }

  // 8. Legal agreements & Contracts
  if (documentType === 'legal_contract') {
    const suggestions = [
      'Highlight cancellation policy',
      'Show where I need to sign',
      'Payment terms',
      'Termination clause',
    ];
    return suggestions.slice(0, 5);
  }

  // 9. Government notices, circulars, application forms
  if (
    documentType === 'official_notice' ||
    documentType === 'government_notice' ||
    documentType === 'application_form' ||
    documentType === 'circular'
  ) {
    const suggestions = ['Registration deadline', 'Event date', 'Venue', 'Show all deadlines'];
    const unique = Array.from(new Set(availableEntities));
    for (let i = 0; i < Math.min(2, unique.length); i++) {
      suggestions.push(unique[i]);
    }
    return suggestions.slice(0, 5);
  }

  // 10. Educational notes & Question papers
  if (documentType === 'question_paper' || documentType === 'educational_notes') {
    const suggestions = [
      'Mark all eight-mark questions',
      'Total marks',
      'Important instructions',
    ];
    const unique = Array.from(new Set(availableEntities));
    for (let i = 0; i < Math.min(2, unique.length); i++) {
      suggestions.push(unique[i]);
    }
    return suggestions.slice(0, 5);
  }

  // 11. Neutral suggestions before classification (clean examples across domains)
  return ['Abnormal values', 'Charges above 1500', 'Registration deadline'];
}

export function getNoMatchSuggestions(
  documentType: DetectedDocumentType | UniversalDocType | string | null,
  availableEntities: string[] = [],
  universalDoc?: UniversalDocument | null
): string[] {
  if (isMarksheetDocument(availableEntities, universalDoc)) {
    return ['Who all got A+ grade', 'Marks above 90', 'Highest marks', 'Pass percentage'];
  }

  const unique = Array.from(new Set(availableEntities)).filter(Boolean);
  if (unique.length > 0) {
    return unique.slice(0, 6);
  }

  if (documentType === 'blood_report' || documentType === 'medical_report') {
    return ['Abnormal values', 'Hemoglobin', 'Glucose', 'Platelet Count', 'Values outside reference range'];
  }

  if (documentType === 'hospital_bill') {
    return ['Charges above 1500', 'Duplicate entries', 'Total amount', 'Room Charges', 'Pharmacy'];
  }

  if (documentType === 'utility_bill') {
    return ['Total amount payable', 'Electricity consumption', 'Due date', 'Consumer number'];
  }

  if (documentType === 'legal_contract') {
    return ['Highlight cancellation policy', 'Show where I need to sign', 'Payment terms'];
  }

  if (documentType === 'question_paper') {
    return ['Mark all eight-mark questions', 'Total marks', 'Important instructions'];
  }

  return ['Abnormal values', 'Charges above 1500', 'Registration deadline'];
}
