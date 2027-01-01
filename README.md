# مهارات خطوة | Khatwa Skills

صفحة هبوط بيعية لمجموعة مهارات الذكاء الاصطناعي من **خطوة Agency**، مبنية بـ **React + Vite + TypeScript + Remotion (`@remotion/player`) + Motion** وتعمل على **Cloudflare Pages + D1 + R2** على هوية وثيم **خطوة Agency** (الأزرق الكحلي العميق وخطوط **ثمانية**).

## التشغيل المحلي

```bash
npm install
npm run dev
```

للبناء النهائي للنشر:

```bash
npm run build
npm run preview
```

## الباقات والدفع

- الأسعار في `src/config/site.ts` مشتركة بين الواجهة وخادم Cloudflare. مهارة واحدة بـ 250 ج.م أو أي 4 مهارات مختلفة بـ 500 ج.م في نفس الطلب.
- التحويل اليدوي متاح عبر فودافون كاش وإنستا باي. بعد تفعيل Paymob على الخادم يتحوّل الموقع للدفع الإلكتروني. راجع [دليل التفعيل](CHECKOUT.md).
- اختبر التسعير ومسار الدفع بتشغيل `npm run test:payments` قبل النشر.

## إضافة أو تعديل المهارات (Skills)
افتح الملف [`src/config/skills.ts`](src/config/skills.ts):
- كل مهارة عبارة عن عنصر واحد في مصفوفة `SKILLS_CATALOG`.
- تقدر تعدّل اسم المهارة، الوصف، اسم الملف (`fileName`)، والحالة (`'available'` أو `'coming-soon'`).
- العرض التفاعلي الحي بـ **Remotion** بيتحدّث تلقائياً لكل مهارة.
