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
    title: 'مهارة الستايل الإخباري (الدحيح)',
    shortTitle: 'الستايل الإخباري',
    oneLiner: 'بتسألك عن الستايل والهدف، وتطلّعلك ريل خبري بكولاج ورقي وهايلايت ودواير مرسومة — جاهز للنشر.',
    summary:
      'المهارة بتسألك أسئلة الأول وتحدد معاك الستايل والهدف واللون. لو معاك فيديو Raw بتكمّل على طول، ولو معكش Raw بتديك برومبتات للصور، وبرومبت للصوت تستخدمه على ElevenLabs، وترشيح موسيقى ترفعها على Gemini Music — وفي الآخر بتركّب المشاهد والهايلايت وتطلّعلك ريل 9:16 جاهز للنشر، مش ورقة برومبتات.',
    deliverable: 'ملف المهارة كامل (SKILL.md + سكريبتات الرندر + الخط العربي)',
    highlights: [
      'بتبدأ بأسئلة واضحة تحدد الستايل والهدف قبل أي تنفيذ',
      'لو معاك Raw video بتكمل على طول — ولو معكش بتديك برومبتات الصور والصوت لـ ElevenLabs وترشيح موسيقى لـ Gemini Music',
      'كولاج ورقي وهايلايت ودواير مرسومة بتتحرك مع الصوت بمقاس 9:16',
      'بتطلّع الريل جاهز للنشر من غير After Effects ومن غير برنامج مونتاج',
    ],
    demoTagline: 'ريل خبري جاهز للنشر بخطوات واضحة ومن غير برنامج مونتاج',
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
    oneLiner: 'بتحدد معاك الشكل واللون بأسئلة واضحة وتطلّعلك ريل وايت مينيمال نضيف بعناصر وترجمة — جاهز للنشر.',
    summary:
      'المهارة بتسألك سؤال سؤال عشان تحدد الستايل والهدف والترجمة واللون الأساسي. لو معاك فيديو Raw متصور بتكمّل على طول وتبني بين لقطاتك مشاهد بيضاء نضيفة بعناصر ودايرة ملونة وترجمة مظبوطة؛ ولو معكش Raw بتديك برومبتات الصور والصوت لـ ElevenLabs وترشيح موسيقى لـ Gemini Music وتكمّل لحد ما تستلم الريل 9:16 جاهز للنشر.',
    deliverable: 'ملف المهارة كامل (SKILL.md + سكريبتات الرندر + الخط العربي)',
    highlights: [
      'بتسألك سؤال ورا التاني عشان تحدد الشكل والترجمة واللون قبل التنفيذ',
      'لو معاك فيديو Raw بتكمل عليه على طول، ولو معكش بتديك برومبتات الصور وElevenLabs وموسيقى Gemini Music',
      'وضعين: لقطاتك وبينها موشن، أو موشن كامل بترجمة عربي أو عربي وإنجليزي',
      'النتيجة ريل 9:16 جاهز للنشر — مش مجرد برومبتات',
    ],
    demoTagline: 'ريل وايت مينيمال نضيف جاهز للنشر بخطوات واضحة',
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
    title: 'مهارة الموشن كولاج (Motion Collage)',
    shortTitle: 'الموشن كولاج',
    oneLiner:
      'بتسألك عن الستايل والهدف، وتطلّعلك ريل موشن كولاج بطبقات مستقلة ومؤثرات صوتية — جاهز للنشر.',
    summary:
      'المهارة بتسألك أسئلة الأول تحدد بيها الفكرة والستايل والهدف. لو معاك Raw video أو فويس جاهز بتكمّل على طول، ولو معكش Raw بتديك برومبتات للصور، وبرومبت للصوت تستخدمه على ElevenLabs، وترشيح موسيقى ترفعها على Gemini Music — وبعدين تبني المشاهد بطبقات مستقلة وانتقالات مختلفة ومؤثرات صوتية وتطلّعلك ريل 9:16 جاهز للنشر.',
    deliverable:
      'ملف المهارة كامل (SKILL.md + محرك الرندر GPU وCPU + 8 مؤثرات صوتية + الخط العربي + القوالب)',
    highlights: [
      'بتبدأ بأسئلة واضحة عن الستايل والهدف وترتيب المشاهد قبل التنفيذ',
      'لو معاك Raw بتكمل على طول، ولو معكش بتديك برومبتات الصور والصوت على ElevenLabs وترشيح موسيقى لـ Gemini Music',
      'طبقات مستقلة في كل مشهد وانتقالات متنوعة + 8 مؤثرات صوتية بتركب مع الحركة',
      'بتطلّع الريل جاهز للنشر على كارت شاشة (GPU) أو بدون كارت شاشة (CPU) من غير After Effects',
    ],
    demoTagline: 'ريل موشن كولاج جاهز للنشر بطبقات مستقلة ومؤثرات صوتية',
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
    title: 'مهارة الكولاج الورقي (Paper Cut Reels)',
    shortTitle: 'الكولاج الورقي',
    oneLiner:
      'بتسألك سؤال ورا التاني وتطلّعلك ريل إعلاني بستايل الكولاج الورقي وتنيات الورق وعلامات الفرشة الحمرا — جاهز للنشر 9:16 من غير After Effects.',
    summary:
      'حتى لو معندكش أي خبرة في المونتاج أو البرومبتس ولا عندك سكريبت أو فويس أو صور — المهارة بتمشي معاك سؤال واحد في كل رسالة بلهجتك (مصري / فصحى / إنجليزي): تكتبلك سكريبت ريلز خاطف، تجهزلك سكريبت الفويس بالمشاعر والوقفات لـ ElevenLabs أو Google TTS المجاني (من غير ما تطلب منك API Keys)، وتديك برومبت الموسيقى لـ Google Gemini / Flow Music، وبرومبتات الصور (حتى لو شغال على Claude!) وتقص الخلفية الخضرا أوتوماتيك وتراجع الجودة — وفي الآخر تبنيلك مشاهد كولاج ورقي بطبقات مستقلة، تنيات ورق، علامات فرشة جافة (×)، حماية للوش في الانتقالات، و12 مؤثر صوتي ورقي أصلي، وتسلّمك الريل جاهز للنشر بنسختين (بموسيقى ومن غير موسيقى) + لوحة Storyboard تفاعلية.',
    deliverable:
      'ملف المهارة كامل (SKILL.md + محرك الرندر Node/FFmpeg + 12 مؤثر صوتي ورقي CC0 + خط عربي Markazi + 7 قوالب جاهزة + سكريبتات فحص الصوت وقص الكروما)',
    highlights: [
      'بتسألك سؤال واحد في كل رسالة وتبني معاك الفكرة والسكريبت من الصفر وتحفظ تقدمك عشان تكمل في أي وقت',
      'شغالة على Claude وكل الأدوات: بتديك برومبتات الصور لـ Gemini / Flow وتقص الخلفية الخضرا أو الماجنتا أوتوماتيك وتراجع الجودة',
      'بتجهزلك سكريبت الفويس بالمشاعر والوقفات لـ ElevenLabs أو Google AI Studio TTS المجاني + برومبت موسيقى Google Gemini (من غير API Keys)',
      'ستايل الكولاج الورقي الكامل: تنيات ورق قطرية، علامات الفرشة الحمرا الجافة، تتابع صور مطبوعة، حماية للوش في النقلات، و12 مؤثر صوتي CC0',
      'بتسلّمك 5 ملفات جاهزة: Reel.mp4 (بموسيقى)، Reel-NoMusic.mp4 (صوت ومؤثرات بس لأصوات التريند)، Preview.mp4، وStoryboard تفاعلي HTML + PNG',
    ],
    demoTagline: 'ريل كولاج ورقي 9:16 جاهز للنشر بتنيات ورق وعلامات فرشة حمرا وStoryboard تفاعلي',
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
];

