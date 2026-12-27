export type SkillStatus = 'available' | 'coming-soon';

export type SkillCategory = 'visual' | 'motion' | 'web' | 'brand' | 'content';

export type SkillItemType = 'skill' | 'prompt' | 'workflow' | 'visual-kit' | 'template';

export type SkillDemoVariant = 'motion-reel' | 'brand-system' | 'landing-craft' | 'ad-storyboard';

export interface SkillItem {
  id: string;
  itemType: SkillItemType;
  demoVariant: SkillDemoVariant;
  status: SkillStatus;
  category: SkillCategory;
  categoryLabel: string;
  fileName: string;
  storagePath?: string | null;
  command: string;
  version: string;
  bundleSummary: string;
  title: string;
  shortTitle: string;
  oneLiner: string;
  summary: string;
  deliverable: string;
  highlights: string[];
  demoTagline: string;
  demoSteps: [string, string, string];
  examplePrompt: string;
  packageFiles: string[];
  skillMdPreview: string[];
  sortOrder?: number;
  videoSrc?: string;
  videoPoster?: string;
}

export const SKILL_ITEM_TYPES: { id: SkillItemType; label: string; shortLabel: string }[] = [
  { id: 'skill', label: 'مهارة AI (Skill)', shortLabel: 'مهارة Skill' },
  { id: 'prompt', label: 'برومبت احترافي (Prompt)', shortLabel: 'برومبت Prompt' },
  { id: 'visual-kit', label: 'فيديو ومحتوى بصري (Visual / Video)', shortLabel: 'محتوى بصري' },
  { id: 'workflow', label: 'نظام عمل (Workflow)', shortLabel: 'نظام Workflow' },
  { id: 'template', label: 'قالب جاهز (Template)', shortLabel: 'قالب Template' },
];

export const SKILL_CATEGORIES: { id: 'all' | SkillCategory; label: string }[] = [
  { id: 'all', label: 'الكل' },
  { id: 'visual', label: 'فيديو ومحتوى بصري' },
  { id: 'motion', label: 'موشن وإعلانات' },
  { id: 'web', label: 'صفحات هبوط' },
  { id: 'brand', label: 'هوية وبراند' },
  { id: 'content', label: 'محتوى وتسعير' },
];

export function getSkillTypeLabel(type: SkillItemType | string | undefined): string {
  const found = SKILL_ITEM_TYPES.find((t) => t.id === type);
  return found ? found.shortLabel : 'مهارة Skill';
}

export function getCategoryLabel(category: SkillCategory | string | undefined): string {
  const found = SKILL_CATEGORIES.find((c) => c.id === category);
  return found && found.id !== 'all' ? found.label : 'موشن وإعلانات';
}

/**
 * Fallback static catalog used before /api/skills hydrates from Supabase ("khatwa tools").
 */
export const SKILLS_CATALOG: SkillItem[] = [
  {
    id: 'akhbari-style',
    itemType: 'skill',
    demoVariant: 'motion-reel',
    status: 'available',
    category: 'motion',
    categoryLabel: 'موشن وإعلانات',
    fileName: 'akhbari-style.skill',
    command: '/akhbari-style',
    version: 'v1.0',
    bundleSummary: 'SKILL.md · سكريبتات رندر · خط عربي',
    title: 'مهارة الستايل الإخباري (الدحيح)',
    shortTitle: 'الستايل الإخباري',
    oneLiner: 'بتحوّل الفويس أو الفيديو والسكريبت لفيديو خبري بكولاج ورقي وهايلايت ودواير مرسومة، من غير After Effects.',
    summary:
      'ابعت الفيديو أو الفويس أوفر والسكريبت مكتوب، والمهارة بتسألك عن الهدف واللون واللوجو والمقاس، وبعدين تبني مشاهد كولاج ورقي: عناوين على قصاصات، هايلايت أصفر، دواير حمرا مرسومة بالإيد، وخرايط وصور بتظهر مع صوتك كلمة كلمة. النتيجة فيديو ريلز 9:16 جاهز للنشر، زي الفيديو اللي شايفه هنا بالظبط.',
    deliverable: 'ملف المهارة كامل (SKILL.md + سكريبتات الرندر + الخط العربي)',
    highlights: [
      'مدخلاتك: فيديو أو فويس + سكريبت مكتوب + صورك أو لوجوك لو عندك',
      'كولاج ورقي وهايلايت ودواير مرسومة بتتحرك مع الصوت',
      'مقاس ريلز 9:16 افتراضيًا، واللون الأساسي قابل للتغيير',
      'من غير After Effects ومن غير برنامج مونتاج — كتابة وتنفيذ بالكود',
    ],
    demoTagline: 'فيديو خبري كامل من فويس وسكريبت، من غير برنامج مونتاج',
    demoSteps: ['ابعت الفويس والسكريبت', 'وافق على خطة المشاهد', 'استلم الريل جاهز'],
    examplePrompt: 'عندي فويس أوفر 20 ثانية وسكريبت إعلان لبراندي، اعمله بالستايل الإخباري بهايلايت أصفر.',
    packageFiles: ['SKILL.md', 'scripts/render.py', 'scripts/cut_sheet.py', 'references/plan.md'],
    skillMdPreview: [
      'name: akhbari-style',
      'الاستايل الاخباري — news collage video, code only',
      '1. اسأل عن الفيديو/الفويس والسكريبت والهدف واللون في رسالة واحدة',
      '2. مشهد لكل جملة، عناصر بتظهر مع الصوت',
      '3. عناوين قصيرة على قصاصات ورق وهايلايت على الكلمة المهمة',
    ],
    sortOrder: 1,
    videoSrc: '/videos/akhbari-style-demo.mp4',
    videoPoster: '/videos/akhbari-style-poster.jpg',
  },
  {
    id: 'white-minimal-style',
    itemType: 'skill',
    demoVariant: 'motion-reel',
    status: 'available',
    category: 'motion',
    categoryLabel: 'موشن وإعلانات',
    fileName: 'white-minimal-style.skill',
    command: '/white-minimal-style',
    version: 'v1.0',
    bundleSummary: 'SKILL.md · سكريبتات رندر · خط عربي',
    title: 'مهارة الوايت مينيمال (White Minimal)',
    shortTitle: 'الوايت مينيمال',
    oneLiner: 'مونتاج أبيض نضيف لفيديوك المتحدث: موشن فيه عمق ودواير ملونة وعناصر حقيقية وترجمة عربي.',
    summary:
      'ابعت فيديوك المتصور، والمهارة بتسألك سؤال سؤال: لقطاتك وبينها موشن ولا موشن كله؟ ترجمة عربي بس ولا عربي وإنجليزي؟ وإيه اللون الأساسي؟ وبعدين تبني مشاهد بيضاء فيها عمق، دايرة ملونة ورا كل عنصر حقيقي، والكلمة المهمة بنفس اللون، وترجمة نضيفة فوق راسك في لقطاتك. النتيجة ريلز 9:16 جاهز، زي الفيديو اللي شايفه هنا.',
    deliverable: 'ملف المهارة كامل (SKILL.md + سكريبتات الرندر + الخط العربي)',
    highlights: [
      'مدخلاتك: فيديو متحدث متصور، والباقي أسئلة بسيطة واحد ورا التاني',
      'وضعين: لقطاتك وبينها موشن، أو موشن كامل من غير لقطات',
      'ترجمة عربي أو عربي وإنجليزي، ولون أساسي من اختيارك',
      'عناصر حقيقية ملونة ودايرة ورا كل عنصر، وكل مشهد شكله مختلف',
    ],
    demoTagline: 'فيديوك المتحدث بمونتاج أبيض نضيف وعناصر بتشرح كلامك',
    demoSteps: ['ابعت الفيديو المتصور', 'جاوب على أسئلة الستايل', 'استلم الريل جاهز'],
    examplePrompt: 'ده فيديو متحدث 30 ثانية، اعمله وايت مينيمال بلون برتقالي وترجمة عربي بس.',
    packageFiles: ['SKILL.md', 'scripts/render.py', 'scripts/words.py', 'fonts/'],
    skillMdPreview: [
      'name: white-minimal-style',
      'مونتاج white minimal لفيديو متحدث تسويقي، ريلز 9:16',
      '1. اسأل سؤال واحد في المرة: الشكل، الترجمة، اللون',
      '2. عنصرين في المشهد ودايرة ملونة ورا كل عنصر',
      '3. ترجمة بيضاء نضيفة والكلمة المهمة بلونك',
    ],
    sortOrder: 2,
    videoSrc: '/videos/white-minimal-demo.mp4',
    videoPoster: '/videos/white-minimal-poster.jpg',
  },
  {
    id: 'motion-studio',
    itemType: 'skill',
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
    oneLiner: 'بتحوّل فكرتك في سطرين لسيناريو ومشاهد موشن جاهزة للريلز.',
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
    sortOrder: 10,
  },
  {
    id: 'landing-craft',
    itemType: 'skill',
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
    oneLiner: 'بتبني وتكتب صفحة هبوط كاملة بهيكلة بيع ودفع مصري مباشر.',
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
    sortOrder: 20,
  },
  {
    id: 'brand-direction',
    itemType: 'skill',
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
    oneLiner: 'بتطلعلك باليت ألوان وخطوط وقواعد براند موحّدة في دقائق.',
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
    sortOrder: 30,
  },
  {
    id: 'ad-storyboard',
    itemType: 'prompt',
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
    oneLiner: 'هوك إعلاني لأول 3 ثواني وتقسيمة لقطات للريلز الممولة.',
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
    sortOrder: 40,
  },
  {
    id: 'social-content-kit',
    itemType: 'workflow',
    demoVariant: 'brand-system',
    status: 'coming-soon',
    category: 'content',
    categoryLabel: 'محتوى وتسعير',
    fileName: 'khatwa-social-content.skill',
    command: '/khatwa-social',
    version: 'قريب',
    bundleSummary: 'هتتضاف للباقة ببلاش',
    title: 'مهارة خطة ومحتوى السوشال ميديا',
    shortTitle: 'محتوى السوشال',
    oneLiner: 'بتبني خطة شهر كاملة من البوستات والكاروسيل باللهجة المصرية.',
    summary:
      'بتجهّزلك أفكار بوستات، وكابشنز بيع طبيعية بالمصري، وتقسيمة سلايدات كاروسيل تقدر تصمّمها أو تسلّمها لعميلك فوراً.',
    deliverable: 'هتتضاف للباقة ببلاش أول ما تجهز',
    highlights: [
      'خطة محتوى شهرية مترتبة حسب هدف الصفحة',
      'كابشنز طبيعية بالمصري بعيد عن كلام الروبوتات',
      'بتتضاف لحسابك تلقائي في تحديثات الباقة',
    ],
    demoTagline: 'قريب في الباقة — خطة محتوى كاملة وكاروسيل جاهز للتصميم',
    demoSteps: ['افهم الجمهور', 'خطط الشهر', 'اكتب السلايدات'],
    examplePrompt: 'اعملّي خطة 12 بوست وكاروسيل لشهر كامل لبراند ملابس أونلاين في مصر.',
    packageFiles: [
      'SKILL.md',
      'templates/monthly-content-grid.md',
      'references/egyptian-copy-tone.md',
    ],
    skillMdPreview: [
      'name: khatwa-social-content (coming soon)',
      'role: Egyptian Social Media Strategist & Carousel Writer',
      '1. وزّع المحتوى (قيمة · إثبات · عرض بيعي)',
      '2. اكتب عناوين سلايدات قصيرة ومباشرة للموبايل',
      '3. اختم كل بوست بسؤال تفاعلي أو خطوة DM واضحة',
    ],
    sortOrder: 50,
  },
  {
    id: 'client-proposal',
    itemType: 'template',
    demoVariant: 'landing-craft',
    status: 'coming-soon',
    category: 'content',
    categoryLabel: 'محتوى وتسعير',
    fileName: 'khatwa-client-proposal.skill',
    command: '/khatwa-proposal',
    version: 'قريب',
    bundleSummary: 'هتتضاف للباقة ببلاش',
    title: 'مهارة عرض السعر وإقناع العملاء',
    shortTitle: 'عروض وتسعير',
    oneLiner: 'بتكتبلك عرض سعر احترافي وباقات شغل تقفل بيها العميل أسرع.',
    summary:
      'بتساعدك تقدّم شغلك بشكل احترافي للعملاء في مصر والخليج بباقات واضحة وجدول تسليم ورسالة متابعة مقنعة.',
    deliverable: 'هتتضاف للباقة ببلاش أول ما تجهز',
    highlights: [
      'هيكل عرض سعر جاهز ومرتب للعملاء',
      'تقسيمة باقات وتسليمات واضحة تمنع الخلاف',
      'بتنزلك ببلاش أول ما تترفع في الباقة',
    ],
    demoTagline: 'قريب في الباقة — قدّم عرض سعر شيك يقفّل الصفقة من أول مرة',
    demoSteps: ['افهم المشروع', 'قسّم الباقات', 'ابعت العرض'],
    examplePrompt: 'جهّزلي عرض سعر لعميل مطعم محتاج 8 ريلز وهوية بصرية لمدة شهر.',
    packageFiles: [
      'SKILL.md',
      'templates/proposal-3-tiers.md',
      'references/whatsapp-followup.md',
    ],
    skillMdPreview: [
      'name: khatwa-client-proposal (coming soon)',
      'role: Freelance Proposal & Scope Architect',
      '1. لخّص مشكلة العميل والنتيجة المطلوبة في 3 سطور',
      '2. قدّم 3 باقات واضحة (أساسية · موصى بها · كاملة)',
      '3. حدّد مواعيد التسليم وشروط التعديل بوضوح',
    ],
    sortOrder: 60,
  },
];
