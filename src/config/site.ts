export type PaymentChannel = 'vodafone' | 'instapay' | 'general';

export const SINGLE_SKILL_PRICE_EGP = 250;
export const MAX_BUNDLE_SIZE = 4;
export const BUNDLE_SIZES = [1, MAX_BUNDLE_SIZE] as const;
export type BundleSize = (typeof BUNDLE_SIZES)[number];

export const BUNDLE_PRICE_MAP: Record<number, number> = {
  1: SINGLE_SKILL_PRICE_EGP,
  [MAX_BUNDLE_SIZE]: 500,
};

export interface LivePricingConfig {
  currency: 'EGP';
  singleSkillPriceEgp: number;
  bundles: Record<number, number>;
}

export const DEFAULT_LIVE_PRICING: LivePricingConfig = {
  currency: 'EGP',
  singleSkillPriceEgp: SINGLE_SKILL_PRICE_EGP,
  bundles: { ...BUNDLE_PRICE_MAP },
};

export interface BundlePricingSummary {
  count: number;
  totalEgp: number | null;
  perSkillEgp: number | null;
  singlesTotalEgp: number;
  savingsEgp: number;
  nextCount: number | null;
  nextTotalEgp: number | null;
  costToAddNextEgp: number | null;
  nextSavingsEgp: number | null;
}

export function getBundlePriceEgp(
  skillCount: number,
  pricing?: LivePricingConfig | null
): number | null {
  if (!Number.isInteger(skillCount) || skillCount < 1) return null;
  const single =
    pricing?.singleSkillPriceEgp ?? pricing?.bundles?.[1] ?? SINGLE_SKILL_PRICE_EGP;
  const bundle4 =
    pricing?.bundles?.[MAX_BUNDLE_SIZE] ?? BUNDLE_PRICE_MAP[MAX_BUNDLE_SIZE];
  const explicit = pricing?.bundles?.[skillCount];
  if (typeof explicit === 'number' && explicit > 0) {
    return explicit;
  }
  const fullBundles = Math.floor(skillCount / MAX_BUNDLE_SIZE);
  const remainder = skillCount % MAX_BUNDLE_SIZE;
  return fullBundles * bundle4 + remainder * single;
}

export function getBundleCompareAtEgp(
  skillCount: number,
  pricing?: LivePricingConfig | null
): number | null {
  const single = pricing?.singleSkillPriceEgp ?? SINGLE_SKILL_PRICE_EGP;
  const total = getBundlePriceEgp(skillCount, pricing);
  if (total === null) return null;
  const singlesTotal = skillCount * single;
  return singlesTotal > total ? singlesTotal : null;
}

export function getBundlePricingSummary(
  skillCount: number,
  pricing?: LivePricingConfig | null
): BundlePricingSummary {
  const single = pricing?.singleSkillPriceEgp ?? SINGLE_SKILL_PRICE_EGP;
  const count = Number.isInteger(skillCount) && skillCount > 0 ? skillCount : 0;
  const totalEgp = getBundlePriceEgp(count, pricing);
  const perSkillEgp = totalEgp !== null && count > 0 ? Math.round(totalEgp / count) : null;
  const singlesTotalEgp = count * single;
  const savingsEgp = totalEgp !== null ? Math.max(0, singlesTotalEgp - totalEgp) : 0;

  const nextCount =
    count === 0
      ? 1
      : count % MAX_BUNDLE_SIZE === 0
        ? null
        : Math.ceil(count / MAX_BUNDLE_SIZE) * MAX_BUNDLE_SIZE;
  const nextTotalEgp = nextCount !== null ? getBundlePriceEgp(nextCount, pricing) : null;
  const costToAddNextEgp =
    nextTotalEgp !== null && (totalEgp !== null || count === 0) ? nextTotalEgp - (totalEgp ?? 0) : null;
  const nextSavingsEgp =
    nextCount !== null && nextTotalEgp !== null
      ? Math.max(0, nextCount * single - nextTotalEgp)
      : null;

  return {
    count,
    totalEgp,
    perSkillEgp,
    singlesTotalEgp,
    savingsEgp,
    nextCount,
    nextTotalEgp,
    costToAddNextEgp,
    nextSavingsEgp,
  };
}

export const SITE_CONFIG = {
  brandName: 'مهارات خطوة',
  agencyName: 'خطوة Agency',

  // Local Egypt Payment (Vodafone Cash & InstaPay) & WhatsApp
  paymentPhoneDisplay: '01063519131',
  paymentPhoneCompact: '01063519131',
  whatsappInternational: '201063519131',

  // Prefilled WhatsApp links in natural Egyptian Arabic
  buildWhatsappOrderUrl(
    skillSelection?: string | string[],
    channel: PaymentChannel = 'general',
    amountEgp?: number | null
  ): string {
    const channelLabel =
      channel === 'vodafone'
        ? 'فودافون كاش'
        : channel === 'instapay'
          ? 'إنستا باي'
          : 'فودافون كاش / إنستا باي';

    const selectedList = Array.isArray(skillSelection)
      ? skillSelection.map((s) => s.trim()).filter(Boolean)
      : skillSelection?.trim()
        ? [skillSelection.trim()]
        : [];

    const resolvedAmount =
      typeof amountEgp === 'number' && amountEgp > 0
        ? amountEgp
        : getBundlePriceEgp(selectedList.length);

    let msg: string;
    if (selectedList.length > 0 && resolvedAmount) {
      msg = `أهلاً خطوة، حوّلت ${resolvedAmount} ج.م (${channelLabel}) على رقم ${this.paymentPhoneDisplay} عشان أستلم المهارات: ${selectedList.join('، ')}. هبعت الإيصال دلوقتي.`;
    } else {
      msg = `أهلاً خطوة، حابب أستفسر عن شراء مهارات عبر ${channelLabel}.`;
    }

    return `https://wa.me/${this.whatsappInternational}?text=${encodeURIComponent(msg)}`;
  },

  buildWhatsappServiceUrl(serviceLabel: string): string {
    const msg = `أهلاً خطوة، كنت حابب أستفسر عن خدمة: ${serviceLabel}`;
    return `https://wa.me/${this.whatsappInternational}?text=${encodeURIComponent(msg)}`;
  },
} as const;
