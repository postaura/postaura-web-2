/**
 * تجميع ترجمات واجهة الموقع في خريطة واحدة (lang → dict).
 * اللغتان المدعومتان فقط: العربية (ar) والإنجليزية (en)، وكلاهما مكتوب يدوياً في base.ts.
 *
 * النوع TKey يشتق من مفاتيح العربية لضمان أمان الأنواع في useT().
 */
import { ar, en } from "./base";

export type TKey = keyof typeof ar;

export const translations: Record<string, Record<string, string>> = {
  ar,
  en,
};
