// Nishan OCR Provider
// Integrates live Gemini Flash and Google Cloud Vision APIs with strict sample-only mock fallback

import * as FileSystem from 'expo-file-system/legacy';
import { LabRow, BillingRow, OCRRow, OCRToken, parsePrintedRange } from '../engine/validator';
import { QuadCorners } from '../vision/types';
import { UniversalDocument, UniversalDocType } from '../types/document';
import { sampleToUniversalDocument, geminiResponseToUniversalDocument } from '../engine/universalAdapter';
import {
  HAS_VISION_KEY,
  HAS_GEMINI_KEY,
  GEMINI_API_KEY,
  GOOGLE_VISION_ENDPOINT,
  GEMINI_OCR_ENDPOINT,
} from '../config/env';
import {
  SAMPLE_BLOOD_REPORT,
  SAMPLE_HOSPITAL_BILL,
  SAMPLE_OFFICIAL_NOTICE,
  SAMPLE_APEX_BLOOD,
  SAMPLE_PRIYA_BILL,
  SAMPLE_ANNA_NOTICE,
  SampleDocument,
} from '../data/sampleDocuments';

export type DetectedDocumentType = 'blood_report' | 'hospital_bill' | 'official_notice' | 'general';

export interface OcrResult {
  documentType: DetectedDocumentType;
  labRows: LabRow[];
  billingRows: BillingRow[];
  allRows: OCRRow[];
  tokens: string[];
  sections: string[];
  availableEntities: string[];
  imageWidth: number;
  imageHeight: number;
  isMock: boolean;
  noKey?: boolean;
  error?: string;
  errorCode?: 'no_key' | 'auth_error' | 'model_not_found' | 'quota_exceeded' | 'network_error' | 'ocr_error';
}

export interface UniversalOcrResult {
  universalDoc: UniversalDocument;
  ocrResult: OcrResult;
}

export class OcrProvider {
  /**
   * Universal extraction method: supports arbitrary document formats (PDF, JPG, PNG, TXT, DOCX),
   * multipage layouts, and unstructured documents via generalized Gemini intelligence.
   */
  public static async extractUniversal(
    sourceUri: string,
    mimeType: string = 'image/jpeg',
    fileName?: string,
    base64Override?: string
  ): Promise<UniversalOcrResult> {
    // 1. Explicit sample document
    if (sourceUri.startsWith('sample://')) {
      const ocrResult = this.getMockResult(sourceUri);
      let sampleDoc: SampleDocument;
      if (sourceUri.includes('apex-blood-report')) sampleDoc = SAMPLE_APEX_BLOOD;
      else if (sourceUri.includes('priya-hospital-bill')) sampleDoc = SAMPLE_PRIYA_BILL;
      else if (sourceUri.includes('anna-notice')) sampleDoc = SAMPLE_ANNA_NOTICE;
      else if (sourceUri.includes('kaveri-blood-report')) sampleDoc = SAMPLE_BLOOD_REPORT;
      else if (sourceUri.includes('sri-balaji-hospital-bill')) sampleDoc = SAMPLE_HOSPITAL_BILL;
      else if (sourceUri.includes('bill') || sourceUri.includes('hospital')) sampleDoc = SAMPLE_HOSPITAL_BILL;
      else if (sourceUri.includes('notice') || sourceUri.includes('official') || sourceUri.includes('tax')) sampleDoc = SAMPLE_OFFICIAL_NOTICE;
      else sampleDoc = SAMPLE_BLOOD_REPORT;

      const universalDoc = sampleToUniversalDocument(sampleDoc);
      return { universalDoc, ocrResult };
    }

    // 2. No API key configured
    if (!HAS_GEMINI_KEY && !HAS_VISION_KEY) {
      console.log('[UniversalOCR] No Gemini API key in .env. Returning noKey without mock substitution.');
      const emptyDoc: UniversalDocument = {
        id: `doc_${Date.now()}`,
        title: fileName || 'Document',
        docType: 'general',
        sourceUri,
        totalPages: 1,
        pages: [],
        evidenceBlocks: [],
        entities: [],
      };
      return {
        universalDoc: emptyDoc,
        ocrResult: {
          documentType: 'general',
          labRows: [],
          billingRows: [],
          allRows: [],
          tokens: [],
          sections: [],
          availableEntities: [],
          imageWidth: 800,
          imageHeight: 1100,
          isMock: false,
          noKey: true,
          errorCode: 'no_key',
        },
      };
    }

    try {
      const isTxt = mimeType === 'text/plain' || fileName?.toLowerCase().endsWith('.txt');
      const isPdf = mimeType === 'application/pdf' || fileName?.toLowerCase().endsWith('.pdf');
      const isDocx =
        mimeType.includes('word') ||
        fileName?.toLowerCase().endsWith('.docx') ||
        fileName?.toLowerCase().endsWith('.doc');

      let textContent: string | undefined;
      let base64Data: string | undefined;

      if (isTxt) {
        if (base64Override) {
          textContent = base64Override;
        } else {
          textContent = await FileSystem.readAsStringAsync(sourceUri, {
            encoding: FileSystem.EncodingType.UTF8,
          });
        }
      } else {
        if (base64Override && base64Override.trim().length > 0) {
          base64Data = base64Override;
        } else if (sourceUri.startsWith('data:')) {
          base64Data = sourceUri.split(',')[1];
        } else {
          base64Data = await FileSystem.readAsStringAsync(sourceUri, {
            encoding: FileSystem.EncodingType.Base64,
          });
        }
      }

      if (HAS_GEMINI_KEY) {
        return await this.extractUniversalWithGemini({
          sourceUri,
          mimeType: isPdf ? 'application/pdf' : isDocx ? 'application/vnd.openxmlformats-officedocument.wordprocessingml.document' : isTxt ? 'text/plain' : mimeType,
          fileName,
          base64Data,
          textContent,
        });
      }

      // Fallback to legacy Vision
      const legacyResult = await this.extractWithVision(base64Data || '');
      const universalDoc: UniversalDocument = {
        id: `doc_${Date.now()}`,
        title: fileName || 'Uploaded Document',
        docType: legacyResult.documentType === 'blood_report' ? 'medical_report' : legacyResult.documentType === 'hospital_bill' ? 'hospital_bill' : 'general',
        sourceUri,
        totalPages: 1,
        pages: [{
          pageNumber: 1,
          imageUri: sourceUri,
          width: legacyResult.imageWidth,
          height: legacyResult.imageHeight,
          evidenceBlocks: legacyResult.allRows.map((r, i) => ({
            evidenceId: `p1_row_${i + 1}`,
            page: 1,
            type: 'paragraph',
            text: r.tokens.map((t) => t.text).join(' '),
            bbox: r.bbox,
            confidence: r.confidence,
          })),
        }],
        evidenceBlocks: [],
        entities: legacyResult.availableEntities,
      };
      return { universalDoc, ocrResult: legacyResult };
    } catch (err: any) {
      console.warn('[UniversalOCR] Extraction failed:', err?.message || err);
      const errorCode = err?.errorCode || (String(err?.message || '').toLowerCase().includes('network') ? 'network_error' : 'ocr_error');
      const emptyDoc: UniversalDocument = {
        id: `doc_${Date.now()}`,
        title: fileName || 'Document',
        docType: 'general',
        sourceUri,
        totalPages: 1,
        pages: [],
        evidenceBlocks: [],
        entities: [],
      };
      return {
        universalDoc: emptyDoc,
        ocrResult: {
          documentType: 'general',
          labRows: [],
          billingRows: [],
          allRows: [],
          tokens: [],
          sections: [],
          availableEntities: [],
          imageWidth: 800,
          imageHeight: 1100,
          isMock: false,
          error: String(err?.message || err),
          errorCode,
        },
      };
    }
  }

  /**
   * Universal document intelligence parser powered by Gemini Flash multimodal inference.
   */
  private static async extractUniversalWithGemini(params: {
    sourceUri: string;
    mimeType: string;
    fileName?: string;
    base64Data?: string;
    textContent?: string;
  }): Promise<UniversalOcrResult> {
    const { sourceUri, mimeType, fileName, base64Data, textContent } = params;

    const prompt = `You are a high-precision universal document intelligence and visual evidence engine for Nishan.
Analyze this uploaded document (which may be a medical report, prescription, utility bill, hospital bill, grocery bill, restaurant bill, GST invoice, receipt, bank statement, financial document, insurance policy, legal agreement/contract, government notice, application form, educational notes/textbook, question paper, letter, certificate, circular, WhatsApp document image/screenshot, or general document).
Extract all structured and unstructured information into normalized evidence blocks.

Determine:
1. documentType: EXACTLY one of:
   "medical_report", "prescription", "hospital_bill", "utility_bill", "grocery_bill", "restaurant_bill", "gst_invoice", "bank_statement", "financial_doc", "insurance_policy", "legal_contract", "government_notice", "application_form", "educational_notes", "question_paper", "certificate", "circular", "whatsapp_document", "general"
2. title: concise name/title of this document (e.g. "Electricity Bill - TNEB", "Apex Diagnostic Report", "Annual Lease Agreement", "Physics Mid-Term Exam")
3. subtitle: issuing entity, date, or account/patient/party identifier
4. totalPages: number of pages detected (at least 1)
5. summary: 1-2 sentence executive summary of the content
6. entities: list of key extracted entity names, line items, parameters, or headings (up to 25 items)
7. blocks: list of extracted visual evidence blocks. For EACH block:
   - evidenceId: unique string identifier (e.g., "p1_row_1", "p1_blk_2", "p2_sec_1")
   - page: integer page number (1-indexed)
   - type: "table_row" | "heading" | "paragraph" | "key_value" | "field" | "date_deadline" | "amount_currency" | "signature_block" | "question_item"
   - text: exact verbatim printed/written text as it appears
   - label: label, description, or question tag (e.g., "Hemoglobin", "Room Charges", "Due Date", "Question 3 (b)", "Signature of Tenant")
   - value: extracted value or statement (e.g., "14.2", "₹1,500.00", "25-Oct-2024", "8 marks")
   - numericValue: float number if this block contains a measurable number, charge, consumption units, score, or lab result; otherwise null
   - unit: unit string if present (e.g., "g/dL", "INR", "kWh", "marks", "units")
   - currency: 3-letter currency code (e.g., "INR", "USD") if financial, otherwise null
   - date: standard ISO date "YYYY-MM-DD" or printed date string if this block represents a date, due date, or deadline
   - printedRange: { low: number, high: number, raw: string } if reference/normal range is printed (e.g. for medical lab tests); otherwise null
   - isAbnormal: true if this is a laboratory test and the numericValue is outside the reference range
   - box_2d: bounding box [ymin, xmin, ymax, xmax] in 0-1000 coordinate scale (0,0 is top-left, 1000,1000 is bottom-right)
   - confidence: float 0.0 to 1.0 confidence score
   - sectionHeading: name of the enclosing section or table header

Return strictly valid JSON matching this schema:
{
  "documentType": string,
  "title": string,
  "subtitle": string,
  "totalPages": number,
  "summary": string,
  "entities": string[],
  "blocks": [
    {
      "evidenceId": string,
      "page": number,
      "type": string,
      "text": string,
      "label": string,
      "value": string,
      "numericValue": number or null,
      "unit": string or null,
      "currency": string or null,
      "date": string or null,
      "printedRange": { "low": number, "high": number, "raw": string } or null,
      "isAbnormal": boolean or null,
      "box_2d": [number, number, number, number],
      "confidence": number,
      "sectionHeading": string
    }
  ]
}`;

    const parts: any[] = [{ text: prompt }];
    if (textContent) {
      parts.push({ text: `Document Text Content:\n${textContent}` });
    } else if (base64Data) {
      parts.push({
        inlineData: {
          mimeType: mimeType || 'image/jpeg',
          data: base64Data,
        },
      });
    }

    const requestBody = {
      contents: [{ parts }],
      generationConfig: {
        responseMimeType: 'application/json',
        thinkingConfig: {
          thinkingLevel: 'LOW',
        },
      },
    };

    const response = await fetch(GEMINI_OCR_ENDPOINT, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'x-goog-api-key': GEMINI_API_KEY,
      },
      body: JSON.stringify(requestBody),
    });

    if (!response.ok) {
      const errText = await response.text();
      let errorCode: 'model_not_found' | 'auth_error' | 'quota_exceeded' | 'ocr_error' = 'ocr_error';
      if (response.status === 404) errorCode = 'model_not_found';
      else if (response.status === 401 || response.status === 403) errorCode = 'auth_error';
      else if (response.status === 429) errorCode = 'quota_exceeded';
      const errorObj = new Error(`Gemini Universal OCR failed (${response.status}): ${errText.slice(0, 150)}`);
      (errorObj as any).errorCode = errorCode;
      throw errorObj;
    }

    const json = await response.json();
    const candidateText = json.candidates?.[0]?.content?.parts?.[0]?.text;
    if (!candidateText) {
      throw new Error('Gemini Universal OCR returned empty response');
    }

    const parsedJson = JSON.parse(candidateText);
    return geminiResponseToUniversalDocument(parsedJson, sourceUri, mimeType, fileName);
  }

  /**
   * Extracts text, rows, and tables from an image URI.
   * Priority:
   * 1. If explicit 'sample://' URI, returns verified mock dataset.
   * 2. If EXPO_PUBLIC_GEMINI_API_KEY is present, runs Gemini 2.5 Flash with strict JSON schema and box_2d.
   * 3. If EXPO_PUBLIC_VISION_API_KEY is present, runs Google Cloud Vision API.
   * 4. If NO API key is configured, returns noKey: true (never substitutes mock Kaveri data for live camera!).
   */
  public static async extract(
    imageUri: string,
    detectedCorners?: QuadCorners,
    base64Override?: string
  ): Promise<OcrResult> {
    // 1. Explicit sample document
    if (imageUri.startsWith('sample://')) {
      return this.getMockResult(imageUri);
    }

    // 2. No API key configured
    if (!HAS_GEMINI_KEY && !HAS_VISION_KEY) {
      console.log('[OCR] No Gemini or Vision API key in .env. Returning noKey without mock substitution.');
      return {
        documentType: 'general',
        labRows: [],
        billingRows: [],
        allRows: [],
        tokens: [],
        sections: [],
        availableEntities: [],
        imageWidth: 800,
        imageHeight: 1100,
        isMock: false,
        noKey: true,
        errorCode: 'no_key',
      };
    }

    try {
      let base64Data: string;
      if (base64Override && base64Override.trim().length > 0) {
        console.log('[OCR] Using in-memory camera base64 directly (skipping disk read)...');
        base64Data = base64Override;
      } else if (imageUri.startsWith('data:image')) {
        base64Data = imageUri.split(',')[1];
      } else {
        console.log('[OCR] Reading image file from disk via legacy file-system:', imageUri);
        base64Data = await FileSystem.readAsStringAsync(imageUri, {
          encoding: FileSystem.EncodingType.Base64,
        });
      }

      // 3. Gemini Flash OCR (primary)
      if (HAS_GEMINI_KEY) {
        return await this.extractWithGemini(base64Data);
      }

      // 4. Google Cloud Vision API fallback
      return await this.extractWithVision(base64Data);
    } catch (err: any) {
      console.warn('[OCR] Extraction failed:', err?.message || err);
      const errorCode = err?.errorCode || (String(err?.message || '').toLowerCase().includes('network') ? 'network_error' : 'ocr_error');
      return {
        documentType: 'general',
        labRows: [],
        billingRows: [],
        allRows: [],
        tokens: [],
        sections: [],
        availableEntities: [],
        imageWidth: 800,
        imageHeight: 1100,
        isMock: false,
        error: String(err?.message || err),
        errorCode,
      };
    }
  }

  /**
   * Extracts document rows and bounding boxes via Gemini Flash.
   */
  private static async extractWithGemini(base64Data: string): Promise<OcrResult> {
    console.log('[OCR] Calling Gemini for document row extraction & bounding boxes...');
    console.log('[OCR] Request URL:', GEMINI_OCR_ENDPOINT);
    console.log('[OCR] Image payload size:', Math.round(base64Data.length / 1024), 'KB (base64)');
    const prompt = `You are a high-precision medical & billing document OCR and layout engine.
Analyze this photographed document image. Extract all printed or handwritten table rows, line items, and data fields.
For every row/item, determine:
- rowIndex: sequential integer starting from 1
- rawText: verbatim full line text as printed
- box_2d: bounding box of this line as [ymin, xmin, ymax, xmax] in 0-1000 coordinate scale (0,0 is top-left, 1000,1000 is bottom-right)
- confidence: float between 0.0 and 1.0 (estimated recognition confidence)
- label: test name, item description, or field header (e.g. "Hemoglobin", "Fasting Glucose", "Room Rent", "Consultation Fee")
- value: printed measurement value or string (e.g. "13.8", "126", "2500")
- unit: measurement unit if present (e.g. "g/dL", "mg/dL", "INR") or empty string
- refMin: lower bound of normal reference range as number if present, else null
- refMax: upper bound of normal reference range as number if present, else null
- amountInr: billing charge or amount in INR as number if present, else null

Respond ONLY with valid JSON with this exact structure:
{
  "documentType": "blood_report" | "hospital_bill" | "official_notice" | "general",
  "rows": [
    {
      "rowIndex": 1,
      "rawText": "Hemoglobin 13.8 g/dL 13.0-17.0",
      "box_2d": [220, 50, 267, 950],
      "confidence": 0.98,
      "label": "Hemoglobin",
      "value": "13.8",
      "unit": "g/dL",
      "refMin": 13.0,
      "refMax": 17.0,
      "amountInr": null
    }
  ]
}`;

    const requestBody = {
      contents: [
        {
          parts: [
            { text: prompt },
            {
              inlineData: {
                mimeType: 'image/jpeg',
                data: base64Data,
              },
            },
          ],
        },
      ],
      generationConfig: {
        responseMimeType: 'application/json',
        thinkingConfig: {
          thinkingLevel: 'LOW',
        },
      },
    };

    const response = await fetch(GEMINI_OCR_ENDPOINT, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'x-goog-api-key': GEMINI_API_KEY,
      },
      body: JSON.stringify(requestBody),
    });

    console.log(`[OCR] Gemini response status: ${response.status} ${response.statusText}`);

    if (!response.ok) {
      const errText = await response.text();
      console.warn(`[OCR] Gemini API returned status ${response.status}:`, errText);
      let errorCode: 'model_not_found' | 'auth_error' | 'quota_exceeded' | 'ocr_error' = 'ocr_error';
      if (response.status === 404) {
        errorCode = 'model_not_found';
      } else if (response.status === 401 || response.status === 403) {
        errorCode = 'auth_error';
      } else if (response.status === 429) {
        errorCode = 'quota_exceeded';
      }
      const errorObj = new Error(`Gemini OCR failed with status ${response.status}: ${errText.slice(0, 150)}`);
      (errorObj as any).errorCode = errorCode;
      throw errorObj;
    }

    const json = await response.json();
    const candidateText = json.candidates?.[0]?.content?.parts?.[0]?.text;
    if (!candidateText) {
      console.warn('[OCR] Gemini OCR returned empty candidate text');
      throw new Error('Gemini OCR returned empty response');
    }

    const parsedJson = JSON.parse(candidateText);
    const geminiRows: any[] = Array.isArray(parsedJson.rows) ? parsedJson.rows : [];

    console.log(`[OCR] Gemini extracted ${geminiRows.length} raw document rows.`);

    // 1. Evidence-Based Document Type Recognition
    let labEvidenceCount = 0;
    let billingEvidenceCount = 0;
    let noticeEvidenceCount = 0;

    const medicalKeywords = [
      'hemoglobin', 'glucose', 'sugar', 'cholesterol', 'creatinine', 'urea', 'bilirubin',
      'sgot', 'sgpt', 'alt', 'ast', 'platelet', 'tlc', 'rbc', 'wbc', 'haematology',
      'pathology', 'laboratory', 'serum', 'urine', 'hba1c', 'thyroid', 'tsh', 'esr', 'lipid'
    ];
    const billingKeywords = [
      'invoice', 'bill', 'receipt', 'ipd', 'opd', 'discharge', 'room rent', 'bed charge',
      'nursing', 'pharmacy', 'medicine', 'consultation', 'doctor fee', 'total', 'subtotal',
      'gst', 'advance', 'balance', 'package', 'procedure', 'charges'
    ];
    const noticeKeywords = [
      'notice', 'circular', 'order', 'government', 'ministry', 'ref no', 'memo', 'notification'
    ];

    geminiRows.forEach((row) => {
      const label = String(row.label || '').toLowerCase();
      const rawText = String(row.rawText || '').toLowerCase();
      const unit = String(row.unit || '').toLowerCase();

      if (row.refMin != null || row.refMax != null) labEvidenceCount += 2;
      if (['g/dl', 'mg/dl', 'cells', 'fl', 'pg', 'mmol/l', 'uiu/ml', '%'].some((u) => unit.includes(u))) {
        labEvidenceCount += 2;
      }
      if (medicalKeywords.some((k) => label.includes(k) || rawText.includes(k))) {
        labEvidenceCount += 1;
      }

      if (row.amountInr != null) billingEvidenceCount += 2;
      if (billingKeywords.some((k) => label.includes(k) || rawText.includes(k))) {
        billingEvidenceCount += 1;
      }

      if (noticeKeywords.some((k) => label.includes(k) || rawText.includes(k))) {
        noticeEvidenceCount += 1;
      }
    });

    let detectedType: DetectedDocumentType = 'general';
    const jsonDocType = String(parsedJson.documentType || '').toLowerCase();

    if (labEvidenceCount >= 2 || (labEvidenceCount > billingEvidenceCount && labEvidenceCount > 0)) {
      detectedType = 'blood_report';
    } else if (billingEvidenceCount >= 2 || (billingEvidenceCount > labEvidenceCount && billingEvidenceCount > 0)) {
      detectedType = 'hospital_bill';
    } else if (noticeEvidenceCount >= 2) {
      detectedType = 'official_notice';
    } else if (jsonDocType === 'blood_report' || jsonDocType === 'hospital_bill' || jsonDocType === 'official_notice') {
      detectedType = jsonDocType as DetectedDocumentType;
    }

    console.log(`[OCR] Identified document type: "${detectedType}" (labScore: ${labEvidenceCount}, billScore: ${billingEvidenceCount})`);

    const allRows: OCRRow[] = [];
    const labRows: LabRow[] = [];
    const billingRows: BillingRow[] = [];
    const allTokens: string[] = [];

    geminiRows.forEach((row, index) => {
      const rowIndex = row.rowIndex || index + 1;
      const rawText = String(row.rawText || `${row.label || ''} ${row.value || ''}`).trim();
      const confidence = typeof row.confidence === 'number' ? row.confidence : 0.95;

      // box_2d: [ymin, xmin, ymax, xmax] in 0-1000 scale
      const box = Array.isArray(row.box_2d) && row.box_2d.length >= 4 ? row.box_2d : [0, 0, 100, 1000];
      const ymin = Number(box[0]);
      const xmin = Number(box[1]);
      const ymax = Number(box[2]);
      const xmax = Number(box[3]);

      const normalizedBbox = {
        x: Math.max(0, Math.min(1, xmin / 1000)),
        y: Math.max(0, Math.min(1, ymin / 1000)),
        w: Math.max(0.02, Math.min(1, (xmax - xmin) / 1000)),
        h: Math.max(0.015, Math.min(1, (ymax - ymin) / 1000)),
      };

      // Split rawText into word tokens for fine-grained token-level matching
      const words = rawText.split(/\s+/).filter(Boolean);
      words.forEach((w) => allTokens.push(w));

      const tokenW = words.length > 0 ? normalizedBbox.w / words.length : normalizedBbox.w;
      const tokens: OCRToken[] = words.map((w, wIdx) => ({
        text: w,
        confidence,
        bbox: {
          x: normalizedBbox.x + wIdx * tokenW,
          y: normalizedBbox.y,
          w: tokenW,
          h: normalizedBbox.h,
        },
      }));

      const ocrRow: OCRRow = {
        rowIndex,
        tokens,
        bbox: normalizedBbox,
        confidence,
      };
      allRows.push(ocrRow);

      // Check Lab Row
      const strVal = row.value != null ? String(row.value) : '';
      const numVal = parseFloat(strVal.replace(/[^0-9.-]/g, ''));
      const hasNumeric = !isNaN(numVal);
      const refMin = row.refMin != null && !isNaN(Number(row.refMin)) ? Number(row.refMin) : null;
      const refMax = row.refMax != null && !isNaN(Number(row.refMax)) ? Number(row.refMax) : null;
      const hasRange = refMin !== null && refMax !== null;

      if (row.label && (hasNumeric || hasRange)) {
        const rawRange = hasRange ? `${refMin}-${refMax}` : undefined;
        labRows.push({
          ...ocrRow,
          testName: String(row.label),
          value: strVal || String(numVal),
          numericValue: hasNumeric ? numVal : undefined,
          unit: row.unit ? String(row.unit) : 'units',
          rawRange,
          printedRange: hasRange
            ? {
                low: refMin!,
                high: refMax!,
                raw: rawRange!,
              }
            : undefined,
        });
      }

      // Check Billing Row (Only include if hospital bill or explicit billing evidence, NEVER pollute blood report)
      if (detectedType !== 'blood_report') {
        const amount =
          row.amountInr != null && !isNaN(Number(row.amountInr))
            ? Number(row.amountInr)
            : undefined;

        if (amount !== undefined) {
          billingRows.push({
            ...ocrRow,
            description: String(row.label || rawText),
            amount,
            rawAmount: String(amount),
          });
        } else if (detectedType === 'hospital_bill' && hasNumeric && !hasRange && numVal > 0 && numVal < 1000000) {
          billingRows.push({
            ...ocrRow,
            description: String(row.label || rawText),
            amount: numVal,
            rawAmount: strVal,
          });
        }
      }
    });

    // Compute dynamic entities from actual rows
    let availableEntities: string[] = [];
    if (detectedType === 'blood_report') {
      availableEntities = Array.from(new Set(labRows.map((r) => r.testName).filter(Boolean)));
    } else if (detectedType === 'hospital_bill') {
      availableEntities = Array.from(new Set(billingRows.map((r) => r.description).filter(Boolean)));
    } else {
      availableEntities = Array.from(
        new Set(allRows.map((r) => r.tokens.slice(0, 3).map((t) => t.text).join(' ')).filter(Boolean))
      );
    }

    const sections =
      detectedType === 'blood_report'
        ? ['Hematology', 'Biochemistry', 'Clinical Pathology']
        : detectedType === 'hospital_bill'
        ? ['Hospital Services', 'Pharmacy Charges', 'Consultations']
        : ['General Findings', 'Measurements', 'Notes'];

    console.log(
      `[OCR] Extracted rows breakdown: ${allRows.length} total rows (${labRows.length} lab rows, ${billingRows.length} billing rows, ${availableEntities.length} entities).`
    );

    return {
      documentType: detectedType,
      labRows,
      billingRows,
      allRows,
      tokens: allTokens,
      sections,
      availableEntities,
      imageWidth: 800,
      imageHeight: 1100,
      isMock: false,
    };
  }

  /**
   * Extracts text, rows, and tables via Google Cloud Vision API.
   */
  private static async extractWithVision(base64Data: string): Promise<OcrResult> {
    const requestBody = {
      requests: [
        {
          image: { content: base64Data },
          features: [{ type: 'DOCUMENT_TEXT_DETECTION' }],
        },
      ],
    };

    const response = await fetch(GOOGLE_VISION_ENDPOINT, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Accept: 'application/json',
      },
      body: JSON.stringify(requestBody),
    });

    if (!response.ok) {
      throw new Error(`Vision API returned status ${response.status}`);
    }

    const data = await response.json();
    const annotation = data.responses?.[0]?.fullTextAnnotation;

    if (!annotation || !annotation.pages || annotation.pages.length === 0) {
      throw new Error('Vision API returned no text pages');
    }

    return this.parseVisionAnnotation(annotation);
  }

  /**
   * Parses Google Cloud Vision fullTextAnnotation into structured OCR rows.
   */
  private static parseVisionAnnotation(annotation: any): OcrResult {
    const page = annotation.pages[0];
    const width = page.width || 800;
    const height = page.height || 1100;

    const tokens: OCRToken[] = [];
    const allWords: string[] = [];

    // Extract word-level tokens
    for (const block of page.blocks || []) {
      for (const paragraph of block.paragraphs || []) {
        for (const word of paragraph.words || []) {
          const wordText = word.symbols.map((s: any) => s.text).join('');
          allWords.push(wordText);

          const vertices = word.boundingBox?.vertices || [];
          if (vertices.length >= 4) {
            const xs = vertices.map((v: any) => v.x || 0);
            const ys = vertices.map((v: any) => v.y || 0);
            const minX = Math.min(...xs);
            const maxX = Math.max(...xs);
            const minY = Math.min(...ys);
            const maxY = Math.max(...ys);

            tokens.push({
              text: wordText,
              confidence: word.confidence ?? 0.95,
              bbox: {
                x: Math.max(0, Math.min(1, minX / width)),
                y: Math.max(0, Math.min(1, minY / height)),
                w: Math.max(0.01, Math.min(1, (maxX - minX) / width)),
                h: Math.max(0.01, Math.min(1, (maxY - minY) / height)),
              },
            });
          }
        }
      }
    }

    // Cluster tokens vertically into lines/rows (within 2% height tolerance)
    const sortedTokens = [...tokens].sort((a, b) => a.bbox.y - b.bbox.y);
    const rowBuckets: OCRToken[][] = [];

    for (const token of sortedTokens) {
      let placed = false;
      for (const bucket of rowBuckets) {
        const bucketY = bucket[0].bbox.y;
        if (Math.abs(token.bbox.y - bucketY) < 0.02) {
          bucket.push(token);
          placed = true;
          break;
        }
      }
      if (!placed) {
        rowBuckets.push([token]);
      }
    }

    // Convert buckets into rows
    const allRows: OCRRow[] = [];
    const labRows: LabRow[] = [];
    const billingRows: BillingRow[] = [];

    let rowIndex = 1;
    for (const bucket of rowBuckets) {
      bucket.sort((a, b) => a.bbox.x - b.bbox.x);
      const rowText = bucket.map((t) => t.text).join(' ');

      const minX = Math.min(...bucket.map((t) => t.bbox.x));
      const maxX = Math.max(...bucket.map((t) => t.bbox.x + t.bbox.w));
      const minY = Math.min(...bucket.map((t) => t.bbox.y));
      const maxY = Math.max(...bucket.map((t) => t.bbox.y + t.bbox.h));

      const avgConfidence =
        bucket.reduce((acc, t) => acc + t.confidence, 0) / bucket.length;

      const rowBbox = {
        x: minX,
        y: minY,
        w: maxX - minX,
        h: maxY - minY,
      };

      const ocrRow: OCRRow = {
        rowIndex,
        tokens: bucket,
        bbox: rowBbox,
        confidence: avgConfidence,
      };
      allRows.push(ocrRow);

      // Check if row matches lab pattern: Test Name | Value | Unit | Range
      const rangeMatch = rowText.match(/(\d+\.?\d*)\s*[-–to]\s*(\d+\.?\d*)/);
      const numberMatch = rowText.match(/(\d+\.?\d+)/);

      if (rangeMatch && numberMatch) {
        const testNameTokens = bucket.filter(
          (t) => !t.text.match(/^[\d\.\-–]+$/) && !['mg/dL', 'g/dL', '%', 'uIU/mL'].includes(t.text)
        );
        const testName = testNameTokens.map((t) => t.text).join(' ') || `Test ${rowIndex}`;

        labRows.push({
          ...ocrRow,
          testName,
          value: numberMatch[1],
          numericValue: parseFloat(numberMatch[1]),
          unit: 'units',
          rawRange: rangeMatch[0],
          printedRange: parsePrintedRange(rangeMatch[0]) ?? undefined,
        });
      }

      // Check if row matches billing pattern: Description | Qty | Amount
      const amountMatch = rowText.match(/(\d{1,3}(,\d{3})*(\.\d{2})?)/);
      if (amountMatch) {
        const num = parseFloat(amountMatch[1].replace(/,/g, ''));
        if (num > 0 && num < 1000000) {
          billingRows.push({
            ...ocrRow,
            description: rowText,
            amount: num,
            rawAmount: amountMatch[1],
          });
        }
      }

      rowIndex++;
    }

    const docType: DetectedDocumentType =
      labRows.length > 0 ? 'blood_report' : billingRows.length > 0 ? 'hospital_bill' : 'general';
    const entities =
      docType === 'blood_report'
        ? Array.from(new Set(labRows.map((r) => r.testName).filter(Boolean)))
        : docType === 'hospital_bill'
        ? Array.from(new Set(billingRows.map((r) => r.description).filter(Boolean)))
        : Array.from(new Set(allRows.map((r) => r.tokens.slice(0, 3).map((t) => t.text).join(' ')).filter(Boolean)));

    return {
      documentType: docType,
      labRows,
      billingRows,
      allRows,
      tokens: allWords,
      sections: ['General Findings', 'Measurements', 'Notes'],
      availableEntities: entities,
      imageWidth: width,
      imageHeight: height,
      isMock: false,
    };
  }

  /**
   * Retrieves verified mock dataset matching document context or default.
   * ONLY invoked for explicit sample documents.
   */
  public static getMockResult(uri: string): OcrResult {
    let doc: SampleDocument;

    // Exact URI matching first (new Nishan 2.0 samples)
    if (uri.includes('apex-blood-report')) {
      doc = SAMPLE_APEX_BLOOD;
    } else if (uri.includes('priya-hospital-bill')) {
      doc = SAMPLE_PRIYA_BILL;
    } else if (uri.includes('anna-notice')) {
      doc = SAMPLE_ANNA_NOTICE;
    } else if (uri.includes('kaveri-blood-report')) {
      doc = SAMPLE_BLOOD_REPORT; // Legacy Kaveri
    } else if (uri.includes('sri-balaji-hospital-bill')) {
      doc = SAMPLE_HOSPITAL_BILL; // Legacy Sri Balaji
    } else if (uri.includes('bill') || uri.includes('hospital')) {
      doc = SAMPLE_HOSPITAL_BILL;
    } else if (uri.includes('notice') || uri.includes('official') || uri.includes('tax')) {
      doc = SAMPLE_OFFICIAL_NOTICE;
    } else {
      doc = SAMPLE_BLOOD_REPORT; // default
    }

    const entities =
      doc.type === 'blood_report'
        ? doc.labRows.map((r) => r.testName).filter(Boolean)
        : doc.type === 'hospital_bill'
        ? doc.billingRows.map((r) => r.description).filter(Boolean)
        : doc.allRows.map((r) => r.tokens.slice(0, 3).map((t) => t.text).join(' ')).filter(Boolean);

    return {
      documentType: doc.type as DetectedDocumentType,
      labRows: doc.labRows,
      billingRows: doc.billingRows,
      allRows: doc.allRows,
      tokens: doc.allRows.flatMap((r) => r.tokens.map((t) => t.text)),
      sections: doc.sectionHeadings,
      availableEntities: entities,
      imageWidth: doc.imageWidth,
      imageHeight: doc.imageHeight,
      isMock: true,
    };
  }
}
