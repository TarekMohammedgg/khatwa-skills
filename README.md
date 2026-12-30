# مهارات خطوة | Khatwa Skills

صفحة هبوط بيعية لمجموعة مهارات الذكاء الاصطناعي من **خطوة Agency**، مبنية بـ **React + Vite + TypeScript + Three.js + Remotion (`@remotion/player`) + Motion** على هوية وثيم **خطوة Agency** (الأزرق الكحلي العميق وخطوط **ثمانية**).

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

## تعديل روابط الدفع والأسعار
افتح الملف [`src/config/site.ts`](src/config/site.ts):
- `gumroadUrl`: حط رابط منتجك على **Gumroad** مرة واحدة وهيتحدث في كل أزرار الصفحة تلقائياً.
- `bundles` / `priceEgp`: أسعار الباقات الحالية **مهارة بـ `250 ج.م` · مهارتين بـ `400 ج.م` · الـ 3 مهارات مع بعض بـ `500 ج.م`** (بدل 750).
- `paymentPhoneDisplay` / `whatsappInternational`: مضبوط على **`01063519131`** لفودافون كاش وإنستا باي وواتساب.

## إضافة أو تعديل المهارات (Skills)
افتح الملف [`src/config/skills.ts`](src/config/skills.ts):
- كل مهارة عبارة عن عنصر واحد في مصفوفة `SKILLS_CATALOG`.
- تقدر تعدّل اسم المهارة، الوصف، اسم الملف (`fileName`)، الحالة (`'available'` أو `'coming-soon'`)، ورابط Gumroad خاص بكل مهارة لو حابب (`gumroadUrl`).
- العرض التفاعلي الحي بـ **Remotion** بيتحدّث تلقائياً لكل مهارة.
