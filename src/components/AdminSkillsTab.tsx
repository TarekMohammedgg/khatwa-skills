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
import {
  CheckIcon,
  ChevronDownIcon,
  CloseIcon,
  DownloadFileIcon,
  SearchIcon,
  UploadIcon,
} from './Icons';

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
  itemType: SkillItemType;
  category: SkillCategory;
  status: SkillStatus;
  fileName: string;
  existingStoragePath: string | null;
  command: string;
  description: string;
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

const ACCEPTED_EXTENSIONS = '.skill,.md,.txt,.json,.zip,.pdf,.yaml,.yml,.tsx,.ts,.js,.csv';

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

function formatFileSize(bytes: number): string {
  if (bytes >= 1024 * 1024) {
    return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
  }
  return `${Math.max(1, Math.round(bytes / 1024))} KB`;
}

function prettifyTitleFromFile(fileName: string): string {
  return fileName
    .replace(/\.[^.]+$/, '')
    .replace(/[_-]+/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();
}

function guessTypeFromFile(fileName: string): SkillItemType {
  const lower = fileName.toLowerCase();
  if (lower.endsWith('.skill')) return 'skill';
  if (/video|visual|vision|veo|kling|runway|reel|cinema|photo|image/.test(lower)) {
    return 'visual-kit';
  }
  if (/workflow|pipeline|agent/.test(lower)) return 'workflow';
  if (/template|kit|pack/.test(lower)) return 'template';
  if (/prompt/.test(lower) || lower.endsWith('.txt') || lower.endsWith('.md')) return 'prompt';
  return 'skill';
}

function defaultCategoryForType(type: SkillItemType): SkillCategory {
  if (type === 'visual-kit') return 'visual';
  return 'visual';
}

function createEmptyForm(nextSortOrder: number): SkillFormState {
  return {
    originalId: null,
    title: '',
    itemType: 'skill',
    category: 'visual',
    status: 'available',
    fileName: '',
    existingStoragePath: null,
    command: '',
    description: '',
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
    itemType: record.item_type || 'skill',
    category: record.category || 'visual',
    status: record.status === 'coming-soon' ? 'coming-soon' : 'available',
    fileName: record.file_name || '',
    existingStoragePath: record.storage_path || null,
    command: record.command || `/${record.id}`,
    description: record.summary || record.one_liner || '',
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
  const [showAdvanced, setShowAdvanced] = useState<boolean>(false);
  const [isDragging, setIsDragging] = useState<boolean>(false);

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
  const quickFileInputRef = useRef<HTMLInputElement>(null);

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

  /**
   * Smartly extracts title, type, and preview text when a file is dropped or picked.
   */
  const applyPickedFile = useCallback(
    (file: File, startFresh: boolean) => {
      setSelectedFile(file);
      setSaveError(null);
      setStatusNotice(null);

      const guessedType = guessTypeFromFile(file.name);
      const prettyName = prettifyTitleFromFile(file.name);

      setForm((prev) => {
        const base = startFresh ? createEmptyForm(nextSortOrder) : prev;
        return {
          ...base,
          fileName: file.name,
          title: base.title.trim() ? base.title : prettyName,
          itemType: startFresh ? guessedType : base.itemType,
          category: startFresh ? defaultCategoryForType(guessedType) : base.category,
        };
      });

      if (startFresh) {
        setShowAdvanced(false);
        setEditorOpen(true);
        window.setTimeout(() => {
          editorRef.current?.scrollIntoView({ behavior: 'smooth', block: 'start' });
        }, 40);
      }

      // Auto-read lightweight text files (.md, .txt, .json, .yaml) to fill preview & frontmatter description
      const isReadableText = /\.(md|txt|json|yaml|yml)$/i.test(file.name) && file.size <= 512_000;
      if (isReadableText) {
        file
          .text()
          .then((text) => {
            const lines = text
              .split(/\r?\n/)
              .map((line) => line.trim())
              .filter((line) => line && line !== '---');

            if (lines.length === 0) return;

            const descMatch = text.match(/^description:\s*["']?(.+?)["']?$/m);
            const previewSnippet = lines.slice(0, 6).join('\n');

            setForm((prev) => ({
              ...prev,
              description:
                prev.description.trim() || !descMatch?.[1]
                  ? prev.description
                  : descMatch[1].trim(),
              skillMdPreviewText: prev.skillMdPreviewText.trim()
                ? prev.skillMdPreviewText
                : previewSnippet,
            }));
          })
          .catch(() => {
            // Ignore unreadable binary/encoding
          });
      }
    },
    [nextSortOrder]
  );

  const openNewEditor = () => {
    setForm(createEmptyForm(nextSortOrder));
    setSelectedFile(null);
    setSaveError(null);
    setStatusNotice(null);
    setShowAdvanced(false);
    setEditorOpen(true);
    if (fileInputRef.current) fileInputRef.current.value = '';
  };

  const openEditEditor = (record: DbSkillRecord) => {
    setForm(recordToForm(record));
    setSelectedFile(null);
    setSaveError(null);
    setStatusNotice(null);
    setShowAdvanced(false);
    setEditorOpen(true);
    if (fileInputRef.current) fileInputRef.current.value = '';
    window.setTimeout(() => {
      editorRef.current?.scrollIntoView({ behavior: 'smooth', block: 'start' });
    }, 40);
  };

  const closeEditor = () => {
    setEditorOpen(false);
    setShowAdvanced(false);
    setSelectedFile(null);
    setSaveError(null);
    setSaveStage(null);
    setIsDragging(false);
  };

  const handleDragOver = (e: React.DragEvent) => {
    e.preventDefault();
    e.stopPropagation();
    if (!isDragging) setIsDragging(true);
  };

  const handleDragLeave = (e: React.DragEvent) => {
    e.preventDefault();
    e.stopPropagation();
    setIsDragging(false);
  };

  const handleDropFile = (e: React.DragEvent, startFresh: boolean) => {
    e.preventDefault();
    e.stopPropagation();
    setIsDragging(false);
    const file = e.dataTransfer.files?.[0];
    if (file) {
      applyPickedFile(file, startFresh);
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

      if (selectedFile) {
        setSaveStage('جاري رفع الملف لـ Supabase...');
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

        const putRes = await fetch(signData.uploadUrl, {
          method: 'PUT',
          headers: {
            'Content-Type': selectedFile.type || 'application/octet-stream',
          },
          body: selectedFile,
        });

        if (!putRes.ok) {
          setSaveError('فشل رفع الملف — جرّب تاني أو تأكد إن حجم الملف أقل من 50MB.');
          return;
        }

        uploadedStoragePath = signData.storagePath;
        if (signData.fileName) {
          finalFileName = signData.fileName;
        }
      }

      setSaveStage('جاري الحفظ...');
      const cleanDesc = form.description.trim();
      const shortOneLiner = cleanDesc.length > 130 ? `${cleanDesc.slice(0, 127)}...` : cleanDesc;

      const payload: Record<string, unknown> = {
        action: 'save_skill',
        originalId: form.originalId || undefined,
        title: form.title.trim(),
        shortTitle: form.title.trim().slice(0, 48),
        itemType: form.itemType,
        category: form.category,
        status: form.status,
        fileName: finalFileName,
        command: form.command.trim(),
        oneLiner: shortOneLiner || form.title.trim(),
        summary: cleanDesc || form.title.trim(),
        deliverable: form.deliverable.trim() || 'ملف جاهز للتحميل والاستخدام الفوري',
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
          ? `تم حفظ التعديلات على «${savedTitle}» بنجاح.`
          : `تم رفع وإضافة «${savedTitle}» للمكتبة بنجاح.`
      );
      closeEditor();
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
          closeEditor();
        }
        setStatusNotice(`تم حذف «${title}» من المكتبة.`);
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
          <h2>المهارات والملفات</h2>
          <p>اسحب الملف هنا عشان ترفعه لـ Supabase وتحدد نوعه في ثواني، أو عدّل على المرفوع بالفعل.</p>
        </div>

        {!editorOpen && (
          <button type="button" onClick={openNewEditor} className="btn-secondary btn-sm">
            + إضافة بدون ملف
          </button>
        )}
      </div>

      {statusNotice && (
        <div className="admin-skill-notice" role="status">
          <CheckIcon size={16} />
          <span>{statusNotice}</span>
        </div>
      )}

      {loadError && <p className="verify-error-text">{loadError}</p>}

      {/* Always-Ready Drag & Drop Quick-Upload Zone when editor is closed */}
      {!editorOpen && (
        <div
          role="button"
          tabIndex={0}
          onClick={() => quickFileInputRef.current?.click()}
          onKeyDown={(e) => {
            if (e.key === 'Enter' || e.key === ' ') {
              e.preventDefault();
              quickFileInputRef.current?.click();
            }
          }}
          onDragOver={handleDragOver}
          onDragLeave={handleDragLeave}
          onDrop={(e) => handleDropFile(e, true)}
          className={`admin-dropzone ${isDragging ? 'is-dragging' : ''}`}
        >
          <input
            ref={quickFileInputRef}
            type="file"
            accept={ACCEPTED_EXTENSIONS}
            onChange={(e) => {
              const file = e.target.files?.[0];
              if (file) applyPickedFile(file, true);
              e.target.value = '';
            }}
            className="sr-only-input"
          />
          <span className="admin-dropzone-icon" aria-hidden="true">
            <UploadIcon size={22} />
          </span>
          <strong>
            {isDragging ? 'سيب الملف هنا عشان يترفع فوراً' : 'اسحب ملف المهارة أو البرومبت هنا — أو اضغط للاختيار'}
          </strong>
          <span>يدعم .skill و .md و .txt و .json و .zip و .pdf حتى 50MB</span>
        </div>
      )}

      {/* Ultra-Simple 4-Step Create / Edit Form */}
      {editorOpen && (
        <form ref={editorRef} onSubmit={handleSave} className="admin-skill-editor">
          <div className="admin-skill-editor-head">
            <h3>{form.originalId ? `تعديل: ${form.title}` : 'إضافة ملف جديد للمكتبة'}</h3>
            <button
              type="button"
              onClick={closeEditor}
              className="notion-close-btn"
              aria-label="إغلاق"
            >
              <CloseIcon size={17} />
            </button>
          </div>

          {/* 1. Drag & Drop File Box */}
          <div
            role="button"
            tabIndex={0}
            onClick={() => fileInputRef.current?.click()}
            onKeyDown={(e) => {
              if (e.key === 'Enter' || e.key === ' ') {
                e.preventDefault();
                fileInputRef.current?.click();
              }
            }}
            onDragOver={handleDragOver}
            onDragLeave={handleDragLeave}
            onDrop={(e) => handleDropFile(e, false)}
            className={`admin-dropzone admin-dropzone-compact ${isDragging ? 'is-dragging' : ''} ${
              selectedFile || form.existingStoragePath ? 'has-file' : ''
            }`}
          >
            <input
              ref={fileInputRef}
              type="file"
              accept={ACCEPTED_EXTENSIONS}
              onChange={(e) => {
                const file = e.target.files?.[0];
                if (file) applyPickedFile(file, false);
                e.target.value = '';
              }}
              className="sr-only-input"
            />

            {selectedFile ? (
              <div className="admin-dropzone-file-row">
                <span className="admin-dropzone-file-meta">
                  <CheckIcon size={16} />
                  <code dir="ltr">{selectedFile.name}</code>
                  <small>{formatFileSize(selectedFile.size)}</small>
                </span>
                <button
                  type="button"
                  onClick={(e) => {
                    e.stopPropagation();
                    setSelectedFile(null);
                  }}
                  className="admin-dropzone-clear"
                >
                  تغيير الملف
                </button>
              </div>
            ) : form.existingStoragePath ? (
              <div className="admin-dropzone-file-row">
                <span className="admin-dropzone-file-meta">
                  <DownloadFileIcon size={16} />
                  <code dir="ltr">{form.fileName}</code>
                  <small>مرفوع حالياً — اسحب ملف جديد لاستبداله</small>
                </span>
                <span className="admin-dropzone-clear">استبدال</span>
              </div>
            ) : (
              <div className="admin-dropzone-inline">
                <UploadIcon size={18} />
                <span>
                  {isDragging
                    ? 'سيب الملف هنا...'
                    : 'اسحب الملف هنا أو اضغط لاختيار ملف (.skill, .md, .txt, .zip, .pdf)'}
                </span>
              </div>
            )}
          </div>

          {/* 2. Asset Type Pills */}
          <div className="admin-field">
            <span>النوع</span>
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
                    {typeOpt.shortLabel}
                  </button>
                );
              })}
            </div>
          </div>

          {/* 3. Title + Category (1 single clean row) */}
          <div className="admin-form-grid">
            <label className="admin-field">
              <span>الاسم</span>
              <input
                type="text"
                required
                value={form.title}
                onChange={(e) => setForm((prev) => ({ ...prev, title: e.target.value }))}
                placeholder="مثال: برومبت فيديوهات Veo 3 السينمائية"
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
          </div>

          {/* 4. One Simple Description Box */}
          <label className="admin-field">
            <span>وصف سريع (بيظهر على الكارت وجوا الصفحة)</span>
            <textarea
              rows={2}
              required
              value={form.description}
              onChange={(e) => setForm((prev) => ({ ...prev, description: e.target.value }))}
              placeholder="اكتب في سطر أو سطرين المهارة أو البرومبت ده بيعمل إيه..."
              className="admin-textarea"
            />
          </label>

          {/* Optional Collapsible Advanced Settings */}
          <div className="admin-advanced-wrap">
            <button
              type="button"
              onClick={() => setShowAdvanced((prev) => !prev)}
              className="admin-advanced-toggle"
              aria-expanded={showAdvanced}
            >
              <span>إعدادات إضافية (اختياري)</span>
              <ChevronDownIcon
                size={16}
                className={`admin-advanced-chevron ${showAdvanced ? 'is-open' : ''}`}
              />
            </button>

            {showAdvanced && (
              <div className="admin-advanced-body">
                <div className="admin-form-grid">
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
                        setForm((prev) => ({
                          ...prev,
                          demoVariant: e.target.value as SkillDemoVariant,
                        }))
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
                    <span>ترتيب الظهور (الأصغر أولاً)</span>
                    <input
                      type="number"
                      dir="ltr"
                      value={form.sortOrder}
                      onChange={(e) => setForm((prev) => ({ ...prev, sortOrder: e.target.value }))}
                      className="admin-input admin-input-mono"
                    />
                  </label>
                </div>

                <label className="admin-field">
                  <span>مثال للأمر اللي بيكتبه العميل</span>
                  <input
                    type="text"
                    value={form.examplePrompt}
                    onChange={(e) => setForm((prev) => ({ ...prev, examplePrompt: e.target.value }))}
                    placeholder="مثال: اعملّي ستوري بورد لفيديو إعلان 15 ثانية..."
                    className="admin-input"
                  />
                </label>

                <div className="admin-form-grid">
                  <label className="admin-field">
                    <span>المميزات (كل نقطة في سطر)</span>
                    <textarea
                      rows={3}
                      value={form.highlightsText}
                      onChange={(e) =>
                        setForm((prev) => ({ ...prev, highlightsText: e.target.value }))
                      }
                      placeholder={'ميزة 1\nميزة 2\nميزة 3'}
                      className="admin-textarea"
                    />
                  </label>

                  <label className="admin-field">
                    <span>معاينة سريعة من محتوى الملف</span>
                    <textarea
                      rows={3}
                      value={form.skillMdPreviewText}
                      onChange={(e) =>
                        setForm((prev) => ({ ...prev, skillMdPreviewText: e.target.value }))
                      }
                      placeholder="بيتملي أوتوماتيك لو رفعت ملف .md أو .txt"
                      className="admin-textarea admin-input-mono"
                    />
                  </label>
                </div>
              </div>
            )}
          </div>

          {saveError && <p className="verify-error-text">{saveError}</p>}

          <div className="admin-skill-editor-foot">
            <button type="submit" disabled={saveBusy} className="btn-primary">
              <span>
                {saveBusy
                  ? saveStage || 'جاري الحفظ...'
                  : form.originalId
                    ? 'حفظ التعديلات'
                    : 'رفع وحفظ في المكتبة'}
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
        <p className="admin-empty-copy">جاري تحميل المكتبة من Supabase...</p>
      ) : filteredItems.length === 0 ? (
        <p className="admin-empty-copy">مفيش عناصر مطابقة حالياً — اسحب أي ملف فوق عشان تضيفه فوراً.</p>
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
                    <span className={hasUploadedFile ? 'admin-file-uploaded' : 'admin-file-missing'}>
                      <DownloadFileIcon size={13} />
                      <code dir="ltr">{item.file_name}</code>
                      {hasUploadedFile ? ' (مرفوع)' : ' (بدون ملف)'}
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
