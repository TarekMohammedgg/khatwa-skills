export type ProviderId = 'chatgpt' | 'claude' | 'antigravity';

export interface ProviderGuideConfig {
  id: ProviderId;
  label: string;
  subtitle: string;
  steps: string[];
  runtimeSummary: string;
  note: string;
}

export interface SkillRuntimeInfo {
  tools: string;
  needsComputerForRender: boolean;
  summary: string;
}

const SKILL_RUNTIME_MAP: Record<string, SkillRuntimeInfo> = {
  'akhbari-style': {
    tools: 'Python + FFmpeg',
    needsComputerForRender: true,
    summary:
      'التركيب وتخطيط السكريبت بيشتغلوا من أي جهاز، وتصدير الفيديو النهائي بيحتاج كمبيوتر عليه Python وFFmpeg.',
  },
  'white-minimal-style': {
    tools: 'Python + FFmpeg',
    needsComputerForRender: true,
    summary:
      'التركيب وتجهيز السكريبت والترجمة من أي جهاز، وتصدير الريل النهائي بيحتاج كمبيوتر عليه Python وFFmpeg.',
  },
  'motion-collage-style': {
    tools: 'Python + Node.js',
    needsComputerForRender: true,
    summary:
      'التركيب والتوجيه من أي جهاز، وتصدير فيديو الموشن كولاج (GPU أو CPU) بيحتاج كمبيوتر عليه Python وNode.js.',
  },
  'paper-cut-reels': {
    tools: 'Node.js + Python + FFmpeg',
    needsComputerForRender: true,
    summary:
      'الأسئلة والسكريبت وبرومبتات الصور والصوت من أي جهاز، وتصدير الريل والـ Storyboard بيحتاج كمبيوتر عليه Node.js وPython وFFmpeg.',
  },
  'vox-reel-studio': {
    tools: 'Python + FFmpeg',
    needsComputerForRender: true,
    summary:
      'التخطيط ومراجعة المشاهد من أي جهاز، وتصدير الريل الوثائقي النهائي بيحتاج كمبيوتر عليه Python وFFmpeg.',
  },
  'editorial-motion-studio': {
    tools: 'Node.js + Python + FFmpeg',
    needsComputerForRender: true,
    summary:
      'الأسئلة والسكريبتات وبرومبتات الصوت والصور من أي جهاز، وتصدير الريل 60 FPS بالطبقات بيحتاج كمبيوتر عليه Node.js وPython وFFmpeg.',
  },
};

export function getSkillRuntimeInfo(skillId: string): SkillRuntimeInfo {
  return (
    SKILL_RUNTIME_MAP[skillId] ?? {
      tools: 'Python / Node.js + FFmpeg',
      needsComputerForRender: true,
      summary:
        'التركيب والتخطيط بيشتغلوا داخل الأداة، وتصدير الفيديو النهائي بالسكريبتات بيحتاج بيئة تشغيل على الكمبيوتر.',
    }
  );
}

/**
 * Manual setup & execution instructions for owned skill downloads.
 * Keep steps manual and honest — exact UI/options vary by provider plan and version.
 */
export const PROVIDER_GUIDES: ProviderGuideConfig[] = [
  {
    id: 'chatgpt',
    label: 'ChatGPT / Codex',
    subtitle: 'في ChatGPT (ويب/تطبيق) أو Codex على الكمبيوتر',
    steps: [
      'حمّل ملف المهارة (.skill) على جهازك — الملف عبارة عن أرشيف ZIP جواه مجلد المهارة وملف التعليمات SKILL.md والسكريبتات.',
      'في ChatGPT (الويب أو التطبيق): افتح محادثة جديدة أو مشروع (Project)، وارفع ملف المهارة أو انسخ محتوى SKILL.md جوه التعليمات. في Codex (الكمبيوتر/CLI): فكّ الملف وحط مجلد المهارة جوه مجلد المهارات (~/.agents/skills أو .agents/skills جوه مشروعك).',
      'ابدأ بجملة البداية اللي تحت عشان المهارة تمشي معاك بالأسئلة وتجهّز السكريبت والصوت والصور ثم الرندر.',
    ],
    runtimeSummary:
      'الفرق بين التركيب والتشغيل: في شات ChatGPT العادي المهارة بتساعدك في الفكرة والسكريبت وبرومبتات الصور والصوت، أما تشغيل سكريبتات تصدير الريل النهائي فبيحتاج Codex على الكمبيوتر (أو بيئة فيها Python/Node وFFmpeg).',
    note: 'التثبيت بيتعمل يدوياً حسب خطتك وإصدار ChatGPT أو Codex عندك، ولو وقفت في أي خطوة ابعتلنا على واتساب وهنكملها معاك.',
  },
  {
    id: 'claude',
    label: 'Claude',
    subtitle: 'في Claude (ويب/ديسكتوب) أو Claude Code على الكمبيوتر',
    steps: [
      'حمّل ملف المهارة (.skill) على جهازك الأول واحفظه في مكان واضح.',
      'في Claude (ويب أو ديسكتوب): افتح Settings ← Capabilities ← Skills واعمل Upload لملف المهارة (أو أرفقه جوه Project لو ميزة Skills مش ظاهرة في خطتك). في Claude Code: فكّ الملف وحط مجلد المهارة جوه ~/.claude/skills أو .claude/skills في مشروعك.',
      'افتح محادثة جديدة وابعت جملة البداية اللي تحت عشان المهارة تبدأ تسألك وتمشي معاك خطوة بخطوة.',
    ],
    runtimeSummary:
      'الفرق بين التركيب والتشغيل: تركيب المهارة بيفعّل طريقة الشغل والأسئلة والبرومبتات فوراً؛ ولتشغيل سكريبتات تصدير الفيديو النهائي هتحتاج Claude Code على الكمبيوتر أو تشغيل الكود في Claude Desktop مع الأدوات المطلوبة.',
    note: 'الخطوات بتتعمل يدوياً، وتوفر رفع الـ Skills أو تشغيل السكريبتات بيعتمد على خطة وإصدار Claude عندك.',
  },
  {
    id: 'antigravity',
    label: 'Antigravity',
    subtitle: 'تركيب مجلد المهارة وتشغيلها مباشرة على الكمبيوتر',
    steps: [
      'حمّل ملف المهارة (.skill) وفكّ الضغط عنه (لو ويندوز ما فتحوش مباشرة، غيّر الامتداد مؤقتاً لـ .zip وفكّه) عشان يطلعلك مجلد المهارة وجواه SKILL.md.',
      'انقل مجلد المهارة يدوياً لمجلد المهارات في Antigravity (جوه مجلد مشروعك أو مجلد المهارات الشخصي)، وبعدها افتح محادثة جديدة.',
      'ابعت فكرتك أو انسخ جملة البداية اللي تحت — المهارة هتبدأ تسألك وتمشي معاك لحد تصدير الريل على جهازك.',
    ],
    runtimeSummary:
      'الفرق بين التركيب والتشغيل: Antigravity شغال على الكمبيوتر وبيقدر يشغّل سكريبتات الرندر مباشرة، بس لازم الأدوات اللي المهارة بتستخدمها (المكتوبة تحت) تكون متثبتة على جهازك عشان تصدير الفيديو يشتغل سليم.',
    note: 'التركيب يدوي بالكامل، ولو احتجت مساعدة في تجهيز Python أو Node أو FFmpeg على جهازك راسلنا على واتساب.',
  },
];

