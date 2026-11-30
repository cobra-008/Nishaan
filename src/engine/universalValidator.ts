// Nishan Universal Evidence Validator
// Grounded, deterministic visual highlighting engine across all document types
// Guarantees zero hallucinations: every highlight corresponds to real source evidence

import { ParsedCommand, isMedicalAdviceRequest, formatConfirmationText } from './parser';
import { FindingVerdict, ValidationResult, MEDICAL_ADVICE_REFUSAL_MESSAGE } from './validator';
import { UniversalDocument, DocumentEvidenceBlock } from '../types/document';

/**
 * Validates natural language instructions against generalized UniversalDocument evidence blocks.
 * Supports:
 * - Numerical threshold filters ("Highlight all expenses above 500 rupees")
 * - Deadlines and dates ("Show all deadlines")
 * - Duplicate detection ("Find duplicate charges")
 * - Contract & policy clauses ("Highlight the cancellation policy")
 * - Question papers ("Mark all eight-mark questions")
 * - Signature locations ("Show where I need to sign")
 * - Account & consumer numbers ("Highlight the account number")
 * - Total amount payable ("Find the total amount payable")
 * - Medical lab abnormalities with strict safety guardrails
 */
export function validateUniversal(
  command: ParsedCommand,
  doc: UniversalDocument,
  lang: string = 'en-IN',
  previousFindings: FindingVerdict[] = []
): ValidationResult {
  // 1. Strict Medical Safety Guardrail
  // Only applies when the active document is medical and user seeks medical advice/treatment
  const isMedicalDoc = doc.docType === 'medical_report' || doc.docType === 'prescription';
  if (isMedicalDoc && (command.intent === 'medical_advice_refuse' || isMedicalAdviceRequest(command.raw))) {
    return {
      command,
      findings: [
        {
          type: 'refuse',
          rowIndex: 0,
          bbox: { x: 0, y: 0, w: 0, h: 0 },
          refusalMessage: MEDICAL_ADVICE_REFUSAL_MESSAGE,
        },
      ],
      drawCount: 0,
      refuseCount: 1,
      askCount: 0,
    };
  }

  const blocks: DocumentEvidenceBlock[] = doc.evidenceBlocks || [];

  // 2. Handling REMOVE HIGHLIGHT (modification of previous findings)
  if (command.intent === 'remove_highlight') {
    const exclusions = (command.params.exclusions && command.params.exclusions.length > 0
      ? command.params.exclusions
      : [command.params.searchTerm || '']
    ).map((s) => s.toLowerCase().trim()).filter(Boolean);

    const remaining = previousFindings.filter((f) => {
      if (f.type !== 'draw') return true;
      const label = (f.label || '').toLowerCase();
      const source = (f.ocrSource || '').toLowerCase();
      return !exclusions.some((ex) => label.includes(ex) || source.includes(ex));
    });

    // Re-index remaining tags
    let tagIdx = 1;
    const reindexed = remaining.map((f) => (f.type === 'draw' ? { ...f, tagIndex: tagIdx++ } : f));
    const drawCount = reindexed.filter((f) => f.type === 'draw').length;

    return {
      command,
      findings: reindexed,
      drawCount,
      refuseCount: 0,
      askCount: 0,
    };
  }

  // 3. Selection of matching evidence blocks based on intent
  interface MatchedBlock {
    block: DocumentEvidenceBlock;
    reason: string;
    guidance?: string;
    isolateValue?: boolean;
    customLabel?: string;
    customValue?: string;
  }

  /**
   * Helper: Find the associated real entity name and value for a table cell/row block.
   * Resolves student names, item names, descriptions from adjacent cells or row text.
   */
  function findAssociatedEntity(
    block: DocumentEvidenceBlock,
    allBlocks: DocumentEvidenceBlock[]
  ): { entityName?: string; entityValue?: string } {
    const isGeneric = (str?: string) =>
      !str ||
      /^(?:student\s+marksheet\s+row|table\s+row|table\s+cell|row|cell|evidence\s+block|block|grade|marks?|result|status|score|percentage)$/i.test(
        str.trim()
      );

    const prefixMatch =
      block.evidenceId.match(/^(p\d+_(?:row|blk|line)_\d+)/i) ||
      block.evidenceId.match(/^([a-z0-9]+_row\d+)/i);
    const rowPrefix = prefixMatch ? prefixMatch[1] : null;

    const rowBlocks = allBlocks.filter((other) => {
      if (other.evidenceId === block.evidenceId) return false;
      if (other.page !== block.page) return false;
      if (rowPrefix && other.evidenceId.startsWith(rowPrefix)) return true;
      return Math.abs(other.bbox.y - block.bbox.y) < 0.025;
    });

    const nameBlock =
      rowBlocks.find((other) => {
        const l = (other.label || '').toLowerCase();
        return (
          /name|student|item|description|particulars|subject|title/i.test(l) &&
          other.text &&
          !/^\d+$/.test(other.text.trim())
        );
      }) ||
      rowBlocks.find((other) => {
        return (
          !/^\d+(?:\.\d+)?%?$/.test(other.text.trim()) &&
          other.text.length > 2 &&
          !/^(?:A\+|A|B\+|B|C\+|C|D|F|Pass|Fail)$/i.test(other.text.trim()) &&
          !/marks?|score|grade/i.test(other.label || '')
        );
      });

    const markBlock = rowBlocks.find((other) => {
      const l = (other.label || '').toLowerCase();
      return (
        /marks?|score|amount|price|total/i.test(l) ||
        (typeof other.numericValue === 'number' && other.numericValue !== undefined)
      );
    });

    let entityName = nameBlock ? nameBlock.value || nameBlock.text : undefined;
    if (!entityName && !isGeneric(block.label)) {
      entityName = block.label;
    }
    if (!entityName && block.text) {
      const clean = block.text
        .replace(/\b(?:A\+|A|B\+|B|C\+|C|D|F|Pass|Fail)\b/gi, '')
        .replace(/\b\d+(?:\.\d+)?%?\b/g, '')
        .trim();
      if (clean.length > 2 && !isGeneric(clean)) {
        entityName = clean;
      }
    }

    let entityValue = markBlock
      ? markBlock.value || String(markBlock.numericValue)
      : block.value;

    return { entityName, entityValue };
  }

  const matched: MatchedBlock[] = [];

  switch (command.intent) {
    // --- AMOUNT / EXPENSE FILTER ---
    case 'amount_filter': {
      const threshold = command.params.threshold ?? 0;
      const direction = command.params.direction || 'above';

      blocks.forEach((b) => {
        if (typeof b.numericValue === 'number' && !isNaN(b.numericValue)) {
          const val = b.numericValue;
          const matches = direction === 'above' ? val > threshold : val < threshold;
          if (matches) {
            matched.push({
              block: b,
              reason: `${b.label || 'Amount'}: ₹${val.toLocaleString('en-IN')} (${direction === 'above' ? '>' : '<'} ₹${threshold.toLocaleString('en-IN')})`,
            });
          }
        }
      });
      break;
    }

    // --- RANGE CHECK (abnormal values) ---
    case 'range_check': {
      const direction = command.params.direction || 'outside';

      blocks.forEach((b) => {
        const val = b.numericValue;
        const range = b.printedRange;

        let isMatch = false;
        let reasonStr = 'Outside normal reference range';

        if (direction === 'outside') {
          if (b.isAbnormal) {
            isMatch = true;
          } else if (range && val !== undefined) {
            if (range.low !== undefined && val < range.low) {
              isMatch = true;
              reasonStr = `Below printed range (${range.raw})`;
            } else if (range.high !== undefined && val > range.high) {
              isMatch = true;
              reasonStr = `Above printed range (${range.raw})`;
            }
          }
        } else if (direction === 'above' && range?.high !== undefined && val !== undefined) {
          if (val > range.high) {
            isMatch = true;
            reasonStr = `Above printed range (${range.raw})`;
          }
        } else if (direction === 'below' && range?.low !== undefined && val !== undefined) {
          if (val < range.low) {
            isMatch = true;
            reasonStr = `Below printed range (${range.raw})`;
          }
        }

        if (isMatch) {
          matched.push({
            block: b,
            reason: reasonStr,
            guidance: range ? `Printed Reference Range: ${range.raw}` : undefined,
          });
        }
      });
      break;
    }

    // --- REPEATED ENTRY / DUPLICATES ---
    case 'repeated_entry_group': {
      const normMap = new Map<string, DocumentEvidenceBlock[]>();

      blocks.forEach((b) => {
        // Normalize description/label
        const key = (b.label || b.text)
          .toLowerCase()
          .replace(/[0-9₹,.\s-]/g, '')
          .trim();
        if (key.length >= 4) {
          const list = normMap.get(key) || [];
          list.push(b);
          normMap.set(key, list);
        }
      });

      normMap.forEach((group) => {
        if (group.length > 1) {
          group.forEach((b) => {
            matched.push({
              block: b,
              reason: `Duplicate charge/entry (${group.length} occurrences)`,
            });
          });
        }
      });
      break;
    }

    // --- DEADLINES & DATES ---
    case 'find_deadlines': {
      const dateRegex = /\b(\d{1,2}[-/.]\d{1,2}[-/.]\d{2,4}|\d{1,2}\s+(?:jan|feb|mar|apr|may|jun|jul|aug|sep|oct|nov|dec)[a-z]*\s+\d{2,4})\b/i;
      const deadlineKeywords = /deadline|due\s*date|last\s*date|cut[\s-]off|registration\s*date|valid\s*(?:till|through|upto)|submission\s*date/i;

      blocks.forEach((b) => {
        const isDateType = b.type === 'date_deadline' || Boolean(b.date);
        const hasKeyword = deadlineKeywords.test(b.text) || deadlineKeywords.test(b.label || '');
        const hasDate = dateRegex.test(b.text);

        if (isDateType || hasKeyword || (hasDate && hasKeyword)) {
          matched.push({
            block: b,
            reason: `Important deadline/date: ${b.date || b.value || b.text}`,
          });
        }
      });
      break;
    }

    // --- SIGNATURE BLOCKS ---
    case 'find_signature_blocks': {
      const signRegex = /sign(?:ature)?\s*(?:of|here|box|area|line|below)?|hastakshar|kaiyoppam|authorized\s*signatory|applicant\s*sign/i;

      blocks.forEach((b) => {
        if (b.type === 'signature_block' || signRegex.test(b.text) || signRegex.test(b.label || '')) {
          matched.push({
            block: b,
            reason: 'Signature required here',
          });
        }
      });
      break;
    }

    // --- TOTAL AMOUNT ---
    case 'find_total_amount': {
      const totalRegex = /\b(?:total\s*amount\s*payable|total\s*amount|grand\s*total|net\s*payable|amount\s*payable|balance\s*due|final\s*bill|total\s*bill|total\s*charges|total)\b/i;

      blocks.forEach((b) => {
        const textMatch = totalRegex.test(b.text) || totalRegex.test(b.label || '');
        if (textMatch) {
          const currencySymbol = b.currency === 'USD' || /\$/i.test(b.text) ? '$' : '₹';
          const valStr = b.value || (b.numericValue !== undefined ? `${currencySymbol}${b.numericValue}` : b.text);
          matched.push({
            block: b,
            reason: `Total amount: ${valStr}`,
            customLabel: 'Total Amount',
            customValue: valStr,
          });
        }
      });

      // Fallback: highest amount or block with label containing 'total'
      if (matched.length === 0) {
        blocks.forEach((b) => {
          if (/\btotal\b/i.test(b.label || b.text) && typeof b.numericValue === 'number') {
            const currencySymbol = b.currency === 'USD' || /\$/i.test(b.text) ? '$' : '₹';
            matched.push({
              block: b,
              reason: `Total amount: ${currencySymbol}${b.numericValue}`,
              customLabel: 'Total Amount',
              customValue: `${currencySymbol}${b.numericValue}`,
            });
          }
        });
      }
      break;
    }

    // --- RECEIPT FIELD (discount, tax, subtotal) ---
    case 'find_receipt_field': {
      const field = command.params.receiptField || 'discount';
      let regex: RegExp;
      if (field === 'discount') {
        regex = /discount|discounts|rebate|thallupadi|chhoot/i;
      } else if (field === 'tax') {
        regex = /tax|taxes|gst|vat|sales\s*tax|vari|kar/i;
      } else {
        regex = /subtotal|sub-total|net\s*amount/i;
      }

      blocks.forEach((b) => {
        const matchesLabel = regex.test(b.label || '');
        const matchesText = regex.test(b.text);
        if (matchesLabel || matchesText) {
          const currencySymbol = b.currency === 'USD' || /\$/i.test(b.text) ? '$' : '₹';
          const valStr = b.value || (b.numericValue !== undefined ? `${currencySymbol}${b.numericValue}` : b.text);
          const fieldTitle = field.charAt(0).toUpperCase() + field.slice(1);
          matched.push({
            block: b,
            reason: `${fieldTitle}: ${valStr}`,
            customLabel: fieldTitle,
            customValue: valStr,
          });
        }
      });
      break;
    }

    // --- FIND EXTREMUM (highest / lowest marks, most expensive / cheapest item) ---
    case 'find_extremum': {
      const direction = command.params.extremumDirection || 'max';
      const isPrice =
        command.params.targetField === 'price' ||
        /\b(?:expensive|costliest|cheapest|price|cost|item|mehanga|mahanga|sasta|vilai)\b/i.test(command.raw) ||
        ['hospital_bill', 'grocery_bill', 'restaurant_bill', 'gst_invoice'].includes(doc.docType);

      if (isPrice) {
        // Line items in bill / receipt
        const excludedRegex = /total|subtotal|tax|gst|discount|balance|cash|change|due|card/i;
        const candidates = blocks.filter((b) => {
          if (excludedRegex.test(b.label || '') || excludedRegex.test(b.text)) return false;
          return typeof b.numericValue === 'number' && !isNaN(b.numericValue) && b.numericValue > 0;
        });

        if (candidates.length > 0) {
          const sorted = [...candidates].sort((a, b) =>
            direction === 'max'
              ? (b.numericValue ?? 0) - (a.numericValue ?? 0)
              : (a.numericValue ?? 0) - (b.numericValue ?? 0)
          );
          const best = sorted[0];
          const { entityName } = findAssociatedEntity(best, blocks);
          const itemName = entityName || best.label || best.text.replace(/[\$\₹,\d.]+/g, '').trim() || 'Item';
          const currencySymbol = best.currency === 'USD' || /\$/i.test(best.text) ? '$' : '₹';
          const priceStr = best.value || `${currencySymbol}${best.numericValue}`;

          // Check for unit price and line amount details in text
          let detail = '';
          const matchPrice = best.text.match(/(?:unit\s*price\s*[:=]?\s*[\$\₹]?(\d+(?:\.\d+)?)|@\s*[\$\₹]?(\d+(?:\.\d+)?))/i);
          if (matchPrice) {
            detail = `, with a unit price of ${currencySymbol}${matchPrice[1] || matchPrice[2]} and a total line amount of ${priceStr}`;
          }

          matched.push({
            block: best,
            reason: direction === 'max'
              ? `${itemName} is the most expensive item${detail || ` (${priceStr})`}.`
              : `${itemName} is the cheapest item${detail || ` (${priceStr})`}.`,
            guidance: direction === 'max' ? `Most expensive: ${itemName}` : `Cheapest: ${itemName}`,
            customLabel: itemName,
            customValue: priceStr,
          });
        }
      } else {
        // Marks / Score extremum
        const excludedRegex = /total|cgpa|gpa|rank|percentage|roll|max\s*marks|out\s*of/i;
        const candidates = blocks.filter((b) => {
          if (excludedRegex.test(b.label || '') || excludedRegex.test(b.text)) return false;
          if (typeof b.numericValue !== 'number' || isNaN(b.numericValue)) return false;
          const isMarkLabel = /marks?|score|points?/i.test(b.label || '');
          const isMarkRange = b.numericValue >= 0 && b.numericValue <= 100;
          return isMarkLabel || (isMarkRange && b.type === 'table_cell');
        });

        if (candidates.length > 0) {
          const sorted = [...candidates].sort((a, b) =>
            direction === 'max'
              ? (b.numericValue ?? 0) - (a.numericValue ?? 0)
              : (a.numericValue ?? 0) - (b.numericValue ?? 0)
          );
          const best = sorted[0];
          const { entityName } = findAssociatedEntity(best, blocks);
          const studentName = entityName || 'Student';
          const markVal = best.numericValue ?? 0;

          // Find if there is a name block on the same row and highlight it as well
          const nameBlock = blocks.find(
            (b) =>
              b.evidenceId !== best.evidenceId &&
              b.page === best.page &&
              Math.abs(b.bbox.y - best.bbox.y) < 0.025 &&
              /name|student/i.test(b.label || '')
          );

          matched.push({
            block: best,
            reason: direction === 'max'
              ? `${studentName} scored the highest with ${markVal} marks.`
              : `${studentName} scored the lowest with ${markVal} marks.`,
            guidance: direction === 'max' ? `Highest score: ${studentName} (${markVal})` : `Lowest score: ${studentName} (${markVal})`,
            customLabel: `${studentName}: ${markVal}`,
            customValue: String(markVal),
          });

          if (nameBlock) {
            matched.push({
              block: nameBlock,
              reason: direction === 'max'
                ? `${studentName} scored the highest with ${markVal} marks.`
                : `${studentName} scored the lowest with ${markVal} marks.`,
              guidance: direction === 'max' ? `Highest score: ${studentName}` : `Lowest score: ${studentName}`,
              customLabel: studentName,
              customValue: String(markVal),
            });
          }
        }
      }
      break;
    }

    // --- CALCULATE AGGREGATE (average marks, mean score, etc.) ---
    case 'calculate_aggregate': {
      const isAmount = command.params.targetField === 'amount';
      const excludedRegex = /total|cgpa|gpa|rank|percentage|roll|max\s*marks|out\s*of/i;

      const candidates = blocks.filter((b) => {
        if (excludedRegex.test(b.label || '') || excludedRegex.test(b.text)) return false;
        if (typeof b.numericValue !== 'number' || isNaN(b.numericValue)) return false;
        if (isAmount) return b.numericValue > 0;
        const isMarkLabel = /marks?|score|points?/i.test(b.label || '');
        const isMarkRange = b.numericValue >= 0 && b.numericValue <= 100;
        return isMarkLabel || (isMarkRange && b.type === 'table_cell');
      });

      if (candidates.length > 0) {
        const sum = candidates.reduce((acc, c) => acc + (c.numericValue ?? 0), 0);
        const avg = Math.round((sum / candidates.length) * 10) / 10;
        const op = command.params.aggregateOp || 'average';

        candidates.forEach((b) => {
          matched.push({
            block: b,
            reason: `Calculated ${op} is ${avg} marks (across ${candidates.length} entries).`,
            guidance: `Average: ${avg} marks`,
            customLabel: b.label || 'Marks',
            customValue: String(avg),
          });
        });
      }
      break;
    }

    // --- ACCOUNT / IDENTIFIER INFO ---
    case 'find_account_info': {
      const idRegex = /account|consumer|policy|meter|invoice|roll|registration|card\s*number/i;

      blocks.forEach((b) => {
        if (idRegex.test(b.label || '') || idRegex.test(b.text)) {
          matched.push({
            block: b,
            reason: `Identifier: ${b.label || b.text}`,
          });
        }
      });
      break;
    }

    // --- QUESTION PAPER: SPECIFIC MARKS ---
    case 'highlight_marked_questions': {
      const targetMarks = command.params.targetMarks || 8;
      const wordMap: Record<number, string> = { 1: 'one', 2: 'two', 5: 'five', 8: 'eight', 10: 'ten' };
      const word = wordMap[targetMarks] || '';
      const markRegex = new RegExp(`\\b(?:${targetMarks}${word ? `|${word}` : ''})[-\\s]*(?:marks?|pts?|points?|ank)\\b`, 'i');

      blocks.forEach((b) => {
        const isTarget =
          b.type === 'question_item' &&
          (b.numericValue === targetMarks || markRegex.test(b.text) || markRegex.test(b.label || ''));
        if (isTarget || markRegex.test(b.text)) {
          matched.push({
            block: b,
            reason: `Question carries ${targetMarks} marks`,
          });
        }
      });
      break;
    }

    // --- SECTION OR POLICY HIGHLIGHT ---
    case 'highlight_section': {
      const target = (command.params.targetSection || command.params.searchTerm || '').toLowerCase().trim();

      // Expand synonyms
      const synonymRegexes: RegExp[] = [];
      if (/cancellation/i.test(target)) synonymRegexes.push(/cancellation|cancel|refund|termination/i);
      if (/document/i.test(target)) synonymRegexes.push(/document|enclosure|certificate|proof|dastavej|aavanam/i);
      if (/instruction/i.test(target)) synonymRegexes.push(/instruction|guideline|note|nirdesh|rule/i);
      if (/electricity|consumption/i.test(target)) synonymRegexes.push(/electricity|consumption|kwh|units\s*consumed|meter\s*reading/i);

      blocks.forEach((b) => {
        const headingMatch = b.sectionHeading && b.sectionHeading.toLowerCase().includes(target);
        const textMatch = b.text.toLowerCase().includes(target);
        const labelMatch = b.label && b.label.toLowerCase().includes(target);
        const synonymMatch = synonymRegexes.some((r) => r.test(b.text) || r.test(b.label || '') || r.test(b.sectionHeading || ''));

        if (headingMatch || textMatch || labelMatch || synonymMatch) {
          matched.push({
            block: b,
            reason: `Section: ${b.sectionHeading || target}`,
          });
        }
      });
      break;
    }

    // --- ISOLATE VALUE ONLY ---
    case 'isolate_value_only': {
      const term = (command.params.searchTerm || '').toLowerCase().trim();

      blocks.forEach((b) => {
        const labelMatch = b.label && b.label.toLowerCase().includes(term);
        const textMatch = b.text.toLowerCase().includes(term);
        if (labelMatch || textMatch) {
          matched.push({
            block: b,
            reason: `Only value for "${b.label || term}"`,
            isolateValue: true,
          });
        }
      });
      break;
    }

    // --- INCLUDE RANGE ---
    case 'include_range': {
      const term = (command.params.searchTerm || '').toLowerCase().trim();

      blocks.forEach((b) => {
        const labelMatch = b.label && b.label.toLowerCase().includes(term);
        const textMatch = b.text.toLowerCase().includes(term);
        if (labelMatch || textMatch) {
          matched.push({
            block: b,
            reason: `"${b.label || term}" with reference range`,
            guidance: b.printedRange ? `Printed Reference Range: ${b.printedRange.raw}` : undefined,
          });
        }
      });
      break;
    }

    // --- RESET TO ---
    case 'reset_to': {
      const term = (command.params.searchTerm || '').toLowerCase().trim();

      blocks.forEach((b) => {
        const labelMatch = b.label && b.label.toLowerCase().includes(term);
        const textMatch = b.text.toLowerCase().includes(term);
        if (labelMatch || textMatch) {
          matched.push({
            block: b,
            reason: `Showing only "${b.label || term}"`,
          });
        }
      });
      break;
    }

    // --- FILTER BY FIELD (table column equality) ---
    // Handles: "who all got A+", "students with grade A+", "rows where status = Pass"
    case 'filter_by_field': {
      const targetField = (command.params.targetField || 'grade').toLowerCase().trim();
      const targetValue = (command.params.targetValue || command.params.searchTerm || '').trim();

      if (targetValue) {
        const normTarget = targetValue.trim().toUpperCase();
        const normalize = (s: string) => s.trim().toUpperCase();

        // Strategy 1: label matches field, value matches target (exact, case-insensitive)
        blocks.forEach((b) => {
          const labelField = (b.label || '').toLowerCase();
          const isFieldMatch =
            labelField === targetField ||
            labelField.includes(targetField) ||
            targetField.includes(labelField);
          const blockVal = normalize(b.value || '');
          if (isFieldMatch && blockVal === normTarget) {
            const { entityName, entityValue } = findAssociatedEntity(b, blocks);
            matched.push({
              block: b,
              reason: entityName
                ? `${entityName}: ${entityValue || targetValue} (${b.label || targetField} = "${targetValue}")`
                : `${b.label || targetField} = "${targetValue}"`,
              customLabel: entityName,
              customValue: b.value || targetValue,
            });
          }
        });

        // Strategy 2: simple includes check for exact value match (case-insensitive)
        // This handles the case where label/value pairs aren't structured
        if (matched.length === 0) {
          blocks.forEach((b) => {
            const textUpper = b.text.toUpperCase();
            // Check if the text contains the target value as a standalone token
            // Split on whitespace/punctuation and compare tokens exactly
            const tokens = textUpper.split(/[\s,/|\-:;]+/);
            if (tokens.some((t) => t === normTarget)) {
              const { entityName, entityValue } = findAssociatedEntity(b, blocks);
              matched.push({
                block: b,
                reason: entityName
                  ? `${entityName}: ${entityValue || targetValue} (Contains "${targetValue}")`
                  : `Contains "${targetValue}"`,
                customLabel: entityName,
                customValue: b.value || targetValue,
              });
            }
          });
        }
      }
      break;
    }

    // --- SEMANTIC SEARCH / CATCH-ALL ---
    case 'semantic_search':
    default: {
      const term = (command.params.searchTerm || command.normalized || '').toLowerCase().trim();

      if (term.length > 0) {
        blocks.forEach((b) => {
          const labelMatch = b.label && b.label.toLowerCase().includes(term);
          const textMatch = b.text.toLowerCase().includes(term);
          const headingMatch = b.sectionHeading && b.sectionHeading.toLowerCase().includes(term);

          if (labelMatch || textMatch || headingMatch) {
            matched.push({
              block: b,
              reason: `Matched "${term}"`,
            });
          }
        });
      }
      break;
    }
  }

  // 4. Generate Final Verified FindingVerdicts
  let tagIndex = 1;
  const findings: FindingVerdict[] = matched.map((m, idx) => {
    const b = m.block;
    return {
      type: 'draw',
      rowIndex: idx + 1,
      bbox: b.bbox,
      label: m.customLabel || b.label || b.text.slice(0, 35),
      value: m.customValue || b.value || (b.numericValue !== undefined ? String(b.numericValue) : ''),
      reason: m.reason,
      guidance: m.guidance,
      ocrSource: b.text,
      tagIndex: tagIndex++,
      evidenceId: b.evidenceId,
      page: b.page,
    };
  });

  return {
    command,
    findings,
    drawCount: findings.length,
    refuseCount: 0,
    askCount: 0,
  };
}
