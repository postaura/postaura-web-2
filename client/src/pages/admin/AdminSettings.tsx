import { useState, useEffect } from "react";
import { Settings, Save, Gift, ImagePlus, MessageCircle, ShieldAlert, Fingerprint, Network, Power } from "lucide-react";
import AdminLayout from "@/components/AdminLayout";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Button } from "@/components/ui/button";
import { Switch } from "@/components/ui/switch";
import { Spinner } from "@/components/ui/spinner";
import { toast } from "sonner";
import { trpc } from "@/lib/trpc";
import { useT } from "@/contexts/I18nContext";

type SettingKey =
  | "freeTrialEnabled"
  | "freeLimit"
  | "extraImagePrice"
  | "adminWhatsapp"
  | "freeAbuseEnabled"
  | "freeAbuseMaxPerFingerprint"
  | "freeAbuseMaxPerIp";

function WhatsappField({
  current,
  onSave,
  saving,
}: {
  current: string;
  onSave: (key: SettingKey, value: string) => void;
  saving: boolean;
}) {
  const t = useT();
  const [value, setValue] = useState(current);
  useEffect(() => setValue(current), [current]);
  const changed = value.trim() !== current;

  return (
    <div className="rounded-lg border bg-card p-4 md:col-span-2">
      <div className="flex items-start gap-3">
        <div className="mt-0.5 rounded-md bg-green-500/10 p-2 text-green-600">
          <MessageCircle className="h-4 w-4" />
        </div>
        <div className="flex-1">
          <Label className="text-sm font-semibold">{t("admin.settings.adminWhatsapp")}</Label>
          <p className="mt-1 text-xs text-muted-foreground">{t("admin.settings.adminWhatsappHint")}</p>
          <div className="mt-3 flex flex-wrap items-center gap-2">
            <Input
              type="tel"
              dir="ltr"
              inputMode="tel"
              placeholder="+9665XXXXXXXX"
              value={value}
              onChange={(e) => setValue(e.target.value)}
              className="h-9 w-56"
            />
            <Button
              size="sm"
              className="h-9"
              disabled={!changed || saving}
              onClick={() => onSave("adminWhatsapp", value.trim())}
            >
              <Save className="me-1 h-3.5 w-3.5" />
              {t("admin.settings.save")}
            </Button>
          </div>
        </div>
      </div>
    </div>
  );
}

function SettingField({
  settingKey,
  icon: Icon,
  label,
  hint,
  current,
  def,
  onSave,
  saving,
  step = "0.01",
}: {
  settingKey: SettingKey;
  icon: typeof Gift;
  label: string;
  hint: string;
  current: string;
  def: string;
  onSave: (key: SettingKey, value: string) => void;
  saving: boolean;
  step?: string;
}) {
  const t = useT();
  const [value, setValue] = useState(current);
  useEffect(() => setValue(current), [current]);
  const changed = value.trim() !== current;

  return (
    <div className="rounded-lg border bg-card p-4">
      <div className="flex items-start gap-3">
        <div className="mt-0.5 rounded-md bg-primary/10 p-2 text-primary">
          <Icon className="h-4 w-4" />
        </div>
        <div className="flex-1">
          <Label className="text-sm font-semibold">{label}</Label>
          <p className="mt-1 text-xs text-muted-foreground">{hint}</p>
          <div className="mt-3 flex flex-wrap items-center gap-2">
            <Input
              type="number"
              min={0}
              step={step}
              value={value}
              onChange={(e) => setValue(e.target.value)}
              className="h-9 w-32"
            />
            <Button
              size="sm"
              className="h-9"
              disabled={!changed || saving || !value.trim()}
              onClick={() => onSave(settingKey, value.trim())}
            >
              <Save className="me-1 h-3.5 w-3.5" />
              {t("admin.settings.save")}
            </Button>
            <span className="text-xs text-muted-foreground">
              {t("admin.settings.default")}: {def}
            </span>
          </div>
        </div>
      </div>
    </div>
  );
}

function AbuseToggle({
  current,
  onSave,
  saving,
}: {
  current: string;
  onSave: (key: SettingKey, value: string) => void;
  saving: boolean;
}) {
  const t = useT();
  const enabled = current !== "0";

  return (
    <div className="rounded-lg border bg-card p-4 md:col-span-2">
      <div className="flex items-start gap-3">
        <div className="mt-0.5 rounded-md bg-primary/10 p-2 text-primary">
          <ShieldAlert className="h-4 w-4" />
        </div>
        <div className="flex flex-1 flex-wrap items-center justify-between gap-3">
          <div>
            <Label className="text-sm font-semibold">{t("admin.settings.freeAbuseEnabled")}</Label>
            <p className="mt-1 text-xs text-muted-foreground">{t("admin.settings.freeAbuseEnabledHint")}</p>
          </div>
          <Switch
            checked={enabled}
            disabled={saving}
            onCheckedChange={(c) => onSave("freeAbuseEnabled", c ? "1" : "0")}
          />
        </div>
      </div>
    </div>
  );
}

function FreeTrialToggle({
  current,
  onSave,
  saving,
}: {
  current: string;
  onSave: (key: SettingKey, value: string) => void;
  saving: boolean;
}) {
  const t = useT();
  const enabled = current !== "0";

  return (
    <div className="rounded-lg border bg-card p-4 md:col-span-2">
      <div className="flex items-start gap-3">
        <div
          className={`mt-0.5 rounded-md p-2 ${enabled ? "bg-green-500/10 text-green-600" : "bg-destructive/10 text-destructive"}`}
        >
          <Power className="h-4 w-4" />
        </div>
        <div className="flex flex-1 flex-wrap items-center justify-between gap-3">
          <div>
            <Label className="text-sm font-semibold">{t("admin.settings.freeTrialEnabled")}</Label>
            <p className="mt-1 text-xs text-muted-foreground">{t("admin.settings.freeTrialEnabledHint")}</p>
            <p className={`mt-1 text-xs font-medium ${enabled ? "text-green-600" : "text-destructive"}`}>
              {enabled ? t("admin.settings.freeTrialOn") : t("admin.settings.freeTrialOff")}
            </p>
          </div>
          <Switch
            checked={enabled}
            disabled={saving}
            onCheckedChange={(c) => onSave("freeTrialEnabled", c ? "1" : "0")}
          />
        </div>
      </div>
    </div>
  );
}

export default function AdminSettings() {
  const t = useT();
  const utils = trpc.useUtils();
  const { data, isLoading } = trpc.admin.settings.useQuery();

  const updateMut = trpc.admin.updateSetting.useMutation({
    onSuccess: () => {
      toast.success(t("admin.settings.saved"));
      utils.admin.settings.invalidate();
    },
    onError: (e) => toast.error(e.message),
  });

  const onSave = (key: SettingKey, value: string) => updateMut.mutate({ key, value });

  return (
    <AdminLayout active="settings">
      <div className="space-y-6">
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <Settings className="h-5 w-5 text-primary" />
              {t("admin.settings.title")}
            </CardTitle>
            <p className="text-sm text-muted-foreground">{t("admin.settings.desc")}</p>
          </CardHeader>
          <CardContent>
            {isLoading || !data ? (
              <div className="flex justify-center py-12"><Spinner /></div>
            ) : (
              <div className="grid gap-4 md:grid-cols-2">
                <FreeTrialToggle
                  current={data.values.freeTrialEnabled ?? "1"}
                  onSave={onSave}
                  saving={updateMut.isPending}
                />
                <SettingField
                  settingKey="freeLimit"
                  icon={Gift}
                  label={t("admin.settings.freeLimit")}
                  hint={t("admin.settings.freeLimitHint")}
                  current={data.values.freeLimit}
                  def={data.defaults.freeLimit}
                  onSave={onSave}
                  saving={updateMut.isPending}
                />
                <SettingField
                  settingKey="extraImagePrice"
                  icon={ImagePlus}
                  label={t("admin.settings.extraImagePrice")}
                  hint={t("admin.settings.extraImagePriceHint")}
                  current={data.values.extraImagePrice}
                  def={data.defaults.extraImagePrice}
                  onSave={onSave}
                  saving={updateMut.isPending}
                />
                <WhatsappField
                  current={data.values.adminWhatsapp ?? ""}
                  onSave={onSave}
                  saving={updateMut.isPending}
                />
              </div>
            )}
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <ShieldAlert className="h-5 w-5 text-primary" />
              {t("admin.settings.abuseTitle")}
            </CardTitle>
            <p className="text-sm text-muted-foreground">{t("admin.settings.abuseDesc")}</p>
          </CardHeader>
          <CardContent>
            {isLoading || !data ? (
              <div className="flex justify-center py-12"><Spinner /></div>
            ) : (
              <div className="grid gap-4 md:grid-cols-2">
                <AbuseToggle
                  current={data.values.freeAbuseEnabled ?? "1"}
                  onSave={onSave}
                  saving={updateMut.isPending}
                />
                <SettingField
                  settingKey="freeAbuseMaxPerFingerprint"
                  icon={Fingerprint}
                  label={t("admin.settings.freeAbuseMaxPerFingerprint")}
                  hint={t("admin.settings.freeAbuseMaxPerFingerprintHint")}
                  current={data.values.freeAbuseMaxPerFingerprint ?? data.defaults.freeAbuseMaxPerFingerprint}
                  def={data.defaults.freeAbuseMaxPerFingerprint}
                  onSave={onSave}
                  saving={updateMut.isPending}
                  step="1"
                />
                <SettingField
                  settingKey="freeAbuseMaxPerIp"
                  icon={Network}
                  label={t("admin.settings.freeAbuseMaxPerIp")}
                  hint={t("admin.settings.freeAbuseMaxPerIpHint")}
                  current={data.values.freeAbuseMaxPerIp ?? data.defaults.freeAbuseMaxPerIp}
                  def={data.defaults.freeAbuseMaxPerIp}
                  onSave={onSave}
                  saving={updateMut.isPending}
                  step="1"
                />
              </div>
            )}
          </CardContent>
        </Card>
      </div>
    </AdminLayout>
  );
}
