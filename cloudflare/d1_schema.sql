-- ============================================================================
-- Khatwa Skills — Cloudflare D1 (SQLite) Schema & Initial 3 Skills Seed
-- Database: khatwa-skills-db
-- ============================================================================

CREATE TABLE IF NOT EXISTS buyers (
  id TEXT PRIMARY KEY,
  phone TEXT NOT NULL,
  access_code TEXT NOT NULL UNIQUE,
  full_name TEXT,
  plan TEXT NOT NULL DEFAULT 'selected-skills',
  status TEXT NOT NULL DEFAULT 'active' CHECK (status IN ('active', 'revoked')),
  notes TEXT,
  created_at TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ', 'now')),
  last_verified_at TEXT
);

CREATE UNIQUE INDEX IF NOT EXISTS buyers_active_phone_uidx
  ON buyers (phone)
  WHERE status = 'active';

CREATE INDEX IF NOT EXISTS buyers_phone_code_idx
  ON buyers (phone, access_code)
  WHERE status = 'active';

CREATE TABLE IF NOT EXISTS payment_requests (
  id TEXT PRIMARY KEY,
  buyer_name TEXT,
  phone TEXT NOT NULL,
  payment_method TEXT NOT NULL DEFAULT 'vodafone_cash'
    CHECK (payment_method IN ('vodafone_cash', 'instapay')),
  amount_egp INTEGER NOT NULL DEFAULT 250,
  receipt_path TEXT,
  transfer_ref TEXT,
  source TEXT NOT NULL DEFAULT 'whatsapp'
    CHECK (source IN ('whatsapp', 'website')),
  status TEXT NOT NULL DEFAULT 'pending'
    CHECK (status IN ('pending', 'approved', 'rejected')),
  buyer_id TEXT REFERENCES buyers(id) ON DELETE SET NULL,
  notes TEXT,
  created_at TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ', 'now')),
  reviewed_at TEXT
);

CREATE INDEX IF NOT EXISTS payment_requests_status_idx
  ON payment_requests (status, created_at DESC);

CREATE INDEX IF NOT EXISTS payment_requests_phone_idx
  ON payment_requests (phone);

CREATE TABLE IF NOT EXISTS skills (
  id TEXT PRIMARY KEY,
  item_type TEXT NOT NULL DEFAULT 'skill'
    CHECK (item_type IN ('skill', 'prompt', 'workflow', 'visual-kit', 'template')),
  demo_variant TEXT NOT NULL DEFAULT 'motion-reel',
  status TEXT NOT NULL DEFAULT 'available'
    CHECK (status IN ('available', 'coming-soon')),
  category TEXT NOT NULL DEFAULT 'motion',
  category_label TEXT NOT NULL DEFAULT 'موشن وإعلانات',
  file_name TEXT NOT NULL UNIQUE,
  storage_path TEXT,
  command TEXT NOT NULL DEFAULT '/khatwa',
  version TEXT NOT NULL DEFAULT 'v1.0',
  title TEXT NOT NULL,
  short_title TEXT NOT NULL DEFAULT '',
  one_liner TEXT NOT NULL DEFAULT '',
  summary TEXT NOT NULL DEFAULT '',
  deliverable TEXT NOT NULL DEFAULT 'ملف جاهز للتحميل الفوري',
  demo_tagline TEXT NOT NULL DEFAULT '',
  demo_steps TEXT NOT NULL DEFAULT '["ارفع الملف","اكتب فكرتك","استلم النتيجة"]',
  example_prompt TEXT NOT NULL DEFAULT '',
  highlights TEXT NOT NULL DEFAULT '[]',
  package_files TEXT NOT NULL DEFAULT '[]',
  skill_md_preview TEXT NOT NULL DEFAULT '[]',
  video_src TEXT,
  video_poster TEXT,
  sort_order INTEGER NOT NULL DEFAULT 100,
  created_at TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ', 'now')),
  updated_at TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ', 'now'))
);

CREATE TABLE IF NOT EXISTS download_logs (
  id TEXT PRIMARY KEY,
  buyer_id TEXT NOT NULL REFERENCES buyers(id) ON DELETE CASCADE,
  file_name TEXT NOT NULL,
  downloaded_at TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ', 'now'))
);

CREATE INDEX IF NOT EXISTS download_logs_buyer_idx
  ON download_logs (buyer_id, downloaded_at DESC);

CREATE TABLE IF NOT EXISTS payment_request_skills (
  payment_request_id TEXT NOT NULL REFERENCES payment_requests(id) ON DELETE CASCADE,
  skill_id TEXT NOT NULL REFERENCES skills(id) ON DELETE RESTRICT,
  PRIMARY KEY (payment_request_id, skill_id)
);

CREATE INDEX IF NOT EXISTS payment_request_skills_skill_idx
  ON payment_request_skills (skill_id);

CREATE TABLE IF NOT EXISTS buyer_skills (
  buyer_id TEXT NOT NULL REFERENCES buyers(id) ON DELETE CASCADE,
  skill_id TEXT NOT NULL REFERENCES skills(id) ON DELETE RESTRICT,
  source_payment_id TEXT REFERENCES payment_requests(id) ON DELETE SET NULL,
  grant_source TEXT NOT NULL DEFAULT 'payment'
    CHECK (grant_source IN ('payment', 'grandfather')),
  granted_at TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ', 'now')),
  PRIMARY KEY (buyer_id, skill_id)
);

CREATE INDEX IF NOT EXISTS buyer_skills_skill_idx
  ON buyer_skills (skill_id);

CREATE TABLE IF NOT EXISTS entitlement_migrations (
  name TEXT PRIMARY KEY,
  applied_at TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ', 'now'))
);

-- Fresh schema starts past cutover ONLY when no buyers exist yet,
-- so an existing DB is never skipped before migration 001 grandfathers active buyers.
INSERT OR IGNORE INTO entitlement_migrations (name)
SELECT '2026_cutover_grandfather_5_skills'
WHERE NOT EXISTS (SELECT 1 FROM buyers);

-- Seed the 3 ready skills matching src/config/skills.ts
INSERT INTO skills (
  id, item_type, demo_variant, status, category, category_label,
  file_name, storage_path, command, version, title, short_title,
  one_liner, summary, deliverable, demo_tagline, demo_steps,
  example_prompt, highlights, package_files, skill_md_preview,
  video_src, video_poster, sort_order
) VALUES
(
  'akhbari-style',
  'skill',
  'motion-reel',
  'available',
  'motion',
  'موشن وإعلانات',
  'akhbari-style.skill',
  NULL,
  '/akhbari-style',
  'v1.0',
  'مهارة الستايل الإخباري (الدحيح)',
  'الستايل الإخباري',
  'بتحوّل الفويس أو الفيديو والسكريبت لفيديو خبري بكولاج ورقي وهايلايت ودواير مرسومة، من غير After Effects.',
  'ابعت الفيديو أو الفويس أوفر والسكريبت مكتوب، والمهارة بتسألك عن الهدف واللون واللوجو والمقاس، وبعدين تبني مشاهد كولاج ورقي: عناوين على قصاصات، هايلايت أصفر، دواير حمرا مرسومة بالإيد، وخرايط وصور بتظهر مع صوتك كلمة كلمة. النتيجة فيديو ريلز 9:16 جاهز للنشر، زي الفيديو اللي شايفه هنا بالظبط.',
  'ملف المهارة كامل (SKILL.md + سكريبتات الرندر + الخط العربي)',
  'فيديو خبري كامل من فويس وسكريبت، من غير برنامج مونتاج',
  '["ابعت الفويس والسكريبت","وافق على خطة المشاهد","استلم الريل جاهز"]',
  'عندي فويس أوفر 20 ثانية وسكريبت إعلان لبراندي، اعمله بالستايل الإخباري بهايلايت أصفر.',
  '["مدخلاتك: فيديو أو فويس + سكريبت مكتوب + صورك أو لوجوك لو عندك","كولاج ورقي وهايلايت ودواير مرسومة بتتحرك مع الصوت","مقاس ريلز 9:16 افتراضيًا، واللون الأساسي قابل للتغيير","من غير After Effects ومن غير برنامج مونتاج — كتابة وتنفيذ بالكود"]',
  '["SKILL.md","scripts/render.py","scripts/cut_sheet.py","references/plan.md"]',
  '["name: akhbari-style","الاستايل الاخباري — news collage video, code only","1. اسأل عن الفيديو/الفويس والسكريبت والهدف واللون في رسالة واحدة","2. مشهد لكل جملة، عناصر بتظهر مع الصوت","3. عناوين قصيرة على قصاصات ورق وهايلايت على الكلمة المهمة"]',
  '/videos/akhbari-style-demo.mp4?v=2',
  '/videos/akhbari-style-poster.jpg?v=2',
  10
),
(
  'white-minimal-style',
  'skill',
  'motion-reel',
  'available',
  'motion',
  'موشن وإعلانات',
  'white-minimal-style.skill',
  NULL,
  '/white-minimal-style',
  'v1.0',
  'مهارة الوايت مينيمال (White Minimal)',
  'الوايت مينيمال',
  'مونتاج أبيض نضيف لفيديوك المتحدث: موشن فيه عمق ودواير ملونة وعناصر حقيقية وترجمة عربي.',
  'ابعت فيديوك المتصور، والمهارة بتسألك سؤال سؤال: لقطاتك وبينها موشن ولا موشن كله؟ ترجمة عربي بس ولا عربي وإنجليزي؟ وإيه اللون الأساسي؟ وبعدين تبني مشاهد بيضاء فيها عمق، دايرة ملونة ورا كل عنصر حقيقي، والكلمة المهمة بنفس اللون، وترجمة نضيفة فوق راسك في لقطاتك. النتيجة ريلز 9:16 جاهز، زي الفيديو اللي شايفه هنا.',
  'ملف المهارة كامل (SKILL.md + سكريبتات الرندر + الخط العربي)',
  'فيديوك المتحدث بمونتاج أبيض نضيف وعناصر بتشرح كلامك',
  '["ابعت الفيديو المتصور","جاوب على أسئلة الستايل","استلم الريل جاهز"]',
  'ده فيديو متحدث 30 ثانية، اعمله وايت مينيمال بلون برتقالي وترجمة عربي بس.',
  '["مدخلاتك: فيديو متحدث متصور، والباقي أسئلة بسيطة واحد ورا التاني","وضعين: لقطاتك وبينها موشن، أو موشن كامل من غير لقطات","ترجمة عربي أو عربي وإنجليزي، ولون أساسي من اختيارك","عناصر حقيقية ملونة ودايرة ورا كل عنصر، وكل مشهد شكله مختلف"]',
  '["SKILL.md","scripts/render.py","scripts/words.py","fonts/"]',
  '["name: white-minimal-style","مونتاج white minimal لفيديو متحدث تسويقي، ريلز 9:16","1. اسأل سؤال واحد في المرة: الشكل، الترجمة، اللون","2. عنصرين في المشهد ودايرة ملونة ورا كل عنصر","3. ترجمة بيضاء نضيفة والكلمة المهمة بلونك"]',
  '/videos/white-minimal-demo.mp4',
  '/videos/white-minimal-poster.jpg',
  20
),
(
  'motion-collage-style',
  'skill',
  'motion-reel',
  'available',
  'motion',
  'موشن وإعلانات',
  'motion-collage-style.skill',
  'skills/motion-collage-style.skill',
  '/motion-collage-style',
  'v1.0',
  'مهارة الموشن كولاج (Motion Collage)',
  'الموشن كولاج',
  'بتحوّل الفويس أوفر والسكريبت لريلز موشن كولاج سينمائي بطبقات مستقلة، كاميرا 3D، ومؤثرات صوتية — من غير After Effects.',
  'ابعت الفويس أوفر والسكريبت، والمهارة بتشتغل معاك خطوة بخطوة: تفريغ صوتي بكلمة كلمة، خطة مشاهد بطبقات مستقلة (خلفية + عناصر + كولاج + نص)، انتقالات مختلفة بين كل مشهد والتاني، ألوان وخط عربي متظبطين، ومؤثرات صوتية راكبة على الحركة. النتيجة ريل 9:16 سينمائي جاهز للنشر على 60 فريم، زي الفيديو اللي شايفه هنا بالظبط.',
  'ملف المهارة كامل (SKILL.md + محرك الرندر GPU وCPU + 8 مؤثرات صوتية + الخط العربي + القوالب)',
  'ريل موشن كولاج سينمائي بطبقات مستقلة ومؤثرات صوتية، من غير After Effects',
  '["ابعت الفويس والسكريبت","وافق على خطة المشاهد","استلم الريل جاهز"]',
  'عندي فويس أوفر 30 ثانية وسكريبت ريل، اعمله بموشن كولاج سينمائي بطبقات مستقلة ومؤثرات صوتية.',
  '["مدخلاتك: فويس أوفر أو فيديو + سكريبت مكتوب (واختياري: لوجو أو صور براندك)","طبقات مستقلة في كل مشهد (خلفية + كولاج + عناصر + نص) بحركة ناعمة وعمق 3D","انتقالات متنوعة بين المشاهد + 8 مؤثرات صوتية جاهزة بتتركب مع الحركة تلقائيًا","شغالة على كارت شاشة (GPU) أو بدون كارت شاشة (CPU) ومن غير After Effects"]',
  '["SKILL.md","templates/engine.py","templates/engine_cpu.py","assets/sfx/","assets/fonts/"]',
  '["name: motion-collage-style","موشن كولاج سينمائي — editorial collage reels, GPU + CPU","1. فرّغ الصوت بالتوقيتات واسأل عن الستايل والألوان","2. ابني كل مشهد بطبقات مستقلة وانتقال مختلف عن اللي قبله","3. ركّب المؤثرات الصوتية وافحص النتيجة قبل التسليم"]',
  '/videos/motion-collage-style-demo.mp4',
  '/videos/motion-collage-style-poster.jpg',
  30
),
(
  'paper-cut-reels',
  'skill',
  'motion-reel',
  'available',
  'motion',
  'موشن وإعلانات',
  'paper-cut-reels.skill',
  'skills/paper-cut-reels.skill',
  '/paper-cut-reels',
  'v1.0',
  'مهارة الكولاج الورقي (Paper Cut Reels)',
  'الكولاج الورقي',
  'بتسألك سؤال ورا التاني وتطلّعلك ريل إعلاني بستايل الكولاج الورقي وتنيات الورق وعلامات الفرشة الحمرا — جاهز للنشر 9:16 من غير After Effects.',
  'حتى لو معندكش أي خبرة في المونتاج أو البرومبتس ولا عندك سكريبت أو فويس أو صور — المهارة بتمشي معاك سؤال واحد في كل رسالة بلهجتك (مصري / فصحى / إنجليزي): تكتبلك سكريبت ريلز خاطف، تجهزلك سكريبت الفويس بالمشاعر والوقفات لـ ElevenLabs أو Google TTS المجاني (من غير ما تطلب منك API Keys)، وتديك برومبت الموسيقى لـ Google Gemini / Flow Music، وبرومبتات الصور (حتى لو شغال على Claude!) وتقص الخلفية الخضرا أوتوماتيك وتراجع الجودة — وفي الآخر تبنيلك مشاهد كولاج ورقي بطبقات مستقلة، تنيات ورق، علامات فرشة جافة (×)، حماية للوش في الانتقالات، و12 مؤثر صوتي ورقي أصلي، وتسلّمك الريل جاهز للنشر بنسختين (بموسيقى ومن غير موسيقى) + لوحة Storyboard تفاعلية.',
  'ملف المهارة كامل (SKILL.md + محرك الرندر Node/FFmpeg + 12 مؤثر صوتي ورقي CC0 + خط عربي Markazi + 7 قوالب جاهزة + سكريبتات فحص الصوت وقص الكروما)',
  'ريل كولاج ورقي 9:16 جاهز للنشر بتنيات ورق وعلامات فرشة حمرا وStoryboard تفاعلي',
  '["جاوب على الأسئلة سؤال سؤال","جهّز الفويس والموسيقى والصور بالخطوات الجاهزة","استلم الريل 1080p والـ Storyboard جاهز للنشر"]',
  'استخدم /paper-cut-reels وساعدني أعمل ريل 25 ثانية بالمصري بستايل الكولاج الورقي لبراندي، لسه معنديش سكريبت ولا فويس ولا صور — امشي معايا سؤال سؤال من الصفر.',
  '["بتسألك سؤال واحد في كل رسالة وتبني معاك الفكرة والسكريبت من الصفر وتحفظ تقدمك عشان تكمل في أي وقت","شغالة على Claude وكل الأدوات: بتديك برومبتات الصور لـ Gemini / Flow وتقص الخلفية الخضرا أو الماجنتا أوتوماتيك وتراجع الجودة","بتجهزلك سكريبت الفويس بالمشاعر والوقفات لـ ElevenLabs أو Google AI Studio TTS المجاني + برومبت موسيقى Google Gemini (من غير API Keys)","ستايل الكولاج الورقي الكامل: تنيات ورق قطرية، علامات الفرشة الحمرا الجافة، تتابع صور مطبوعة، حماية للوش في النقلات، و12 مؤثر صوتي CC0","بتسلّمك 5 ملفات جاهزة: Reel.mp4 (بموسيقى)، Reel-NoMusic.mp4 (صوت ومؤثرات بس لأصوات التريند)، Preview.mp4، وStoryboard تفاعلي HTML + PNG"]',
  '["SKILL.md","QUICKSTART_AR.md","scripts/motion.cjs","scripts/board.cjs","scripts/extract_props.py","scripts/mix_audio.cjs","assets/sfx/","assets/Markazi-Bold.ttf","references/"]',
  '["name: paper-cut-reels","ستايل الكولاج الورقي الإعلاني — 1080x1920 + Storyboard تفاعلي","1. اسأل سؤال واحد في المرة (براند/شخصي، ألوان، هدف، لهجة، خامات)","2. اكتب سكريبت ريلز خاطف + سكريبت ElevenLabs / Google TTS + برومبت موسيقى Gemini","3. طبّق Track A (توليد مباشر) أو Track B (برومبتات صور + قص كروما + فحص جودة)","4. ركّب تنيات الورق والفرشة الحمرا والمؤثرات وسلّم Reel.mp4 + Reel-NoMusic.mp4 + Storyboard"]',
  '/videos/paper-cut-reels-demo.mp4',
  '/videos/paper-cut-reels-poster.jpg',
  40
)
ON CONFLICT(id) DO UPDATE SET
  title = excluded.title,
  short_title = excluded.short_title,
  one_liner = excluded.one_liner,
  summary = excluded.summary,
  deliverable = excluded.deliverable,
  demo_tagline = excluded.demo_tagline,
  demo_steps = excluded.demo_steps,
  example_prompt = excluded.example_prompt,
  highlights = excluded.highlights,
  package_files = excluded.package_files,
  skill_md_preview = excluded.skill_md_preview,
  video_src = excluded.video_src,
  video_poster = excluded.video_poster,
  sort_order = excluded.sort_order,
  storage_path = COALESCE(skills.storage_path, excluded.storage_path),
  updated_at = strftime('%Y-%m-%dT%H:%M:%fZ', 'now');

-- Public catalog names and documentary edition
UPDATE skills SET title='نبض — أخبار وتريندات', short_title='نبض', one_liner='لخّص اللي حصل في ريل سريع يبرز أهم معلومة.', summary='ابعت الخبر أو لقطتك. نبض بيرتّب الأحداث وبيعلّم على أهم جملة عشان المشاهد يفهم إيه اللي حصل.', demo_tagline='لخّص اللي حصل في ريل سريع يبرز أهم معلومة.' WHERE id='akhbari-style';
UPDATE skills SET title='صفاء — شرح وتعليم', short_title='صفاء', one_liner='اشرح فكرة خطوة بخطوة بخلفية بيضا ورسوم بسيطة.', summary='ابدأ بسؤال جمهورك. صفاء بيقسّم الإجابة لمشاهد هادية، وكل مشهد بيركّز على نقطة واحدة.', demo_tagline='اشرح فكرة خطوة بخطوة بخلفية بيضا ورسوم بسيطة.' WHERE id='white-minimal-style';
UPDATE skills SET title='إيقاع — مونتاج حركي', short_title='إيقاع', one_liner='حرّك الصور والكلمات على إيقاع الصوت في ريل سريع.', summary='ابعت فكرتك أو تسجيلك. إيقاع بيحرّك الصور والكلمات كل واحدة لوحدها، وبيظبط النقلات مع الصوت.', demo_tagline='حرّك الصور والكلمات على إيقاع الصوت في ريل سريع.' WHERE id='motion-collage-style';
UPDATE skills SET title='قصاصة — إعلانات ومنتجات', short_title='قصاصة', one_liner='اعرض منتجك بقصاصات ورق متحركة وعلامات فرشة.', summary='ابدأ بصورة المنتج والميزة اللي عايز تبرزها. قصاصة بتعرضها في إعلان بتنيات ورق وعلامات مرسومة بإيد.', demo_tagline='اعرض منتجك بقصاصات ورق متحركة وعلامات فرشة.' WHERE id='paper-cut-reels';
INSERT INTO skills (title, short_title, one_liner, summary, demo_tagline, id, file_name, storage_path, command, video_src, video_poster, sort_order, deliverable, demo_steps, example_prompt, highlights, package_files) VALUES ('أثر — قصص ووثائقيات', 'أثر', 'احكي القصة ورا الحدث بصور أرشيفية وجرايد متحركة.', 'ابدأ بحكاية أو سؤال زي «إزاي بدأت أول رحلة طيران؟». أثر بيرتّب الصور والوثائق في مشاهد تقدر تراجعها قبل إخراج الريل.', 'احكي القصة ورا الحدث بصور أرشيفية وجرايد متحركة.', 'vox-reel-studio', 'vox-reel-studio.skill', 'skills/vox-reel-studio.skill', '/vox-reel-studio', '/videos/athar-demo.mp4?v=2', '/videos/athar-poster.jpg?v=2', '50', 'ملف مهارة أثر', '["احكي فكرتك", "راجع المشاهد", "صدّر الريل"]', 'احكي قصة أول رحلة طيران في ريل وثائقي قصير.', '["جريدة متحركة", "مراجعة المشاهد قبل التصدير"]', '["SKILL.md", "scripts/render_reel.py"]') ON CONFLICT(id) DO NOTHING;
INSERT INTO skills (title, short_title, one_liner, summary, demo_tagline, id, file_name, storage_path, command, version, video_src, video_poster, sort_order, deliverable, demo_steps, example_prompt, highlights, package_files, skill_md_preview) VALUES ('عمق — بودكاست وحوارات', 'عمق', 'حوّل مقطع بودكاست أو فكرة لريل سينمائي بطبقات متحركة وإضاءة مركّزة.', 'ابعت لقطة بودكاست أو ابدأ من الصفر. عمق بيسألك عن ذوقك البصري الأول، بيعزل المتحدث بدقة استوديو، وبيطلّع ريل سينمائي ناعم 60 فريم بطبقات متعددة ونقلات كاميرا هادية متزامنة مع الصوت.', 'حوّل مقطع بودكاست أو فكرة لريل سينمائي بطبقات متحركة وإضاءة مركّزة.', 'editorial-motion-studio', 'editorial-motion-studio.skill', 'skills/editorial-motion-studio.skill', '/editorial-motion-studio', 'v1.7', '/videos/omq-demo.mp4', '/videos/omq-poster.jpg', 60, 'ملف المهارة كامل (SKILL.md + محرك 60 FPS متعدد الطبقات + أداة عزل المتحدث بدقة استوديو وتنظيف الحواف + خطوط عربية جاهزة + سكريبت عزل العناصر الشفافة + أدلة التوجيه والمراجعة قبل التصدير)', '["جاوب على أسئلة الذوق البصري أو ابعت الفيديو","جهّز الصوت وعزل المتحدث والصور بالخطوات الجاهزة","استلم الريل 60 FPS جاهز للنشر من أول مرة"]', 'استخدم /editorial-motion-studio وساعدني أعمل ريل بودكاست 30 ثانية بطبقات متحركة وإضاءة سينمائية — ابدأ معايا بالأسئلة من الصفر.', '["عزل احترافي للمتحدث بدقة استوديو مع تنظيف تلقائي لحواف الشعر والميكروفون واليدين بدون هالة أو تقطيع","أسئلة ذوق بصري بسيطة بدون مصطلحات تقنية قبل البدء: تحدّد نسبة ظهور المتحدث، أسلوب الصور، دفء الألوان، وإيقاع الانتقالات عشان النتيجة تطلع ممتازة من أول مرة","عمق بصري حقيقي من 4 إلى 5 طبقات لكل مشهد مع موجة صوت حيّة متفاعلة، وانتقالات كاميرا كريمية هادية ومتنوعة متزامنة مع إيقاع الكلام","حفاظ تام على مصداقية المشهد: المتحدث الحقيقي فقط يظهر كبشر، وباقي الأفكار بتتعرض باستعارات بصرية أنيقة وواضحة","لو معندكش تعليق صوتي أو صور: بتجهّزلك نسختين للسكريبت وخطوات واضحة لتسجيل الصوت وحزمة برومبتات صور جاهزة للنسخ مع عزل تلقائي للخلفية","تصدير ناعم 60 فريم في الثانية بخطوط عربية احترافية وفحص بصري لكل مشهد ونقلة قبل التسليم"]', '["SKILL.md","references/onboarding-questions.md","references/voiceover-guide.md","references/image-prompts-guide.md","references/motion-craft-cookbook.md","references/presenter-direction.md","scripts/engine_template.js","scripts/matte_speaker.py","scripts/render_60fps.py","scripts/extract_rgba.py","scripts/verify_output.py","scripts/review_template.html","assets/fonts/"]', '["name: editorial-motion-studio","عمق — بودكاست وحوارات (الإصدار v1.7)","1. اختار الوضع: طبّق على لقطة بودكاست جاهزة أو ابدأ من الصفر بأسئلة ذوق بصري بسيطة","2. اعزل المتحدث والعناصر الشفافة بدقة استوديو بدون هالة أو خلفية بيضاء","3. ابني مشاهد متعددة الطبقات بانتقالات كاميرا كريمية هادية وموجة صوت متفاعلة","4. صدّر الريل 60 FPS وافحص كل مشهد ونقلة بصريًا قبل التسليم"]') ON CONFLICT(id) DO NOTHING;
CREATE TABLE IF NOT EXISTS checkout_orders (
  id TEXT PRIMARY KEY,
  session_id TEXT NOT NULL UNIQUE,
  mode TEXT NOT NULL CHECK(mode IN ('test','live')),
  merchant TEXT NOT NULL,
  phone TEXT NOT NULL,
  amount INTEGER NOT NULL,
  skills TEXT NOT NULL,
  claim_hash TEXT NOT NULL,
  created_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP,
  paid_at TEXT,
  provider_order TEXT UNIQUE
);
