export type SkillStatus = 'available' | 'coming-soon';

export type SkillCategory = 'motion' | 'web' | 'brand';

export type SkillDemoVariant = 'motion-reel' | 'brand-system' | 'landing-craft' | 'ad-storyboard';

export interface SkillItem {
  id: string;
  demoVariant: SkillDemoVariant;
  status: SkillStatus;
  category: SkillCategory;
  categoryLabel: string;
  fileName: string;
  command: string;
  version: string;
  bundleSummary: string;
  priceEgp?: number;
  title: string;
  shortTitle: string;
  summary: string;
  deliverable: string;
  highlights: string[];
  demoTagline: string;
  demoSteps: [string, string, string];
  examplePrompt: string;
  packageFiles: string[];
  skillMdPreview: string[];
}

export const SKILL_CATEGORIES: { id: 'all' | SkillCategory; label: string }[] = [
  { id: 'all', label: 'كل المهارات' },
  { id: 'motion', label: 'موشن وإعلانات' },
  { id: 'web', label: 'صفحات هبوط' },
  { id: 'brand', label: 'هوية وبراند' },
];

/**
 * مكتبة مهارات خطوة — عدّل أو زوّد أي مهارة جديدة هنا وهتظهر تلقائي في المكتبة والفلاتر.
 */
export const SKILLS_CATALOG: SkillItem[] = [
  {
    id: 'motion-studio',
    demoVariant: 'motion-reel',
    status: 'available',
    category: 'motion',
    categoryLabel: 'موشن وإعلانات',
    fileName: 'khatwa-motion-reel.skill',
    command: '/khatwa-motion',
    version: 'v1.4',
    bundleSummary: 'SKILL.md · 4 قوالب ريلز',
    title: 'مهارة الموشن والريلز الإعلانية',
    shortTitle: 'الموشن والريلز',
    summary:
      'بتحوّل فكرتك اللي كتبتها لسكريبت بصري ومشاهد موشن مظبوطة وإيقاع حركة شيك جاهز ينزل ريلز في دقايق.',
    deliverable: 'ملف المهارة + قوالب مشاهد جاهزة',
    highlights: [
      'بتكتبلك سيناريو ومشاهد موشن كاملة',
      'توقيت حركة وإيقاع بصري لايق على الريلز',
      'تصدير جاهز على طول للنشر أو التعديل',
    ],
    demoTagline: 'من فكرة في سطرين لفيديو موشن جاهز للنشر',
    demoSteps: ['اكتب الفكرة', 'ظبط المشاهد', 'طلّع الريل'],
    examplePrompt: 'اعملّي ريل موشن 15 ثانية لإعلان براند ملابس شبابي بالهوك والعرض النهائي.',
    packageFiles: [
      'SKILL.md',
      'templates/reel-15s-hook.json',
      'templates/kinetic-arabic-type.tsx',
      'references/pacing-rules.md',
    ],
    skillMdPreview: [
      'name: khatwa-motion-reel',
      'role: Arabic Motion & Short-Form Reel Director',
      '1. افتح بهوك بصري وحركي في أول 2.5 ثانية',
      '2. وزّع المشاهد على 3 إيقاعات (هوك → قيمة → CTA)',
      '3. استخدم خطوط عربي RTL واضحة وتباين عالي للموبايل',
    ],
  },
  {
    id: 'landing-craft',
    demoVariant: 'landing-craft',
    status: 'available',
    category: 'web',
    categoryLabel: 'صفحات هبوط',
    fileName: 'khatwa-landing-craft.skill',
    command: '/khatwa-landing',
    version: 'v1.3',
    bundleSummary: 'SKILL.md · 3 هياكل بيع',
    title: 'مهارة صفحات الهبوط اللي بتبيع',
    shortTitle: 'صفحات الهبوط',
    summary:
      'بتبني وتكتبلك صفحة هبوط بتقنع وبتبيع، بهوية مظبوطة وترتيب أقسام ذكي وأزرار دفع واضحة للسوق المصري.',
    deliverable: 'ملف المهارة + هيكل بيع جاهز',
    highlights: [
      'ترتيب أقسام إقناع وبيع من غير رغي',
      'ظبط خطوط عربي RTL وتباين ألوان مريح',
      'جاهزة للدفع بفودافون كاش وإنستا باي وواتساب',
    ],
    demoTagline: 'صفحة هبوط كاملة بهوية قوية وترتيب بيع بجد',
    demoSteps: ['حدّد العرض', 'ظبط الهوية', 'ارفع وبيع'],
    examplePrompt: 'ابني صفحة هبوط لكورس تصوير بالموبايل بسعر 600 ج.م ودفع فودافون كاش.',
    packageFiles: [
      'SKILL.md',
      'templates/egypt-checkout-section.tsx',
      'references/arabic-copy-structure.md',
      'references/mobile-390-checklist.md',
    ],
    skillMdPreview: [
      'name: khatwa-landing-craft',
      'role: Conversion-First Arabic Landing Page Builder',
      '1. ابدأ بعرض القيمة والـ CTA واضحين في أول شاشة',
      '2. اعرض الدليل والفايدة بدون رغي أو كروت متداخلة',
      '3. قفّل ببلوك دفع مصري مباشر (كاش / إنستا باي / واتساب)',
    ],
  },
  {
    id: 'brand-direction',
    demoVariant: 'brand-system',
    status: 'available',
    category: 'brand',
    categoryLabel: 'هوية وبراند',
    fileName: 'khatwa-brand-system.skill',
    command: '/khatwa-brand',
    version: 'v1.2',
    bundleSummary: 'SKILL.md · دليل هوية',
    title: 'مهارة الهوية البصرية والتوجيه الفني',
    shortTitle: 'الهوية البصرية',
    summary:
      'بتطلعلك باليت ألوان مظبوطة، واختيار خطوط، وقواعد استخدام، ونبرة براند واضحة تشتغل بيها في كل حتة.',
    deliverable: 'ملف المهارة + قوالب دليل الهوية',
    highlights: [
      'نظام ألوان متناسق وجاهز تشتغل بيه على طول',
      'قواعد خطوط متناسقة للموبايل والديسكتوب',
      'تطبيق سريع على بوستات وصفحات البراند',
    ],
    demoTagline: 'نظام هوية واحد يوحّد شكل شغلك في كل حتة',
    demoSteps: ['افهم البراند', 'طلّع النظام', 'طبّق على طول'],
    examplePrompt: 'طلّعلي نظام هوية كامل (ألوان + خطوط + نبرة صوت) لبراند قهوة مختصة في القاهرة.',
    packageFiles: [
      'SKILL.md',
      'templates/brand-tokens.css',
      'references/arabic-font-pairings.md',
      'references/contrast-audit.md',
    ],
    skillMdPreview: [
      'name: khatwa-brand-system',
      'role: Brand Art Director & Design Token Architect',
      '1. حدّد شخصية البراند والجمهور المستهدف في 3 جمل',
      '2. استخرج باليت ألوان متوازنة مع نسب تباين AA/AAA',
      '3. ولّد ملف Tokens جاهز للاستخدام في الموقع والسوشال',
    ],
  },
  {
    id: 'ad-storyboard',
    demoVariant: 'ad-storyboard',
    status: 'coming-soon',
    category: 'motion',
    categoryLabel: 'موشن وإعلانات',
    fileName: 'khatwa-ad-storyboard.skill',
    command: '/khatwa-ads',
    version: 'قريب',
    bundleSummary: 'هتتضاف للباقة ببلاش',
    title: 'مهارة سكريبت الإعلانات والستوري بورد',
    shortTitle: 'سكريبت وإعلانات',
    summary:
      'بتجهّزلك هوك يشد العين في أول 3 ثواني، وتوزيع لقطات، وكلام إعلاني بيبيع للريلز والإعلانات الممولة.',
    deliverable: 'هتتضاف للباقة ببلاش أول ما تجهز',
    highlights: [
      'هوك إعلاني يوقف السكرول من أول ثانية',
      'تقسيمة لقطات واضحة للتصوير أو الموشن',
      'بتنزلك تلقائي في تحديثات الباقة ببلاش',
    ],
    demoTagline: 'قريب في الباقة — سكريبت إعلاني ولقطات محسوبة بالثانية',
    demoSteps: ['الهوك الأول', 'ترتيب اللقطات', 'قفل بالعرض'],
    examplePrompt: 'اكتبلي 3 هوكات وستوري بورد 20 ثانية لإعلان ميتا لعيادة أسنان في المعادي.',
    packageFiles: [
      'SKILL.md',
      'templates/ugc-hook-formulas.md',
      'templates/shotlist-table.md',
    ],
    skillMdPreview: [
      'name: khatwa-ad-storyboard (coming soon)',
      'role: Performance Ad Script & Shotlist Director',
      '1. اكتب 3 بدائل للهوك في أول 3 ثواني حسب نوع الجمهور',
      '2. قسّم السكريبت لجدول (الثانية · الصورة · الصوت · النص)',
      '3. اختم بعرض مباشر وخطوة تواصل واضحة على واتساب',
    ],
  },
];
