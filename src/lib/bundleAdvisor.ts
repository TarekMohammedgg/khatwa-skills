import {
  DEFAULT_LIVE_PRICING,
  MAX_BUNDLE_SIZE,
  BUNDLE_SIZES,
  type BundleSize,
  getBundlePricingSummary,
  SITE_CONFIG,
  type BundlePricingSummary,
  type LivePricingConfig,
} from '../config/site';
import type { SkillItem } from '../config/skills';

export type AdvisorVideoType =
  | 'news'
  | 'explainer'
  | 'fast-reels'
  | 'product-ads'
  | 'stories'
  | 'podcast';

export type AdvisorGoal = 'views' | 'sales' | 'authority' | 'agency';

export type AdvisorCadence = 'starter' | 'consistent' | 'multi-client';

export interface AdvisorOption<T extends string> {
  id: T;
  label: string;
  hint: string;
}

export const ADVISOR_VIDEO_TYPES: AdvisorOption<AdvisorVideoType>[] = [
  {
    id: 'news',
    label: 'أخبار وتريندات',
    hint: 'تلخيص أخبار، تعليق على تريند، كورة أو اقتصاد أو تقنية',
  },
  {
    id: 'explainer',
    label: 'شرح وتعليم ونصائح',
    hint: 'معلومات مبسّطة، كورسات، نصائح خطوة بخطوة',
  },
  {
    id: 'fast-reels',
    label: 'ريلز سريعة بحركة وإيقاع',
    hint: 'مونتاج حركي سريع على إيقاع الصوت والمؤثرات',
  },
  {
    id: 'product-ads',
    label: 'إعلانات منتجات وبراندات',
    hint: 'عروض، متاجر إلكترونية، إبراز مميزات منتج أو خدمة',
  },
  {
    id: 'stories',
    label: 'قصص وحكايات ووثائقيات',
    hint: 'حكاية ورا الحدث بأسلوب جرايد وصور أرشيفية (Vox)',
  },
  {
    id: 'podcast',
    label: 'بودكاست وحوارات ومقاطع عميقة',
    hint: 'لقطات بودكاست، حوارات، خواطر وأفكار بطبقات سينمائية وإضاءة مركّزة',
  },
];

export const ADVISOR_GOALS: AdvisorOption<AdvisorGoal>[] = [
  {
    id: 'views',
    label: 'أزوّد المشاهدات والمتابعين بسرعة',
    hint: 'هوك قوي وإيقاع سريع يشدّ الانتباه من أول ثانية',
  },
  {
    id: 'sales',
    label: 'أبيع منتج أو خدمة لبراند أو متجر',
    hint: 'فيديوهات إعلانية وتوضيحية تقنع العميل يشتري',
  },
  {
    id: 'authority',
    label: 'أبني محتوى مميز الناس تحفظه وتشاركه',
    hint: 'سرد واضح وقصص بصرية تخلي حسابك مختلف',
  },
  {
    id: 'agency',
    label: 'شغال لعملاء أو أكتر من حساب متنوع',
    hint: 'تنوع ستايلات جاهز لأكتر من نوع محتوى',
  },
];

export const ADVISOR_CADENCES: AdvisorOption<AdvisorCadence>[] = [
  {
    id: 'starter',
    label: 'بجرّب الأول (1–2 فيديو في الأسبوع)',
    hint: 'عايز أبدأ ببساطة وأشوف النتيجة الأول',
  },
  {
    id: 'consistent',
    label: 'بنزّل بانتظام (3 فيديوهات أو أكتر في الأسبوع)',
    hint: 'محتاج أكتر من ستايل عشان الفيديوهات ما تبقاش متكررة',
  },
  {
    id: 'multi-client',
    label: 'شغال لعملاء أو براندات مختلفة',
    hint: 'كل عميل أو حملة محتاجة شكل مختلف يليق بيها',
  },
];

export interface AdvisorInput {
  videoTypes: AdvisorVideoType[];
  customDescription?: string;
  goal: AdvisorGoal;
  cadence: AdvisorCadence;
}

export interface RecommendedSkillEntry {
  skill: SkillItem;
  reason: string;
  isPrimaryMatch: boolean;
}

export interface AdvisorBundleTierOption {
  tierCount: BundleSize;
  title: string;
  badge?: string;
  skillIds: string[];
  skillNames: string[];
  pricing: BundlePricingSummary;
  isRecommended: boolean;
}

export interface BundleRecommendation {
  detectedFocusLabel: string;
  assistantSummary: string;
  recommendedTierCount: BundleSize;
  recommendedSkills: RecommendedSkillEntry[];
  primaryBundle: AdvisorBundleTierOption;
  alternatives: AdvisorBundleTierOption[];
  whatsappUrl: string;
  livePricing: LivePricingConfig;
}

const VIDEO_TYPE_TO_SKILL_ID: Record<AdvisorVideoType, string> = {
  news: 'akhbari-style',
  explainer: 'white-minimal-style',
  'fast-reels': 'motion-collage-style',
  'product-ads': 'paper-cut-reels',
  stories: 'vox-reel-studio',
  podcast: 'editorial-motion-studio',
};

const SKILL_KEYWORDS: Record<string, string[]> = {
  'akhbari-style': [
    'خبر',
    'اخبار',
    'تريند',
    'ترند',
    'عاجل',
    'كوره',
    'كورة',
    'رياضه',
    'اقتصاد',
    'بورصه',
    'سياسه',
    'تغطيه',
    'مراسل',
    'صحافه',
    'news',
    'trend',
    'breaking',
  ],
  'white-minimal-style': [
    'شرح',
    'تعليم',
    'كورس',
    'كورسات',
    'معلومات',
    'نصائح',
    'نصيحه',
    'توعيه',
    'دكتور',
    'طب',
    'تغذيه',
    'برمجه',
    'تسويق',
    'مقارنه',
    'خطوات',
    'ازاي',
    'تعلم',
    'محتوي تعليمي',
    'explainer',
    'tutorial',
    'minimal',
    'tips',
  ],
  'motion-collage-style': [
    'سريع',
    'سريعه',
    'حركه',
    'حركي',
    'ايقاع',
    'مونتاج',
    'كولاج',
    'مؤثرات',
    'تيك توك',
    'تيكتوك',
    'ريلز',
    'شورتس',
    'هوك',
    'ديناميكي',
    'انيميشن',
    'motion',
    'collage',
    'reels',
    'tiktok',
    'fast',
  ],
  'paper-cut-reels': [
    'اعلان',
    'اعلانات',
    'منتج',
    'منتجات',
    'براند',
    'متجر',
    'ستور',
    'بيع',
    'مبيعات',
    'عرض',
    'عروض',
    'خصم',
    'خدمه',
    'خدمات',
    'تجاره',
    'سوشيال',
    'شركه',
    'مطعم',
    'ملابس',
    'كافيه',
    'عقارات',
    'ad',
    'ads',
    'product',
    'brand',
    'store',
    'ecommerce',
    'promo',
  ],
  'vox-reel-studio': [
    'قصه',
    'قصص',
    'حكايه',
    'حكايات',
    'وثائقي',
    'وثائقيات',
    'تاريخ',
    'سرد',
    'جريده',
    'ارشيف',
    'تحقيق',
    'تقرير',
    'فوكس',
    'vox',
    'story',
    'documentary',
    'history',
  ],
  'editorial-motion-studio': [
    'بودكاست',
    'حوار',
    'حوارات',
    'لقاء',
    'لقاءات',
    'مقابله',
    'اقتباس',
    'اقتباسات',
    'صوتي',
    'كلام',
    'فنجان',
    'تأمل',
    'تامل',
    'تنميه',
    'فلسفه',
    'فكره',
    'مقطع صوتي',
    'سينمائي',
    'داكن',
    'podcast',
    'interview',
    'quote',
    'editorial',
    'cinematic',
  ],
};

const SKILL_REASONS: Record<string, { direct: string; complement: string }> = {
  'akhbari-style': {
    direct: 'بتلخّص الخبر أو التريند بسرعة بكولاج ورقي وهايلايت يشد المشاهد من أول ثانية.',
    complement: 'ممتازة لما تحب تعلق على تريند أو خبر سريع في مجالك بستايل خبري ملفت.',
  },
  'white-minimal-style': {
    direct: 'مثالية للشرح والتعليم وتبسيط الأفكار خطوة بخطوة بخلفية بيضاء نظيفة ورسوم واضحة.',
    complement: 'بتكمّل محتواك بفيديوهات شرح وتوعية هادية تخلي الجمهور يحفظ الريل ويرجعله.',
  },
  'motion-collage-style': {
    direct: 'بتحرك الصور والكلمات على إيقاع الصوت مع مؤثرات صوتية لريلز سريعة ترفع المشاهدات.',
    complement: 'بتديك ستايل حركي سريع ينفع لفيديوهات التفاعل والهوكس السريعة بين محتواك الأساسي.',
  },
  'paper-cut-reels': {
    direct: 'مصممة مخصوص لعرض المنتجات والعروض بتنيات ورق وعلامات فرشة تبرز الميزة وتقنع العميل.',
    complement: 'تنفعك فوراً لما تعمل فيديو إعلاني لمنتج أو خدمة أو عرض جديد.',
  },
  'vox-reel-studio': {
    direct: 'بتحكي القصة ورا الحدث بأسلوب وثائقي (جرايد متحركة وصور أرشيفية) ومراجعة للمشاهد قبل التصدير.',
    complement: 'بتضيف لحسابك فيديوهات قصصية ووثائقية عميقة ترفع قيمة المحتوى ومعدل الحفظ.',
  },
  'editorial-motion-studio': {
    direct: 'بتحوّل مقاطع البودكاست والحوارات والاقتباسات لريل سينمائي 60fps بطبقات متحركة وإضاءة مركّزة.',
    complement: 'مثالية لما تحب تبرز اقتباس قوي أو فكرة عميقة بأسلوب بصري سينمائي هادئ وفخم.',
  },
};

export function normalizeArabicText(text: string): string {
  return text
    .toLowerCase()
    .replace(/[\u064B-\u065F\u0670]/g, '')
    .replace(/[أإآ]/g, 'ا')
    .replace(/ة/g, 'ه')
    .replace(/ى/g, 'ي')
    .replace(/[^\p{L}\p{N}\s]/gu, ' ')
    .replace(/\s+/g, ' ')
    .trim();
}

export function detectVideoTypesFromText(description: string): AdvisorVideoType[] {
  const normalized = normalizeArabicText(description);
  if (!normalized) return [];

  const matched: AdvisorVideoType[] = [];
  for (const [typeKey, skillId] of Object.entries(VIDEO_TYPE_TO_SKILL_ID) as [
    AdvisorVideoType,
    string,
  ][]) {
    const keywords = SKILL_KEYWORDS[skillId] || [];
    if (keywords.some((kw) => normalized.includes(normalizeArabicText(kw)))) {
      matched.push(typeKey);
    }
  }
  return matched;
}

export function recommendSkillBundle(
  input: AdvisorInput,
  skills: SkillItem[],
  livePricing?: LivePricingConfig | null
): BundleRecommendation {
  const pricing: LivePricingConfig = livePricing?.bundles
    ? livePricing
    : DEFAULT_LIVE_PRICING;

  const availableSkills = skills.filter((s) => s.status === 'available');
  const textMatchedTypes = detectVideoTypesFromText(input.customDescription || '');
  const combinedTypes = Array.from(new Set([...input.videoTypes, ...textMatchedTypes]));

  const scores = new Map<string, number>();
  const directMatches = new Set<string>();

  for (const skill of availableSkills) {
    scores.set(skill.id, 0);
  }

  // 1) Direct video-type selections (highest weight)
  for (const vt of input.videoTypes) {
    const skillId = VIDEO_TYPE_TO_SKILL_ID[vt];
    if (scores.has(skillId)) {
      scores.set(skillId, (scores.get(skillId) || 0) + 10);
      directMatches.add(skillId);
    }
  }

  // 2) Free-text Arabic/English keyword matching
  const normalizedText = normalizeArabicText(input.customDescription || '');
  if (normalizedText) {
    for (const skill of availableSkills) {
      const kws = SKILL_KEYWORDS[skill.id] || [];
      let hits = 0;
      for (const kw of kws) {
        if (normalizedText.includes(normalizeArabicText(kw))) {
          hits += 1;
        }
      }
      if (hits > 0) {
        scores.set(skill.id, (scores.get(skill.id) || 0) + Math.min(12, hits * 5));
        directMatches.add(skill.id);
      }
    }
  }

  // 3) Goal boosts (tie-breaking & smart complements)
  const goalBoosts: Record<AdvisorGoal, Record<string, number>> = {
    views: {
      'motion-collage-style': 4,
      'akhbari-style': 3,
      'vox-reel-studio': 2,
      'editorial-motion-studio': 2,
    },
    sales: {
      'paper-cut-reels': 5,
      'white-minimal-style': 3,
      'motion-collage-style': 2,
    },
    authority: {
      'vox-reel-studio': 4,
      'white-minimal-style': 4,
      'editorial-motion-studio': 4,
      'akhbari-style': 2,
    },
    agency: {
      'paper-cut-reels': 3,
      'motion-collage-style': 3,
      'white-minimal-style': 3,
      'editorial-motion-studio': 3,
      'akhbari-style': 2,
      'vox-reel-studio': 2,
    },
  };

  for (const [skillId, boost] of Object.entries(goalBoosts[input.goal] || {})) {
    if (scores.has(skillId)) {
      scores.set(skillId, (scores.get(skillId) || 0) + boost);
    }
  }

  // Sort available skills by score desc, then catalog sortOrder asc
  const ranked = [...availableSkills].sort((a, b) => {
    const diff = (scores.get(b.id) || 0) - (scores.get(a.id) || 0);
    if (diff !== 0) return diff;
    return (a.sortOrder ?? 99) - (b.sortOrder ?? 99);
  });

  const needsVariety =
    combinedTypes.length >= 2 || input.cadence !== 'starter' || input.goal === 'agency';
  const recommendedTierCount: BundleSize =
    needsVariety && ranked.length >= MAX_BUNDLE_SIZE ? MAX_BUNDLE_SIZE : 1;

  const buildTierOption = (count: BundleSize): AdvisorBundleTierOption => {
    const slice = ranked.slice(0, count);
    const tierPricing = getBundlePricingSummary(count, pricing);
    const badge = tierPricing.savingsEgp > 0 ? 'الأوفر' : undefined;
    return {
      tierCount: count,
      title: count === 1 ? 'مهارة واحدة' : `باقة الـ ${count} مهارات`,
      badge,
      skillIds: slice.map((s) => s.id),
      skillNames: slice.map((s) => s.shortTitle || s.title),
      pricing: tierPricing,
      isRecommended: count === recommendedTierCount,
    };
  };

  const tierCounts = BUNDLE_SIZES.filter((n) => n <= ranked.length);
  const allOptions = tierCounts.map((n) => buildTierOption(n));

  const primaryBundle =
    allOptions.find((o) => o.tierCount === recommendedTierCount) || allOptions[0];
  const alternatives = allOptions.filter((o) => o.tierCount !== primaryBundle.tierCount);

  const recommended = ranked.slice(0, recommendedTierCount);
  const recommendedSkills: RecommendedSkillEntry[] = recommended.map((skill) => {
    const isDirect = directMatches.has(skill.id);
    const copyEntry = SKILL_REASONS[skill.id];
    const reason = copyEntry
      ? isDirect
        ? copyEntry.direct
        : copyEntry.complement
      : skill.oneLiner;
    return {
      skill,
      reason,
      isPrimaryMatch: isDirect,
    };
  });

  const typeLabels = combinedTypes
    .map((id) => ADVISOR_VIDEO_TYPES.find((o) => o.id === id)?.label)
    .filter((v): v is string => Boolean(v));

  const detectedFocusLabel =
    typeLabels.length > 0
      ? typeLabels.join(' + ')
      : input.customDescription?.trim()
        ? input.customDescription.trim()
        : 'محتوى ريلز متنوع';

  const primaryTotal = primaryBundle.pricing.totalEgp ?? pricing.singleSkillPriceEgp;
  const primarySavings = primaryBundle.pricing.savingsEgp;
  const assistantSummary = primaryBundle.tierCount === MAX_BUNDLE_SIZE
    ? `لمحتوى ${detectedFocusLabel} بنرشّحلك باقة الـ 4 مهارات بـ ${primaryTotal} ج.م. بتوفّر ${primarySavings} ج.م وسعر المهارة بيبقى ${primaryBundle.pricing.perSkillEgp} ج.م.`
    : `لمحتوى ${detectedFocusLabel} بنرشّحلك مهارة «${primaryBundle.skillNames[0]}» بـ ${primaryTotal} ج.م.`;

  const waMessage = `أهلاً خطوة، عملت استشارة اختيار الباقة على الموقع.\nنوع فيديوهاتي: ${detectedFocusLabel}\nالباقة المرشّحة: ${primaryBundle.title} (${primaryBundle.skillNames.join('، ')})\nالسعر المحدّث: ${primaryTotal} ج.م\nممكن نأكد الباقة أو أستفسر عن تفصيلة بسيطة قبل التحويل؟`;
  const whatsappUrl = `https://wa.me/${SITE_CONFIG.whatsappInternational}?text=${encodeURIComponent(waMessage)}`;

  return {
    detectedFocusLabel,
    assistantSummary,
    recommendedTierCount,
    recommendedSkills,
    primaryBundle,
    alternatives,
    whatsappUrl,
    livePricing: pricing,
  };
}
