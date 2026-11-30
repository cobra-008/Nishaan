// Nishan Semantic Intent Parser via Gemini 3.5 Flash-Lite
// Fallback for complex / colloquial phrasing in English, Hindi, Hinglish, Tamil, Tanglish

import { GEMINI_BASE_ENDPOINT, GEMINI_API_KEY, HAS_GEMINI_KEY } from '../config/env';
import { ParsedCommand, IntentType, CommandParams } from './parser';
import { DetectedDocumentType } from '../providers/OcrProvider';

export async function interpretSemanticIntent(
  rawTranscript: string,
  availableEntities: string[] = [],
  documentType: DetectedDocumentType | string | null = null
): Promise<ParsedCommand | null> {
  if (!HAS_GEMINI_KEY || !rawTranscript || !rawTranscript.trim()) return null;

  try {
    const prompt = `You are a strict semantic intent classifier for Nishan, a universal document evidence highlighter.
The user speaks Indian English, Hindi, Hinglish, Tamil, or Tanglish.
Convert their spoken instruction into a structured intent matching one of these operations:
- "isolate_value_only": user wants ONLY the numeric/test value (e.g., "only hemoglobin value", "sugar value mattum", "sirf glucose").
- "include_range": user wants the test and its printed normal/reference range (e.g., "glucose along with reference range", "range ke saath").
- "remove_highlight": user wants to exclude or remove an entity from current highlights (e.g., "remove cholesterol from highlights", "cholesterol hatao").
- "reset_to": user wants to discard previous highlights and show only a specific entity (e.g., "actually, show only hemoglobin").
- "range_check": user wants values outside, above, or below reference range (e.g., "everything above reference range", "abnormal values").
- "amount_filter": user wants charges/expenses above or below a specific number (e.g., "charges above 1500", "expenses above 500").
- "repeated_entry_group": user wants duplicate or repeated charges/entries.
- "find_deadlines": user wants all deadlines, due dates, registration cut-offs, or important dates (e.g. "show all deadlines", "aakhri tareeq", "kadaisi thedi").
- "find_signature_blocks": user wants to find where to sign or signature lines/boxes (e.g. "show where I need to sign", "sign kahan karna hai", "kaiyoppam").
- "find_total_amount": user wants total amount payable, final bill, or grand total (e.g. "find the total amount payable", "kul rashi", "moththa amount").
- "find_account_info": user wants account number, consumer number, policy number, or meter ID (e.g. "highlight the account number").
- "highlight_marked_questions": user wants questions with specific marks (e.g. "mark all eight-mark questions", "8 mark ke questions").
- "highlight_section": user wants specific policy/section like cancellation policy, instructions, required documents, or electricity consumption (e.g. "highlight cancellation policy", "documents required").
- "filter_by_field": user wants rows/entries where a column equals a value. Phrases like "who got A+", "students with grade A+", "rows where status = Pass". Set targetField (e.g. "grade") and targetValue (e.g. "A+") preserving special chars like +.
- "find_extremum": user wants the highest/lowest/max/min score, marks, most expensive/cheapest item. Set extremumDirection ("max" | "min") and targetField ("marks" | "price" | "amount").
- "calculate_aggregate": user wants average, mean, or sum of marks/scores/amounts. Set aggregateOp ("average" | "sum") and targetField ("marks" | "amount").
- "find_receipt_field": user wants receipt fields like discount, tax, subtotal. Set receiptField ("discount" | "tax" | "subtotal").
- "semantic_search": user wants to find or highlight a specific test, charge, entity, or text.
- "medical_advice_refuse": user asks for medical advice, treatment, cure, dosage, or medicines to take.
- "unknown": instruction cannot be understood.

Document Context: ${documentType || 'general'}
Available Entities on Document: ${JSON.stringify(availableEntities.slice(0, 25))}

User Query: "${rawTranscript}"

Respond ONLY with valid JSON:
{
  "operation": "isolate_value_only" | "include_range" | "remove_highlight" | "reset_to" | "range_check" | "amount_filter" | "repeated_entry_group" | "find_deadlines" | "find_signature_blocks" | "find_total_amount" | "find_account_info" | "highlight_marked_questions" | "highlight_section" | "filter_by_field" | "find_extremum" | "calculate_aggregate" | "find_receipt_field" | "semantic_search" | "medical_advice_refuse" | "unknown",
  "targetEntity": string or null,
  "threshold": number or null,
  "direction": "above" | "below" | "outside" | null,
  "isolateValueOnly": boolean,
  "includeReferenceRange": boolean,
  "targetField": string or null,
  "targetValue": string or null,
  "targetMarks": number or null,
  "targetSection": string or null,
  "extremumDirection": "max" | "min" | null,
  "aggregateOp": "average" | "sum" | null,
  "receiptField": "discount" | "tax" | "subtotal" | null,
  "exclusions": [string]
}`;

    const res = await fetch(GEMINI_BASE_ENDPOINT, {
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

    if (!res.ok) return null;
    const data = await res.json();
    const text = data.candidates?.[0]?.content?.parts?.[0]?.text;
    if (!text) return null;

    const parsed = JSON.parse(text);
    if (!parsed || !parsed.operation || parsed.operation === 'unknown') return null;

    const op: IntentType = parsed.operation;
    const params: CommandParams = {
      searchTerm: parsed.targetValue || parsed.targetEntity || parsed.targetSection || undefined,
      threshold: parsed.threshold ? Number(parsed.threshold) : undefined,
      direction: parsed.direction || undefined,
      isolateValueOnly: Boolean(parsed.isolateValueOnly),
      includeReferenceRange: Boolean(parsed.includeReferenceRange),
      targetMarks: parsed.targetMarks ? Number(parsed.targetMarks) : undefined,
      targetSection: parsed.targetSection || undefined,
      exclusions: Array.isArray(parsed.exclusions) ? parsed.exclusions : [],
      targetEntities: parsed.targetEntity ? [parsed.targetEntity] : [],
      targetField: parsed.targetField || undefined,
      targetValue: parsed.targetValue || undefined,
      extremumDirection: parsed.extremumDirection || undefined,
      aggregateOp: parsed.aggregateOp || undefined,
      receiptField: parsed.receiptField || undefined,
    };

    return {
      intent: op,
      raw: rawTranscript,
      normalized: rawTranscript.toLowerCase().trim(),
      params,
      confidence: 0.92,
      ambiguous: false,
    };
  } catch (err) {
    console.warn('[SemanticParser] Gemini interpretation notice:', err);
    return null;
  }
}
