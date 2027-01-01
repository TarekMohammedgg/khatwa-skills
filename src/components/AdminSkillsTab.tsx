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
  PlusIcon,
  SearchIcon,
  UploadIcon,
} from './Icons';

export interface DbSkillRecord {
  id: string;
  title: string;
  short_title: string | null;
  item_type: SkillItemType | null;
  category: SkillCategory | null;
  category_label: string | null;
  status: SkillStatus | null;
  file_name: string;
  storage_path: string | null;
  r2_exists?: boolean;
  file_size_bytes?: number | null;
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
  position: number;
}

interface AdminSkillsTabProps {
  token: string;
  onUnauthorized: () => void;
  onSkillsLoaded?: (skills: DbSkillRecord[]) => void;
}

const ACCEPTED_EXTENSIONS = '.skill,.md,.txt,.json,.zip,.pdf,.yaml,.yml,.tsx,.ts,.js,.csv';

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

function demoVariantForCategory(category: SkillCategory): SkillDemoVariant {
  if (category === 'web') return 'landing-craft';
  if (category === 'brand') return 'brand-system';
  if (category === 'content') return 'ad-storyboard';
  return 'motion-reel';
}

function sortOrderToPosition(sortOrder: number | null | undefined, fallbackPos: number): number {
  if (typeof sortOrder !== 'number' || !Number.isFinite(sortOrder)) return fallbackPos;
  return Math.max(1, Math.round(sortOrder / 10));
}

function createEmptyForm(nextPosition: number): SkillFormState {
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
    position: nextPosition,
  };
}

function recordToForm(record: DbSkillRecord, indexFallback: number): SkillFormState {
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
    position: sortOrderToPosition(record.sort_order, indexFallback),
  };
}

function triggerFileDownload(url: string, fileName?: string) {
  const link = document.createElement('a');
  link.href = url;
  if (fileName) link.download = fileName;
  link.rel = 'noopener';
  link.style.display = 'none';
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
}

export const AdminSkillsTab: React.FC<AdminSkillsTabProps> = ({
  token,
  onUnauthorized,
  onSkillsLoaded,
}) => {
  const [items, setItems] = useState<DbSkillRecord[]>([]);
  const [loading, setLoading] = useState<boolean>(true);
  const [loadError, setLoadError] = useState<string | null>(null);

  const [query, setQuery] = useState('');
  const [typeFilter, setTypeFilter] = useState<'all' | SkillItemType>('all');

  const [editorOpen, setEditorOpen] = useState<boolean>(false);
  const [showAdvanced, setShowAdvanced] = useState<boolean>(false);
  const [isDragging, setIsDragging] = useState<boolean>(false);

  const [form, setForm] = useState<SkillFormState>(() => createEmptyForm(1));
  const [selectedFile, setSelectedFile] = useState<File | null>(null);
  const [saveBusy, setSaveBusy] = useState<boolean>(false);
  const [saveStage, setSaveStage] = useState<string | null>(null);
  const [saveError, setSaveError] = useState<string | null>(null);
  const [statusNotice, setStatusNotice] = useState<string | null>(null);

  const [downloadingId, setDownloadingId] = useState<string | null>(null);
  const [downloadedId, setDownloadedId] = useState<string | null>(null);
  const [bulkProgress, setBulkProgress] = useState<{ current: number; total: number } | null>(null);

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
        setLoadError(data.error || 'تعذّر تحميل المهارات.');
        return;
      }

      const list = data.skills ?? [];
      setItems(list);
      onSkillsLoaded?.(list);
    } catch {
      setLoadError('مفيش اتصال بالسيرفر حالياً.');
    } finally {
      setLoading(false);
    }
  }, [token, onUnauthorized, onSkillsLoaded]);

  useEffect(() => {
    void loadSkills();
  }, [loadSkills]);

  const nextPosition = items.length + 1;

  const positionOptions = useMemo(() => {
    const totalSlots = Math.max(items.length + (form.originalId ? 0 : 1), form.position, 6);
    return Array.from({ length: totalSlots }, (_, idx) => {
      const pos = idx + 1;
      let label = `رقم ${pos}`;
      if (pos === 1) label = 'الأول (1)';
      else if (pos === totalSlots) label = `الأخير (${pos})`;
      return { value: pos, label };
    });
  }, [items.length, form.originalId, form.position]);

  const distinctTypes = useMemo(() => {
    const set = new Set<SkillItemType>();
    for (const item of items) set.add(item.item_type || 'skill');
    return set;
  }, [items]);

  const downloadableItems = useMemo(
    () =>
      items.filter((item) =>
        item.r2_exists !== undefined ? item.r2_exists : Boolean(item.storage_path || item.file_name)
      ),
    [items]
  );

  const filteredItems = useMemo(() => {
    const q = query.trim().toLowerCase();
    return items.filter((item) => {
      if (typeFilter !== 'all' && (item.item_type || 'skill') !== typeFilter) return false;
      if (!q) return true;
      return (
        item.title.toLowerCase().includes(q) ||
        (item.short_title || '').toLowerCase().includes(q) ||
        item.file_name.toLowerCase().includes(q) ||
        (item.command || '').toLowerCase().includes(q)
      );
    });
  }, [items, query, typeFilter]);

  const applyPickedFile = useCallback(
    (file: File, startFresh: boolean) => {
      setSelectedFile(file);
      setSaveError(null);
      setStatusNotice(null);

      const guessedType = guessTypeFromFile(file.name);
      const prettyName = prettifyTitleFromFile(file.name);

      setForm((prev) => {
        const base = startFresh ? createEmptyForm(nextPosition) : prev;
        return {
          ...base,
          fileName: file.name,
          title: base.title.trim() ? base.title : prettyName,
          itemType: startFresh ? guessedType : base.itemType,
          category: startFresh ? 'visual' : base.category,
        };
      });

      if (startFresh) {
        setShowAdvanced(false);
        setEditorOpen(true);
        window.setTimeout(() => {
          editorRef.current?.scrollIntoView({ behavior: 'smooth', block: 'start' });
        }, 40);
      }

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
          .catch(() => undefined);
      }
    },
    [nextPosition]
  );

  const openNewEditor = () => {
    setForm(createEmptyForm(nextPosition));
    setSelectedFile(null);
    setSaveError(null);
    setStatusNotice(null);
    setShowAdvanced(false);
    setEditorOpen(true);
    if (fileInputRef.current) fileInputRef.current.value = '';
  };

  const openEditEditor = (record: DbSkillRecord, indexFallback: number) => {
    setForm(recordToForm(record, indexFallback));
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
    if (e.currentTarget === e.target) setIsDragging(false);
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

  const requestSignedDownload = useCallback(
    async (skillId: string): Promise<{ url: string; fileName?: string } | null> => {
      const res = await fetch('/api/admin-skills', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify({ action: 'sign_download', id: skillId }),
      });

      if (res.status === 401) {
        onUnauthorized();
        return null;
      }

      const data = (await res.json().catch(() => ({}))) as {
        ok?: boolean;
        downloadUrl?: string;
        fileName?: string;
        error?: string;
      };

      if (!res.ok || !data.ok || !data.downloadUrl) {
        throw new Error(data.error || 'الملف غير متوفر على R2.');
      }

      return { url: data.downloadUrl, fileName: data.fileName };
    },
    [token, onUnauthorized]
  );

  const handleAdminDownload = async (item: DbSkillRecord) => {
    setLoadError(null);
    setDownloadingId(item.id);
    try {
      const signed = await requestSignedDownload(item.id);
      if (!signed) return;
      triggerFileDownload(signed.url, signed.fileName || item.file_name);
      setDownloadedId(item.id);
      window.setTimeout(() => {
        setDownloadedId((prev) => (prev === item.id ? null : prev));
      }, 2200);
    } catch (err) {
      setLoadError(err instanceof Error ? err.message : 'تعذّر تجهيز رابط التنزيل.');
    } finally {
      setDownloadingId(null);
    }
  };

  const handleDownloadAll = async () => {
    if (downloadableItems.length === 0 || bulkProgress) return;
    setLoadError(null);
    setStatusNotice(null);

    const total = downloadableItems.length;
    let succeeded = 0;

    for (let i = 0; i < total; i++) {
      const item = downloadableItems[i];
      setBulkProgress({ current: i + 1, total });
      try {
        const signed = await requestSignedDownload(item.id);
        if (!signed) break;
        triggerFileDownload(signed.url, signed.fileName || item.file_name);
        succeeded += 1;
        if (i < total - 1) {
          await new Promise((r) => window.setTimeout(r, 380));
        }
      } catch (err) {
        setLoadError(
          `توقف التنزيل عند «${item.short_title || item.title}»: ${
            err instanceof Error ? err.message : 'خطأ غير متوقع'
          }`
        );
      }
    }

    setBulkProgress(null);
    if (succeeded > 0) {
      setStatusNotice(`بدأ تنزيل ${succeeded} من ${total} ملفات.`);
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
        setSaveStage('جاري رفع الملف...');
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
          setSaveError(signData.error || 'تعذّر تجهيز رابط الرفع.');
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
          setSaveError('فشل رفع الملف — تأكد إن الحجم أقل من 50MB.');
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
        demoVariant: form.originalId ? form.demoVariant : demoVariantForCategory(form.category),
        examplePrompt: form.examplePrompt.trim(),
        highlights: form.highlightsText,
        skillMdPreview: form.skillMdPreviewText,
        sortOrder: form.position * 10,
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
        setSaveError(saveData.error || 'تعذّر حفظ المهارة.');
        return;
      }

      const savedTitle = form.title.trim();
      setStatusNotice(
        saveData.mode === 'updated'
          ? `تم تحديث «${savedTitle}».`
          : `تمت إضافة «${savedTitle}» للمكتبة.`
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
    setLoadError(null);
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

      const data = (await res.json().catch(() => ({}))) as { ok?: boolean; error?: string };
      if (!res.ok || !data.ok) {
        setLoadError(data.error || 'تعذّر حذف المهارة.');
        return;
      }

      setConfirmDeleteId(null);
      if (form.originalId === id) {
        closeEditor();
      }
      setStatusNotice(`تم حذف «${title}».`);
      await loadSkills();
    } finally {
      setBusyDeleteId(null);
    }
  };

  return (
    <section
      className={`adm-panel ${isDragging && !editorOpen ? 'is-drop-active' : ''}`}
      onDragOver={!editorOpen ? handleDragOver : undefined}
      onDragLeave={!editorOpen ? handleDragLeave : undefined}
      onDrop={!editorOpen ? (e) => handleDropFile(e, true) : undefined}
    >
      <div className="adm-panel-bar">
        <div className="adm-panel-title-group">
          <h2>المهارات والملفات</h2>
          <p className="adm-panel-sub">
            {items.length} مهارة · {downloadableItems.length} جاهزة للتنزيل من R2
          </p>
        </div>

        <div className="adm-panel-actions">
          {downloadableItems.length > 1 && (
            <button
              type="button"
              disabled={Boolean(bulkProgress) || Boolean(downloadingId)}
              onClick={() => void handleDownloadAll()}
              className="adm-btn adm-btn-secondary"
            >
              <DownloadFileIcon size={15} />
              <span>
                {bulkProgress
                  ? `جاري التنزيل (${bulkProgress.current}/${bulkProgress.total})...`
                  : `تنزيل الكل (${downloadableItems.length})`}
              </span>
            </button>
          )}

          {!editorOpen && (
            <button type="button" onClick={openNewEditor} className="adm-btn adm-btn-primary">
              <PlusIcon size={15} />
              <span>رفع مهارة</span>
            </button>
          )}
        </div>
      </div>

      {statusNotice && (
        <div style={{ padding: '12px 20px 0' }}>
          <div className="adm-alert adm-alert-success" role="status">
            <span className="adm-alert-inner">
              <CheckIcon size={15} />
              <span>{statusNotice}</span>
            </span>
            <button
              type="button"
              onClick={() => setStatusNotice(null)}
              className="adm-icon-btn"
              aria-label="إغلاق التنبيه"
            >
              <CloseIcon size={14} />
            </button>
          </div>
        </div>
      )}

      {loadError && (
        <div style={{ padding: '12px 20px 0' }}>
          <div className="adm-alert adm-alert-error" role="alert">
            <span>{loadError}</span>
            <button
              type="button"
              onClick={() => setLoadError(null)}
              className="adm-icon-btn"
              aria-label="إغلاق التنبيه"
            >
              <CloseIcon size={14} />
            </button>
          </div>
        </div>
      )}

      {/* Inline Upload / Edit Form */}
      {editorOpen && (
        <form ref={editorRef} onSubmit={handleSave} className="adm-editor">
          <div className="adm-editor-head">
            <h3>{form.originalId ? `تعديل: ${form.title}` : 'إضافة مهارة جديدة'}</h3>
            <button
              type="button"
              onClick={closeEditor}
              className="adm-icon-btn"
              aria-label="إغلاق"
            >
              <CloseIcon size={16} />
            </button>
          </div>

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
            className={`adm-dropzone ${isDragging ? 'is-dragging' : ''} ${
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
              <>
                <span className="adm-dropzone-info">
                  <CheckIcon size={15} />
                  <code dir="ltr">{selectedFile.name}</code>
                  <span>({formatFileSize(selectedFile.size)})</span>
                </span>
                <button
                  type="button"
                  onClick={(e) => {
                    e.stopPropagation();
                    setSelectedFile(null);
                  }}
                  className="adm-btn adm-btn-ghost"
                >
                  تغيير
                </button>
              </>
            ) : form.existingStoragePath ? (
              <>
                <span className="adm-dropzone-info">
                  <DownloadFileIcon size={15} />
                  <code dir="ltr">{form.fileName}</code>
                  <span>· مرفوع على R2</span>
                </span>
                <span className="adm-field-hint">اضغط أو اسحب ملف لاستبداله</span>
              </>
            ) : (
              <>
                <span className="adm-dropzone-info">
                  <UploadIcon size={17} />
                  <span>اسحب ملف المهارة هنا أو اضغط للاختيار</span>
                </span>
                <span className="adm-field-hint">.skill / .zip / .md حتى 50MB</span>
              </>
            )}
          </div>

          <div className="adm-form-grid">
            <label className="adm-field">
              <span className="adm-field-label">الاسم</span>
              <input
                type="text"
                required
                value={form.title}
                onChange={(e) => setForm((prev) => ({ ...prev, title: e.target.value }))}
                placeholder="مثال: نبض — أخبار وتريندات"
                className="adm-input"
              />
            </label>

            <label className="adm-field">
              <span className="adm-field-label">التصنيف</span>
              <select
                value={form.category}
                onChange={(e) =>
                  setForm((prev) => ({ ...prev, category: e.target.value as SkillCategory }))
                }
                className="adm-input"
              >
                {EDITABLE_CATEGORIES.map((cat) => (
                  <option key={cat.id} value={cat.id}>
                    {cat.label}
                  </option>
                ))}
              </select>
            </label>

            <label className="adm-field adm-field-full">
              <span className="adm-field-label">وصف مختصر</span>
              <textarea
                rows={2}
                required
                value={form.description}
                onChange={(e) => setForm((prev) => ({ ...prev, description: e.target.value }))}
                placeholder="سطر أو سطرين يوضحوا نتيجة المهارة..."
                className="adm-textarea"
              />
            </label>
          </div>

          <div>
            <button
              type="button"
              onClick={() => setShowAdvanced((prev) => !prev)}
              className="adm-advanced-btn"
              aria-expanded={showAdvanced}
            >
              <span>خيارات إضافية (الحالة، النوع، الترتيب)</span>
              <ChevronDownIcon size={15} className={`adm-chevron ${showAdvanced ? 'is-open' : ''}`} />
            </button>

            {showAdvanced && (
              <div className="adm-form-grid" style={{ marginTop: 12 }}>
                <label className="adm-field">
                  <span className="adm-field-label">الحالة</span>
                  <select
                    value={form.status}
                    onChange={(e) =>
                      setForm((prev) => ({ ...prev, status: e.target.value as SkillStatus }))
                    }
                    className="adm-input"
                  >
                    <option value="available">جاهزة للتحميل</option>
                    <option value="coming-soon">قريباً</option>
                  </select>
                </label>

                <label className="adm-field">
                  <span className="adm-field-label">النوع</span>
                  <select
                    value={form.itemType}
                    onChange={(e) =>
                      setForm((prev) => ({ ...prev, itemType: e.target.value as SkillItemType }))
                    }
                    className="adm-input"
                  >
                    {SKILL_ITEM_TYPES.map((t) => (
                      <option key={t.id} value={t.id}>
                        {t.shortLabel}
                      </option>
                    ))}
                  </select>
                </label>

                <label className="adm-field">
                  <span className="adm-field-label">الترتيب</span>
                  <select
                    value={form.position}
                    onChange={(e) =>
                      setForm((prev) => ({ ...prev, position: Number(e.target.value) || 1 }))
                    }
                    className="adm-input"
                  >
                    {positionOptions.map((opt) => (
                      <option key={opt.value} value={opt.value}>
                        {opt.label}
                      </option>
                    ))}
                  </select>
                </label>

                <label className="adm-field">
                  <span className="adm-field-label">مثال للاستخدام</span>
                  <input
                    type="text"
                    value={form.examplePrompt}
                    onChange={(e) =>
                      setForm((prev) => ({ ...prev, examplePrompt: e.target.value }))
                    }
                    placeholder="مثال اختياري..."
                    className="adm-input"
                  />
                </label>
              </div>
            )}
          </div>

          {saveError && (
            <div className="adm-alert adm-alert-error" role="alert">
              <span>{saveError}</span>
            </div>
          )}

          <div className="adm-editor-foot">
            <button type="submit" disabled={saveBusy} className="adm-btn adm-btn-primary">
              <span>
                {saveBusy
                  ? saveStage || 'جاري الحفظ...'
                  : form.originalId
                    ? 'حفظ التعديلات'
                    : 'رفع وحفظ'}
              </span>
            </button>
            <button
              type="button"
              disabled={saveBusy}
              onClick={closeEditor}
              className="adm-btn adm-btn-secondary"
            >
              إلغاء
            </button>
          </div>
        </form>
      )}

      {/* Search & optional Type filter (only shown when meaningful) */}
      {(items.length > 4 || distinctTypes.size > 1) && (
        <div className="adm-subbar">
          {distinctTypes.size > 1 ? (
            <div className="adm-seg-group" role="tablist" aria-label="تصفية النوع">
              <button
                type="button"
                role="tab"
                aria-selected={typeFilter === 'all'}
                onClick={() => setTypeFilter('all')}
                className={`adm-seg-btn ${typeFilter === 'all' ? 'is-active' : ''}`}
              >
                الكل ({items.length})
              </button>
              {SKILL_ITEM_TYPES.filter((t) => distinctTypes.has(t.id)).map((typeOpt) => {
                const count = items.filter((i) => (i.item_type || 'skill') === typeOpt.id).length;
                return (
                  <button
                    key={typeOpt.id}
                    type="button"
                    role="tab"
                    aria-selected={typeFilter === typeOpt.id}
                    onClick={() => setTypeFilter(typeOpt.id)}
                    className={`adm-seg-btn ${typeFilter === typeOpt.id ? 'is-active' : ''}`}
                  >
                    {typeOpt.shortLabel} ({count})
                  </button>
                );
              })}
            </div>
          ) : (
            <span className="adm-panel-sub">
              اسحب أي ملف <code dir="ltr" className="adm-mono">.skill</code> هنا للرفع السريع
            </span>
          )}

          <label className="adm-search">
            <SearchIcon size={15} className="adm-search-icon" />
            <input
              type="search"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="بحث بالاسم أو الملف..."
              className="adm-search-input"
            />
          </label>
        </div>
      )}

      {/* Skills List */}
      {loading ? (
        <div className="adm-skeleton-list" aria-busy="true">
          <div className="adm-skeleton-row" />
          <div className="adm-skeleton-row" />
          <div className="adm-skeleton-row" />
        </div>
      ) : filteredItems.length === 0 ? (
        <div className="adm-empty">
          <p>مفيش مهارات مطابقة حالياً.</p>
          {!editorOpen && (
            <button type="button" onClick={openNewEditor} className="adm-btn adm-btn-secondary">
              <PlusIcon size={14} />
              <span>رفع أول مهارة</span>
            </button>
          )}
        </div>
      ) : (
        <ul className="adm-list">
          {filteredItems.map((item, idx) => {
            const isConfirming = confirmDeleteId === item.id;
            const isReadyOnR2 =
              item.r2_exists !== undefined
                ? item.r2_exists
                : Boolean(item.storage_path || item.file_name);
            const isDownloading = downloadingId === item.id;
            const isDownloaded = downloadedId === item.id;

            return (
              <li key={item.id} className="adm-row">
                <div className="adm-row-main">
                  <div className="adm-row-head">
                    <span className="adm-row-title">{item.title}</span>
                    <span
                      className={`adm-pill ${
                        item.status === 'coming-soon' ? 'adm-pill-muted' : 'adm-pill-ready'
                      }`}
                    >
                      {item.status === 'coming-soon' ? 'قريباً' : 'جاهزة'}
                    </span>
                    {distinctTypes.size > 1 && (
                      <span className="adm-skill-tag">
                        {getSkillTypeLabel(item.item_type || 'skill')}
                      </span>
                    )}
                  </div>

                  <div className="adm-row-meta">
                    <code dir="ltr" className="adm-mono">
                      {item.file_name}
                    </code>
                    <span className="adm-meta-sep" aria-hidden="true">
                      ·
                    </span>
                    {isReadyOnR2 ? (
                      <span className="adm-file-ok">
                        R2
                        {typeof item.file_size_bytes === 'number'
                          ? ` · ${formatFileSize(item.file_size_bytes)}`
                          : ''}
                      </span>
                    ) : (
                      <span className="adm-file-missing">غير مرفوع على R2</span>
                    )}
                    {item.category_label && (
                      <>
                        <span className="adm-meta-sep" aria-hidden="true">
                          ·
                        </span>
                        <span>{item.category_label}</span>
                      </>
                    )}
                  </div>
                </div>

                <div className="adm-row-actions">
                  <button
                    type="button"
                    disabled={!isReadyOnR2 || isDownloading || Boolean(bulkProgress)}
                    onClick={() => void handleAdminDownload(item)}
                    className="adm-btn adm-btn-soft"
                    title={isReadyOnR2 ? `تنزيل ${item.file_name}` : 'ارفع الملف أولاً على R2'}
                  >
                    {isDownloaded ? <CheckIcon size={14} /> : <DownloadFileIcon size={15} />}
                    <span>
                      {isDownloading
                        ? 'جاري التنزيل...'
                        : isDownloaded
                          ? 'تم التنزيل'
                          : 'تنزيل'}
                    </span>
                  </button>

                  <button
                    type="button"
                    onClick={() => openEditEditor(item, idx + 1)}
                    className="adm-btn adm-btn-secondary"
                  >
                    تعديل
                  </button>

                  {isConfirming ? (
                    <>
                      <button
                        type="button"
                        disabled={busyDeleteId === item.id}
                        onClick={() => void handleDelete(item.id, item.title)}
                        className="adm-btn adm-btn-danger"
                      >
                        {busyDeleteId === item.id ? 'جاري الحذف...' : 'تأكيد'}
                      </button>
                      <button
                        type="button"
                        onClick={() => setConfirmDeleteId(null)}
                        className="adm-btn adm-btn-ghost"
                      >
                        تراجع
                      </button>
                    </>
                  ) : (
                    <button
                      type="button"
                      onClick={() => setConfirmDeleteId(item.id)}
                      className="adm-btn adm-btn-danger-ghost"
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
