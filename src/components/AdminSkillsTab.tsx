import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  getSkillTypeLabel,
  SKILL_CATEGORIES,
  SKILL_ITEM_TYPES,
  type SkillCategory,
  type SkillDemoVariant,
  type SkillItemType,
  type SkillStatus,
} from '../config/skills';
import { CheckIcon, CloseIcon, DownloadFileIcon, SearchIcon } from './Icons';

interface DbSkillRecord {
  id: string;
  title: string;
  short_title: string | null;
  item_type: SkillItemType | null;
  category: SkillCategory | null;
  category_label: string | null;
  status: SkillStatus | null;
  file_name: string;
  storage_path: string | null;
  command: string | null;
  version: string | null;
  one_liner: string | null;
  summary: string | null;
  deliverable: string | null;
  demo_variant: SkillDemoVariant | null;
  demo_tagline: string | null;
  demo_steps: unknown;
  example_prompt: string | null;
  highlights: unknown;
  package_files: unknown;
  skill_md_preview: unknown;
  sort_order: number | null;
}

interface SkillFormState {
  originalId: string | null;
  title: string;
  shortTitle: string;
  itemType: SkillItemType;
  category: SkillCategory;
  status: SkillStatus;
  fileName: string;
  existingStoragePath: string | null;
  command: string;
  version: string;
  oneLiner: string;
  summary: string;
  deliverable: string;
  demoVariant: SkillDemoVariant;
  examplePrompt: string;
  highlightsText: string;
  skillMdPreviewText: string;
  sortOrder: string;
}

interface AdminSkillsTabProps {
  token: string;
  onUnauthorized: () => void;
  onCountChange?: (count: number) => void;
}

const DEMO_VARIANTS: { id: SkillDemoVariant; label: string }[] = [
  { id: 'motion-reel', label: 'فيديو وموشن ريلز' },
  { id: 'brand-system', label: 'هوية وتوجيه بصري' },
  { id: 'landing-craft', label: 'صفحة هبوط وويب' },
  { id: 'ad-storyboard', label: 'إعلانات وستوري بورد' },
];

const EDITABLE_CATEGORIES = SKILL_CATEGORIES.filter(
  (c): c is { id: SkillCategory; label: string } => c.id !== 'all'
);

function arrayToLines(value: unknown): string {
  if (!Array.isArray(value)) return '';
  return value.map((item) => String(item || '').trim()).filter(Boolean).join('\n');
}

function createEmptyForm(nextSortOrder: number): SkillFormState {
  return {
    originalId: null,
    title: '',
    shortTitle: '',
    itemType: 'skill',
    category: 'visual',
    status: 'available',
    fileName: '',
    existingStoragePath: null,
    command: '',
    version: 'v1.0',
    oneLiner: '',
    summary: '',
    deliverable: 'ملف جاهز للتحميل والاستخدام الفوري',
    demoVariant: 'motion-reel',
    examplePrompt: '',
    highlightsText: '',
    skillMdPreviewText: '',
    sortOrder: String(nextSortOrder),
  };
}

function recordToForm(record: DbSkillRecord): SkillFormState {
  return {
    originalId: record.id,
    title: record.title || '',
    shortTitle: record.short_title || record.title || '',
    itemType: record.item_type || 'skill',
    category: record.category || 'visual',
    status: record.status === 'coming-soon' ? 'coming-soon' : 'available',
    fileName: record.file_name || '',
    existingStoragePath: record.storage_path || null,
    command: record.command || `/${record.id}`,
    version: record.version || 'v1.0',
    oneLiner: record.one_liner || '',
    summary: record.summary || record.one_liner || '',
    deliverable: record.deliverable || '',
    demoVariant: record.demo_variant || 'motion-reel',
    examplePrompt: record.example_prompt || '',
    highlightsText: arrayToLines(record.highlights),
    skillMdPreviewText: arrayToLines(record.skill_md_preview),
    sortOrder: String(typeof record.sort_order === 'number' ? record.sort_order : 100),
  };
}

export const AdminSkillsTab: React.FC<AdminSkillsTabProps> = ({
  token,
  onUnauthorized,
  onCountChange,
}) => {
  const [items, setItems] = useState<DbSkillRecord[]>([]);
  const [loading, setLoading] = useState<boolean>(true);
  const [loadError, setLoadError] = useState<string | null>(null);

  const [query, setQuery] = useState('');
  const [typeFilter, setTypeFilter] = useState<'all' | SkillItemType>('all');

  const [editorOpen, setEditorOpen] = useState<boolean>(false);
  const [form, setForm] = useState<SkillFormState>(() => createEmptyForm(70));
  const [selectedFile, setSelectedFile] = useState<File | null>(null);
  const [saveBusy, setSaveBusy] = useState<boolean>(false);
  const [saveStage, setSaveStage] = useState<string | null>(null);
  const [saveError, setSaveError] = useState<string | null>(null);
  const [statusNotice, setStatusNotice] = useState<string | null>(null);

  const [confirmDeleteId, setConfirmDeleteId] = useState<string | null>(null);
  const [busyDeleteId, setBusyDeleteId] = useState<string | null>(null);

  const editorRef = useRef<HTMLFormElement>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);

  const loadSkills = useCallback(async () => {
    setLoadError(null);
    setLoading(true);
    try {
      const res = await fetch('/api/admin-skills', {
        method: 'GET',
        headers: { Authorization: `Bearer ${token}` },
      });
      const data = (await res.json().catch(() => ({}))) as {
        ok?: boolean;
        skills?: DbSkillRecord[];
        error?: string;
      };

      if (res.status === 401) {
        onUnauthorized();
        return;
      }

      if (!res.ok || !data.ok) {
        setLoadError(data.error || 'تعذّر تحميل قائمة المهارات من Supabase.');
        return;
      }

      const list = data.skills ?? [];
      setItems(list);
      onCountChange?.(list.length);
    } catch {
      setLoadError('مفيش اتصال بالسيرفر حالياً.');
    } finally {
      setLoading(false);
    }
  }, [token, onUnauthorized, onCountChange]);

  useEffect(() => {
    void loadSkills();
  }, [loadSkills]);

  const nextSortOrder = useMemo(() => {
    const maxOrder = items.reduce(
      (max, row) => Math.max(max, typeof row.sort_order === 'number' ? row.sort_order : 0),
      0
    );
    return maxOrder > 0 ? maxOrder + 10 : 10;
  }, [items]);

  const filteredItems = useMemo(() => {
    const q = query.trim().toLowerCase();
    return items.filter((item) => {
      if (typeFilter !== 'all' && (item.item_type || 'skill') !== typeFilter) return false;
      if (!q) return true;
      return (
        item.title.toLowerCase().includes(q) ||
        (item.one_liner || '').toLowerCase().includes(q) ||
        item.file_name.toLowerCase().includes(q) ||
        (item.command || '').toLowerCase().includes(q) ||
        getSkillTypeLabel(item.item_type || 'skill').toLowerCase().includes(q)
      );
    });
  }, [items, query, typeFilter]);

  const openNewEditor = () => {
    setForm(createEmptyForm(nextSortOrder));
    setSelectedFile(null);
    setSaveError(null);
    setStatusNotice(null);
    setEditorOpen(true);
    if (fileInputRef.current) fileInputRef.current.value = '';
    window.setTimeout(() => {
      editorRef.current?.scrollIntoView({ behavior: 'smooth', block: 'start' });
    }, 40);
  };

  const openEditEditor = (record: DbSkillRecord) => {
    setForm(recordToForm(record));
    setSelectedFile(null);
    setSaveError(null);
    setStatusNotice(null);
    setEditorOpen(true);
    if (fileInputRef.current) fileInputRef.current.value = '';
    window.setTimeout(() => {
      editorRef.current?.scrollIntoView({ behavior: 'smooth', block: 'start' });
    }, 40);
  };

  const closeEditor = () => {
    setEditorOpen(false);
    setSelectedFile(null);
    setSaveError(null);
    setSaveStage(null);
  };

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0] ?? null;
    setSelectedFile(file);
    setSaveError(null);
    if (file) {
      setForm((prev) => ({
        ...prev,
        fileName: file.name,
      }));
    }
  };

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaveError(null);
    setStatusNotice(null);
    setSaveBusy(true);

    try {
      let uploadedStoragePath: string | undefined;
      let finalFileName = form.fileName.trim();

      // Step 1: If a file was picked, get a signed direct-upload URL and PUT straight to Supabase Storage
      if (selectedFile) {
        setSaveStage('جاري تجهيز رابط رفع الملف...');
        const signRes = await fetch('/api/admin-skills', {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
            Authorization: `Bearer ${token}`,
          },
          body: JSON.stringify({
            action: 'sign_upload',
            id: form.originalId || form.command || form.title,
            fileName: selectedFile.name,
          }),
        });

        if (signRes.status === 401) {
          onUnauthorized();
          return;
        }

        const signData = (await signRes.json().catch(() => ({}))) as {
          ok?: boolean;
          uploadUrl?: string;
          storagePath?: string;
          fileName?: string;
          error?: string;
        };

        if (!signRes.ok || !signData.ok || !signData.uploadUrl || !signData.storagePath) {
          setSaveError(signData.error || 'تعذّر تجهيز رابط رفع الملف في Supabase.');
          return;
        }

        setSaveStage('جاري رفع الملف لـ Supabase Storage...');
        const putRes = await fetch(signData.uploadUrl, {
          method: 'PUT',
          headers: {
            'Content-Type': selectedFile.type || 'application/octet-stream',
          },
          body: selectedFile,
        });

        if (!putRes.ok) {
          setSaveError('فشل رفع الملف لـ Supabase Storage — جرّب ملف تاني أو تأكد من حجم الملف.');
          return;
        }

        uploadedStoragePath = signData.storagePath;
        if (signData.fileName) {
          finalFileName = signData.fileName;
        }
      }

      // Step 2: Save metadata (create or update) in public.skills
      setSaveStage('جاري حفظ البيانات في قاعدة البيانات...');
      const payload: Record<string, unknown> = {
        action: 'save_skill',
        originalId: form.originalId || undefined,
        title: form.title.trim(),
        shortTitle: form.shortTitle.trim() || form.title.trim(),
        itemType: form.itemType,
        category: form.category,
        status: form.status,
        fileName: finalFileName,
        command: form.command.trim(),
        version: form.version.trim() || 'v1.0',
        oneLiner: form.oneLiner.trim(),
        summary: form.summary.trim() || form.oneLiner.trim(),
        deliverable: form.deliverable.trim(),
        demoVariant: form.demoVariant,
        examplePrompt: form.examplePrompt.trim(),
        highlights: form.highlightsText,
        skillMdPreview: form.skillMdPreviewText,
        sortOrder: Number(form.sortOrder) || 100,
      };

      if (uploadedStoragePath !== undefined) {
        payload.storagePath = uploadedStoragePath;
      }

      const saveRes = await fetch('/api/admin-skills', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify(payload),
      });

      if (saveRes.status === 401) {
        onUnauthorized();
        return;
      }

      const saveData = (await saveRes.json().catch(() => ({}))) as {
        ok?: boolean;
        mode?: 'created' | 'updated';
        error?: string;
      };

      if (!saveRes.ok || !saveData.ok) {
        setSaveError(saveData.error || 'تعذّر حفظ المهارة في Supabase.');
        return;
      }

      const savedTitle = form.title.trim();
      setStatusNotice(
        saveData.mode === 'updated'
          ? `تم حفظ التعديلات على «${savedTitle}» بنجاح — التحديث ظهر على الموقع.`
          : `تم إضافة «${savedTitle}» وحفظه في Supabase بنجاح.`
      );
      setEditorOpen(false);
      setSelectedFile(null);
      await loadSkills();
    } catch {
      setSaveError('حصل خطأ في الاتصال أثناء الحفظ.');
    } finally {
      setSaveBusy(false);
      setSaveStage(null);
    }
  };

  const handleDelete = async (id: string, title: string) => {
    setBusyDeleteId(id);
    setStatusNotice(null);
    try {
      const res = await fetch('/api/admin-skills', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify({ action: 'delete_skill', id }),
      });

      if (res.status === 401) {
        onUnauthorized();
        return;
      }

      if (res.ok) {
        setConfirmDeleteId(null);
        if (form.originalId === id) {
          setEditorOpen(false);
        }
        setStatusNotice(`تم حذف «${title}» من المكتبة بنجاح.`);
        await loadSkills();
      }
    } finally {
      setBusyDeleteId(null);
    }
  };

  return (
    <section className="admin-panel">
      <div className="admin-panel-head admin-panel-head-row">
        <div>
          <h2>إدارة المهارات والبرومبتات والملفات</h2>
          <p>
            ارفع مهارة أو برومبت أو ملف محتوى بصري وفيديو لـ Supabase، وحدد نوعه، أو عدّل على أي عنصر مرفوع بالفعل.
          </p>
        </div>

        <button
          type="button"
          onClick={editorOpen ? closeEditor : openNewEditor}
          className={editorOpen ? 'btn-secondary btn-sm' : 'btn-primary btn-sm'}
        >
          {editorOpen ? (
            <>
              <CloseIcon size={15} />
              <span>إغلاق المحرر</span>
            </>
          ) : (
            <span>+ إضافة مهارة / برومبت جديد</span>
          )}
        </button>
      </div>

      {statusNotice && (
        <div className="admin-skill-notice" role="status">
          <CheckIcon size={16} />
          <span>{statusNotice}</span>
        </div>
      )}

      {loadError && <p className="verify-error-text">{loadError}</p>}

      {/* Create / Edit Skill Form */}
      {editorOpen && (
        <form ref={editorRef} onSubmit={handleSave} className="admin-skill-editor">
          <div className="admin-skill-editor-head">
            <div>
              <h3>
                {form.originalId ? `تعديل: ${form.title || form.originalId}` : 'إضافة عنصر جديد للمكتبة'}
              </h3>
              <p>
                {form.originalId
                  ? 'عدّل أي تفاصيل أو ارفع ملف جديد يستبدل الملف القديم — ولو سبت خانة الملف فاضية هيفضل الملف الحالي زي ما هو.'
                  : 'اختار نوع الملف (Skill / Prompt / محتوى بصري وفيديو / Workflow) وارفع الملف مباشرة لـ Supabase Storage.'}
              </p>
            </div>
            <button
              type="button"
              onClick={closeEditor}
              className="notion-close-btn"
              aria-label="إغلاق المحرر"
            >
              <CloseIcon size={17} />
            </button>
          </div>

          {/* Asset Type Selector Pills */}
          <div className="admin-field">
            <span>نوع المحتوى (النوع اللي هيظهر للعميل)</span>
            <div className="admin-type-pills" role="radiogroup" aria-label="نوع المحتوى">
              {SKILL_ITEM_TYPES.map((typeOpt) => {
                const isSelected = form.itemType === typeOpt.id;
                return (
                  <button
                    key={typeOpt.id}
                    type="button"
                    role="radio"
                    aria-checked={isSelected}
                    onClick={() => setForm((prev) => ({ ...prev, itemType: typeOpt.id }))}
                    className={`admin-type-pill ${isSelected ? 'is-active' : ''}`}
                  >
                    {typeOpt.label}
                  </button>
                );
              })}
            </div>
          </div>

          {/* Core Grid */}
          <div className="admin-form-grid">
            <label className="admin-field">
              <span>العنوان</span>
              <input
                type="text"
                required
                value={form.title}
                onChange={(e) => setForm((prev) => ({ ...prev, title: e.target.value }))}
                placeholder="مثال: برومبت إخراج فيديوهات AI ومشاهد سينمائية"
                className="admin-input"
              />
            </label>

            <label className="admin-field">
              <span>التصنيف</span>
              <select
                value={form.category}
                onChange={(e) =>
                  setForm((prev) => ({ ...prev, category: e.target.value as SkillCategory }))
                }
                className="admin-input"
              >
                {EDITABLE_CATEGORIES.map((cat) => (
                  <option key={cat.id} value={cat.id}>
                    {cat.label}
                  </option>
                ))}
              </select>
            </label>

            <label className="admin-field">
              <span>الحالة</span>
              <select
                value={form.status}
                onChange={(e) =>
                  setForm((prev) => ({ ...prev, status: e.target.value as SkillStatus }))
                }
                className="admin-input"
              >
                <option value="available">جاهزة للتحميل الآن</option>
                <option value="coming-soon">قريب في الباقة</option>
              </select>
            </label>

            <label className="admin-field">
              <span>الأمر / الاختصار</span>
              <input
                type="text"
                dir="ltr"
                value={form.command}
                onChange={(e) => setForm((prev) => ({ ...prev, command: e.target.value }))}
                placeholder="/khatwa-vision"
                className="admin-input admin-input-mono"
              />
            </label>

            <label className="admin-field">
              <span>شكل المعاينة المتحركة</span>
              <select
                value={form.demoVariant}
                onChange={(e) =>
                  setForm((prev) => ({ ...prev, demoVariant: e.target.value as SkillDemoVariant }))
                }
                className="admin-input"
              >
                {DEMO_VARIANTS.map((v) => (
                  <option key={v.id} value={v.id}>
                    {v.label}
                  </option>
                ))}
              </select>
            </label>

            <label className="admin-field">
              <span>اسم الملف للتحميل (يُملأ تلقائياً عند الرفع)</span>
              <input
                type="text"
                dir="ltr"
                value={form.fileName}
                onChange={(e) => setForm((prev) => ({ ...prev, fileName: e.target.value }))}
                placeholder="khatwa-video-prompt.md أو .skill أو .zip"
                className="admin-input admin-input-mono"
              />
            </label>
          </div>

          {/* File Upload Box */}
          <label className="admin-field">
            <span>رفع ملف المهارة / البرومبت / الباكدج (حتى 50MB — يدعم .skill, .md, .txt, .json, .zip, .pdf)</span>
            <input
              ref={fileInputRef}
              type="file"
              accept=".skill,.md,.txt,.json,.zip,.pdf,.yaml,.yml,.tsx,.ts,.js,.csv"
              onChange={handleFileChange}
              className="admin-file-input"
            />
            {selectedFile ? (
              <small className="admin-file-note">
                جاهز للرفع: {selectedFile.name} ({Math.max(1, Math.round(selectedFile.size / 1024))} KB)
              </small>
            ) : form.existingStoragePath ? (
              <small className="admin-file-note">
                ملف مرفوع حالياً في Supabase: <code dir="ltr">{form.fileName}</code> (سيبها فاضية لو مش هتغيّر الملف)
              </small>
            ) : (
              <small className="admin-file-hint">
                ارفع الملف هنا عشان يقدر العميل المفعّل يحمّله فوراً من الموقع.
              </small>
            )}
          </label>

          {/* Descriptions & Prompt Content */}
          <div className="admin-form-grid">
            <label className="admin-field">
              <span>وصف قصير يظهر على الكارت</span>
              <input
                type="text"
                required
                value={form.oneLiner}
                onChange={(e) => setForm((prev) => ({ ...prev, oneLiner: e.target.value }))}
                placeholder="سطر واحد يوضح فايدة المهارة أو البرومبت..."
                className="admin-input"
              />
            </label>

            <label className="admin-field">
              <span>النتيجة اللي بيستلمها العميل</span>
              <input
                type="text"
                value={form.deliverable}
                onChange={(e) => setForm((prev) => ({ ...prev, deliverable: e.target.value }))}
                placeholder="مثال: برومبتات Veo 3 و Runway + دليل إخراج بصري"
                className="admin-input"
              />
            </label>
          </div>

          <label className="admin-field">
            <span>الشرح الكامل جوا الصفحة</span>
            <textarea
              rows={2}
              value={form.summary}
              onChange={(e) => setForm((prev) => ({ ...prev, summary: e.target.value }))}
              placeholder="اشرح بإيجاز إزاي المهارة أو البرومبت بتساعد في إنتاج الفيديو والمحتوى البصري..."
              className="admin-textarea"
            />
          </label>

          <label className="admin-field">
            <span>مثال للأمر اللي بيكتبه العميل للـ AI (اختياري)</span>
            <input
              type="text"
              value={form.examplePrompt}
              onChange={(e) => setForm((prev) => ({ ...prev, examplePrompt: e.target.value }))}
              placeholder="مثال: اعملّي ستوري بورد وبرومبتات فيديو 20 ثانية لإعلان منتج عناية بالبشرة..."
              className="admin-input"
            />
          </label>

          <div className="admin-form-grid">
            <label className="admin-field">
              <span>المميزات — كل نقطة في سطر (اختياري)</span>
              <textarea
                rows={4}
                value={form.highlightsText}
                onChange={(e) => setForm((prev) => ({ ...prev, highlightsText: e.target.value }))}
                placeholder={'برومبتات جاهزة لإنتاج مشاهد فيديو متناسقة\nزوايا كاميرا وإضاءة سينمائية مضبوطة\nمناسبة لـ Veo و Kling و Runway و Midjourney'}
                className="admin-textarea"
              />
            </label>

            <label className="admin-field">
              <span>معاينة سريعة من محتوى الملف أو البرومبت (اختياري)</span>
              <textarea
                rows={4}
                value={form.skillMdPreviewText}
                onChange={(e) => setForm((prev) => ({ ...prev, skillMdPreviewText: e.target.value }))}
                placeholder={'role: AI Video & Visual Content Director\n1. حدد هوية المشهد وزاوية الكاميرا والإضاءة\n2. ولّد برومبتات جاهزة للقطات مترابطة...'}
                className="admin-textarea admin-input-mono"
              />
            </label>
          </div>

          <div className="admin-form-grid">
            <label className="admin-field">
              <span>الإصدار</span>
              <input
                type="text"
                dir="ltr"
                value={form.version}
                onChange={(e) => setForm((prev) => ({ ...prev, version: e.target.value }))}
                placeholder="v1.0"
                className="admin-input admin-input-mono"
              />
            </label>

            <label className="admin-field">
              <span>ترتيب الظهور (الأصغر يظهر الأول)</span>
              <input
                type="number"
                dir="ltr"
                value={form.sortOrder}
                onChange={(e) => setForm((prev) => ({ ...prev, sortOrder: e.target.value }))}
                className="admin-input admin-input-mono"
              />
            </label>
          </div>

          {saveError && <p className="verify-error-text">{saveError}</p>}

          <div className="admin-skill-editor-foot">
            <button type="submit" disabled={saveBusy} className="btn-primary">
              <span>
                {saveBusy
                  ? saveStage || 'جاري الحفظ...'
                  : form.originalId
                    ? 'حفظ التعديلات'
                    : 'رفع وإضافة للمكتبة الآن'}
              </span>
            </button>
            <button
              type="button"
              disabled={saveBusy}
              onClick={closeEditor}
              className="btn-secondary btn-sm"
            >
              إلغاء
            </button>
          </div>
        </form>
      )}

      {/* Search & Type Filter Bar */}
      <div className="admin-skills-toolbar">
        <div className="admin-type-filter-row" role="tablist" aria-label="تصفية حسب النوع">
          <button
            type="button"
            role="tab"
            aria-selected={typeFilter === 'all'}
            onClick={() => setTypeFilter('all')}
            className={`admin-mini-tab ${typeFilter === 'all' ? 'is-active' : ''}`}
          >
            الكل ({items.length})
          </button>
          {SKILL_ITEM_TYPES.map((typeOpt) => {
            const count = items.filter((i) => (i.item_type || 'skill') === typeOpt.id).length;
            return (
              <button
                key={typeOpt.id}
                type="button"
                role="tab"
                aria-selected={typeFilter === typeOpt.id}
                onClick={() => setTypeFilter(typeOpt.id)}
                className={`admin-mini-tab ${typeFilter === typeOpt.id ? 'is-active' : ''}`}
              >
                {typeOpt.shortLabel} ({count})
              </button>
            );
          })}
        </div>

        <label className="library-search-box">
          <SearchIcon size={15} className="library-search-icon" />
          <input
            type="search"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="ابحث بالاسم أو الملف..."
            className="library-search-input"
          />
        </label>
      </div>

      {/* Existing Skills / Prompts List */}
      {loading ? (
        <p className="admin-empty-copy">جاري تحميل المهارات من Supabase...</p>
      ) : filteredItems.length === 0 ? (
        <p className="admin-empty-copy">مفيش عناصر مطابقة حالياً — اضغط «+ إضافة مهارة / برومبت جديد».</p>
      ) : (
        <ul className="admin-list">
          {filteredItems.map((item) => {
            const isConfirming = confirmDeleteId === item.id;
            const hasUploadedFile = Boolean(item.storage_path);
            return (
              <li key={item.id} className="admin-list-row">
                <div className="admin-list-main">
                  <div className="admin-row-title-line">
                    <strong>{item.title}</strong>
                    <span className="admin-type-badge">
                      {getSkillTypeLabel(item.item_type || 'skill')}
                    </span>
                    <span
                      className={`manifest-pill ${
                        item.status === 'coming-soon' ? 'is-soon' : 'is-ready'
                      }`}
                    >
                      {item.status === 'coming-soon' ? 'قريب' : 'جاهزة'}
                    </span>
                  </div>

                  <div className="admin-row-meta">
                    <span>{item.category_label || 'فيديو ومحتوى بصري'}</span>
                    <span aria-hidden="true">·</span>
                    <code dir="ltr">{item.command || `/${item.id}`}</code>
                    <span aria-hidden="true">·</span>
                    <span className={hasUploadedFile ? 'admin-file-uploaded' : 'admin-file-missing'}>
                      <DownloadFileIcon size={13} />
                      <code dir="ltr">{item.file_name}</code>
                      {hasUploadedFile ? ' (مرفوع)' : ' (بدون ملف مرفوع)'}
                    </span>
                  </div>
                </div>

                <div className="admin-list-actions">
                  <button
                    type="button"
                    onClick={() => openEditEditor(item)}
                    className="btn-secondary btn-sm"
                  >
                    تعديل
                  </button>

                  {isConfirming ? (
                    <>
                      <button
                        type="button"
                        disabled={busyDeleteId === item.id}
                        onClick={() => void handleDelete(item.id, item.title)}
                        className="btn-danger-sm"
                      >
                        {busyDeleteId === item.id ? 'جاري الحذف...' : 'تأكيد الحذف'}
                      </button>
                      <button
                        type="button"
                        onClick={() => setConfirmDeleteId(null)}
                        className="btn-secondary btn-sm"
                      >
                        تراجع
                      </button>
                    </>
                  ) : (
                    <button
                      type="button"
                      onClick={() => setConfirmDeleteId(item.id)}
                      className="btn-secondary btn-sm"
                    >
                      حذف
                    </button>
                  )}
                </div>
              </li>
            );
          })}
        </ul>
      )}
    </section>
  );
};
