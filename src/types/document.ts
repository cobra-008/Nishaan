// Nishan Universal Document Types
// Generalized, evidence-grounded document intelligence representation

import { NormalizedBBox } from '../engine/validator';

export type UniversalDocType =
  | 'medical_report'
  | 'prescription'
  | 'hospital_bill'
  | 'utility_bill'
  | 'grocery_bill'
  | 'restaurant_bill'
  | 'gst_invoice'
  | 'bank_statement'
  | 'financial_doc'
  | 'insurance_policy'
  | 'legal_contract'
  | 'government_notice'
  | 'application_form'
  | 'educational_notes'
  | 'question_paper'
  | 'certificate'
  | 'circular'
  | 'whatsapp_document'
  | 'general';

export type EvidenceBlockType =
  | 'table_row'
  | 'table_cell'
  | 'heading'
  | 'paragraph'
  | 'key_value'
  | 'field'
  | 'list_item'
  | 'date_deadline'
  | 'amount_currency'
  | 'signature_block'
  | 'question_item';

export interface DocumentEvidenceBlock {
  evidenceId: string; // Unique source identifier: e.g. "p1_row_1", "p1_blk_2"
  page: number; // 1-indexed page number
  type: EvidenceBlockType;
  text: string; // Exact verbatim printed text
  label?: string; // Field label, row description, or question header
  value?: string; // Printed measurement, amount, or statement
  numericValue?: number; // Parsed numerical value (for amounts, test values, marks)
  unit?: string; // Measurement unit (e.g. "g/dL", "kWh", "marks", "INR")
  currency?: string; // Currency code if applicable (e.g. "INR", "USD")
  date?: string; // Parsed date string or deadline
  printedRange?: {
    low?: number;
    high?: number;
    raw: string;
  };
  bbox: NormalizedBBox; // 0.0–1.0 normalized coordinates
  confidence: number; // Recognition confidence (0.0–1.0)
  sectionHeading?: string;
  isAbnormal?: boolean; // Pre-calculated abnormal flag for medical reports
}

export interface UniversalPage {
  pageNumber: number; // 1-indexed
  imageUri?: string; // Optional image URI / preview for this page
  width: number;
  height: number;
  evidenceBlocks: DocumentEvidenceBlock[];
}

export interface UniversalDocument {
  id: string;
  title: string;
  subtitle?: string;
  docType: UniversalDocType;
  sourceUri: string;
  mimeType?: string;
  totalPages: number;
  pages: UniversalPage[];
  evidenceBlocks: DocumentEvidenceBlock[];
  entities: string[]; // Dynamic extracted entities/keys
  summary?: string;
}
