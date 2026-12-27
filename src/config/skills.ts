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
];
