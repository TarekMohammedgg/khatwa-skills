export type SkillStatus = 'available' | 'coming-soon';

export type SkillDemoVariant = 'motion-reel' | 'brand-system' | 'landing-craft' | 'ad-storyboard';

export interface SkillItem {
  id: string;
  demoVariant: SkillDemoVariant;
  status: SkillStatus;
  fileName: string;
  gumroadUrl?: string; // Optional override per skill; falls back to SITE_CONFIG.gumroadUrl
  priceUsd?: number;
  priceEgp?: number;
  ar: {
    title: string;
    shortTitle: string;
    summary: string;
    deliverable: string;
    highlights: string[];
    demoTagline: string;
    demoSteps: [string, string, string];
  };
  en: {
    title: string;
    shortTitle: string;
    summary: string;
    deliverable: string;
    highlights: string[];
    demoTagline: string;
    demoSteps: [string, string, string];
  };
}

/**
 * Easy-to-edit skills catalog.
 * As you finish preparing and uploading each skill, update its title, fileName,
 * status ('available' | 'coming-soon'), and optional per-skill gumroadUrl here.
 */
export const SKILLS_CATALOG: SkillItem[] = [
  {
    id: 'motion-studio',
    demoVariant: 'motion-reel',
    status: 'available',
    fileName: 'khatwa-motion-reel.skill',
    ar: {
      title: 'مهارة الموشن والريلز الإعلانية',
      shortTitle: 'الموشن والريلز',
      summary:
        'تحوّل فكرتك المكتوبة إلى سكريبت بصري، مشاهد موشن متناسقة، وإيقاع حركة احترافي جاهز للنشر خلال دقائق بدون برامج معقدة.',
      deliverable: 'ملف المهارة + قوالب مشاهد جاهزة',
      highlights: [
        'توليد سيناريو ومشاهد موشن متكاملة',
        'توقيت حركة وإيقاع بصري يناسب الريلز',
        'تصدير مباشر جاهز للنشر أو التعديل',
      ],
      demoTagline: 'من فكرة في سطرين إلى فيديو موشن جاهز للنشر',
      demoSteps: ['اكتب الفكرة', 'توليد المشاهد', 'تصدير الريل'],
    },
    en: {
      title: 'Motion & Ad Reels Skill',
      shortTitle: 'Motion & Reels',
      summary:
        'Turns a plain written idea into structured scenes, kinetic Arabic/English typography, and reel-ready motion timing in minutes.',
      deliverable: 'Installable .skill file + scene blueprints',
      highlights: [
        'End-to-end visual script & scene direction',
        'Paced kinetic motion tuned for short-form reels',
        'Ready-to-render output with zero After Effects overhead',
      ],
      demoTagline: 'From a two-line prompt to a studio-grade motion reel',
      demoSteps: ['Write Idea', 'Compose Scenes', 'Export Reel'],
    },
  },
  {
    id: 'landing-craft',
    demoVariant: 'landing-craft',
    status: 'available',
    fileName: 'khatwa-landing-craft.skill',
    ar: {
      title: 'مهارة بناء صفحات الهبوط البيعية',
      shortTitle: 'صفحات الهبوط',
      summary:
        'تصمّم وتكتب هيكل صفحة هبوط عالية التحويل بهوية بصرية متماسكة، ترتيب أقسام مدروس، وأزرار دفع واضحة تناسب السوق العربي والخليجي.',
      deliverable: 'ملف المهارة + هيكل تحويل جاهز',
      highlights: [
        'هيكلة أقسام إقناع وبيع بدون حشو',
        'ضبط تايبوجرافي عربي RTL وتباين ألوان',
        'جاهزة للربط مع Gumroad وفودافون كاش',
      ],
      demoTagline: 'صفحة هبوط كاملة بهوية قوية وهيكلة بيع حقيقية',
      demoSteps: ['تحديد العرض', 'بناء الهوية', 'نشر وبيع'],
    },
    en: {
      title: 'High-Converting Landing Craft Skill',
      shortTitle: 'Landing Pages',
      summary:
        'Architects sharp Arabic/English landing pages with disciplined hierarchy, cohesive visual tokens, and direct checkout flows.',
      deliverable: 'Installable .skill file + conversion blueprint',
      highlights: [
        'Persuasive section cadence built for action',
        'Native RTL Arabic typography & accessible contrast',
        'Ready for Gumroad & local transfer flows',
      ],
      demoTagline: 'Production-grade landing architecture from brief to live page',
      demoSteps: ['Define Offer', 'Shape Visuals', 'Ship & Sell'],
    },
  },
  {
    id: 'brand-direction',
    demoVariant: 'brand-system',
    status: 'available',
    fileName: 'khatwa-brand-system.skill',
    ar: {
      title: 'مهارة التوجيه البصري والهوية',
      shortTitle: 'الهوية البصرية',
      summary:
        'تطلعلك نظام ألوان متوازن، اختيار خطوط، قواعد استخدام، ونبرة براند واضحة تشتغل بيها على السوشال والموقع بدون عشوائية.',
      deliverable: 'ملف المهارة + قوالب دليل الهوية',
      highlights: [
        'نظام ألوان متباين وجاهز للتنفيذ الفوري',
        'قواعد تايبوجرافي عربي وإنجليزي متناسقة',
        'تطبيق سريع على بوستات وصفحات البراند',
      ],
      demoTagline: 'نظام هوية متماسك يوحّد شكل شغلك في كل منصة',
      demoSteps: ['تحليل البراند', 'توليد النظام', 'تطبيق فوري'],
    },
    en: {
      title: 'Visual Direction & Brand System Skill',
      shortTitle: 'Brand System',
      summary:
        'Generates balanced color systems, typographic pairings, layout rules, and brand voice tokens so every deliverable stays cohesive.',
      deliverable: 'Installable .skill file + token templates',
      highlights: [
        'Accessible color architecture ready for web & social',
        'Matched Arabic and Latin display/body pairings',
        'Repeatable guidelines for client deliverables',
      ],
      demoTagline: 'One disciplined visual language across every touchpoint',
      demoSteps: ['Audit Brand', 'Build Tokens', 'Apply Everywhere'],
    },
  },
  {
    id: 'ad-storyboard',
    demoVariant: 'ad-storyboard',
    status: 'coming-soon',
    fileName: 'khatwa-ad-storyboard.skill',
    ar: {
      title: 'مهارة سكريبت الإعلانات والستوري بورد',
      shortTitle: 'سكريبت وإعلانات',
      summary:
        'تجهّزلك هوك قوي لأول 3 ثواني، توزيع لقطات، ونص إعلاني مقنع للريلز والحملات الممولة مع إضافتها مجاناً للمشترين فور صدورها.',
      deliverable: 'تضاف للباقة مجاناً فور التجهيز',
      highlights: [
        'صياغة هوك إعلاني يجذب الانتباه فوراً',
        'تقطيع لقطات واضح للتصوير أو الموشن',
        'مشمولة تلقائياً في تحديثات الباقة',
      ],
      demoTagline: 'قريباً في الباقة — سكريبت إعلاني ولقطات محسوبة بالثانية',
      demoSteps: ['الهوك الأول', 'تسلسل اللقطات', 'نداء الفعل'],
    },
    en: {
      title: 'Ad Script & Storyboard Skill',
      shortTitle: 'Ad Storyboards',
      summary:
        'Crafts thumb-stopping 3-second hooks, shot-by-shot storyboards, and conversion scripts for paid campaigns. Included free on release.',
      deliverable: 'Included free in upcoming pack update',
      highlights: [
        'High-retention 3-second ad hooks',
        'Second-by-second visual shot breakdown',
        'Automatically unlocked in your pack updates',
      ],
      demoTagline: 'Coming soon to the pack — second-by-second ad direction',
      demoSteps: ['3s Hook', 'Shot Sequence', 'Direct CTA'],
    },
  },
];
