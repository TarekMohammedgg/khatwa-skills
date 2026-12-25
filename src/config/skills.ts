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
        'بتحوّل فكرتك اللي كتبتها لسكريبت بصري ومشاهد موشن مظبوطة وإيقاع حركة شيك جاهز ينزل ريلز في دقايق من غير برامج معقدة.',
      deliverable: 'ملف المهارة + قوالب مشاهد جاهزة',
      highlights: [
        'بتكتبلك سيناريو ومشاهد موشن كاملة',
        'توقيت حركة وإيقاع بصري لايق على الريلز',
        'تصدير جاهز على طول للنشر أو التعديل',
      ],
      demoTagline: 'من فكرة في سطرين لفيديو موشن جاهز للنشر',
      demoSteps: ['اكتب الفكرة', 'ظبط المشاهد', 'طلّع الريل'],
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
      title: 'مهارة صفحات الهبوط اللي بتبيع',
      shortTitle: 'صفحات الهبوط',
      summary:
        'بتبني وتكتبلك صفحة هبوط بتقنع وبتبيع، بهوية مظبوطة وترتيب أقسام ذكي وأزرار دفع واضحة لايقة على السوق المصري والعربي.',
      deliverable: 'ملف المهارة + هيكل بيع جاهز',
      highlights: [
        'ترتيب أقسام إقناع وبيع من غير رغي',
        'ظبط خطوط عربي RTL وتباين ألوان مريح',
        'جاهزة للربط مع Gumroad وفودافون كاش',
      ],
      demoTagline: 'صفحة هبوط كاملة بهوية قوية وترتيب بيع بجد',
      demoSteps: ['حدّد العرض', 'ظبط الهوية', 'ارفع وبيع'],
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
      title: 'مهارة الهوية البصرية والتوجيه الفني',
      shortTitle: 'الهوية البصرية',
      summary:
        'بتطلعلك باليت ألوان مظبوطة، واختيار خطوط، وقواعد استخدام، ونبرة براند واضحة تشتغل بيها على السوشال والموقع من غير عشوائية.',
      deliverable: 'ملف المهارة + قوالب دليل الهوية',
      highlights: [
        'نظام ألوان متناسق وجاهز تشتغل بيه على طول',
        'قواعد خطوط عربي وإنجليزي لايقة على بعض',
        'تطبيق سريع على بوستات وصفحات البراند',
      ],
      demoTagline: 'نظام هوية واحد يوحّد شكل شغلك في كل حتة',
      demoSteps: ['افهم البراند', 'طلّع النظام', 'طبّق على طول'],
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
        'بتجهّزلك هوك يشد العين في أول 3 ثواني، وتوزيع لقطات، وكلام إعلاني بيبيع للريلز والإعلانات الممولة — وهتتضافلك ببلاش أول ما تنزل.',
      deliverable: 'هتتضاف للباقة ببلاش أول ما تجهز',
      highlights: [
        'هوك إعلاني يوقف السكرول من أول ثانية',
        'تقسيمة لقطات واضحة للتصوير أو الموشن',
        'بتنزلك تلقائي في تحديثات الباقة',
      ],
      demoTagline: 'قريب في الباقة — سكريبت إعلاني ولقطات محسوبة بالثانية',
      demoSteps: ['الهوك الأول', 'ترتيب اللقطات', 'قفل بالعرض'],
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
