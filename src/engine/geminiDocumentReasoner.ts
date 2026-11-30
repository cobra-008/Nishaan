// Nishan Gemini Document Intelligence & Evidence Reasoner
// Directly reasons over OCR evidence blocks for arbitrary natural-language queries.
// Bypasses brittle regex/rule-based intent parsers while grounding all answers in verified document evidence.

import { GEMINI_BASE_ENDPOINT, GEMINI_API_KEY, HAS_GEMINI_KEY } from '../config/env';
import { UniversalDocument, DocumentEvidenceBlock } from '../types/document';
import { OCRRow, ValidationResult, FindingVerdict, MEDICAL_ADVICE_REFUSAL_MESSAGE } from './validator';
import { ParsedCommand } from './parser';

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

  // Collect evidence blocks from universalDoc, or synthesize from ocrRows
  const evidenceBlocks: DocumentEvidenceBlock[] = [];
  if (universalDoc && universalDoc.evidenceBlocks && universalDoc.evidenceBlocks.length > 0) {
    evidenceBlocks.push(...universalDoc.evidenceBlocks);
  } else if (ocrRows && ocrRows.length > 0) {
    ocrRows.forEach((row, idx) => {
      const rowText = row.tokens.map((t) => t.text).join(' ');
      evidenceBlocks.push({
        evidenceId: `row_${idx}`,
        page: 1,
        type: 'table_row',
        text: rowText,
        bbox: row.bbox,
        confidence: row.confidence || 0.9,
      });
    });
  }

  if (evidenceBlocks.length === 0) {
    return null;
  }

  // Construct structured prompt for Gemini
  const docType = universalDoc?.docType || 'general';
  const evidenceSummary = evidenceBlocks.slice(0, 100).map((b) => ({
    id: b.evidenceId,
    type: b.type,
    text: b.text,
    label: b.label || undefined,
    value: b.value || undefined,
    numericValue: b.numericValue !== undefined ? b.numericValue : undefined,
    page: b.page || 1,
  }));

  const prompt = `You are Nishan's Universal Document Intelligence Assistant.
The user is inspecting a printed document and asking a natural-language question or giving an instruction.
You have the complete verified OCR evidence blocks from this document.

DOCUMENT CLASSIFICATION: ${docType}
DOCUMENT TITLE: ${universalDoc?.title || 'Unknown Document'}
PREFERRED LANGUAGE: ${preferredLang}

EVIDENCE BLOCKS:
${JSON.stringify(evidenceSummary, null, 2)}

USER INSTRUCTION: "${trimmedQuery}"

RULES:
1. Ground your answer strictly in the document text. Mention the exact matching names, entities, numbers, and grades.
   - For highest / lowest / maximum / minimum: inspect the numerical values across all rows and identify the extreme (e.g. highest marks, most expensive item).
   - For filtering (e.g. "Who all got A+?", "charges above 500"): find all matching rows and list all of them clearly.
   - For direct lookups (e.g. "Who has taken 100%?"): find the matching person/entity and state their name and values.
   - For total amount / deadlines / signature blocks: find the relevant row and report the exact printed value.
2. MEDICAL SAFETY GUARDRAIL:
   If the user asks for medical advice, treatment, remedy, prescription, medicine dosage, or health recommendations, set "isMedicalAdvice": true, "answer": "${MEDICAL_ADVICE_REFUSAL_MESSAGE}", and "matchingEvidenceIds": [].
3. RETURN ALL MATCHING EVIDENCE IDs in "matchingEvidenceIds". These IDs will be visually highlighted on the physical document.
   If no visual highlight can be reliably placed, return an empty array [] but still provide the natural-language answer.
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
      const block = evidenceBlocks.find(
        (b) => b.evidenceId === id || b.evidenceId.endsWith(id) || id.endsWith(b.evidenceId)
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
