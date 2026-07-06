#!/usr/bin/env bash
# ============================================================
# Postaura — سكربت النشر الموحّد للموقع (postaura.ai)
# الغرض: ضمان بناء الواجهة + الخادم معاً ثم إعادة التشغيل،
#        لمنع بقاء بناء قديم منشوراً (سبب "تعطّل خيارات لوحة التحكم").
# الاستخدام: bash deploy_site.sh
# ============================================================
set -euo pipefail

APP_DIR="/var/www/postora"
PM2_NAME="postora"
BACKUP_ROOT="/home/ubuntu/_deploy_backups"
TS="$(date +%Y%m%d_%H%M%S)"

echo "================================================="
echo " نشر موقع Postaura — $TS"
echo "================================================="

cd "$APP_DIR"

# 1) نسخة احتياطية لبناء dist الحالي (واحدة لكل نشر، تُنظّف القديمة تلقائياً)
mkdir -p "$BACKUP_ROOT"
if [ -d "$APP_DIR/dist" ]; then
  echo "[1/6] نسخ احتياطي لـ dist الحالي..."
  tar czf "$BACKUP_ROOT/site_dist_$TS.tgz" -C "$APP_DIR" dist 2>/dev/null || true
  # الإبقاء على آخر 3 نسخ فقط
  ls -1t "$BACKUP_ROOT"/site_dist_*.tgz 2>/dev/null | tail -n +4 | xargs -r rm -f
else
  echo "[1/6] لا يوجد dist سابق — تخطّي النسخ الاحتياطي."
fi

# 2) فحص الأنواع (لا يوقف النشر، تحذيري فقط)
echo "[2/6] فحص TypeScript (تحذيري)..."
npm run check 2>&1 | tail -5 || echo "  (تحذيرات فحص — لم تُوقف النشر)"

# 3) بناء الواجهة + الخادم معاً (الخطوة الحاسمة)
echo "[3/6] بناء الواجهة والخادم (vite + esbuild)..."
npm run build

# 4) التحقق أن البناء أنتج الملفات المتوقعة
echo "[4/6] التحقق من مخرجات البناء..."
[ -f "$APP_DIR/dist/index.js" ] || { echo "خطأ: dist/index.js غير موجود — أُلغي النشر"; exit 1; }
[ -d "$APP_DIR/dist/public" ] || { echo "خطأ: dist/public غير موجود — أُلغي النشر"; exit 1; }
echo "  ✓ dist/index.js و dist/public موجودان"

# 5) إعادة تشغيل الخدمة
echo "[5/6] إعادة تشغيل PM2 ($PM2_NAME)..."
pm2 restart "$PM2_NAME" --update-env
pm2 save 2>/dev/null || true

# 6) فحص صحّي
echo "[6/6] فحص صحّي (HTTP)..."
sleep 3
CODE="$(curl -s -o /dev/null -w '%{http_code}' http://127.0.0.1:3000/ || echo 000)"
echo "  استجابة الخادم المحلي: HTTP $CODE"
if [ "$CODE" = "200" ] || [ "$CODE" = "302" ] || [ "$CODE" = "304" ]; then
  echo "================================================="
  echo " ✓ النشر اكتمل بنجاح — الموقع يعمل."
  echo "================================================="
else
  echo "================================================="
  echo " ✗ تحذير: استجابة غير متوقعة ($CODE). راجع: pm2 logs $PM2_NAME"
  echo "================================================="
  exit 1
fi
