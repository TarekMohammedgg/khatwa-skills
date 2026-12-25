export type Locale = 'ar' | 'en';

export const SITE_CONFIG = {
  brandNameAr: 'مهارات خطوة',
  brandNameEn: 'Khatwa Skills',
  agencyNameAr: 'خطوة Agency',
  agencyNameEn: 'Khatwa Agency',

  // Swap this URL with your live Gumroad product checkout URL whenever ready
  gumroadUrl: 'https://khatwaagency.gumroad.com/l/khatwa-skills',

  // Pricing
  priceUsd: 10,
  compareAtUsd: 19,
  priceEgp: 500,
  compareAtEgp: 950,

  // Local Egypt Payment (Vodafone Cash & InstaPay) & WhatsApp
  paymentPhoneDisplay: '01063519131',
  paymentPhoneCompact: '01063519131',
  whatsappInternational: '201063519131',

  // Helper to build prefilled WhatsApp links
  buildWhatsappOrderUrl(skillTitle?: string, locale: Locale = 'ar'): string {
    const arMsg = skillTitle
      ? `أهلاً خطوة، حوّلت 500 جنيه (فودافون كاش / إنستا باي) على رقم 01063519131 عشان أستلم: ${skillTitle}. هبعت الإيصال دلوقتي.`
      : `أهلاً خطوة، حوّلت 500 جنيه (فودافون كاش / إنستا باي) على رقم 01063519131 عشان أستلم ملف المهارة. هبعت الإيصال دلوقتي.`;
    const enMsg = skillTitle
      ? `Hi Khatwa, I transferred 500 EGP (Vodafone Cash / InstaPay) to 01063519131 for: ${skillTitle}. Sending the transfer receipt now.`
      : `Hi Khatwa, I transferred 500 EGP (Vodafone Cash / InstaPay) to 01063519131 for the Khatwa Skill file. Sending the receipt now.`;
    return `https://wa.me/${this.whatsappInternational}?text=${encodeURIComponent(
      locale === 'ar' ? arMsg : enMsg
    )}`;
  },

  buildWhatsappServiceUrl(serviceLabel: string, locale: Locale = 'ar'): string {
    const msg =
      locale === 'ar'
        ? `أهلاً خطوة، كنت حابب أستفسر عن خدمة: ${serviceLabel}`
        : `Hi Khatwa, I would like to inquire about: ${serviceLabel}`;
    return `https://wa.me/${this.whatsappInternational}?text=${encodeURIComponent(msg)}`;
  },
} as const;
