export type SkillStatus = 'available' | 'coming-soon';

export type SkillDemoVariant = 'motion-reel' | 'brand-system' | 'landing-craft' | 'ad-storyboard';

export interface SkillItem {
  id: string;
  demoVariant: SkillDemoVariant;
  status: SkillStatus;
  fileName: string;
  priceEgp?: number;
  title: string;
  shortTitle: string;
  summary: string;
  deliverable: string;
  highlights: string[];
  demoTagline: string;
  demoSteps: [string, string, string];
}

/**
 * كتالوج المهارات — عدّل أو زوّد هنا أول ما تجهّز وترفع كل مهارة جديدة.
 */
export const SKILLS_CATALOG: SkillItem[] = [
  {
    id: 'motion-studio',
    demoVariant: 'motion-reel',
    status: 'available',
    fileName: 'khatwa-motion-reel.skill',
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
  {
    id: 'landing-craft',
    demoVariant: 'landing-craft',
    status: 'available',
    fileName: 'khatwa-landing-craft.skill',
    title: 'مهارة صفحات الهبوط اللي بتبيع',
    shortTitle: 'صفحات الهبوط',
    summary:
      'بتبني وتكتبلك صفحة هبوط بتقنع وبتبيع، بهوية مظبوطة وترتيب أقسام ذكي وأزرار دفع واضحة لايقة على السوق المصري.',
    deliverable: 'ملف المهارة + هيكل بيع جاهز',
    highlights: [
      'ترتيب أقسام إقناع وبيع من غير رغي',
      'ظبط خطوط عربي RTL وتباين ألوان مريح',
      'جاهزة للدفع بفودافون كاش وإنستا باي وواتساب',
    ],
    demoTagline: 'صفحة هبوط كاملة بهوية قوية وترتيب بيع بجد',
    demoSteps: ['حدّد العرض', 'ظبط الهوية', 'ارفع وبيع'],
  },
  {
    id: 'brand-direction',
    demoVariant: 'brand-system',
    status: 'available',
    fileName: 'khatwa-brand-system.skill',
    title: 'مهارة الهوية البصرية والتوجيه الفني',
    shortTitle: 'الهوية البصرية',
    summary:
      'بتطلعلك باليت ألوان مظبوطة، واختيار خطوط، وقواعد استخدام، ونبرة براند واضحة تشتغل بيها على السوشال والموقع من غير عشوائية.',
    deliverable: 'ملف المهارة + قوالب دليل الهوية',
    highlights: [
      'نظام ألوان متناسق وجاهز تشتغل بيه على طول',
      'قواعد خطوط متناسقة للموبايل والديسكتوب',
      'تطبيق سريع على بوستات وصفحات البراند',
    ],
    demoTagline: 'نظام هوية واحد يوحّد شكل شغلك في كل حتة',
    demoSteps: ['افهم البراند', 'طلّع النظام', 'طبّق على طول'],
  },
  {
    id: 'ad-storyboard',
    demoVariant: 'ad-storyboard',
    status: 'coming-soon',
    fileName: 'khatwa-ad-storyboard.skill',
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
];
