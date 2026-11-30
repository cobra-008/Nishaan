// Nishan Command Parser
// Deterministic intent parsing with revision resolution and fuzzy matching
// Supports Indian English, Hindi (Hinglish), Tamil (Tanglish) code-switching

import Fuse from 'fuse.js';
import { interpretSemanticIntent } from './semanticParser';

// ---- Types ----

export type IntentType =
  | 'range_check'
  | 'amount_filter'
  | 'repeated_entry_group'
  | 'semantic_search'
  | 'isolate_value_only'
  | 'include_range'
  | 'remove_highlight'
  | 'reset_to'
  | 'medical_advice_refuse'
  | 'find_deadlines'
  | 'find_signature_blocks'
  | 'find_total_amount'
  | 'find_account_info'
  | 'highlight_marked_questions'
  | 'highlight_section'
  | 'filter_by_field'
  | 'find_extremum'
  | 'calculate_aggregate'
  | 'find_receipt_field'
  | 'unknown';

export interface ParsedCommand {
  intent: IntentType;
  raw: string;
  normalized: string;
  params: CommandParams;
  confidence: number; // 0.0 to 1.0
  ambiguous: boolean;
  ambiguityOptions?: AmbiguityOption[];
}

export interface CommandParams {
  // For amount_filter
  threshold?: number;
  currency?: 'INR' | 'USD';
  direction?: 'above' | 'below' | 'outside';

  // For semantic_search / isolate_value_only / include_range / remove_highlight / reset_to
  searchTerm?: string;
  matchedOCRTokens?: string[];
  targetEntities?: string[];
  exclusions?: string[];
  isolateValueOnly?: boolean;
  includeReferenceRange?: boolean;
  isCorrection?: boolean;

  // Universal document parameters
  targetMarks?: number;
  targetSection?: string;
  blockTypes?: string[];

  // For filter_by_field — table column equality (e.g., "who got A+", "rows where Grade = A+")
  targetField?: string;   // column/label name (e.g. "grade", "result", "category")
  targetValue?: string;   // expected cell value (e.g. "A+", "pass", "overdue")

  // For find_extremum (highest / lowest marks, most expensive / cheapest item)
  extremumDirection?: 'max' | 'min';

  // For calculate_aggregate (average marks, mean score, etc.)
  aggregateOp?: 'average' | 'sum' | 'count';

  // For find_receipt_field (discount, tax, subtotal, etc.)
  receiptField?: 'discount' | 'tax' | 'subtotal' | 'total';
}

export interface AmbiguityOption {
  label: string;
  intent: IntentType;
  params: CommandParams;
}

// ---- Revision Trigger Phrases ----
const REVISION_TRIGGERS = [
  // English
  'wait', 'no', 'actually', 'sorry', 'wait no', 'cancel that',
  'forget it', 'start over', 'hold on', 'not that',
  // Hindi / Hinglish
  'nahi nahi', 'rukk', 'ek second', 'woh nahi',
  'bhool jao', 'dobara', 'ruko', 'ek minute',
  // Tamil / Tanglish
  'illa', 'illai', 'oru nimisham', 'vittu vidu', 'thappu', 'nillungal',
];

// ---- Intent Patterns (regex-based, multilingual) ----
interface IntentPattern {
  intent: IntentType;
  patterns: RegExp[];
  extractParams?: (raw: string, match?: RegExpMatchArray) => CommandParams;
}

const INTENT_PATTERNS: IntentPattern[] = [
  // --- REMOVE HIGHLIGHT ---
  {
    intent: 'remove_highlight',
    patterns: [
      /(?:remove|unhighlight|delete|clear|exclude)\s+([a-z0-9\s-]+?)\s+from\s+(?:the\s+)?highlights?/i,
      /^(?:remove|unhighlight|delete|exclude)\s+([a-z0-9\s-]+)$/i,
      /don'?t\s+highlight\s+([a-z0-9\s-]+)/i,
      /([a-z0-9\s-]+?)\s+(?:ai\s+)?(?:neekku|eduthudu|vittu\s+vidu|remove\s+pannu)/i,
      /highlights?[- ]la\s+irundhu\s+([a-z0-9\s-]+?)\s+eduthudu/i,
      /([a-z0-9\s-]+?)\s+(?:ko\s+)?(?:hata\s*do|hatao|nikal\s*do|remove\s+karo)/i,
      /highlights?\s+se\s+([a-z0-9\s-]+?)\s+hatao/i,
    ],
    extractParams: (raw: string, match?: RegExpMatchArray): CommandParams => {
      let term = match && match[1] ? match[1].trim() : raw;
      term = term
        .replace(/^(?:remove|unhighlight|delete|clear|exclude|don'?t\s+highlight)\s+/i, '')
        .replace(/\s+from\s+(?:the\s+)?highlights?.*$/i, '')
        .replace(/\s+(?:ai\s+)?(?:neekku|eduthudu|vittu\s+vidu|remove\s+pannu).*$/i, '')
        .replace(/\s+(?:ko\s+)?(?:hata\s*do|hatao|nikal\s*do|remove\s+karo).*$/i, '')
        .replace(/^highlights?\s+(?:se|la\s+irundhu)\s+/i, '')
        .trim();
      return { searchTerm: term, exclusions: [term], targetEntities: [term] };
    },
  },

  // --- RESET TO / REVISION HIGHLIGHT ---
  {
    intent: 'reset_to',
    patterns: [
      /^(?:actually|wait\s+no|hold\s+on)[,\s]+(?:show|highlight|mark)?\s*(?:only|just)?\s*([a-z0-9\s-]+)/i,
      /(?:actually|wait)[,\s]+only\s+([a-z0-9\s-]+)/i,
      /^(?:illa|illai)[,\s]+([a-z0-9\s-]+?)\s+mattum(?:\s+kaatu)?/i,
      /^(?:nahi|ruko)[,\s]+sirf\s+([a-z0-9\s-]+?)(?:\s+dikhao)?/i,
    ],
    extractParams: (raw: string, match?: RegExpMatchArray): CommandParams => {
      let term = match && match[1] ? match[1].trim() : raw;
      term = term
        .replace(/^(?:actually|wait\s+no|hold\s+on|wait|illa|illai|nahi|ruko)[,\s]+/i, '')
        .replace(/^(?:show|highlight|mark)?\s*(?:only|just|sirf)?\s*/i, '')
        .replace(/\s+(?:mattum|kaatu|dikhao)$/i, '')
        .trim();
      return { searchTerm: term, isCorrection: true, targetEntities: [term] };
    },
  },

  // --- ISOLATE VALUE ONLY ---
  {
    intent: 'isolate_value_only',
    patterns: [
      /^(?:highlight|show|mark|find)\s+(?:only|just)\s+([a-z0-9\s-]+)$/i,
      /^(?:highlight|show|mark|find)\s+([a-z0-9\s-]+?)\s+(?:only|alone)$/i,
      /(?:highlight|show|mark|only|just)?\s*([a-z0-9\s-]+?)\s+(?:value|result|reading)\s*(?:only|alone)/i,
      /^(?:only|just)\s+(?:the\s+)?([a-z0-9\s-]+?)\s+(?:value|reading|result)$/i,
      /^(?:only|just)\s+([a-z0-9\s-]+)$/i,
      /([a-z0-9\s-]+?)\s+(?:value\s+)?mattum(?:\s+highlight\s+pannu|\s+kaatu|\s+mark\s+pannu)?/i,
      /([a-z0-9\s-]+?)\s+mattum$/i,
      /^(?:sirf|bas)\s+([a-z0-9\s-]+?)(?:\s+ki\s+value|\s+value|\s+dikhao|\s+mark\s+karo|\s+highlight\s+karo)+$/i,
      /^(?:sirf|bas)\s+([a-z0-9\s-]+)$/i,
      /([a-z0-9\s-]+?)\s+(?:ki\s+value\s+sirf|sirf\s+value|value\s+sirf)/i,
      /([a-z0-9\s-]+?)\s+sirf$/i,
    ],
    extractParams: (raw: string, match?: RegExpMatchArray): CommandParams => {
      let term = match && match[1] ? match[1].trim() : raw;
      term = term
        .replace(/^(?:highlight|show|mark|find)\s+(?:only|just)\s+/i, '')
        .replace(/^(?:highlight|show|mark|only|just|sirf|bas)\s+/i, '')
        .replace(/\s+(?:highlight\s+pannu|kaatu|mark\s+pannu|dikhao|mark\s+karo|highlight\s+karo)$/i, '')
        .replace(/\s+(?:value|reading|result)\s+(?:only|alone|mattum|sirf)$/i, '')
        .replace(/\s+(?:only|alone|mattum|sirf|ki\s+value|value)$/i, '')
        .replace(/\s+(?:value|reading|result)$/i, '')
        .trim();
      return { searchTerm: term, isolateValueOnly: true, targetEntities: [term] };
    },
  },

  // --- INCLUDE REFERENCE RANGE ---
  {
    intent: 'include_range',
    patterns: [
      /(?:show|highlight|mark)?\s*([a-z0-9\s-]+?)\s+along\s+with\s+(?:its\s+)?(?:printed\s+)?(?:normal\s+|reference\s+)?range/i,
      /([a-z0-9\s-]+?)\s+(?:along\s+)?with\s+(?:its\s+)?(?:normal\s+|reference\s+)?range/i,
      /([a-z0-9\s-]+?)\s+and\s+(?:its\s+)?(?:normal\s+|reference\s+)?range/i,
      /([a-z0-9\s-]+?)\s+range[- ]oda(?:\s+kaatu|\s+highlight\s+pannu)?/i,
      /([a-z0-9\s-]+?)\s+(?:reference\s+)?range\s+ke\s+saath(?:\s+dikhao)?/i,
    ],
    extractParams: (raw: string, match?: RegExpMatchArray): CommandParams => {
      let term = match && match[1] ? match[1].trim() : raw;
      term = term
        .replace(/^(?:show|highlight|mark)\s+/i, '')
        .replace(/\s+(?:along\s+with|with|and)\s+(?:its\s+)?(?:printed\s+)?(?:normal\s+|reference\s+)?range.*$/i, '')
        .replace(/\s+range[- ]oda.*$/i, '')
        .replace(/\s+(?:reference\s+)?range\s+ke\s+saath.*$/i, '')
        .trim();
      return { searchTerm: term, includeReferenceRange: true, targetEntities: [term] };
    },
  },

  // --- RANGE CHECK ---
  {
    intent: 'range_check',
    patterns: [
      /outside\s+(its\s+)?(printed\s+)?(reference\s+)?range/i,
      /abnormal\s+(values?|results?)/i,
      /out\s+of\s+range/i,
      /not\s+in\s+(normal\s+)?range/i,
      /high\s+and\s+low\s+values?/i,
      /(?:show\s+|highlight\s+|flag\s+)?high\s+values?/i,
      /(?:show\s+|highlight\s+|flag\s+)?low\s+values?/i,
      /values?\s+outside/i,
      /flag\s+(all\s+)?(out|abnormal)/i,
      /(?:everything|all|values?)\s+above\s+(?:the\s+)?(?:printed\s+)?reference\s+range/i,
      /above\s+(?:the\s+)?(?:printed\s+)?reference\s+range/i,
      /(?:everything|all|values?)\s+below\s+(?:the\s+)?(?:printed\s+)?reference\s+range/i,
      /below\s+(?:the\s+)?(?:printed\s+)?reference\s+range/i,
      // Hindi / Hinglish
      /range\s+se\s+bahar/i,
      /range\s+se\s+upar/i,
      /reference\s+range\s+se\s+zyada/i,
      /normal\s+nahi/i,
      /reference\s+range\s+ke\s+bahar/i,
      /abnormal/i,
      // Tamil / Tanglish
      /range[- ]ku\s+veliya/i,
      /range[- ]ku\s+meela/i,
      /normal\s+illaadhavai/i,
      /range\s+vittu/i,
    ],
    extractParams: (raw: string): CommandParams => {
      let direction: 'above' | 'below' | 'outside' = 'outside';
      const clean = raw.replace(/\bhighlights?\b/gi, '').trim();
      if (/high\s+and\s+low/i.test(clean)) {
        direction = 'outside';
      } else if (/\b(?:above|upar|meela|high)\b/i.test(clean)) {
        direction = 'above';
      } else if (/\b(?:below|kam|low)\b/i.test(clean)) {
        direction = 'below';
      }
      return { direction };
    },
  },

  // --- AMOUNT FILTER ---
  {
    intent: 'amount_filter',
    patterns: [
      /charges?\s+above\s+(\d[\d,]*)/i,
      /amounts?\s+above\s+(\d[\d,]*)/i,
      /above\s+(?:rs\.?\s*|rupees?\s*)?(\d[\d,]*)/i,
      /more\s+than\s+(?:rs\.?\s*|rupees?\s*)?(\d[\d,]*)/i,
      /greater\s+than\s+(?:rs\.?\s*|rupees?\s*)?(\d[\d,]*)/i,
      /exceeding\s+(?:rs\.?\s*|rupees?\s*)?(\d[\d,]*)/i,
      /entries?\s+above\s+(?:rs\.?\s*)?(\d[\d,]*)/i,
      // Hindi
      /(\d[\d,]*)\s*(?:rupay|rupees?|rs\.?)?\s+se\s+zyada/i,
      /(\d[\d,]*)\s+se\s+bade/i,
      // Tamil
      /(\d[\d,]*)\s*(?:rupay|rupees?|rs\.?)?\s+ku\s+meela/i,
      /(\d[\d,]*)\s+ku\s+meelaa/i,
    ],
    extractParams: (raw: string): CommandParams => {
      const matches = [
        ...raw.matchAll(/(\d[\d,]*)\s*(?:rupay|rupees?|rs\.?)/gi),
        ...raw.matchAll(/(?:rs\.?\s*|rupees?\s*)(\d[\d,]*)/gi),
        ...raw.matchAll(/above\s+(\d[\d,]*)/gi),
        ...raw.matchAll(/more\s+than\s+(\d[\d,]*)/gi),
        ...raw.matchAll(/(\d[\d,]*)\s+se\s+zyada/gi),
        ...raw.matchAll(/(\d[\d,]*)\s+ku\s+meel/gi),
        ...raw.matchAll(/above\s+(?:rs\.?\s*)?(\d[\d,]*)/gi),
      ];
      let threshold = 0;
      for (const m of matches) {
        const val = parseInt(m[1].replace(/,/g, ''), 10);
        if (!isNaN(val) && val > 0) {
          threshold = val;
          break;
        }
      }
      // Fallback: find any number in the string
      if (!threshold) {
        const nums = raw.match(/\d[\d,]*/g);
        if (nums) {
          const val = parseInt(nums[0].replace(/,/g, ''), 10);
          if (!isNaN(val)) threshold = val;
        }
      }
      return { threshold, currency: 'INR', direction: 'above' };
    },
  },

  // --- REPEATED ENTRY ---
  {
    intent: 'repeated_entry_group',
    patterns: [
      /repeated\s+(entries|charges|billing|items?)/i,
      /duplicate\s+(charges?|entries?|items?)/i,
      /show\s+duplicates?/i,
      /check\s+for\s+duplicates?/i,
      /entries?\s+that\s+appear\s+twice/i,
      /possible\s+duplicates?/i,
      // Hindi
      /duplicate\s+dhundho/i,
      /ek\s+jaise\s+entries/i,
      /jo\s+baar\s+baar\s+aaya/i,
      /dobara\s+aane\s+waale/i,
      // Tamil
      /duplicate\s+paaru/i,
      /oru\s+maadiri\s+entries/i,
      /oru\s+murayirkku\s+meelaa/i,
      /maarumudikkum\s+entries/i,
    ],
    extractParams: () => ({}),
  },

  // --- FIND DEADLINES & DATES ---
  {
    intent: 'find_deadlines',
    patterns: [
      /(?:show|find|highlight|list|display)?\s*(?:all\s*)?(?:deadlines?|due\s*dates?|last\s*dates?|important\s*dates?|cut[\s-]off\s*dates?|registration\s*deadline)/i,
      /(?:aakhri|antim)\s*(?:tareeq|taareekh|tithi|din)/i,
      /deadlines?\s*(?:dikhao|batao|dhundo|mark\s*karo)/i,
      /(?:kadaisi|iruthi)\s*(?:thedi|naal)/i,
      /deadlines?\s*(?:kaattu|sol|paaru)/i,
    ],
    extractParams: (raw: string): CommandParams => {
      let term = 'deadline';
      if (/registration/i.test(raw)) term = 'registration deadline';
      else if (/due\s*date/i.test(raw)) term = 'due date';
      else if (/last\s*date/i.test(raw)) term = 'last date';
      return { searchTerm: term, blockTypes: ['date_deadline'] };
    },
  },

  // --- FIND SIGNATURE BLOCKS ---
  {
    intent: 'find_signature_blocks',
    patterns: [
      /(?:show|find|highlight|where)\s*(?:is\s*)?(?:where\s*(?:i\s*need\s*to\s*)?sign|signature(?:\s*box|\s*area|\s*line|\s*block)?)/i,
      /where\s*(?:do\s*i|to)\s*sign/i,
      /sign\s*here/i,
      /(?:sign|hastakshar)\s*(?:kaha+n|kidhar|karna|dikhao|karo)/i,
      /(?:kaiyoppam|sign)\s*(?:enga|panna|kaattu|vaikka)/i,
    ],
    extractParams: () => ({ searchTerm: 'sign', blockTypes: ['signature_block'] }),
  },

  // --- FIND TOTAL AMOUNT ---
  {
    intent: 'find_total_amount',
    patterns: [
      /(?:find|show|highlight|get|what\s*is)?\s*(?:the\s*)?(?:total\s*amount\s*payable|total\s*amount|grand\s*total|net\s*payable|amount\s*payable|final\s*bill|total\s*bill)/i,
      /(?:what\s+is|show|get|highlight|find)\s+(?:the\s+)?total\b/i,
      /^total$/i,
      /how\s*much\s*(?:total|is\s*the\s*total|to\s*pay)/i,
      /(?:total|kul)\s*(?:amount|rashi|paisa|bill)\s*(?:kitn[ai]|dikhao|batao|dhundo)/i,
      /(?:moththa|total)\s*(?:amount|panam|bill)\s*(?:kaattu|evvalavu|paaru)/i,
      /(?:total\s+evvalavu|total\s+kitna)/i,
    ],
    extractParams: () => ({ searchTerm: 'total', blockTypes: ['amount_currency'] }),
  },

  // --- FIND ACCOUNT / CONSUMER / POLICY / METER INFO ---
  {
    intent: 'find_account_info',
    patterns: [
      /(?:highlight|show|find)\s*(?:the\s*)?(?:account|consumer|policy|meter|invoice|bill|roll|registration)\s*(?:num(?:ber)?|id|no\.?)/i,
      /(?:account|consumer|policy|meter)\s*number/i,
      /(?:account|consumer|policy|meter)\s*number\s*(?:dikhao|batao|dhundo)/i,
      /(?:account|consumer)\s*number\s*(?:kaattu|paaru)/i,
    ],
    extractParams: (raw: string): CommandParams => {
      let term = 'account number';
      if (/consumer/i.test(raw)) term = 'consumer number';
      else if (/policy/i.test(raw)) term = 'policy number';
      else if (/meter/i.test(raw)) term = 'meter number';
      else if (/roll/i.test(raw)) term = 'roll number';
      else if (/invoice/i.test(raw)) term = 'invoice number';
      return { searchTerm: term };
    },
  },

  // --- HIGHLIGHT MARKED QUESTIONS ---
  {
    intent: 'highlight_marked_questions',
    patterns: [
      /(?:mark|show|find|highlight)\s*(?:all\s*)?(\d+|one|two|three|four|five|six|seven|eight|nine|ten)[-\s]*(?:marks?|pts?|points?)\s*questions?/i,
      /(\d+|one|two|three|four|five|six|seven|eight|nine|ten)[-\s]*(?:marks?|pts?|points?)\s*questions?/i,
      /(\d+|one|two|three|four|five|six|seven|eight|nine|ten)\s*(?:marks?|number|ank)\s*(?:ke\s*)?questions?\s*(?:dikhao|mark\s*karo)/i,
      /(\d+|one|two|three|four|five|six|seven|eight|nine|ten)\s*mark\s*kelvigal(?:\s*kaattu)?/i,
    ],
    extractParams: (raw: string): CommandParams => {
      const WORD_TO_NUMBER: Record<string, number> = {
        one: 1, two: 2, three: 3, four: 4, five: 5,
        six: 6, seven: 7, eight: 8, nine: 9, ten: 10,
      };
      let marks = 8;
      const numMatch = raw.match(/(\d+|one|two|three|four|five|six|seven|eight|nine|ten)\s*[-\s]*(?:marks?|pts?|points?|number|ank)/i);
      if (numMatch && numMatch[1]) {
        const token = numMatch[1].toLowerCase();
        marks = WORD_TO_NUMBER[token] ?? (parseInt(token, 10) || 8);
      }
      return { targetMarks: marks, searchTerm: `${marks} marks` };
    },
  },

  // --- HIGHLIGHT SECTION OR POLICY ---
  {
    intent: 'highlight_section',
    patterns: [
      /(?:highlight|show|find)\s*(?:the\s*)?(cancellation\s*policy|refund\s*policy|terms\s*(?:and|&)\s*conditions|instructions?|important\s*instructions?|required\s*documents?|documents?\s*required|eligibility(?:\s*criteria)?|electricity\s*consumption)/i,
      /(?:everything\s*related\s*to\s*)(electricity\s*consumption|cancellation|admission|fees?)/i,
      /(cancellation\s*policy|refund\s*policy|nirdesh|zaroori\s*dastavej|bijli\s*consumption)\s*(?:dikhao|highlight\s*karo|mark\s*karo)/i,
      /(cancellation\s*policy|mukkiya\s*aavanangal|current\s*consumption)\s*(?:kaattu|highlight\s*pannu)/i,
    ],
    extractParams: (raw: string, match?: RegExpMatchArray): CommandParams => {
      let section = 'policy';
      if (match && match[1]) {
        section = match[1].trim();
      } else if (/cancellation/i.test(raw)) section = 'cancellation policy';
      else if (/refund/i.test(raw)) section = 'refund policy';
      else if (/document/i.test(raw) || /dastavej/i.test(raw) || /aavan/i.test(raw)) section = 'required documents';
      else if (/instruction/i.test(raw) || /nirdesh/i.test(raw)) section = 'important instructions';
      else if (/electricity|consumption|bijli/i.test(raw)) section = 'electricity consumption';
      return { targetSection: section, searchTerm: section };
    },
  },

  // --- FIND RECEIPT FIELD (discount, tax, subtotal) ---
  {
    intent: 'find_receipt_field',
    patterns: [
      // Discount
      /(?:show|find|highlight|what\s*is|get)\s*(?:the\s*)?(?:total\s*)?(discount|discounts|rebate)/i,
      /^(?:the\s*)?(?:discount|discounts|rebate)$/i,
      /(?:discount|discounts)\s*(?:amount|kitna|kaattu|dikhao|batao)?/i,
      /(?:thallupadi|chhoot|discount)/i,
      // Tax
      /(?:show|find|highlight|what\s*is|get)\s*(?:the\s*)?(?:total\s*)?(tax|taxes|gst|vat|sales\s*tax)/i,
      /^(?:the\s*)?(?:tax|taxes|gst|vat|sales\s*tax)$/i,
      /(?:tax|taxes|gst|vat|sales\s*tax)\s*(?:amount|kitna|kaattu|dikhao|batao)?/i,
      /(?:vari|kar|tax|gst)\s*(?:evvalavu|kitna)/i,
      // Subtotal
      /(?:show|find|highlight|what\s*is|get)\s*(?:the\s*)?(subtotal|sub-total|net\s*amount)/i,
      /^(?:the\s*)?(subtotal|sub-total)$/i,
    ],
    extractParams: (raw: string): CommandParams => {
      let field: 'discount' | 'tax' | 'subtotal' = 'discount';
      if (/\b(?:tax|taxes|gst|vat|vari|kar)\b/i.test(raw)) field = 'tax';
      else if (/\b(?:subtotal|sub-total|net\s*amount)\b/i.test(raw)) field = 'subtotal';
      return {
        receiptField: field,
        searchTerm: field,
      };
    },
  },

  // --- FIND EXTREMUM (highest/lowest score or marks, most expensive/cheapest item) ---
  {
    intent: 'find_extremum',
    patterns: [
      // Who scored highest / got highest score
      /who(?:\s+all)?\s+(?:got|scored|received|has)\s+(?:the\s+)?(?:highest|maximum|top|max|best)\s*(?:score|marks?|grade|points?)?/i,
      /who(?:\s+all)?\s+(?:scored|got)\s+(?:the\s+)?(?:highest|most)/i,
      /(?:who\s+is\s+the\s+top\s+scorer|top\s+scorer)/i,
      /(?:highest|maximum|top|max)\s*(?:score|marks?|percentage|points?)/i,
      // Most expensive item / highest price
      /(?:which\s+item\s+is\s+(?:the\s+)?(?:most\s+expensive|costliest|highest\s+price))/i,
      /(?:most\s+expensive|costliest|highest\s+price)\s*(?:item|product|charge|entry)?/i,
      // Hindi / Hinglish Max
      /(?:kiske\s+(?:sabse\s+(?:zyada|jyada|high)|highest)\s*marks?)/i,
      /(?:sabse\s+(?:zyada|jyada|bada|adhik|high))\s*(?:marks?|score|number|ank)/i,
      /(?:sabse\s+(?:mehanga|mahanga)\s*(?:item|saman)?)/i,
      // Tamil / Tanglish Max
      /(?:yaaru\s+(?:highest|athiga)\s*marks?)/i,
      /(?:athiga\s*mark)/i,
      /(?:highest\s*mark\s*yaaru)/i,
      /(?:costliest\s*(?:item)?|rombavum\s+vilai\s+uyarntha\s*(?:item)?)/i,

      // Who scored lowest / got lowest score
      /who(?:\s+all)?\s+(?:got|scored|received|has)\s+(?:the\s+)?(?:lowest|minimum|bottom|least|min|worst)\s*(?:score|marks?|grade|points?)?/i,
      /who(?:\s+all)?\s+(?:scored|got)\s+(?:the\s+)?(?:lowest|least)/i,
      /(?:lowest|minimum|least|min)\s*(?:score|marks?|percentage|points?)/i,
      // Cheapest item / lowest price
      /(?:which\s+item\s+is\s+(?:the\s+)?(?:cheapest|least\s+expensive|lowest\s+price))/i,
      /(?:cheapest|least\s+expensive|lowest\s+price)\s*(?:item|product|charge|entry)?/i,
      // Hindi Min
      /(?:kiske\s+(?:sabse\s+kam|lowest)\s*marks?)/i,
      /(?:sabse\s+(?:kam|chota|low))\s*(?:marks?|score|number|ank)/i,
      /(?:sabse\s+sasta\s*(?:item|saman)?)/i,
      // Tamil Min
      /(?:yaaru\s+(?:lowest|kuraivaana)\s*marks?)/i,
      /(?:kuraivaana\s*mark)/i,
      /(?:lowest\s*mark\s*yaaru)/i,
      /(?:cheapest\s*(?:item)?|vilai\s+kuraivaana\s*(?:item)?)/i,
    ],
    extractParams: (raw: string): CommandParams => {
      const isMin = /\b(?:lowest|minimum|least|min|worst|cheapest|kam|chota|sasta|kuraivaana)\b/i.test(raw);
      const isPrice = /\b(?:expensive|costliest|cheapest|price|cost|item|mehanga|mahanga|sasta|vilai)\b/i.test(raw);
      return {
        extremumDirection: isMin ? 'min' : 'max',
        targetField: isPrice ? 'price' : 'marks',
        searchTerm: raw.trim(),
      };
    },
  },

  // --- CALCULATE AGGREGATE (average marks, mean score, etc.) ---
  {
    intent: 'calculate_aggregate',
    patterns: [
      /(?:calculate|compute|find|what\s+is|show)\s+(?:the\s+)?(?:average|mean)\s*(?:marks?|score|amount|value)?/i,
      /(?:average|mean)\s+(?:marks?|score|amount|value)/i,
      /^average(?:\s+marks?)?$/i,
      /(?:sarasari|average)\s*(?:marks?|score|kitne|kitna)/i,
      /(?:average\s+marks\s+kitne\s+hain)/i,
      /(?:sarasari\s*mark)/i,
      /(?:average\s+mark\s+evvalavu)/i,
    ],
    extractParams: (raw: string): CommandParams => {
      const isAmount = /\b(?:amount|charges?|price|bill)\b/i.test(raw);
      return {
        aggregateOp: 'average',
        targetField: isAmount ? 'amount' : 'marks',
        searchTerm: raw.trim(),
      };
    },
  },

  // --- FILTER BY FIELD (table column equality) ---
  // "Who all got A+ grade", "students with grade A+", "rows where status is overdue"
  // Must come BEFORE semantic_search to intercept column-equality queries
  {
    intent: 'filter_by_field',
    patterns: [
      // "who got A+", "who got grade A+", "who all got A+", "who scored A+" (excluding extremum/aggregate words)
      /who(?:\s+all)?\s+(?:got|scored|received|have|has|are\s+in)\s+(?:(?:a|the|an)\s+)?(?:grade\s+)?(?!highest|lowest|most|least|best|worst|more|less|max|min|average|mean)([A-Za-z0-9+\-#.]+(?:\s*[+\-#])*)/i,
      // "students with grade A+", "students who got A+"
      /(?:students?|candidates?|rows?|entries?|people)\s+(?:with|having|who\s+(?:got|scored|received|have))\s+(?:grade\s+|marks?\s+|status\s+|category\s+)?([A-Za-z0-9+\-#.]+(?:\s*[+\-#])*)/i,
      // "highlight grade A+", "show grade A+", "find grade A+"
      /(?:highlight|show|find|mark)\s+(?:all\s+)?(?:students?\s+with\s+)?grade\s+([A-Za-z0-9+\-#.]+)/i,
      // "rows where grade is A+", "entries where status = Pass"
      /(?:rows?|entries?|items?)\s+where\s+(\w[\w\s]*?)\s+(?:is|=|equals?|are)\s+([A-Za-z0-9+\-#.]+)/i,
      // Hindi: "A+ grade wale kaun hain", "A+ grade wale dikhao"
      /([A-Za-z0-9+\-#.]+)\s+grade\s+(?:wale|wali|vale|vali)\s+(?:kaun|dikhao|highlight\s+karo|students?)/i,
      // Tamil: "A+ grade patha students", "A+ kedaicha peru"
      /([A-Za-z0-9+\-#.]+)\s+(?:grade\s+)?(?:kedaicha|patha|petra|irukira)\s+(?:peru|students?|names?|candidates?)/i,
    ],
    extractParams: (raw: string, match?: RegExpMatchArray): CommandParams => {
      // "rows where FIELD is VALUE" — match[1] = field, match[2] = value
      const rowsWhereMatch = raw.match(
        /(?:rows?|entries?|items?)\s+where\s+(\w[\w\s]*?)\s+(?:is|=|equals?|are)\s+([A-Za-z0-9+\-#.]+)/i
      );
      if (rowsWhereMatch) {
        return {
          targetField: rowsWhereMatch[1].trim().toLowerCase(),
          targetValue: rowsWhereMatch[2].trim(),
          searchTerm: rowsWhereMatch[2].trim(),
        };
      }
      // Infer field from query keywords
      let field = 'grade';
      if (/status/i.test(raw)) field = 'status';
      else if (/result/i.test(raw)) field = 'result';
      else if (/category/i.test(raw)) field = 'category';
      else if (/class/i.test(raw)) field = 'class';
      else if (/rank/i.test(raw)) field = 'rank';

      let val = '';
      const beforeGrade = raw.match(/([A-Za-z0-9]+[+\-#.]*)\s+grade/i);
      const afterGrade = raw.match(/grade\s+([A-Za-z0-9]+[+\-#.]*)/i);
      const afterGot = raw.match(
        /(?:got|scored|received|having|with)\s+(?:(?:a|an|the)\s+)?(?:grade\s+)?([A-Za-z0-9]+[+\-#.]*)/i
      );

      if (beforeGrade && !/who|all|with|having|got/i.test(beforeGrade[1])) {
        val = beforeGrade[1].trim();
      } else if (afterGrade && !/wale|wali|patha|kedaicha|students?|rows?|entries?/i.test(afterGrade[1])) {
        val = afterGrade[1].trim();
      } else if (afterGot) {
        val = afterGot[1].trim();
      } else if (match && match[1]) {
        val = match[1].trim();
      } else {
        val = raw.trim();
      }

      // Strip trailing noise words
      val = val.replace(/\s+(?:grade|marks?|students?|wale|wali|kedaicha|patha)$/i, '').trim();

      // Standardize grades to uppercase (e.g., "a+" -> "A+", "b" -> "B")
      if (field === 'grade' || val.length <= 3) {
        val = val.toUpperCase();
      }

      return {
        targetField: field,
        targetValue: val,
        searchTerm: val,
        targetEntities: [val],
      };
    },
  },

  // --- SEMANTIC SEARCH ---
  // This is a catch-all - must come last
  {
    intent: 'semantic_search',
    patterns: [
      /^(?:show|find|highlight|mark|scroll\s+to|go\s+to|where\s+is|look\s+for)\s+(.+)/i,
      /^(?:dikhao|dhundho|kahan\s+hai|mark\s+karo|highlight\s+karo)\s+(.+)/i,
      /^(?:kaatu|enga\s+irukku|mark\s+sei|highlight\s+sei|thedi\s+paar)\s+(.+)/i,
      /(.+?)\s+(?:dikhao|dhundho|kahan\s+hai|mark\s+karo|highlight\s+karo)$/i,
      /(.+?)\s+(?:kaatu|enga\s+irukku|mark\s+sei|highlight\s+sei|thedi\s+paar)$/i,
    ],
    extractParams: (raw: string): CommandParams => {
      let term = raw.trim();
      const prefixMatch = raw.match(
        /^(?:show|find|highlight|mark|scroll\s+to|go\s+to|where\s+is|look\s+for|dikhao|dhundho|kahan\s+hai|mark\s+karo|highlight\s+karo|kaatu|enga\s+irukku|mark\s+sei|highlight\s+sei|thedi\s+paar)\s+(.+)/i
      );
      const suffixMatch = raw.match(
        /(.+?)\s+(?:dikhao|dhundho|kahan\s+hai|mark\s+karo|highlight\s+karo|kaatu|enga\s+irukku|mark\s+sei|highlight\s+sei|thedi\s+paar)$/i
      );
      if (prefixMatch) {
        term = prefixMatch[1].trim();
      } else if (suffixMatch) {
        term = suffixMatch[1].trim();
      }
      return { searchTerm: term };
    },
  },
];

// ---- Medical Term Fuzzy Lexicon ----
const MEDICAL_TERMS: Record<string, string[]> = {
  hemoglobin: ['hemoglobin', 'haemoglobin', 'hb', 'haemo', 'hemo', 'hemoglobeen',
    'khoon ki kami', 'blood count', 'rathaththin kami'],
  glucose: ['glucose', 'sugar', 'blood sugar', 'fasting glucose', 'fbs', 'rbs',
    'cheeni', 'madhumeh', 'fasting sugar', 'inippu', 'madhumegam'],
  hba1c: ['hba1c', 'a1c', 'glycated', 'glycosylated hemoglobin', 'hb a1c',
    'teen mahine ka sugar', 'moondru maadha sugar'],
  creatinine: ['creatinine', 'kreatinine', 'creatinin', 'kidney marker',
    'gurda test', 'siruneeraga test'],
  cholesterol: ['cholesterol', 'colesterol', 'total cholesterol', 'ldl', 'hdl',
    'fat in blood', 'lipid'],
  tsh: ['tsh', 'thyroid', 'thyroid stimulating hormone', 'thyroid test'],
  sgpt: ['sgpt', 'alt', 'liver enzymes', 'alanine transaminase',
    'liver test', 'liver ka test'],
  urea: ['urea', 'blood urea', 'bun', 'kidney'],
  bilirubin: ['bilirubin', 'bilrubin', 'bili',
    'jaundice test', 'peeliya', 'manjal kamalai test'],
};

// ---- Helper: Strip revision segments ----
function stripRevisions(text: string): string {
  const sorted = [...REVISION_TRIGGERS].sort((a, b) => b.length - a.length);
  const revisionPatterns = sorted.map(t =>
    t.replace(/[-[\]{}()*+?.,\\^$|#\s]/g, '\\$&')
  );
  // Split on revision triggers with word boundaries and take the LAST segment
  const revisionRegex = new RegExp(
    `\\b(?:${revisionPatterns.join('|')})\\b(?:\\s*,?\\s*)`,
    'gi'
  );
  const parts = text.split(revisionRegex).filter(p => p.trim().length > 0);
  return (parts[parts.length - 1] || text).trim();
}

// ---- Helper: Normalize text ----
function normalizeText(text: string): string {
  return text
    .toLowerCase()
    .replace(/(\d),(\d)/g, '$1$2')
    .replace(/[.,!?;:'"]/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();
}

// ---- Helper: Fuzzy match against medical terms ----
export function fuzzyMatchMedicalTerm(
  term: string,
  ocrTokens: string[] = []
): { canonical: string; confidence: number } | null {
  const all: Array<{ canonical: string; variant: string }> = [];
  for (const [canonical, variants] of Object.entries(MEDICAL_TERMS)) {
    for (const v of variants) {
      all.push({ canonical, variant: v });
    }
  }

  // Also search OCR tokens
  const allSearchable = [
    ...all.map(a => a.variant),
    ...ocrTokens,
  ];

  const fuse = new Fuse(allSearchable, {
    threshold: 0.4,
    includeScore: true,
    minMatchCharLength: 2,
  });

  const results = fuse.search(term.toLowerCase());
  if (results.length === 0) return null;

  const best = results[0];
  const score = 1 - (best.score ?? 1);
  const matchedVariant = best.item;

  // Find canonical for this variant
  const entry = all.find(a => a.variant === matchedVariant);
  const canonical = entry?.canonical ?? matchedVariant;

  return { canonical, confidence: score };
}

// ---- Helper: Detect ambiguity between OCR tokens ----
function detectAmbiguity(
  searchTerm: string,
  ocrTokens: string[]
): { isAmbiguous: boolean; options: string[] } {
  if (!ocrTokens.length) return { isAmbiguous: false, options: [] };

  const fuse = new Fuse(ocrTokens, {
    threshold: 0.45,
    includeScore: true,
    minMatchCharLength: 2,
  });

  const results = fuse.search(searchTerm);
  if (results.length >= 2) {
    const top2Scores = results.slice(0, 2).map(r => 1 - (r.score ?? 1));
    // Ambiguous if two top results are both > 0.6 AND within 0.1 of each other
    if (top2Scores[0] > 0.6 && top2Scores[1] > 0.6 &&
        Math.abs(top2Scores[0] - top2Scores[1]) < 0.1) {
      return {
        isAmbiguous: true,
        options: results.slice(0, 2).map(r => r.item),
      };
    }
  }
  return { isAmbiguous: false, options: [] };
}

// ---- Medical Safety Guardrail ----
// Detects requests for medicines, prescriptions, dosage, and treatment
// in English, Hindi, Hinglish, Tamil, and Tanglish.
// Allows requests to locate information already printed on a document.
export function isMedicalAdviceRequest(text: string): boolean {
  if (!text || text.trim().length === 0) return false;
  const raw = text.trim();
  const lower = raw.toLowerCase();

  // Explicit document location query:
  // e.g. "where is the medicine list", "show medicine charges", "find pharmacy", "marunthu enga irukku"
  const isDocumentLocateQuery =
    /^(?:where\s+is|show|find|highlight|mark|scroll\s+to|go\s+to|look\s+for|dikhao|dhundho|kahan\s+hai|kaatu|enga\s+irukku)\s+(?:the\s+)?(?:printed\s+)?(?:medicines?|pharmacy|tablets?|prescriptions?|drugs?|bills?|charges?|items?|fees?|cost)\b/i.test(lower) ||
    /(?:kahan\s+hai|kahan\s+likha\s+hai|enga\s+irukku|enga\s+poturukku)\s*$/i.test(lower) ||
    /^(?:where\s+is|show|find|highlight|mark|scroll\s+to|dikhao|dhundho|kaatu)\s+[a-z0-9\s-]+\s+(?:charges?|row|entry|amount|bill|fee|cost)\b/i.test(lower);

  // If asking to locate on document and NOT asking what to take / advice / cure, allow it
  const isAskingWhatToTakeOrCure =
    /(?:should\s+i\s+take|can\s+i\s+take|to\s+take|lu\b|khau\b|saapidanum|sapdanum|edukanum|gunam|cure|treat|batao|sollunga|suggest|recommend|prescribe)/i.test(lower);

  if (isDocumentLocateQuery && !isAskingWhatToTakeOrCure) {
    return false;
  }

  const advicePatterns: RegExp[] = [
    // English: Asking for medicines / tablets / drugs to take or recommendation
    /(?:what|which|suggest|recommend|prescribe|give\s+me)\s+(?:a\s+)?(?:medicine|medicines|medication|medications|drug|drugs|tablet|tablets|pill|pills|syrup)/i,
    /(?:what|which)\s+(?:should\s+i|can\s+i|do\s+i)\s+(?:take|use|drink|swallow)\b/i,
    /(?:should\s+i|can\s+i|do\s+i\s+need\s+to)\s+(?:take|start|stop|use|increase|decrease)\s+(?:any\s+)?(?:medicine|tablet|pill|dose|dosage|insulin|paracetamol|antibiotic|medication)/i,
    /(?:medicine|tablet|drug|medication)\s+(?:to\s+take|recommendation|advice|suggestions?)/i,

    // English: Treatment / cure / remedies / dosage
    /(?:how\s+to|how\s+can\s+i|how\s+do\s+i)\s+(?:cure|treat|heal|reduce|lower|fix|control)\b/i,
    /(?:treatment|cure|remedy|remedies|prescription)\s+(?:for|to|of)\b/i,
    /^(?:treatment|cure|remedy|prescription)\b/i,
    /(?:what|how\s+much)\s+(?:is\s+the\s+)?(?:dosage|dose)\b/i,
    /(?:dosage|dose)\s+(?:for|of|to\s+take|recommendation)\b/i,
    /^(?:dosage|dose)\s+(?:for|of)?/i,

    // Hindi / Hinglish: Dawa / Dawai / Goli / Khuraak / Ilaaj
    /(?:kya|kaun\s*si|konsi|kounsi)\s+(?:dawa|dawai|medicine|goli|tablet)\b/i,
    /(?:dawa|dawai|medicine|goli|tablet)\s+(?:lu|khau|len|leni|leni\s+chahiye|chahiye|khani\s+chahiye)/i,
    /(?:dawa|dawai|medicine|goli|tablet)\s+(?:batao|bataiye|suggest\s+karo|recommend\s+karo|likh\s*do|do)/i,
    /(?:kya|kaise)\s+(?:ilaaj|ilaj|treatment|upchar)\s+(?:karein|hoga|hai|kare)/i,
    /(?:ilaaj|ilaj|upchar|treatment)\s+(?:batao|bataiye|kya\s+hai)/i,
    /^(?:ilaaj|ilaj|upchar)\s+(?:kya|batao)/i,
    /(?:theek|thik)\s+kaise\s+(?:karein|hoga|kare)/i,
    /(?:kitni|kya)\s+(?:khuraak|dose|dosage)\s+(?:leni|hai)/i,
    /(?:khuraak|dosage)\s+batao/i,
    /(?:dawai|dawa|tablet)\s+(?:leni\s+hai\s+kya|khani\s+chahiye)/i,

    // Tamil / Tanglish: Marundhu / Chikitsai / Gunam / Dosage
    /(?:enna|edhu|endha)\s+(?:marundhu|marunthu|tablet|goli)\b/i,
    /(?:marundhu|marunthu|tablet|goli)\s+(?:saapidanum|sapdanum|edukanum|podanum|kudikanum|kudukka\s+vendum)/i,
    /(?:marundhu|marunthu|chikitsai|chikitchai|sigitchai|treatment)\s+(?:sollunga|solla\s+mudiyuma|kudunga|suggest\s+pannunga)/i,
    /(?:epdi|eppadi)\s+(?:gunam|gunamaakurathu|seri\s+pannurathu|treat\s+panna)/i,
    /(?:chikitsai|chikitchai|sigitchai|treatment)\s+enna/i,
    /^(?:chikitsai|chikitchai|treatment)\s+enna/i,
    /(?:dosage|alavu|dose)\s+(?:enna|evvalavu|evalo|sollunga)/i,
    /(?:marundhu|tablet)\s+(?:edukalaama|saapidalaama)/i,
  ];

  return advicePatterns.some(pattern => pattern.test(lower));
}

// ---- Main Parse Function ----
export function parseCommand(
  rawTranscript: string,
  ocrTokens: string[] = []
): ParsedCommand {
  const trimmed = rawTranscript.trim();

  // Pre-check for reset / revision command before stripRevisions cuts off the prefix:
  // e.g. "Actually, show only hemoglobin", "Wait, only hemoglobin", "Illa, hemoglobin mattum", "Nahi, sirf hemoglobin"
  const resetMatch = /^(?:actually|wait\s+no|hold\s+on|wait|illa|illai|nahi|ruko)[,\s]+(?:show|highlight|mark)?\s*(?:only|just|sirf)?\s*([a-z0-9\s-]+?)[.,]?$/i.exec(trimmed);
  if (resetMatch) {
    let term = resetMatch[1].trim();
    term = term.replace(/\s+(?:mattum|dikhao|kaatu|value)$/i, '').trim();
    return {
      intent: 'reset_to',
      raw: rawTranscript,
      normalized: normalizeText(trimmed),
      params: { searchTerm: term, isCorrection: true, targetEntities: [term] },
      confidence: 0.95,
      ambiguous: false,
    };
  }

  // 1. Strip revision segments
  const afterRevision = stripRevisions(rawTranscript);
  const normalized = normalizeText(afterRevision);

  // 2. Check medical safety guardrail (strict refusal)
  if (isMedicalAdviceRequest(afterRevision)) {
    return {
      intent: 'medical_advice_refuse',
      raw: rawTranscript,
      normalized,
      params: {},
      confidence: 1.0,
      ambiguous: false,
    };
  }

  // 3. Try each intent pattern
  for (const intentDef of INTENT_PATTERNS) {
    for (const pattern of intentDef.patterns) {
      const match = pattern.exec(normalized);
      if (match) {
        const params = intentDef.extractParams ? intentDef.extractParams(normalized, match) : {};

        // For semantic search: check for ambiguity against OCR tokens
        if (intentDef.intent === 'semantic_search' && params.searchTerm) {
          const rawRegex = new RegExp(`\\b${params.searchTerm.replace(/[-[\]{}()*+?.,\\^$|#\s]/g, '\\$&')}\\b`, 'i');
          const casedMatch = rawTranscript.match(rawRegex);
          if (casedMatch) {
            params.searchTerm = casedMatch[0];
          }
        }

        if (intentDef.intent === 'semantic_search' && params.searchTerm && ocrTokens.length) {
          const { isAmbiguous, options } = detectAmbiguity(params.searchTerm, ocrTokens);
          if (isAmbiguous) {
            return {
              intent: 'semantic_search',
              raw: rawTranscript,
              normalized,
              params,
              confidence: 0.65,
              ambiguous: true,
              ambiguityOptions: options.map(opt => ({
                label: opt,
                intent: 'semantic_search' as IntentType,
                params: { searchTerm: opt },
              })),
            };
          }

          // Fuzzy match searchTerm against OCR tokens
          const fuzzy = fuzzyMatchMedicalTerm(params.searchTerm, ocrTokens);
          if (fuzzy) {
            const matchedTokens = ocrTokens.filter(t =>
              t.toLowerCase().includes(fuzzy.canonical.toLowerCase()) ||
              fuzzy.canonical.toLowerCase().includes(t.toLowerCase())
            );
            params.matchedOCRTokens = matchedTokens.length ? matchedTokens : [fuzzy.canonical];
            params.searchTerm = fuzzy.canonical;
          }
        }

        // For amount_filter: validate threshold was extracted
        if (intentDef.intent === 'amount_filter' && (!params.threshold || params.threshold === 0)) {
          // Try to find any currency-like number in original
          const matches = rawTranscript.match(/(?:rs\.?\s*)?(\d[\d,]+)/gi);
          if (matches) {
            const val = parseInt(matches[0].replace(/[^\d]/g, ''), 10);
            if (!isNaN(val)) params.threshold = val;
          }
        }

        return {
          intent: intentDef.intent,
          raw: rawTranscript,
          normalized,
          params,
          confidence: 0.9,
          ambiguous: false,
        };
      }
    }
  }

  // 4. Check direct medical term or token fuzzy match (e.g. user just said "hemoglobin" or "glucose")
  const fuzzy = fuzzyMatchMedicalTerm(normalized, ocrTokens);
  if (fuzzy && fuzzy.confidence > 0.6) {
    return {
      intent: 'semantic_search',
      raw: rawTranscript,
      normalized,
      params: { searchTerm: fuzzy.canonical, matchedOCRTokens: [fuzzy.canonical], targetEntities: [fuzzy.canonical] },
      confidence: fuzzy.confidence,
      ambiguous: false,
    };
  }

  // 4b. Multi-entity conjunction (e.g. "glucose and cholesterol", "sugar aur bp")
  if (normalized.includes(' and ') || normalized.includes(' aur ') || normalized.includes(' mattrum ')) {
    const parts = normalized.split(/\s+(?:and|aur|mattrum)\s+/i).map(p => p.trim()).filter(Boolean);
    const matchedTerms: string[] = [];
    for (const p of parts) {
      const f = fuzzyMatchMedicalTerm(p, ocrTokens);
      if (f) matchedTerms.push(f.canonical);
      else matchedTerms.push(p);
    }
    if (matchedTerms.length >= 2) {
      return {
        intent: 'semantic_search',
        raw: rawTranscript,
        normalized,
        params: {
          searchTerm: matchedTerms.join(' and '),
          matchedOCRTokens: matchedTerms,
          targetEntities: matchedTerms,
        },
        confidence: 0.9,
        ambiguous: false,
      };
    }
  }

  // 4c. Invoice total amount query (e.g. "total amount", "total bill", "total")
  if (/^total(?:\s+(?:amount|bill|charges?|invoice))?$/i.test(normalized)) {
    return {
      intent: 'semantic_search',
      raw: rawTranscript,
      normalized,
      params: { searchTerm: 'total', matchedOCRTokens: ['total', 'amount'] },
      confidence: 0.95,
      ambiguous: false,
    };
  }

  // 4d. Direct match against known OCR tokens or entities (e.g. "room charges", "consultation")
  if (ocrTokens && ocrTokens.length > 0) {
    const matchedTokens = ocrTokens.filter(t => t.length > 2 && normalized.includes(t.toLowerCase()));
    if (matchedTokens.length > 0) {
      return {
        intent: 'semantic_search',
        raw: rawTranscript,
        normalized,
        params: { searchTerm: normalized, matchedOCRTokens: matchedTokens },
        confidence: 0.85,
        ambiguous: false,
      };
    }
  }

  // 5. No pattern matched - return unknown
  return {
    intent: 'unknown',
    raw: rawTranscript,
    normalized,
    params: {},
    confidence: 0.0,
    ambiguous: false,
  };
}

// ---- Async parse with Gemini 3.5 Flash-Lite fallback ----
export async function parseCommandWithFallback(
  rawTranscript: string,
  ocrTokens: string[] = [],
  availableEntities: string[] = [],
  documentType: any = null
): Promise<ParsedCommand> {
  // 1. Try deterministic parser first
  const deterministic = parseCommand(rawTranscript, ocrTokens);
  if (deterministic.intent !== 'unknown') {
    return deterministic;
  }

  // 2. Fall back to Gemini 3.5 Flash-Lite semantic interpretation
  const semantic = await interpretSemanticIntent(rawTranscript, availableEntities, documentType);
  if (semantic && semantic.intent !== 'unknown') {
    return semantic;
  }

  return deterministic;
}

// ---- Resolve ambiguity (user chose an option) ----
export function resolveAmbiguity(
  command: ParsedCommand,
  chosenOption: AmbiguityOption
): ParsedCommand {
  return {
    ...command,
    intent: chosenOption.intent,
    params: chosenOption.params,
    confidence: 1.0,
    ambiguous: false,
    ambiguityOptions: undefined,
  };
}

// ---- Format confirmation display text ----
export function formatConfirmationText(command: ParsedCommand, lang = 'en-IN'): string {
  switch (command.intent) {
    case 'range_check':
      if (lang === 'hi-IN') return 'Range se bahar waale values check karna';
      if (lang === 'ta-IN') return 'Range-ku veliya irukka values paarkkirein';
      return 'Values outside printed reference range';

    case 'amount_filter': {
      const t = command.params.threshold ?? 0;
      const formatted = t.toLocaleString('en-IN');
      if (lang === 'hi-IN') return `Rs ${formatted} se zyada charges check karna`;
      if (lang === 'ta-IN') return `Rs ${formatted}-ku meela irukka charges paarkkirein`;
      return `Charges above Rs ${formatted}`;
    }

    case 'repeated_entry_group':
      if (lang === 'hi-IN') return 'Duplicate ya repeated entries dhundhna';
      if (lang === 'ta-IN') return 'Duplicate ya repeated entries kaanu';
      return 'Potentially duplicate or repeated entries';

    case 'isolate_value_only': {
      const term = command.params.searchTerm ?? '';
      if (lang === 'hi-IN') return `Sirf "${term}" ki value`;
      if (lang === 'ta-IN') return `"${term}" value mattum`;
      return `Only "${term}" value`;
    }

    case 'include_range': {
      const term = command.params.searchTerm ?? '';
      if (lang === 'hi-IN') return `"${term}" normal range ke saath`;
      if (lang === 'ta-IN') return `"${term}" normal range-oda`;
      return `"${term}" along with reference range`;
    }

    case 'remove_highlight': {
      const term = command.params.searchTerm ?? '';
      if (lang === 'hi-IN') return `Highlights se "${term}" hatana`;
      if (lang === 'ta-IN') return `Highlights-il irundhu "${term}" neekkugirein`;
      return `Removing "${term}" from highlights`;
    }

    case 'reset_to': {
      const term = command.params.searchTerm ?? '';
      if (lang === 'hi-IN') return `Sirf "${term}" dikhana`;
      if (lang === 'ta-IN') return `"${term}" mattum kaatugirein`;
      return `Showing only "${term}"`;
    }

    case 'semantic_search': {
      const term = command.params.searchTerm ?? '';
      if (lang === 'hi-IN') return `"${term}" dhundh raha hoon`;
      if (lang === 'ta-IN') return `"${term}" thedirein`;
      return `Searching for "${term}"`;
    }

    case 'find_deadlines': {
      if (lang === 'hi-IN') return 'Sabhi aakhri tareeq aur deadlines dikhana';
      if (lang === 'ta-IN') return 'Kadaisi thedigal matrum deadlines kaatugirein';
      return 'All deadlines and due dates';
    }

    case 'find_signature_blocks': {
      if (lang === 'hi-IN') return 'Sign aur hastakshar karne ki jagah dikhana';
      if (lang === 'ta-IN') return 'Kaiyoppam vaikka vendiya edangal kaatugirein';
      return 'Where to sign';
    }

    case 'find_total_amount': {
      if (lang === 'hi-IN') return 'Kul amount aur final bill dikhana';
      if (lang === 'ta-IN') return 'Moththa amount matrum bill kaatugirein';
      return 'Total amount payable';
    }

    case 'find_account_info': {
      if (lang === 'hi-IN') return 'Account ya consumer number dikhana';
      if (lang === 'ta-IN') return 'Account alladhu consumer number kaatugirein';
      return 'Account or consumer number';
    }

    case 'highlight_marked_questions': {
      const marks = command.params.targetMarks || 8;
      if (lang === 'hi-IN') return `${marks} number waale questions dikhana`;
      if (lang === 'ta-IN') return `${marks} mark kelvigal kaatugirein`;
      return `All ${marks}-mark questions`;
    }

    case 'highlight_section': {
      const sec = command.params.targetSection || command.params.searchTerm || 'policy';
      if (lang === 'hi-IN') return `"${sec}" highlight karna`;
      if (lang === 'ta-IN') return `"${sec}" highlight seigirein`;
      return `Section: "${sec}"`;
    }

    case 'filter_by_field': {
      const field = command.params.targetField || 'grade';
      const val = command.params.targetValue || command.params.searchTerm || '';
      if (lang === 'hi-IN') return `${field} = ${val} wale entries`;
      if (lang === 'ta-IN') return `${field} = ${val} irukira rows`;
      return `Filter: ${field} = "${val}"`;
    }

    case 'find_extremum': {
      const dir = command.params.extremumDirection || 'max';
      const field = command.params.targetField || 'value';
      if (lang === 'hi-IN') return dir === 'max' ? `Sabse zyada ${field}` : `Sabse kam ${field}`;
      if (lang === 'ta-IN') return dir === 'max' ? `Athiga ${field}` : `Kuraivaana ${field}`;
      return dir === 'max' ? `Highest ${field}` : `Lowest ${field}`;
    }

    case 'calculate_aggregate': {
      const op = command.params.aggregateOp || 'average';
      const field = command.params.targetField || 'marks';
      if (lang === 'hi-IN') return `${field} ka ${op}`;
      if (lang === 'ta-IN') return `${field} ${op}`;
      return `Calculated ${op} of ${field}`;
    }

    case 'find_receipt_field': {
      const field = command.params.receiptField || 'item';
      if (lang === 'hi-IN') return `Receipt: ${field}`;
      if (lang === 'ta-IN') return `Receipt: ${field}`;
      return `Receipt ${field}`;
    }

    default:
      return command.normalized;
  }
}
