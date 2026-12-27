export type PaymentChannel = 'vodafone' | 'instapay' | 'general';

export const SITE_CONFIG = {
  brandName: 'مهارات خطوة',
  agencyName: 'خطوة Agency',

  // Pricing (Egyptian Pounds only)
  // Bundles: 1 skill = 250, both skills = 400 (saves 100 vs 2x250)
  bundles: [
    { skills: 1, priceEgp: 250 },
    { skills: 2, priceEgp: 400 },
  ],
  priceEgp: 250,
  compareAtEgp: 500,

  // Local Egypt Payment (Vodafone Cash & InstaPay) & WhatsApp
  paymentPhoneDisplay: '01063519131',
  paymentPhoneCompact: '01063519131',
  whatsappInternational: '201063519131',

  // Prefilled WhatsApp links in natural Egyptian Arabic
  buildWhatsappOrderUrl(
    skillTitle?: string,
    channel: PaymentChannel = 'general'
  ): string {
    const channelLabel =
      channel === 'vodafone'
        ? 'فودافون كاش'
        : channel === 'instapay'
          ? 'إنستا باي'
          : 'فودافون كاش / إنستا باي';

    const msg = skillTitle
      ? `أهلاً خطوة، حوّلت تمن الباقة (${channelLabel}) على رقم 01063519131 عشان أستلم: ${skillTitle}. الأسعار: مهارة واحدة 250 / المهارتين مع بعض 400 جنيه. هبعت الإيصال دلوقتي.`
      : `أهلاً خطوة، حوّلت تمن الباقة (${channelLabel}) على رقم 01063519131 عشان أستلم ملف المهارة. الأسعار: مهارة واحدة 250 / المهارتين مع بعض 400 جنيه. هبعت الإيصال دلوقتي.`;

    return `https://wa.me/${this.whatsappInternational}?text=${encodeURIComponent(msg)}`;
  },

  buildWhatsappServiceUrl(serviceLabel: string): string {
    const msg = `أهلاً خطوة، كنت حابب أستفسر عن خدمة: ${serviceLabel}`;
    return `https://wa.me/${this.whatsappInternational}?text=${encodeURIComponent(msg)}`;
  },
} as const;
