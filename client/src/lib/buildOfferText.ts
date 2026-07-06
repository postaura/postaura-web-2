// دمج حقول العرض الأربعة في نص منظّم واحد يُرسل للمحرّك (دون كسر منطق offerText)
// مستخرَجة كوحدة مستقلة لتسهيل الاختبار وإعادة الاستخدام.
export function buildOfferText(args: {
  product: string;
  extras: string;
  oldPrice: string;
  newPrice: string;
  currency: string; // الرمز النهائي للعملة (أو نص "أخرى")
}): string {
  const cur = args.currency.trim();
  const withCur = (price: string) => {
    const p = price.trim();
    if (!p) return "";
    return cur ? `${p} ${cur}` : p;
  };
  const parts: string[] = [];
  if (args.product.trim()) parts.push(`المنتج/الخدمة: ${args.product.trim()}`);
  if (args.extras.trim()) parts.push(`الإضافات: ${args.extras.trim()}`);
  const oldP = withCur(args.oldPrice);
  const newP = withCur(args.newPrice);
  if (oldP) parts.push(`السعر السابق: ${oldP}`);
  if (newP) parts.push(`السعر الحالي: ${newP}`);
  return parts.join(" | ");
}
