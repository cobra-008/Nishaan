// Nishan Universal Document Adapter
// Seamlessly bridges classic OCR rows and modern universal documents

import { LabRow, BillingRow, OCRRow, NormalizedBBox } from './validator';
import { UniversalDocument, UniversalDocType, DocumentEvidenceBlock, UniversalPage } from '../types/document';
import { SampleDocument } from '../data/sampleDocuments';

/**
 * Maps a sample document to a high-fidelity UniversalDocument representation.
 */
export function sampleToUniversalDocument(doc: SampleDocument): UniversalDocument {
  const evidenceBlocks: DocumentEvidenceBlock[] = [];

  let universalDocType: UniversalDocType = 'general';
  if (doc.type === 'blood_report') universalDocType = 'medical_report';
  else if (doc.type === 'hospital_bill') universalDocType = 'hospital_bill';
  else if (doc.type === 'official_notice') universalDocType = 'government_notice';

  // 1. Blood report rows
  if (doc.type === 'blood_report' && doc.labRows.length > 0) {
    doc.labRows.forEach((row) => {
      const isAbnormal =
        row.printedRange &&
        row.numericValue !== null &&
        row.numericValue !== undefined &&
        (row.printedRange.low !== undefined && row.numericValue < row.printedRange.low ||
         row.printedRange.high !== undefined && row.numericValue > row.printedRange.high);

      evidenceBlocks.push({
        evidenceId: `p1_row_${row.rowIndex}`,
        page: 1,
        type: 'table_row',
        text: `${row.testName} ${row.value} ${row.unit || ''} ${row.rawRange || ''}`.trim(),
        label: row.testName,
        value: row.value,
        numericValue: row.numericValue ?? undefined,
        unit: row.unit,
        printedRange: row.printedRange,
        bbox: row.bbox,
        confidence: row.confidence || 0.98,
        sectionHeading: 'Laboratory Investigations',
        isAbnormal,
      });
    });
  }

  // 2. Hospital bill rows
  else if (doc.type === 'hospital_bill' && doc.billingRows.length > 0) {
    doc.billingRows.forEach((row) => {
      evidenceBlocks.push({
        evidenceId: `p1_row_${row.rowIndex}`,
        page: 1,
        type: 'table_row',
        text: `${row.description} ${row.rawAmount}`.trim(),
        label: row.description,
        value: row.rawAmount,
        numericValue: row.amount,
        currency: 'INR',
        bbox: row.bbox,
        confidence: row.confidence || 0.98,
        sectionHeading: 'Hospital Services',
      });
    });
  }

  // 3. Notice / general rows
  else if (doc.allRows.length > 0) {
    doc.allRows.forEach((row) => {
      const fullText = row.tokens.map((t) => t.text).join(' ').trim();
      const firstColon = fullText.indexOf(':');
      let label: string | undefined;
      let val: string | undefined;

      if (firstColon !== -1) {
        label = fullText.slice(0, firstColon).trim();
        val = fullText.slice(firstColon + 1).trim();
      }

      evidenceBlocks.push({
        evidenceId: `p1_row_${row.rowIndex}`,
        page: 1,
        type: label ? 'key_value' : 'paragraph',
        text: fullText,
        label,
        value: val,
        bbox: row.bbox,
        confidence: row.confidence || 0.97,
      });
    });
  }

  const page: UniversalPage = {
    pageNumber: 1,
    imageUri: doc.imageUri,
    width: doc.imageWidth,
    height: doc.imageHeight,
    evidenceBlocks,
  };

  const entities =
    universalDocType === 'medical_report'
      ? doc.labRows.map((r) => r.testName).filter(Boolean)
      : universalDocType === 'hospital_bill'
      ? doc.billingRows.map((r) => r.description).filter(Boolean)
      : evidenceBlocks.map((b) => b.label || b.text.slice(0, 30)).filter(Boolean);

  return {
    id: doc.id,
    title: doc.title,
    subtitle: doc.subtitle,
    docType: universalDocType,
    sourceUri: doc.imageUri,
    totalPages: 1,
    pages: [page],
    evidenceBlocks,
    entities,
  };
}

/**
 * Converts generic raw OCR blocks and lines into a UniversalDocument.
 */
export function rawOcrToUniversalDocument(
  docId: string,
  sourceUri: string,
  title: string,
  docType: UniversalDocType,
  evidenceBlocks: DocumentEvidenceBlock[],
  totalPages: number = 1,
  width: number = 800,
  height: number = 1100
): UniversalDocument {
  const pages: UniversalPage[] = [];

  for (let p = 1; p <= totalPages; p++) {
    const pageBlocks = evidenceBlocks.filter((b) => b.page === p);
    pages.push({
      pageNumber: p,
      imageUri: p === 1 ? sourceUri : undefined,
      width,
      height,
      evidenceBlocks: pageBlocks,
    });
  }

  const entities = Array.from(
    new Set(
      evidenceBlocks
        .map((b) => b.label || (b.text.length < 40 ? b.text : undefined))
        .filter((s): s is string => Boolean(s))
    )
  );

  return {
    id: docId,
    title,
    docType,
    sourceUri,
    totalPages,
    pages,
    evidenceBlocks,
    entities,
  };
}

/**
 * Transforms raw Gemini universal JSON response into a typed UniversalDocument and OcrResult.
 */
export function geminiResponseToUniversalDocument(
  parsedJson: any,
  sourceUri: string,
  mimeType: string = 'image/jpeg',
  fileName?: string
): { universalDoc: UniversalDocument; ocrResult: any } {
  const docTypeStr = String(parsedJson?.documentType || 'general').toLowerCase();
  const validDocTypes: UniversalDocType[] = [
    'medical_report',
    'prescription',
    'hospital_bill',
    'utility_bill',
    'grocery_bill',
    'restaurant_bill',
    'gst_invoice',
    'bank_statement',
    'financial_doc',
    'insurance_policy',
    'legal_contract',
    'government_notice',
    'application_form',
    'educational_notes',
    'question_paper',
    'certificate',
    'circular',
    'whatsapp_document',
    'general',
  ];

  const docType: UniversalDocType = validDocTypes.includes(docTypeStr as UniversalDocType)
    ? (docTypeStr as UniversalDocType)
    : 'general';

  const title = String(parsedJson?.title || fileName || 'Document');
  const subtitle = parsedJson?.subtitle ? String(parsedJson.subtitle) : undefined;
  const summary = parsedJson?.summary ? String(parsedJson.summary) : undefined;
  const totalPages = Math.max(1, Number(parsedJson?.totalPages) || 1);

  const rawBlocks: any[] = Array.isArray(parsedJson?.blocks)
    ? parsedJson.blocks
    : Array.isArray(parsedJson?.rows)
    ? parsedJson.rows
    : [];

  const evidenceBlocks: DocumentEvidenceBlock[] = [];
  const allRows: OCRRow[] = [];
  const labRows: LabRow[] = [];
  const billingRows: BillingRow[] = [];
  const allTokens: string[] = [];

  rawBlocks.forEach((block, index) => {
    const pageNum = Math.max(1, Number(block?.page) || 1);
    const rawText = String(block?.text || block?.rawText || `${block?.label || ''} ${block?.value || ''}`).trim();
    if (!rawText) return;

    const evidenceId = String(block?.evidenceId || `p${pageNum}_blk_${index + 1}`);
    const confidence = typeof block?.confidence === 'number' ? block.confidence : 0.95;

    // Coordinate conversion: box_2d [ymin, xmin, ymax, xmax] in 0-1000 scale
    const box = Array.isArray(block?.box_2d) && block.box_2d.length >= 4 ? block.box_2d : [0, 0, 100, 1000];
    const ymin = Number(box[0]);
    const xmin = Number(box[1]);
    const ymax = Number(box[2]);
    const xmax = Number(box[3]);

    const bbox: NormalizedBBox = {
      x: Math.max(0, Math.min(1, xmin / 1000)),
      y: Math.max(0, Math.min(1, ymin / 1000)),
      w: Math.max(0.02, Math.min(1, (xmax - xmin) / 1000)),
      h: Math.max(0.015, Math.min(1, (ymax - ymin) / 1000)),
    };

    // Words and tokens
    const words = rawText.split(/\s+/).filter(Boolean);
    words.forEach((w) => allTokens.push(w));
    const tokenW = words.length > 0 ? bbox.w / words.length : bbox.w;
    const tokens = words.map((w, wIdx) => ({
      text: w,
      confidence,
      bbox: {
        x: bbox.x + wIdx * tokenW,
        y: bbox.y,
        w: tokenW,
        h: bbox.h,
      },
    }));

    // Numeric parsing
    let numericValue: number | undefined;
    if (typeof block?.numericValue === 'number' && !isNaN(block.numericValue)) {
      numericValue = block.numericValue;
    } else if (block?.value != null) {
      const parsedNum = parseFloat(String(block.value).replace(/[^0-9.-]/g, ''));
      if (!isNaN(parsedNum)) numericValue = parsedNum;
    }

    // Range parsing
    let printedRange = block?.printedRange;
    if (!printedRange && (block?.refMin != null || block?.refMax != null)) {
      printedRange = {
        low: block.refMin != null ? Number(block.refMin) : undefined,
        high: block.refMax != null ? Number(block.refMax) : undefined,
        raw: `${block.refMin ?? ''}-${block.refMax ?? ''}`,
      };
    }

    // Abnormal flag
    const isAbnormal =
      block?.isAbnormal === true ||
      (Boolean(printedRange) &&
        numericValue !== undefined &&
        ((printedRange?.low !== undefined && numericValue < printedRange.low) ||
          (printedRange?.high !== undefined && numericValue > printedRange.high)));

    const blockType = (block?.type ||
      (printedRange || docType === 'medical_report' ? 'table_row' :
       numericValue !== undefined ? 'amount_currency' : 'paragraph')) as any;

    const evidenceBlock: DocumentEvidenceBlock = {
      evidenceId,
      page: pageNum,
      type: blockType,
      text: rawText,
      label: block?.label ? String(block.label) : undefined,
      value: block?.value != null ? String(block.value) : undefined,
      numericValue,
      unit: block?.unit ? String(block.unit) : undefined,
      currency: block?.currency ? String(block.currency) : (numericValue !== undefined && ['hospital_bill', 'utility_bill', 'gst_invoice', 'restaurant_bill', 'grocery_bill'].includes(docType) ? 'INR' : undefined),
      date: block?.date ? String(block.date) : undefined,
      printedRange,
      isAbnormal,
      bbox,
      confidence,
      sectionHeading: block?.sectionHeading ? String(block.sectionHeading) : undefined,
    };

    evidenceBlocks.push(evidenceBlock);

    // Build row for page 1
    if (pageNum === 1) {
      const ocrRow: OCRRow = {
        rowIndex: index + 1,
        tokens,
        bbox,
        confidence,
      };
      allRows.push(ocrRow);

      if (evidenceBlock.label && (evidenceBlock.printedRange || docType === 'medical_report')) {
        labRows.push({
          ...ocrRow,
          testName: evidenceBlock.label,
          value: evidenceBlock.value || String(evidenceBlock.numericValue || ''),
          numericValue: evidenceBlock.numericValue,
          unit: evidenceBlock.unit || 'units',
          rawRange: evidenceBlock.printedRange?.raw,
          printedRange: evidenceBlock.printedRange,
        });
      }

      if (evidenceBlock.label && evidenceBlock.numericValue !== undefined) {
        billingRows.push({
          ...ocrRow,
          description: evidenceBlock.label,
          amount: evidenceBlock.numericValue,
          rawAmount: evidenceBlock.value || String(evidenceBlock.numericValue),
        });
      }
    }
  });

  // Pages
  const pages: UniversalPage[] = [];
  for (let p = 1; p <= totalPages; p++) {
    pages.push({
      pageNumber: p,
      imageUri: p === 1 ? sourceUri : undefined,
      width: 800,
      height: 1100,
      evidenceBlocks: evidenceBlocks.filter((b) => b.page === p),
    });
  }

  // Entities
  const explicitEntities: string[] = Array.isArray(parsedJson?.entities) ? parsedJson.entities : [];
  const derivedEntities = evidenceBlocks
    .map((b) => b.label || (b.text.length < 35 ? b.text : undefined))
    .filter((s): s is string => Boolean(s));
  const entities = Array.from(new Set([...explicitEntities, ...derivedEntities])).slice(0, 30);

  const universalDoc: UniversalDocument = {
    id: `doc_${Date.now()}`,
    title,
    subtitle,
    docType,
    sourceUri,
    mimeType,
    totalPages,
    pages,
    evidenceBlocks,
    entities,
    summary,
  };

  let legacyDocType: 'blood_report' | 'hospital_bill' | 'official_notice' | 'general' = 'general';
  if (docType === 'medical_report' || docType === 'prescription') {
    legacyDocType = 'blood_report';
  } else if (['hospital_bill', 'utility_bill', 'grocery_bill', 'restaurant_bill', 'gst_invoice', 'bank_statement', 'financial_doc'].includes(docType)) {
    legacyDocType = 'hospital_bill';
  } else if (['government_notice', 'circular', 'application_form', 'legal_contract', 'question_paper'].includes(docType)) {
    legacyDocType = 'official_notice';
  }

  const sections = Array.from(
    new Set(evidenceBlocks.map((b) => b.sectionHeading).filter((s): s is string => Boolean(s)))
  );

  const ocrResult = {
    documentType: legacyDocType,
    labRows,
    billingRows,
    allRows,
    tokens: allTokens,
    sections: sections.length > 0 ? sections : ['General Findings', 'Details'],
    availableEntities: entities,
    imageWidth: 800,
    imageHeight: 1100,
    isMock: false,
  };

  return { universalDoc, ocrResult };
}
