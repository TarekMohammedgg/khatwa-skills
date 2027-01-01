export interface CompressedReceipt {
  base64: string;
  mime: string;
  previewUrl: string;
}

const MAX_DIMENSION = 1400;
const JPEG_QUALITY = 0.82;

/**
 * Compresses a phone screenshot in-browser to a crisp JPEG (< 350KB typical)
 * so uploads to Cloudflare Pages Functions are fast and lightweight.
 */
export async function compressReceiptImage(file: File): Promise<CompressedReceipt> {
  if (!file.type.startsWith('image/')) {
    throw new Error('اختار صورة صالحة (JPG أو PNG أو WebP).');
  }

  const objectUrl = URL.createObjectURL(file);
  try {
    const img = await new Promise<HTMLImageElement>((resolve, reject) => {
      const el = new Image();
      el.onload = () => resolve(el);
      el.onerror = () => reject(new Error('تعذّر قراءة الصورة. جرّب صورة تانية.'));
      el.src = objectUrl;
    });

    const scale = Math.min(1, MAX_DIMENSION / Math.max(img.width, img.height));
    const targetW = Math.max(1, Math.round(img.width * scale));
    const targetH = Math.max(1, Math.round(img.height * scale));

    const canvas = document.createElement('canvas');
    canvas.width = targetW;
    canvas.height = targetH;
    const ctx = canvas.getContext('2d');
    if (!ctx) {
      throw new Error('المتصفح مش قادر يعالج الصورة حالياً.');
    }

    ctx.fillStyle = '#ffffff';
    ctx.fillRect(0, 0, targetW, targetH);
    ctx.drawImage(img, 0, 0, targetW, targetH);

    const dataUrl = canvas.toDataURL('image/jpeg', JPEG_QUALITY);
    return {
      base64: dataUrl,
      mime: 'image/jpeg',
      previewUrl: dataUrl,
    };
  } finally {
    URL.revokeObjectURL(objectUrl);
  }
}

export function buildBuyerCodeWhatsappUrl(
  phone: string,
  accessCode: string,
  buyerName?: string | null,
  skillNames?: string[]
): string {
  const digits = phone.replace(/\D/g, '');
  const intl = digits.startsWith('0') ? `2${digits}` : digits.startsWith('20') ? digits : `20${digits}`;
  const greeting = buyerName ? `أهلاً يا ${buyerName}` : 'أهلاً بيك';
  const siteOrigin =
    typeof window !== 'undefined' ? window.location.origin : 'https://khatwa-skills.pages.dev';
  const cleanSkills = (skillNames || []).map((s) => s.trim()).filter(Boolean);
  const skillsLine =
    cleanSkills.length > 0 ? `\nالمهارات المفعّلة: ${cleanSkills.join('، ')}` : '';
  const msg = `${greeting}، تم تأكيد تحويلك وتفعيل المهارات المختارة بنجاح.${skillsLine}\n\nرقمك: ${phone}\nكود التفعيل: ${accessCode}\n\nافتح الموقع واضغط «دفعت قبل كده؟ فعّل بالكود» لتحميل مهاراتك المفعّلة:\n${siteOrigin}/#skills`;
  return `https://wa.me/${intl}?text=${encodeURIComponent(msg)}`;
}
