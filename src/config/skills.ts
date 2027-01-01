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
 * Fallback static catalog used before /api/skills hydrates from Cloudflare D1.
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
    title: 'نبض — أخبار وتريندات',
    shortTitle: 'نبض',
    oneLiner: 'لخّص اللي حصل في ريل سريع يبرز أهم معلومة.',
    summary: 'ابعت الخبر أو لقطتك. نبض بيرتّب الأحداث وبيعلّم على أهم جملة عشان المشاهد يفهم إيه اللي حصل.',
    demoTagline: 'لخّص اللي حصل في ريل سريع يبرز أهم معلومة.',
    deliverable: 'ملف المهارة كامل (SKILL.md + سكريبتات الرندر + الخط العربي)',
    highlights: [
      'بتبدأ بأسئلة واضحة تحدد الستايل والهدف قبل أي تنفيذ',
      'لو معاك Raw video بتكمل على طول — ولو معكش بتديك برومبتات الصور والصوت لـ ElevenLabs وترشيح موسيقى لـ Gemini Music',
      'كولاج ورقي وهايلايت ودواير مرسومة بتتحرك مع الصوت بمقاس 9:16',
      'بتطلّع الريل جاهز للنشر من غير After Effects ومن غير برنامج مونتاج',
    ],
    demoSteps: ['جاوب على الأسئلة', 'جهّز الخامات أو Raw', 'استلم الريل جاهز'],
    examplePrompt: 'عندي فكرة ريل إخباري 20 ثانية لبراندي، ابدأ معايا بالأسئلة واعملي الريل بالستايل الإخباري.',
    packageFiles: ['SKILL.md', 'scripts/render.py', 'scripts/cut_sheet.py', 'references/plan.md'],
    skillMdPreview: [
      'name: akhbari-style',
      'الاستايل الاخباري — news collage video, code only',
      '1. اسأل عن الفكرة والستايل والهدف واللون الأول',
      '2. لو فيه Raw كمّل، ولو مفيش جهّز برومبتات الصور وElevenLabs وGemini Music',
      '3. ركّب الكولاج والهايلايت وطلّع الريل جاهز للنشر',
    ],
    sortOrder: 1,
    videoSrc: '/videos/akhbari-style-demo.mp4?v=2',
    videoPoster: '/videos/akhbari-style-poster.jpg?v=2',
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
    title: 'صفاء — شرح وتعليم',
    shortTitle: 'صفاء',
    oneLiner: 'اشرح فكرة خطوة بخطوة بخلفية بيضا ورسوم بسيطة.',
    summary: 'ابدأ بسؤال جمهورك. صفاء بيقسّم الإجابة لمشاهد هادية، وكل مشهد بيركّز على نقطة واحدة.',
    demoTagline: 'اشرح فكرة خطوة بخطوة بخلفية بيضا ورسوم بسيطة.',
    deliverable: 'ملف المهارة كامل (SKILL.md + سكريبتات الرندر + الخط العربي)',
    highlights: [
      'بتسألك سؤال ورا التاني عشان تحدد الشكل والترجمة واللون قبل التنفيذ',
      'لو معاك فيديو Raw بتكمل عليه على طول، ولو معكش بتديك برومبتات الصور وElevenLabs وموسيقى Gemini Music',
      'وضعين: لقطاتك وبينها موشن، أو موشن كامل بترجمة عربي أو عربي وإنجليزي',
      'النتيجة ريل 9:16 جاهز للنشر — مش مجرد برومبتات',
    ],
    demoSteps: ['جاوب على الأسئلة', 'جهّز الخامات أو Raw', 'استلم الريل جاهز'],
    examplePrompt: 'عايز أعمل ريل 30 ثانية بستايل وايت مينيمال بلون برتقالي وترجمة عربي، ابدأ معايا بالأسئلة.',
    packageFiles: ['SKILL.md', 'scripts/render.py', 'scripts/words.py', 'fonts/'],
    skillMdPreview: [
      'name: white-minimal-style',
      'مونتاج white minimal تسويقي، ريلز 9:16',
      '1. اسأل سؤال واحد في المرة: الشكل، الترجمة، اللون',
      '2. كمّل على الـ Raw أو جهّز برومبتات الصور وElevenLabs وGemini Music',
      '3. ركّب المشاهد والترجمة وطلّع الريل جاهز للنشر',
    ],
    sortOrder: 2,
    videoSrc: '/videos/white-minimal-demo.mp4',
    videoPoster: '/videos/white-minimal-poster.jpg',
  },
  {
    id: 'motion-collage-style',
    itemType: 'skill',
    demoVariant: 'motion-reel',
    status: 'available',
    category: 'motion',
    categoryLabel: 'موشن وإعلانات',
    fileName: 'motion-collage-style.skill',
    command: '/motion-collage-style',
    version: 'v1.0',
    bundleSummary: 'SKILL.md · محرك رندر GPU/CPU · 8 مؤثرات · خط عربي',
    title: 'إيقاع — مونتاج حركي',
    shortTitle: 'إيقاع',
    oneLiner: 'حرّك الصور والكلمات على إيقاع الصوت في ريل سريع.',
    summary: 'ابعت فكرتك أو تسجيلك. إيقاع بيحرّك الصور والكلمات كل واحدة لوحدها، وبيظبط النقلات مع الصوت.',
    demoTagline: 'حرّك الصور والكلمات على إيقاع الصوت في ريل سريع.',
    deliverable:
      'ملف المهارة كامل (SKILL.md + محرك الرندر GPU وCPU + 8 مؤثرات صوتية + الخط العربي + القوالب)',
    highlights: [
      'بتبدأ بأسئلة واضحة عن الستايل والهدف وترتيب المشاهد قبل التنفيذ',
      'لو معاك Raw بتكمل على طول، ولو معكش بتديك برومبتات الصور والصوت على ElevenLabs وترشيح موسيقى لـ Gemini Music',
      'طبقات مستقلة في كل مشهد وانتقالات متنوعة + 8 مؤثرات صوتية بتركب مع الحركة',
      'بتطلّع الريل جاهز للنشر على كارت شاشة (GPU) أو بدون كارت شاشة (CPU) من غير After Effects',
    ],
    demoSteps: ['جاوب على الأسئلة', 'جهّز الخامات أو Raw', 'استلم الريل جاهز'],
    examplePrompt:
      'عايز أعمل ريل 30 ثانية بستايل موشن كولاج، ابدأ معايا بالأسئلة عشان نحدد الستايل والهدف.',
    packageFiles: [
      'SKILL.md',
      'templates/engine.py',
      'templates/engine_cpu.py',
      'assets/sfx/',
      'assets/fonts/',
    ],
    skillMdPreview: [
      'name: motion-collage-style',
      'موشن كولاج — editorial collage reels, GPU + CPU',
      '1. اسأل عن الفكرة والستايل والهدف وحدد لو فيه Raw',
      '2. لو مفيش Raw جهّز برومبتات الصور وElevenLabs وترشيح Gemini Music',
      '3. ابني المشاهد بطبقات مستقلة ومؤثرات وطلّع الريل جاهز للنشر',
    ],
    sortOrder: 3,
    videoSrc: '/videos/motion-collage-style-demo.mp4',
    videoPoster: '/videos/motion-collage-style-poster.jpg',
  },
  {
    id: 'paper-cut-reels',
    itemType: 'skill',
    demoVariant: 'motion-reel',
    status: 'available',
    category: 'motion',
    categoryLabel: 'موشن وإعلانات',
    fileName: 'paper-cut-reels.skill',
    storagePath: 'skills/paper-cut-reels.skill',
    command: '/paper-cut-reels',
    version: 'v1.0',
    bundleSummary: 'SKILL.md · محرك كولاج ورقي · 12 مؤثر CC0 · Storyboard تفاعلي · خط عربي',
    title: 'قصاصة — إعلانات ومنتجات',
    shortTitle: 'قصاصة',
    oneLiner: 'اعرض منتجك بقصاصات ورق متحركة وعلامات فرشة.',
    summary: 'ابدأ بصورة المنتج والميزة اللي عايز تبرزها. قصاصة بتعرضها في إعلان بتنيات ورق وعلامات مرسومة بإيد.',
    demoTagline: 'اعرض منتجك بقصاصات ورق متحركة وعلامات فرشة.',
    deliverable:
      'ملف المهارة كامل (SKILL.md + محرك الرندر Node/FFmpeg + 12 مؤثر صوتي ورقي CC0 + خط عربي Markazi + 7 قوالب جاهزة + سكريبتات فحص الصوت وقص الكروما)',
    highlights: [
      'بتسألك سؤال واحد في كل رسالة وتبني معاك الفكرة والسكريبت من الصفر وتحفظ تقدمك عشان تكمل في أي وقت',
      'شغالة على Claude وكل الأدوات: بتديك برومبتات الصور لـ Gemini / Flow وتقص الخلفية الخضرا أو الماجنتا أوتوماتيك وتراجع الجودة',
      'بتجهزلك سكريبت الفويس بالمشاعر والوقفات لـ ElevenLabs أو Google AI Studio TTS المجاني + برومبت موسيقى Google Gemini (من غير API Keys)',
      'ستايل الكولاج الورقي الكامل: تنيات ورق قطرية، علامات الفرشة الحمرا الجافة، تتابع صور مطبوعة، حماية للوش في النقلات، و12 مؤثر صوتي CC0',
      'بتسلّمك 5 ملفات جاهزة: Reel.mp4 (بموسيقى)، Reel-NoMusic.mp4 (صوت ومؤثرات بس لأصوات التريند)، Preview.mp4، وStoryboard تفاعلي HTML + PNG',
    ],
    demoSteps: [
      'جاوب على الأسئلة سؤال سؤال',
      'جهّز الفويس والموسيقى والصور بالخطوات الجاهزة',
      'استلم الريل 1080p والـ Storyboard جاهز للنشر',
    ],
    examplePrompt:
      'استخدم /paper-cut-reels وساعدني أعمل ريل 25 ثانية بالمصري بستايل الكولاج الورقي لبراندي، لسه معنديش سكريبت ولا فويس ولا صور — امشي معايا سؤال سؤال من الصفر.',
    packageFiles: [
      'SKILL.md',
      'QUICKSTART_AR.md',
      'scripts/motion.cjs',
      'scripts/board.cjs',
      'scripts/extract_props.py',
      'scripts/mix_audio.cjs',
      'assets/sfx/',
      'assets/Markazi-Bold.ttf',
      'references/',
    ],
    skillMdPreview: [
      'name: paper-cut-reels',
      'ستايل الكولاج الورقي الإعلاني — 1080x1920 + Storyboard تفاعلي',
      '1. اسأل سؤال واحد في المرة (براند/شخصي، ألوان، هدف، لهجة، خامات)',
      '2. اكتب سكريبت ريلز خاطف + سكريبت ElevenLabs / Google TTS + برومبت موسيقى Gemini',
      '3. طبّق Track A (توليد مباشر) أو Track B (برومبتات صور + قص كروما + فحص جودة)',
      '4. ركّب تنيات الورق والفرشة الحمرا والمؤثرات وسلّم Reel.mp4 + Reel-NoMusic.mp4 + Storyboard',
    ],
    sortOrder: 4,
    videoSrc: '/videos/paper-cut-reels-demo.mp4',
    videoPoster: '/videos/paper-cut-reels-poster.jpg',
  },
{
    "title": "أثر — قصص ووثائقيات",
    "shortTitle": "أثر",
    "oneLiner": "احكي القصة ورا الحدث بصور أرشيفية وجرايد متحركة.",
    "summary": "ابدأ بحكاية أو سؤال زي «إزاي بدأت أول رحلة طيران؟». أثر بيرتّب الصور والوثائق في مشاهد تقدر تراجعها قبل إخراج الريل.",
    "demoTagline": "احكي القصة ورا الحدث بصور أرشيفية وجرايد متحركة.",
    "id": "vox-reel-studio",
    "fileName": "vox-reel-studio.skill",
    "storagePath": "skills/vox-reel-studio.skill",
    "command": "/vox-reel-studio",
    "videoSrc": "/videos/athar-demo.mp4?v=2",
    "videoPoster": "/videos/athar-poster.jpg?v=2",
    "sortOrder": 50,
    "deliverable": "ملف مهارة أثر",
    "demoSteps": [
        "احكي فكرتك",
        "راجع المشاهد",
        "صدّر الريل"
    ],
    "examplePrompt": "احكي قصة أول رحلة طيران في ريل وثائقي قصير.",
    "highlights": [
        "جريدة متحركة",
        "مراجعة المشاهد قبل التصدير"
    ],
    "packageFiles": [
        "SKILL.md",
        "scripts/render_reel.py"
    ],
    "itemType": "skill",
    "demoVariant": "motion-reel",
    "status": "available",
    "category": "motion",
    "categoryLabel": "موشن وإعلانات",
    "version": "v1.0",
    "bundleSummary": "أثر",
    "skillMdPreview": []
},
  {
    id: 'editorial-motion-studio',
    itemType: 'skill',
    demoVariant: 'motion-reel',
    status: 'available',
    category: 'motion',
    categoryLabel: 'موشن وإعلانات',
    fileName: 'editorial-motion-studio.skill',
    storagePath: 'skills/editorial-motion-studio.skill',
    command: '/editorial-motion-studio',
    version: 'v1.0',
    bundleSummary: 'SKILL.md · محرك 60 FPS بطبقات مستقلة · خط IBM Plex Arabic · قص RGBA · مراجعة متصفح',
    title: 'عمق — بودكاست وحوارات',
    shortTitle: 'عمق',
    oneLiner: 'حوّل مقطع بودكاست أو فكرة لريل سينمائي بطبقات متحركة وإضاءة مركّزة.',
    summary:
      'ابعت لقطة بودكاست أو ابدأ من الصفر. عمق بتمشي معاك بأسئلة بسيطة وتطلّع ريل 60 فريم بطبقات مستقلة، عدّادات وتفرّعات متحركة، وتزامن دقيق مع الصوت.',
    demoTagline: 'حوّل مقطع بودكاست أو فكرة لريل سينمائي بطبقات متحركة وإضاءة مركّزة.',
    deliverable:
      'ملف المهارة كامل (SKILL.md + محرك 60 FPS بطبقات مستقلة + خط IBM Plex Sans Arabic وAlmarai + سكريبت قص RGBA + مراجعة فريم بفريم)',
    highlights: [
      'مناسبة لغير المبرمج بالكامل: بتشتغل بوضعين — إما تدّيها فيديو وتطبّق عليه الموشن، أو تبدأ معاك من الصفر بأسئلة واضحة',
      'لو مفيش تعليق صوتي: بتسألك وبتكتبلك نسختين (Raw Script + Raw Script مع تعبيرات الأداء) مع خطوات 1-2-3 لـ ElevenLabs وGoogle TTS أو تولّدهولك بنفسها',
      'لو أداتك مش بتولّد صور: بتديك حزمة برومبتات جاهزة للنسخ عشان تعمل الصور وترجعها، وتقصّها أوتوماتيك كطبقات شفافة (RGBA)',
      'رندر ناعم 60 FPS بـ IBM Plex Sans Arabic وMotion Blur متزامن مع النقلات، عدّادات أرقام حادة، وتفرّعات عضوية بدون After Effects',
    ],
    demoSteps: [
      'جاوب على الأسئلة أو ابعت الفيديو',
      'جهّز الصوت والصور بالخطوات الجاهزة',
      'استلم الريل 60 FPS جاهز للنشر',
    ],
    examplePrompt:
      'استخدم /editorial-motion-studio وساعدني أعمل ريل بودكاست 30 ثانية بطبقات متحركة وإضاءة سينمائية — ابدأ معايا بالأسئلة من الصفر.',
    packageFiles: [
      'SKILL.md',
      'references/onboarding-questions.md',
      'references/voiceover-guide.md',
      'references/image-prompts-guide.md',
      'references/motion-craft-cookbook.md',
      'scripts/engine_template.js',
      'scripts/render_60fps.py',
      'scripts/extract_rgba.py',
      'scripts/verify_output.py',
      'assets/fonts/',
    ],
    skillMdPreview: [
      'name: editorial-motion-studio',
      'عمق — بودكاست وحوارات بطبقات 60 FPS وIBM Plex Sans Arabic',
      '1. اختار الوضع: طبّق على فيديو جاهز أو ابدأ من الصفر بأسئلة بسيطة',
      '2. جهّز الصوت: Raw Script + Raw Script بالتعبيرات مع خطوات 1-2-3 لـ ElevenLabs / Google TTS أو توليد تلقائي',
      '3. ولّد الصور أو استخدم حزمة البرومبتات + قص RGBA تلقائي بدون خلفية بيضاء',
      '4. صدّر الريل 60 FPS مع Motion Blur متزامن وافحصه قبل التسليم',
    ],
    sortOrder: 60,
    videoSrc: '/videos/omq-demo.mp4',
    videoPoster: '/videos/omq-poster.jpg',
  },
];

export const SKILL_GOALS: Record<string, string> = {
  "akhbari-style": "أغطّي خبر",
  "white-minimal-style": "أشرح فكرة",
  "motion-collage-style": "أعمل ريل سريع",
  "paper-cut-reels": "أعلن عن منتج",
  "vox-reel-studio": "أحكي قصة",
  "editorial-motion-studio": "أحوّل بودكاست لريل"
};
