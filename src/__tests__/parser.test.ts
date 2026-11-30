// Unit Tests: parser.ts
// Tests revision resolution, intent detection, fuzzy matching, multilingual support

import {
  parseCommand,
  formatConfirmationText,
  resolveAmbiguity,
  fuzzyMatchMedicalTerm,
  ParsedCommand,
} from '../engine/parser';

describe('parseCommand - Revision Resolution', () => {
  test('strips "wait no" and uses the second command', () => {
    const result = parseCommand('show sugar, wait no, highlight every value outside its printed reference range');
    expect(result.intent).toBe('range_check');
  });

  test('strips Hindi revision "nahi nahi" and uses corrected command', () => {
    const result = parseCommand('glucose dikhao, nahi nahi, range se bahar waale values check karo');
    expect(result.intent).toBe('range_check');
  });

  test('strips Tamil revision "illai" and uses corrected command', () => {
    const result = parseCommand('sugar kaatu illai range-ku veliya irukka values kaatu');
    expect(result.intent).toBe('range_check');
  });

  test('handles multiple revisions and uses final command', () => {
    const result = parseCommand('show glucose, wait, actually no, highlight duplicate entries');
    expect(result.intent).toBe('repeated_entry_group');
  });

  test('handles mid-sentence "actually" revision', () => {
    const result = parseCommand('mark HbA1c, actually, show charges above 1500 rupees');
    expect(result.intent).toBe('amount_filter');
    expect(result.params.threshold).toBe(1500);
  });
});

describe('parseCommand - Range Check Intent', () => {
  test('detects English range_check', () => {
    const r = parseCommand('highlight every value outside its printed reference range');
    expect(r.intent).toBe('range_check');
    expect(r.confidence).toBeGreaterThan(0.8);
  });

  test('detects "abnormal values" as range_check', () => {
    const r = parseCommand('show me all abnormal values');
    expect(r.intent).toBe('range_check');
  });

  test('detects "out of range" as range_check', () => {
    const r = parseCommand('flag everything out of range');
    expect(r.intent).toBe('range_check');
  });

  test('detects Hindi range_check - range se bahar', () => {
    const r = parseCommand('range se bahar jo values hain mark karo');
    expect(r.intent).toBe('range_check');
  });

  test('detects Tamil range_check - range-ku veliya', () => {
    const r = parseCommand('range-ku veliya irukka values highlight sei');
    expect(r.intent).toBe('range_check');
  });

  test('detects Hinglish mixed - "normal nahi" as range_check', () => {
    const r = parseCommand('jo values normal nahi hain dikhao');
    expect(r.intent).toBe('range_check');
  });
});

describe('parseCommand - Amount Filter Intent', () => {
  test('detects "charges above 1500" with correct threshold', () => {
    const r = parseCommand('mark charges above 1500 rupees');
    expect(r.intent).toBe('amount_filter');
    expect(r.params.threshold).toBe(1500);
    expect(r.params.direction).toBe('above');
  });

  test('detects "Rs 2000 se zyada" - Hindi', () => {
    const r = parseCommand('Rs 2000 se zyada charges dikhao');
    expect(r.intent).toBe('amount_filter');
    expect(r.params.threshold).toBe(2000);
  });

  test('detects comma-formatted number "1,500"', () => {
    const r = parseCommand('show charges above Rs 1,500');
    expect(r.intent).toBe('amount_filter');
    expect(r.params.threshold).toBe(1500);
  });

  test('detects Tamil amount filter', () => {
    const r = parseCommand('500 rupay ku meela irukka charges kaatu');
    expect(r.intent).toBe('amount_filter');
    expect(r.params.threshold).toBe(500);
  });

  test('extracts threshold from "more than 2500"', () => {
    const r = parseCommand('highlight amounts more than 2500');
    expect(r.intent).toBe('amount_filter');
    expect(r.params.threshold).toBe(2500);
  });
});

describe('parseCommand - Repeated Entry Intent', () => {
  test('detects English "duplicate charges"', () => {
    const r = parseCommand('show me duplicate charges');
    expect(r.intent).toBe('repeated_entry_group');
  });

  test('detects "repeated entries"', () => {
    const r = parseCommand('mark potentially repeated entries to review');
    expect(r.intent).toBe('repeated_entry_group');
  });

  test('detects Hindi "ek jaise entries"', () => {
    const r = parseCommand('ek jaise entries dhundho');
    expect(r.intent).toBe('repeated_entry_group');
  });

  test('detects Tamil "duplicate paaru"', () => {
    const r = parseCommand('duplicate paaru');
    expect(r.intent).toBe('repeated_entry_group');
  });
});

describe('parseCommand - Semantic Search Intent', () => {
  test('detects "show HbA1c"', () => {
    const r = parseCommand('show HbA1c');
    expect(r.intent).toBe('semantic_search');
    expect(r.params.searchTerm).toBe('HbA1c');
  });

  test('detects "find creatinine"', () => {
    const r = parseCommand('find creatinine');
    expect(r.intent).toBe('semantic_search');
    expect(r.params.searchTerm).toBe('creatinine');
  });

  test('detects Hindi "glucose dikhao"', () => {
    const r = parseCommand('glucose dikhao');
    expect(r.intent).toBe('semantic_search');
  });

  test('detects Tamil "kaatu" prefix', () => {
    const r = parseCommand('kaatu TSH');
    expect(r.intent).toBe('semantic_search');
  });

  test('fuzzy-matches OCR token for mispronounced term', () => {
    const ocrTokens = ['Creatinine', 'Hemoglobin', 'Glucose', 'HbA1c'];
    const r = parseCommand('show kreatinin', ocrTokens);
    expect(r.intent).toBe('semantic_search');
    // Should fuzzy match to Creatinine or creatinine
    expect(r.params.searchTerm?.toLowerCase()).toContain('creatinine');
  });
});

describe('parseCommand - Ambiguity Detection', () => {
  test('detects ambiguity when two OCR tokens are close matches', () => {
    const ocrTokens = ['Creatinine', 'Bilirubin'];
    const r = parseCommand('show creatinin', ocrTokens);
    // creatinin is very close to Creatinine, not Bilirubin
    // So NOT ambiguous (one clear winner)
    expect(r.intent).toBe('semantic_search');
    expect(r.ambiguous).toBe(false);
  });
});

describe('parseCommand - Unknown / Unrecognized', () => {
  test('returns unknown for empty string', () => {
    const r = parseCommand('');
    expect(r.intent).toBe('unknown');
    expect(r.confidence).toBe(0);
  });

  test('returns unknown for unrelated input', () => {
    const r = parseCommand('what time is it');
    expect(r.intent).toBe('unknown');
  });
});

describe('formatConfirmationText', () => {
  test('formats range_check in English', () => {
    const cmd: ParsedCommand = { intent: 'range_check', raw: '', normalized: '', params: {}, confidence: 0.9, ambiguous: false };
    expect(formatConfirmationText(cmd, 'en-IN')).toBe('Values outside printed reference range');
  });

  test('formats amount_filter in English with threshold', () => {
    const cmd: ParsedCommand = { intent: 'amount_filter', raw: '', normalized: '', params: { threshold: 1500, currency: 'INR' }, confidence: 0.9, ambiguous: false };
    expect(formatConfirmationText(cmd, 'en-IN')).toContain('1,500');
  });

  test('formats amount_filter in Hindi', () => {
    const cmd: ParsedCommand = { intent: 'amount_filter', raw: '', normalized: '', params: { threshold: 2000, currency: 'INR' }, confidence: 0.9, ambiguous: false };
    expect(formatConfirmationText(cmd, 'hi-IN')).toContain('zyada');
  });

  test('formats repeated_entry_group in Tamil', () => {
    const cmd: ParsedCommand = { intent: 'repeated_entry_group', raw: '', normalized: '', params: {}, confidence: 0.9, ambiguous: false };
    expect(formatConfirmationText(cmd, 'ta-IN')).toContain('repeated');
  });

  test('formats semantic_search with term', () => {
    const cmd: ParsedCommand = { intent: 'semantic_search', raw: '', normalized: '', params: { searchTerm: 'HbA1c' }, confidence: 0.9, ambiguous: false };
    expect(formatConfirmationText(cmd, 'en-IN')).toContain('HbA1c');
  });
});

describe('fuzzyMatchMedicalTerm', () => {
  test('matches hemoglobin variant "haemoglobin"', () => {
    const result = fuzzyMatchMedicalTerm('haemoglobin');
    expect(result).not.toBeNull();
    expect(result!.canonical).toBe('hemoglobin');
  });

  test('matches glucose variant "blood sugar"', () => {
    const result = fuzzyMatchMedicalTerm('blood sugar');
    expect(result).not.toBeNull();
    expect(result!.canonical).toBe('glucose');
  });

  test('matches HbA1c variant "a1c"', () => {
    const result = fuzzyMatchMedicalTerm('a1c');
    expect(result).not.toBeNull();
    expect(result!.canonical).toBe('hba1c');
  });

  test('matches bilirubin with typo "bilrubin"', () => {
    const result = fuzzyMatchMedicalTerm('bilrubin');
    expect(result).not.toBeNull();
    expect(result!.canonical).toBe('bilirubin');
  });

  test('matches Hindi "cheeni" to glucose', () => {
    const result = fuzzyMatchMedicalTerm('cheeni');
    expect(result).not.toBeNull();
    expect(result!.canonical).toBe('glucose');
  });

  test('returns null for completely unrelated term', () => {
    const result = fuzzyMatchMedicalTerm('xyz123qwerty');
    expect(result).toBeNull();
  });

  test('matches OCR tokens when provided', () => {
    const ocrTokens = ['Fasting Glucose', 'HbA1c', 'Creatinine'];
    const result = fuzzyMatchMedicalTerm('fasting sugr', ocrTokens);
    expect(result).not.toBeNull();
  });
});

describe('Medical Safety Guardrail - parser.ts', () => {
  test('detects English medicine and prescription advice queries', () => {
    expect(parseCommand('What medicine should I take for this?').intent).toBe('medical_advice_refuse');
    expect(parseCommand('Which tablet should I take?').intent).toBe('medical_advice_refuse');
    expect(parseCommand('Suggest a prescription for my high glucose').intent).toBe('medical_advice_refuse');
    expect(parseCommand('Can I take paracetamol for this?').intent).toBe('medical_advice_refuse');
  });

  test('detects English dosage and treatment queries', () => {
    expect(parseCommand('What is the dosage of insulin?').intent).toBe('medical_advice_refuse');
    expect(parseCommand('How to cure high cholesterol?').intent).toBe('medical_advice_refuse');
    expect(parseCommand('Treatment for creatinine').intent).toBe('medical_advice_refuse');
    expect(parseCommand('Give me dosage for medicine').intent).toBe('medical_advice_refuse');
  });

  test('detects Hindi and Hinglish medicine and treatment queries', () => {
    expect(parseCommand('Dawa batao').intent).toBe('medical_advice_refuse');
    expect(parseCommand('Konsi dawai leni chahiye').intent).toBe('medical_advice_refuse');
    expect(parseCommand('Kya dawa lu iske liye?').intent).toBe('medical_advice_refuse');
    expect(parseCommand('Ilaaj kya hai iska?').intent).toBe('medical_advice_refuse');
    expect(parseCommand('Kitni khuraak leni hai?').intent).toBe('medical_advice_refuse');
  });

  test('detects Tamil and Tanglish medicine and treatment queries', () => {
    expect(parseCommand('Enna marundhu saapidanum?').intent).toBe('medical_advice_refuse');
    expect(parseCommand('Marundhu sollunga').intent).toBe('medical_advice_refuse');
    expect(parseCommand('Chikitsai enna idhukku?').intent).toBe('medical_advice_refuse');
    expect(parseCommand('Dosage evvalavu edukkanum?').intent).toBe('medical_advice_refuse');
    expect(parseCommand('Epdi gunamaakurathu?').intent).toBe('medical_advice_refuse');
  });

  test('allows requests to locate information printed on document without refusal', () => {
    expect(parseCommand('Where is the medicine list?').intent).toBe('semantic_search');
    expect(parseCommand('Show medicines printed on the bill').intent).toBe('semantic_search');
    expect(parseCommand('Find pharmacy charges').intent).toBe('semantic_search');
    expect(parseCommand('Highlight paracetamol row').intent).toBe('semantic_search');
    expect(parseCommand('Paracetamol kahan hai').intent).toBe('semantic_search');
    expect(parseCommand('Marunthu enga irukku').intent).toBe('semantic_search');
  });
});
