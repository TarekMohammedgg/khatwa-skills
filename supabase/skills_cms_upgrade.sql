-- ============================================================================
-- Khatwa Skills — Dynamic Skills & AI Assets CMS Upgrade ("khatwa tools")
-- Adds full metadata, item_type (skill, prompt, workflow, visual-kit, template),
-- storage_path for private Storage files, and backfills existing 6 skills.
-- ============================================================================

alter table public.skills
  add column if not exists item_type text not null default 'skill',
  add column if not exists category_label text not null default 'موشن وإعلانات',
  add column if not exists short_title text not null default '',
  add column if not exists one_liner text not null default '',
  add column if not exists summary text not null default '',
  add column if not exists deliverable text not null default 'ملف جاهز للتحميل الفوري',
  add column if not exists demo_variant text not null default 'motion-reel',
  add column if not exists demo_tagline text not null default '',
  add column if not exists demo_steps jsonb not null default '["ارفع الملف", "اكتب فكرتك", "استلم النتيجة"]'::jsonb,
  add column if not exists example_prompt text not null default '',
  add column if not exists highlights jsonb not null default '[]'::jsonb,
  add column if not exists package_files jsonb not null default '[]'::jsonb,
  add column if not exists skill_md_preview jsonb not null default '[]'::jsonb,
  add column if not exists storage_path text,
  add column if not exists sort_order integer not null default 100,
  add column if not exists updated_at timestamptz not null default now();

-- Allow flexible item types for Skills, Prompts, Workflows, Video/Visual Kits, Templates
alter table public.skills drop constraint if exists skills_item_type_check;
alter table public.skills add constraint skills_item_type_check
  check (item_type in ('skill', 'prompt', 'workflow', 'visual-kit', 'template'));

-- Backfill full metadata for the 6 seeded catalog skills
update public.skills set
  item_type = 'skill',
  category = 'motion',
  category_label = 'موشن وإعلانات',
  short_title = 'الموشن والريلز',
  one_liner = 'بتحوّل فكرتك في سطرين لسيناريو ومشاهد موشن جاهزة للريلز.',
  summary = 'بتحوّل فكرتك اللي كتبتها لسكريبت بصري ومشاهد موشن مظبوطة وإيقاع حركة شيك جاهز ينزل ريلز في دقايق.',
  deliverable = 'ملف المهارة + قوالب مشاهد جاهزة',
  demo_variant = 'motion-reel',
  demo_tagline = 'من فكرة في سطرين لفيديو موشن جاهز للنشر',
  demo_steps = '["اكتب الفكرة", "ظبط المشاهد", "طلّع الريل"]'::jsonb,
  example_prompt = 'اعملّي ريل موشن 15 ثانية لإعلان براند ملابس شبابي بالهوك والعرض النهائي.',
  highlights = '["بتكتبلك سيناريو ومشاهد موشن كاملة", "توقيت حركة وإيقاع بصري لايق على الريلز", "تصدير جاهز على طول للنشر أو التعديل"]'::jsonb,
  package_files = '["SKILL.md", "templates/reel-15s-hook.json", "templates/kinetic-arabic-type.tsx", "references/pacing-rules.md"]'::jsonb,
  skill_md_preview = '["name: khatwa-motion-reel", "role: Arabic Motion & Short-Form Reel Director", "1. افتح بهوك بصري وحركي في أول 2.5 ثانية", "2. وزّع المشاهد على 3 إيقاعات (هوك → قيمة → CTA)", "3. استخدم خطوط عربي RTL واضحة وتباين عالي للموبايل"]'::jsonb,
  sort_order = 10,
  updated_at = now()
where id = 'motion-studio';

update public.skills set
  item_type = 'skill',
  category = 'web',
  category_label = 'صفحات هبوط',
  short_title = 'صفحات الهبوط',
  one_liner = 'بتبني وتكتب صفحة هبوط كاملة بهيكلة بيع ودفع مصري مباشر.',
  summary = 'بتبني وتكتبلك صفحة هبوط بتقنع وبتبيع، بهوية مظبوطة وترتيب أقسام ذكي وأزرار دفع واضحة للسوق المصري.',
  deliverable = 'ملف المهارة + هيكل بيع جاهز',
  demo_variant = 'landing-craft',
  demo_tagline = 'صفحة هبوط كاملة بهوية قوية وترتيب بيع بجد',
  demo_steps = '["حدّد العرض", "ظبط الهوية", "ارفع وبيع"]'::jsonb,
  example_prompt = 'ابني صفحة هبوط لكورس تصوير بالموبايل بسعر 600 ج.م ودفع فودافون كاش.',
  highlights = '["ترتيب أقسام إقناع وبيع من غير رغي", "ظبط خطوط عربي RTL وتباين ألوان مريح", "جاهزة للدفع بفودافون كاش وإنستا باي وواتساب"]'::jsonb,
  package_files = '["SKILL.md", "templates/egypt-checkout-section.tsx", "references/arabic-copy-structure.md", "references/mobile-390-checklist.md"]'::jsonb,
  skill_md_preview = '["name: khatwa-landing-craft", "role: Conversion-First Arabic Landing Page Builder", "1. ابدأ بعرض القيمة والـ CTA واضحين في أول شاشة", "2. اعرض الدليل والفايدة بدون رغي أو كروت متداخلة", "3. قفّل ببلوك دفع مصري مباشر (كاش / إنستا باي / واتساب)"]'::jsonb,
  sort_order = 20,
  updated_at = now()
where id = 'landing-craft';

update public.skills set
  item_type = 'skill',
  category = 'brand',
  category_label = 'هوية وبراند',
  short_title = 'الهوية البصرية',
  one_liner = 'بتطلعلك باليت ألوان وخطوط وقواعد براند موحّدة في دقائق.',
  summary = 'بتطلعلك باليت ألوان مظبوطة، واختيار خطوط، وقواعد استخدام، ونبرة براند واضحة تشتغل بيها في كل حتة.',
  deliverable = 'ملف المهارة + قوالب دليل الهوية',
  demo_variant = 'brand-system',
  demo_tagline = 'نظام هوية واحد يوحّد شكل شغلك في كل حتة',
  demo_steps = '["افهم البراند", "طلّع النظام", "طبّق على طول"]'::jsonb,
  example_prompt = 'طلّعلي نظام هوية كامل (ألوان + خطوط + نبرة صوت) لبراند قهوة مختصة في القاهرة.',
  highlights = '["نظام ألوان متناسق وجاهز تشتغل بيه على طول", "قواعد خطوط متناسقة للموبايل والديسكتوب", "تطبيق سريع على بوستات وصفحات البراند"]'::jsonb,
  package_files = '["SKILL.md", "templates/brand-tokens.css", "references/arabic-font-pairings.md", "references/contrast-audit.md"]'::jsonb,
  skill_md_preview = '["name: khatwa-brand-system", "role: Brand Art Director & Design Token Architect", "1. حدّد شخصية البراند والجمهور المستهدف في 3 جمل", "2. استخرج باليت ألوان متوازنة مع نسب تباين AA/AAA", "3. ولّد ملف Tokens جاهز للاستخدام في الموقع والسوشال"]'::jsonb,
  sort_order = 30,
  updated_at = now()
where id = 'brand-direction';

update public.skills set
  item_type = 'prompt',
  category = 'motion',
  category_label = 'موشن وإعلانات',
  short_title = 'سكريبت وإعلانات',
  one_liner = 'هوك إعلاني لأول 3 ثواني وتقسيمة لقطات للريلز الممولة.',
  summary = 'بتجهّزلك هوك يشد العين في أول 3 ثواني، وتوزيع لقطات، وكلام إعلاني بيبيع للريلز والإعلانات الممولة.',
  deliverable = 'هتتضاف للباقة ببلاش أول ما تجهز',
  demo_variant = 'ad-storyboard',
  demo_tagline = 'قريب في الباقة — سكريبت إعلاني ولقطات محسوبة بالثانية',
  demo_steps = '["الهوك الأول", "ترتيب اللقطات", "قفل بالعرض"]'::jsonb,
  example_prompt = 'اكتبلي 3 هوكات وستوري بورد 20 ثانية لإعلان ميتا لعيادة أسنان في المعادي.',
  highlights = '["هوك إعلاني يوقف السكرول من أول ثانية", "تقسيمة لقطات واضحة للتصوير أو الموشن", "بتنزلك تلقائي في تحديثات الباقة ببلاش"]'::jsonb,
  package_files = '["SKILL.md", "templates/ugc-hook-formulas.md", "templates/shotlist-table.md"]'::jsonb,
  skill_md_preview = '["name: khatwa-ad-storyboard (coming soon)", "role: Performance Ad Script & Shotlist Director", "1. اكتب 3 بدائل للهوك في أول 3 ثواني حسب نوع الجمهور", "2. قسّم السكريبت لجدول (الثانية · الصورة · الصوت · النص)", "3. اختم بعرض مباشر وخطوة تواصل واضحة على واتساب"]'::jsonb,
  sort_order = 40,
  updated_at = now()
where id = 'ad-storyboard';

update public.skills set
  item_type = 'workflow',
  category = 'content',
  category_label = 'محتوى وتسعير',
  short_title = 'محتوى السوشال',
  one_liner = 'بتبني خطة شهر كاملة من البوستات والكاروسيل باللهجة المصرية.',
  summary = 'بتجهّزلك أفكار بوستات، وكابشنز بيع طبيعية بالمصري، وتقسيمة سلايدات كاروسيل تقدر تصمّمها أو تسلّمها لعميلك فوراً.',
  deliverable = 'هتتضاف للباقة ببلاش أول ما تجهز',
  demo_variant = 'brand-system',
  demo_tagline = 'قريب في الباقة — خطة محتوى كاملة وكاروسيل جاهز للتصميم',
  demo_steps = '["افهم الجمهور", "خطط الشهر", "اكتب السلايدات"]'::jsonb,
  example_prompt = 'اعملّي خطة 12 بوست وكاروسيل لشهر كامل لبراند ملابس أونلاين في مصر.',
  highlights = '["خطة محتوى شهرية مترتبة حسب هدف الصفحة", "كابشنز طبيعية بالمصري بعيد عن كلام الروبوتات", "بتتضاف لحسابك تلقائي في تحديثات الباقة"]'::jsonb,
  package_files = '["SKILL.md", "templates/monthly-content-grid.md", "references/egyptian-copy-tone.md"]'::jsonb,
  skill_md_preview = '["name: khatwa-social-content (coming soon)", "role: Egyptian Social Media Strategist & Carousel Writer", "1. وزّع المحتوى (قيمة · إثبات · عرض بيعي)", "2. اكتب عناوين سلايدات قصيرة ومباشرة للموبايل", "3. اختم كل بوست بسؤال تفاعلي أو خطوة DM واضحة"]'::jsonb,
  sort_order = 50,
  updated_at = now()
where id = 'social-content-kit';

update public.skills set
  item_type = 'template',
  category = 'content',
  category_label = 'محتوى وتسعير',
  short_title = 'عروض وتسعير',
  one_liner = 'بتكتبلك عرض سعر احترافي وباقات شغل تقفل بيها العميل أسرع.',
  summary = 'بتساعدك تقدّم شغلك بشكل احترافي للعملاء في مصر والخليج بباقات واضحة وجدول تسليم ورسالة متابعة مقنعة.',
  deliverable = 'هتتضاف للباقة ببلاش أول ما تجهز',
  demo_variant = 'landing-craft',
  demo_tagline = 'قريب في الباقة — قدّم عرض سعر شيك يقفّل الصفقة من أول مرة',
  demo_steps = '["افهم المشروع", "قسّم الباقات", "ابعت العرض"]'::jsonb,
  example_prompt = 'جهّزلي عرض سعر لعميل مطعم محتاج 8 ريلز وهوية بصرية لمدة شهر.',
  highlights = '["هيكل عرض سعر جاهز ومرتب للعملاء", "تقسيمة باقات وتسليمات واضحة تمنع الخلاف", "بتنزلك ببلاش أول ما تترفع في الباقة"]'::jsonb,
  package_files = '["SKILL.md", "templates/proposal-3-tiers.md", "references/whatsapp-followup.md"]'::jsonb,
  skill_md_preview = '["name: khatwa-client-proposal (coming soon)", "role: Freelance Proposal & Scope Architect", "1. لخّص مشكلة العميل والنتيجة المطلوبة في 3 سطور", "2. قدّم 3 باقات واضحة (أساسية · موصى بها · كاملة)", "3. حدّد مواعيد التسليم وشروط التعديل بوضوح"]'::jsonb,
  sort_order = 60,
  updated_at = now()
where id = 'client-proposal';

grant all on table public.skills to service_role;
grant select on table public.skills to anon, authenticated;
notify pgrst, 'reload schema';
