// Nishan Gemini Document Intelligence & Evidence Reasoner
// Directly reasons over OCR evidence blocks for arbitrary natural-language queries.
// Bypasses brittle regex/rule-based intent parsers while grounding all answers in verified document evidence.

import { GEMINI_BASE_ENDPOINT, GEMINI_API_KEY, HAS_GEMINI_KEY } from '../config/env';
import { UniversalDocument, DocumentEvidenceBlock } from '../types/document';
import { OCRRow, ValidationResult, FindingVerdict, MEDICAL_ADVICE_REFUSAL_MESSAGE } from './validator';
import { ParsedCommand } from './parser';
import { useAppStore } from '../store/appStore';

export interface GeminiDocumentResponse {
  answer: string;
  detectedLanguage?: 'en-IN' | 'hi-IN' | 'ta-IN';
  matchingEvidenceIds: string[];
  confidence: number;
  isMedicalAdvice?: boolean;
}

export async function reasonDocumentQueryWithGemini(
  query: string,
  universalDoc: UniversalDocument | null,
  ocrRows: OCRRow[] = [],
  preferredLang: string = 'en-IN'
): Promise<{ result: ValidationResult; answerText: string; detectedLang: string } | null> {
  if (!HAS_GEMINI_KEY || !query || !query.trim()) {
    return null;
  }

  const trimmedQuery = query.trim();

  // Collect evidence blocks from universalDoc, pages, or synthesize from ocrRows/store
  const evidenceBlocks: DocumentEvidenceBlock[] = [];
  if (universalDoc && universalDoc.evidenceBlocks && universalDoc.evidenceBlocks.length > 0) {
    evidenceBlocks.push(...universalDoc.evidenceBlocks);
  }
  if (universalDoc && universalDoc.pages && universalDoc.pages.length > 0) {
    universalDoc.pages.forEach((p) => {
      if (p.evidenceBlocks) {
        p.evidenceBlocks.forEach((b) => {
          if (!evidenceBlocks.some((eb) => eb.evidenceId === b.evidenceId)) {
            evidenceBlocks.push(b);
          }
        });
      }
    });
  }

  if (evidenceBlocks.length === 0) {
    const store = useAppStore.getState();
    const rowsToUse = ocrRows.length > 0 ? ocrRows : store.allRows;
    rowsToUse.forEach((row, idx) => {
      const rowText = row.tokens.map((t) => t.text).join(' ').trim();
      if (rowText) {
        evidenceBlocks.push({
          evidenceId: `p1_row_${idx + 1}`,
          page: 1,
          type: 'table_row',
          text: rowText,
          bbox: row.bbox,
          confidence: row.confidence || 0.9,
        });
      }
    });

    if (evidenceBlocks.length === 0 && store.billingRows.length > 0) {
      store.billingRows.forEach((r, idx) => {
        evidenceBlocks.push({
          evidenceId: `p1_bill_${idx + 1}`,
          page: 1,
          type: 'table_row',
          text: `${r.description} ${r.rawAmount || r.amount}`.trim(),
          label: r.description,
          value: r.rawAmount || String(r.amount),
          numericValue: r.amount,
          bbox: r.bbox,
          confidence: r.confidence || 0.95,
        });
      });
    }

    if (evidenceBlocks.length === 0 && store.labRows.length > 0) {
      store.labRows.forEach((r, idx) => {
        evidenceBlocks.push({
          evidenceId: `p1_lab_${idx + 1}`,
          page: 1,
          type: 'table_row',
          text: `${r.testName} ${r.value} ${r.unit || ''} ${r.rawRange || ''}`.trim(),
          label: r.testName,
          value: r.value,
          numericValue: r.numericValue ?? undefined,
          unit: r.unit,
          printedRange: r.printedRange,
          bbox: r.bbox,
          confidence: r.confidence || 0.95,
        });
      });
    }
  }

  if (evidenceBlocks.length === 0) {
    return null;
  }

  // Construct structured evidence summary for Gemini reasoning
  const docType = universalDoc?.docType || useAppStore.getState().detectedDocumentType || 'general';
  const evidenceSummary = evidenceBlocks.slice(0, 100).map((b) => ({
    id: b.evidenceId,
    type: b.type,
    text: b.text,
    label: b.label || undefined,
    value: b.value || undefined,
    numericValue: b.numericValue !== undefined ? b.numericValue : undefined,
    unit: b.unit || undefined,
    printedRange: b.printedRange ? b.printedRange.raw : undefined,
    page: b.page || 1,
  }));

  const prompt = `You are Nishan's Universal Document Intelligence Assistant.
The user is inspecting a printed physical document and asking a natural-language question or instruction.
You have the complete verified OCR evidence blocks from this document.

DOCUMENT CLASSIFICATION: ${docType}
DOCUMENT TITLE: ${universalDoc?.title || 'Current Document'}
PREFERRED LANGUAGE: ${preferredLang}

EVIDENCE BLOCKS:
${JSON.stringify(evidenceSummary, null, 2)}

USER INSTRUCTION: "${trimmedQuery}"

RULES:
1. Ground your answer strictly in the document text. Mention the exact matching names, entities, numbers, and grades.
   - For highest / lowest / maximum / minimum / most expensive / cheapest: inspect the numerical values across all rows and identify the extreme (e.g. highest marks, most expensive item with its unit price and line total).
   - For filtering (e.g. "Who all got A+?", "charges above 500"): find all matching rows and list all of them clearly with their names and scores.
   - For direct lookups (e.g. "Who has taken 100%?"): find the matching person/entity and state their name and values.
   - For total amount / deadlines / signature blocks: find the relevant row and report the exact printed value.
2. MEDICAL SAFETY GUARDRAIL:
   If the user asks for medical advice, treatment, remedy, prescription, medicine dosage, or health recommendations, set "isMedicalAdvice": true, "answer": "${MEDICAL_ADVICE_REFUSAL_MESSAGE}", and "matchingEvidenceIds": [].
3. RETURN ALL MATCHING EVIDENCE IDs in "matchingEvidenceIds". These IDs will be visually highlighted on the physical document.
   If no visual highlight can be reliably placed, return an empty array [] but still provide the grounded natural-language answer.
4. Output must be strictly valid JSON matching this schema:
{
  "answer": "Clear, informative natural language answer grounded in the document.",
  "detectedLanguage": "en-IN" | "hi-IN" | "ta-IN",
  "matchingEvidenceIds": ["evidence_id_1", "evidence_id_2"],
  "confidence": 0.95,
  "isMedicalAdvice": false
}`;

  try {
    const response = await fetch(GEMINI_BASE_ENDPOINT, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'x-goog-api-key': GEMINI_API_KEY,
      },
      body: JSON.stringify({
        contents: [{ parts: [{ text: prompt }] }],
        generationConfig: {
          responseMimeType: 'application/json',
          thinkingConfig: { thinkingLevel: 'LOW' },
        },
      }),
    });

    if (!response.ok) {
      console.warn(`[GeminiReasoner] HTTP error ${response.status}`);
      return null;
    }

    const data = await response.json();
    const rawText = data.candidates?.[0]?.content?.parts?.[0]?.text;
    if (!rawText) return null;

    const parsed: GeminiDocumentResponse = JSON.parse(rawText);
    if (!parsed || !parsed.answer) return null;

    // Build ValidationResult from Gemini response
    const findings: FindingVerdict[] = [];
    const returnedIds = Array.isArray(parsed.matchingEvidenceIds) ? parsed.matchingEvidenceIds : [];

    if (parsed.isMedicalAdvice) {
      findings.push({
        type: 'refuse',
        rowIndex: 0,
        bbox: { x: 0, y: 0, w: 0, h: 0 },
        refusalMessage: MEDICAL_ADVICE_REFUSAL_MESSAGE,
      });
      const result: ValidationResult = {
        command: {
          intent: 'medical_advice_refuse',
          raw: trimmedQuery,
          normalized: trimmedQuery.toLowerCase(),
          params: {},
          confidence: 1.0,
          ambiguous: false,
        },
        findings,
        drawCount: 0,
        refuseCount: 1,
        askCount: 0,
      };
      return {
        result,
        answerText: MEDICAL_ADVICE_REFUSAL_MESSAGE,
        detectedLang: parsed.detectedLanguage || preferredLang,
      };
    }

    // Match returned evidence IDs to actual document bounding boxes
    const matchedEvidenceBlocks = new Set<string>();
    returnedIds.forEach((id, idx) => {
      const trimmedId = String(id).trim();
      const numOnly = trimmedId.replace(/[^0-9]/g, '');
      const block = evidenceBlocks.find(
        (b) =>
          b.evidenceId === trimmedId ||
          b.evidenceId.endsWith(trimmedId) ||
          trimmedId.endsWith(b.evidenceId) ||
          (numOnly.length > 0 && b.evidenceId.replace(/[^0-9]/g, '') === numOnly)
      );
      if (block && block.bbox && !matchedEvidenceBlocks.has(block.evidenceId)) {
        matchedEvidenceBlocks.add(block.evidenceId);
        findings.push({
          type: 'draw',
          rowIndex: idx,
          bbox: block.bbox,
          label: block.label || block.text,
          value: block.value || block.text,
          evidenceId: block.evidenceId,
          page: block.page || 1,
          tagIndex: findings.length + 1,
          ocrSource: block.text,
        });
      }
    });

    // Synthetic parsed command for compatibility with store and state
    const syntheticCommand: ParsedCommand = {
      intent: 'semantic_search',
      raw: trimmedQuery,
      normalized: trimmedQuery.toLowerCase(),
      params: {
        searchTerm: trimmedQuery,
      },
      confidence: parsed.confidence || 0.95,
      ambiguous: false,
    };

    const result: ValidationResult = {
      command: syntheticCommand,
      findings,
      drawCount: findings.length,
      refuseCount: 0,
      askCount: 0,
    };

    return {
      result,
      answerText: parsed.answer,
      detectedLang: parsed.detectedLanguage || preferredLang,
    };
  } catch (err) {
    console.warn('[GeminiReasoner] Exception:', err);
    return null;
  }
}
