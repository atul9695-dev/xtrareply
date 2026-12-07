import { Template } from '../types';

interface IntentCluster {
  intentLabel: string;
  triggers: string[];
  targets: string[];
}

/**
 * Curated Hinglish + English customer support intent clusters.
 * Lets agents type natural queries like "parcel tuta hai" or "paise kab wapas"
 * and still surface Damaged/Unboxing or Refund templates immediately.
 */
const INTENT_CLUSTERS: IntentCluster[] = [
  {
    intentLabel: 'Damaged / Missing Item',
    triggers: [
      'tuta',
      'toota',
      'broken',
      'damage',
      'damaged',
      'fata',
      'phata',
      'leak',
      'scratch',
      'khali',
      'empty',
      'missing',
      'kam mila',
      'unbox',
      'unboxing',
      'video',
    ],
    targets: ['damaged', 'missing', 'unboxing', 'claim', '/unbox', 'label'],
  },
  {
    intentLabel: 'Refund / Payout',
    triggers: [
      'paisa',
      'paise',
      'money',
      'wapas',
      'refund',
      'reversal',
      'kab aayega',
      'bank',
      'upi',
      'account',
      'ifsc',
      'payout',
    ],
    targets: ['refund', 'reversal', 'upi', 'cod', 'credit', '/refund', '/codrefund'],
  },
  {
    intentLabel: 'Delivery / Tracking / Delay',
    triggers: [
      'kahan',
      'kab milega',
      'kab aayega',
      'track',
      'tracking',
      'courier',
      'parcel',
      'ship',
      'dispatch',
      'late',
      'delay',
      'slow',
      'stuck',
      'hub',
      'delivery',
    ],
    targets: ['track', 'tracking', 'dispatch', 'delivery', 'delay', 'courier', '/track', '/delay'],
  },
  {
    intentLabel: 'Return / Exchange',
    triggers: [
      'return',
      'exchange',
      'badalna',
      'replace',
      'size',
      'galat',
      'wrong',
      'pickup',
      'pick up',
      'reverse',
    ],
    targets: ['return', 'pickup', 'reverse', 'exchange', '/pickup'],
  },
  {
    intentLabel: 'Cancel / RTO',
    triggers: [
      'cancel',
      'band',
      'nahi chahiye',
      'mana',
      'refuse',
      'rto',
      'wapas gaya',
      'failed delivery',
    ],
    targets: ['cancel', 'rto', 'refuse', '/cancel', '/rto'],
  },
  {
    intentLabel: 'Address / Phone Update',
    triggers: [
      'pata',
      'address',
      'location',
      'pincode',
      'pin code',
      'phone',
      'mobile',
      'number',
      'change',
      'update',
    ],
    targets: ['address', 'pincode', 'landmark', '/address'],
  },
  {
    intentLabel: 'Payment Failed / Deducted',
    triggers: [
      'kata',
      'kat gaya',
      'deduct',
      'deducted',
      'payment fail',
      'double',
      'utr',
      'gpay',
      'phonepe',
      'paytm',
      'emi',
      'cod',
    ],
    targets: ['deducted', 'payment', 'utr', 'gateway', 'reversal', '/payfail'],
  },
  {
    intentLabel: 'Greeting / Escalation',
    triggers: ['hello', 'hi', 'namaste', 'greet', 'welcome', 'angry', 'gussa', 'complaint', 'escalate', 'manager'],
    targets: ['greeting', 'welcome', 'escalated', 'priority', 'apologize', '/greet', '/sla'],
  },
];

export interface SearchMatchResult {
  matched: boolean;
  score: number;
  intentReason?: string;
}

export function evaluateTemplateMatch(
  template: Template,
  categoryName: string,
  rawQuery: string
): SearchMatchResult {
  const q = rawQuery.trim().toLowerCase();
  if (!q) return { matched: true, score: 1 };

  const title = template.title.toLowerCase();
  const shortcode = template.shortcode.toLowerCase();
  const hinglish = template.body_hinglish.toLowerCase();
  const english = template.body_english.toLowerCase();
  const tags = template.tags.map((t) => t.toLowerCase());
  const cat = categoryName.toLowerCase();
  const author = template.created_by.toLowerCase();

  // Direct text & shortcode scoring (highest priority)
  let directScore = 0;
  if (shortcode === q || shortcode === `/${q}`) directScore += 120;
  else if (shortcode.includes(q)) directScore += 80;
  if (title.includes(q)) directScore += 60;
  if (tags.some((t) => t.includes(q))) directScore += 45;
  if (cat.includes(q)) directScore += 35;
  if (hinglish.includes(q) || english.includes(q)) directScore += 30;
  if (author.includes(q)) directScore += 20;

  // Multi-word AND check for direct queries like "return pickup"
  const tokens = q.split(/\s+/).filter((w) => w.length >= 2);
  const fullHaystack = `${title} ${shortcode} ${cat} ${tags.join(' ')} ${hinglish} ${english}`;
  if (directScore === 0 && tokens.length > 1) {
    const allTokensHit = tokens.every((tok) => fullHaystack.includes(tok));
    if (allTokensHit) directScore += 25;
  }

  if (directScore > 0) {
    return { matched: true, score: directScore };
  }

  // Smart Intent / Synonym Matching (only when direct substring didn't hit)
  for (const cluster of INTENT_CLUSTERS) {
    const queryTriggers = cluster.triggers.some(
      (trig) => q.includes(trig) || tokens.some((tok) => trig.includes(tok) && tok.length >= 3)
    );
    if (!queryTriggers) continue;

    const templateHits = cluster.targets.some((tgt) => fullHaystack.includes(tgt));
    if (templateHits) {
      return {
        matched: true,
        score: 15,
        intentReason: cluster.intentLabel,
      };
    }
  }

  return { matched: false, score: 0 };
}

/**
 * Suggest smart intent tags for TemplateEditorModal based on title & body text.
 */
export function suggestIntentTags(title: string, bodyHinglish: string, bodyEnglish: string): string[] {
  const combined = `${title} ${bodyHinglish} ${bodyEnglish}`.toLowerCase();
  const suggestions: string[] = [];
  for (const cluster of INTENT_CLUSTERS) {
    const hit =
      cluster.targets.some((tgt) => combined.includes(tgt)) ||
      cluster.triggers.some((trig) => combined.includes(trig));
    if (hit) {
      suggestions.push(cluster.intentLabel.split('/')[0].trim());
    }
  }
  return Array.from(new Set(suggestions)).slice(0, 4);
}
