// Nishan Answer Generator
// Produces concise, multilingual, document-grounded natural-language answers
// from ValidationResult findings. Used for TTS spoken feedback and UI answer card.

import { ValidationResult, FindingVerdict } from './validator';
import { AppLang } from '../store/appStore';

export interface GeneratedAnswer {
  /** Short spoken answer for TTS */
  spokenText: string;
  /** Longer display text for UI answer card */
  displayText: string;
  /** Detected language (for TTS routing) */
  lang: AppLang;
  /** Number of matching findings */
  matchCount: number;
}

/** Sanitise a value string for speech (remove HTML, trim, etc.) */
function speakable(v: string): string {
  return (v || '').replace(/<[^>]*>/g, '').trim();
}

/** Pluralise a word safely */
function pl(n: number, singular: string, plural: string): string {
  return n === 1 ? singular : plural;
}

/**
 * Generate a natural-language answer from a validation result.
 * @param result    The ValidationResult from validator/universalValidator.
 * @param lang      The active/detected language.
 * @param query     The original user query (for context).
 */
export function generateAnswer(
  result: ValidationResult,
  lang: AppLang = 'en-IN',
  query: string = ''
): GeneratedAnswer {
  const drawings = result.findings.filter((f) => f.type === 'draw');
  const refusals = result.findings.filter((f) => f.type === 'refuse');
  const matchCount = drawings.length;

  // --- REFUSAL ---
  if (refusals.length > 0) {
    const ref = refusals[0];
    const spokenText =
      ref.refusalMessage ||
      (lang === 'hi-IN'
        ? 'Maafi kijiye, main medical salah nahi de sakta. Kripya apne doctor se milein.'
        : lang === 'ta-IN'
        ? 'Manikkirein, naan medical aalosanai tara mudiyaathu. Ungal doctarai santhiyungal.'
        : 'I cannot provide medical advice. Please consult your doctor.');
    return { spokenText, displayText: spokenText, lang, matchCount: 0 };
  }

  // --- NO FINDINGS ---
  if (matchCount === 0) {
    const spokenText =
      lang === 'hi-IN'
        ? 'Koi milta jaulta item nahi mila.'
        : lang === 'ta-IN'
        ? 'Padutha item onnume kanapadavillai.'
        : 'No matching items were found.';
    return { spokenText, displayText: spokenText, lang, matchCount: 0 };
  }

  // --- INTENT-AWARE ANSWERS ---
  const intent = result.command.intent;

  if (intent === 'filter_by_field') {
    // "Who all got A+ grade" → "4 students received A+ grade. I've highlighted their rows."
    const targetValue = result.command.params.targetValue || result.command.params.searchTerm || '';
    const targetField = result.command.params.targetField || 'grade';
    const isGenericLabel = (s: string) =>
      !s || /^(?:student\s+marksheet\s+row|table\s+row|table\s+cell|evidence\s+block|block|grade|marks?|result|status)$/i.test(s.trim());

    const names = drawings
      .slice(0, 5)
      .map((f) => {
        const fromReason = f.reason?.match(/^([^:(]+:\s*[^()]+)/);
        if (fromReason && !isGenericLabel(fromReason[1])) return speakable(fromReason[1]);
        const cleanLabel = speakable(f.label || '');
        if (!isGenericLabel(cleanLabel)) return cleanLabel;
        return '';
      })
      .filter((n) => n && n.toLowerCase() !== targetField.toLowerCase() && n !== targetValue && !isGenericLabel(n));

    let spoken: string;
    if (lang === 'hi-IN') {
      spoken =
        matchCount === 1
          ? `1 entry mein ${targetField} = ${targetValue} paya gaya.`
          : `${matchCount} entries mein ${targetField} = ${targetValue} paya gaya.`;
      if (names.length > 0 && names.length <= 4) {
        spoken += ` Yeh hain: ${names.join(', ')}.`;
      }
    } else if (lang === 'ta-IN') {
      spoken =
        matchCount === 1
          ? `1 padi ${targetField} = ${targetValue} irukkiradhu.`
          : `${matchCount} padigal ${targetField} = ${targetValue} irukkiradhu.`;
      if (names.length > 0 && names.length <= 4) {
        spoken += ` Avargal: ${names.join(', ')}.`;
      }
    } else {
      spoken =
        matchCount === 1
          ? `1 entry has ${targetField} equal to ${targetValue}.`
          : `${matchCount} ${pl(matchCount, 'entry has', 'entries have')} ${targetField} equal to ${targetValue}.`;
      if (names.length > 0 && names.length <= 4) {
        spoken += ` ${names.join(', ')}.`;
      } else if (names.length > 4) {
        spoken += ` Including ${names.slice(0, 3).join(', ')} and ${matchCount - 3} more.`;
      }
    }
    return { spokenText: spoken, displayText: spoken, lang, matchCount };
  }

  // --- FIND EXTREMUM (highest / lowest score, most expensive / cheapest item) ---
  if (intent === 'find_extremum') {
    const topFinding = drawings[0];
    const fullReason = topFinding?.reason || '';
    let spoken: string;

    if (lang === 'hi-IN') {
      spoken = fullReason || `${matchCount} entry mili.`;
    } else if (lang === 'ta-IN') {
      spoken = fullReason || `${matchCount} entry kanapadukiradhu.`;
    } else {
      spoken = fullReason || `${matchCount} matching entry found.`;
    }
    return { spokenText: spoken, displayText: spoken, lang, matchCount };
  }

  // --- CALCULATE AGGREGATE (average marks, mean, etc.) ---
  if (intent === 'calculate_aggregate') {
    const topFinding = drawings[0];
    const avgVal = topFinding?.value || topFinding?.guidance || '';
    let spoken: string;

    if (lang === 'hi-IN') {
      spoken = `Sarasari / average marks ${avgVal} hain.`;
    } else if (lang === 'ta-IN') {
      spoken = `Sarasari mark ${avgVal}.`;
    } else {
      spoken = `The calculated average is ${avgVal} marks.`;
    }
    return { spokenText: spoken, displayText: spoken, lang, matchCount };
  }

  // --- FIND RECEIPT FIELD (discount, tax, subtotal) ---
  if (intent === 'find_receipt_field') {
    const topFinding = drawings[0];
    const field = result.command.params.receiptField || 'item';
    const val = topFinding?.value || topFinding?.reason?.split(':')[1]?.trim() || '';

    let spoken: string;
    if (lang === 'hi-IN') {
      spoken = val ? `${field} ${val} hai.` : `${field} highlight kar diya gaya.`;
    } else if (lang === 'ta-IN') {
      spoken = val ? `${field} ${val}.` : `${field} highlight seiyappattadhu.`;
    } else {
      spoken = val ? `The ${field} is ${val}.` : `The ${field} has been highlighted.`;
    }
    return { spokenText: spoken, displayText: spoken, lang, matchCount };
  }

  if (intent === 'amount_filter') {
    const dir = result.command.params.direction || 'above';
    const threshold = result.command.params.threshold ?? 0;

    let spoken: string;
    if (lang === 'hi-IN') {
      spoken = `${matchCount} ${pl(matchCount, 'charge', 'charges')} ${dir === 'above' ? 'se zyada' : 'se kam'} ₹${threshold} ${pl(matchCount, 'hai', 'hain')}.`;
    } else if (lang === 'ta-IN') {
      spoken = `${matchCount} ${pl(matchCount, 'kattanam', 'kattanangal')} ₹${threshold}-${dir === 'above' ? 'ai vida adhigam' : 'ai vida kuaivaanam'}.`;
    } else {
      spoken = `${matchCount} ${pl(matchCount, 'charge', 'charges')} ${dir === 'above' ? 'above' : 'below'} ₹${threshold}. I've highlighted ${pl(matchCount, 'it', 'them')}.`;
    }
    return { spokenText: spoken, displayText: spoken, lang, matchCount };
  }

  if (intent === 'range_check') {
    let spoken: string;
    if (lang === 'hi-IN') {
      spoken = `${matchCount} ${pl(matchCount, 'value', 'values')} reference range se bahar ${pl(matchCount, 'hai', 'hain')}.`;
    } else if (lang === 'ta-IN') {
      spoken = `${matchCount} ${pl(matchCount, 'madipu', 'madipugal')} reference range-ku veliye irukkiradhu.`;
    } else {
      spoken = `${matchCount} ${pl(matchCount, 'value is', 'values are')} outside the reference range.`;
    }
    return { spokenText: spoken, displayText: spoken, lang, matchCount };
  }

  if (intent === 'find_total_amount') {
    const topFinding = drawings[0];
    const totalVal = topFinding ? speakable(topFinding.value || topFinding.label || '') : '';
    let spoken: string;
    if (lang === 'hi-IN') {
      spoken = totalVal ? `Kul dey raashi ${totalVal} hai.` : `Kul raashi highlight kar diya gaya.`;
    } else if (lang === 'ta-IN') {
      spoken = totalVal ? `Mottham thokai ${totalVal}.` : `Mottham thokai highlight seiyappattadhu.`;
    } else {
      spoken = totalVal ? `The total amount is ${totalVal}.` : `Total amount has been highlighted.`;
    }
    return { spokenText: spoken, displayText: spoken, lang, matchCount };
  }

  if (intent === 'find_deadlines') {
    let spoken: string;
    if (lang === 'hi-IN') {
      spoken = `${matchCount} ${pl(matchCount, 'deadline', 'deadlines')} mili ${pl(matchCount, 'hai', 'hain')}.`;
    } else if (lang === 'ta-IN') {
      spoken = `${matchCount} ${pl(matchCount, 'kadaisi naal', 'kadaisi naatkal')} kanapadukiRadhu.`;
    } else {
      spoken = `${matchCount} ${pl(matchCount, 'deadline', 'deadlines')} found and highlighted.`;
    }
    return { spokenText: spoken, displayText: spoken, lang, matchCount };
  }

  if (intent === 'find_signature_blocks') {
    let spoken: string;
    if (lang === 'hi-IN') {
      spoken = `${matchCount} ${pl(matchCount, 'jagah', 'jagahein')} sign karne ke liye highlight ki ${pl(matchCount, 'gayi', 'gayi hain')}.`;
    } else if (lang === 'ta-IN') {
      spoken = `${matchCount} kaiyoppam idangal highlight seiyappattana.`;
    } else {
      spoken = `${matchCount} ${pl(matchCount, 'signature location', 'signature locations')} highlighted.`;
    }
    return { spokenText: spoken, displayText: spoken, lang, matchCount };
  }

  if (intent === 'highlight_marked_questions') {
    const marks = result.command.params.targetMarks;
    let spoken: string;
    if (lang === 'hi-IN') {
      spoken = marks
        ? `${matchCount} ${marks}-mark ${pl(matchCount, 'question', 'questions')} highlight ${pl(matchCount, 'kiya gaya', 'kiye gaye')}.`
        : `${matchCount} ${pl(matchCount, 'question', 'questions')} highlight ${pl(matchCount, 'kiya gaya', 'kiye gaye')}.`;
    } else if (lang === 'ta-IN') {
      spoken = marks
        ? `${matchCount} ${marks} mark ${pl(matchCount, 'kelvi', 'kelvikal')} highlight seiyappattana.`
        : `${matchCount} ${pl(matchCount, 'kelvi', 'kelvikal')} highlight seiyappattana.`;
    } else {
      spoken = marks
        ? `${matchCount} ${marks}-mark ${pl(matchCount, 'question', 'questions')} highlighted.`
        : `${matchCount} ${pl(matchCount, 'question', 'questions')} highlighted.`;
    }
    return { spokenText: spoken, displayText: spoken, lang, matchCount };
  }

  if (intent === 'repeated_entry_group') {
    let spoken: string;
    if (lang === 'hi-IN') {
      spoken = `${matchCount} duplicate ${pl(matchCount, 'entry', 'entries')} mili ${pl(matchCount, 'hai', 'hain')}.`;
    } else if (lang === 'ta-IN') {
      spoken = `${matchCount} thirupadiyaanavai kanapadukiRadhu.`;
    } else {
      spoken = `${matchCount} duplicate ${pl(matchCount, 'entry', 'entries')} found.`;
    }
    return { spokenText: spoken, displayText: spoken, lang, matchCount };
  }

  // --- GENERIC FALLBACK ---
  let spoken: string;
  if (lang === 'hi-IN') {
    spoken = `${matchCount} ${pl(matchCount, 'item', 'items')} highlight ${pl(matchCount, 'kiya gaya', 'kiye gaye')}.`;
  } else if (lang === 'ta-IN') {
    spoken = `${matchCount} ${pl(matchCount, 'alavu', 'alavugal')} highlight seiyappattana.`;
  } else {
    spoken = `${matchCount} ${pl(matchCount, 'item', 'items')} highlighted.`;
  }
  return { spokenText: spoken, displayText: spoken, lang, matchCount };
}
