import { Dialog, DialogContent } from "@/components/ui/dialog";
import { useT } from "@/contexts/I18nContext";
import { LOGO_ICON_URL } from "@/components/Logo";

interface LoginDialogProps {
  open: boolean;
  onClose: () => void;
}

function AppleIcon() {
  return (
    <svg width="19" height="19" viewBox="0 0 384 512" xmlns="http://www.w3.org/2000/svg" aria-hidden="true">
      <path fill="currentColor" d="M318.7 268.7c-.2-36.7 16.4-64.4 50-84.8-18.8-26.9-47.2-41.7-84.7-44.6-35.5-2.8-74.3 20.7-88.5 20.7-15 0-49.4-19.7-76.4-19.7C63.3 141.2 4 184.8 4 273.5q0 39.3 14.4 81.2c12.8 36.7 59 126.7 107.2 125.2 25.2-.6 43-17.9 75.8-17.9 31.8 0 48.3 17.9 76.4 17.9 48.6-.7 90.4-82.5 102.6-119.3-65.2-30.7-61.7-90-61.7-91.9zm-56.6-164.2c27.3-32.4 24.8-61.9 24-72.5-24.1 1.4-52 16.4-67.9 34.9-17.5 19.8-27.8 44.3-25.6 71.9 26.1 2 49.9-11.4 69.5-34.3z"/>
    </svg>
  );
}

function GoogleIcon() {
  return (
    <svg width="18" height="18" viewBox="0 0 18 18" xmlns="http://www.w3.org/2000/svg" aria-hidden="true">
      <path d="M17.64 9.2c0-.637-.057-1.251-.164-1.84H9v3.481h4.844c-.209 1.125-.843 2.078-1.796 2.717v2.258h2.908c1.702-1.567 2.684-3.875 2.684-6.615z" fill="#4285F4"/>
      <path d="M9 18c2.43 0 4.467-.806 5.956-2.184l-2.908-2.258c-.806.54-1.837.86-3.048.86-2.344 0-4.328-1.584-5.036-3.711H.957v2.332A8.997 8.997 0 009 18z" fill="#34A853"/>
      <path d="M3.964 10.707A5.41 5.41 0 013.682 9c0-.593.102-1.17.282-1.707V4.961H.957A8.996 8.996 0 000 9c0 1.452.348 2.827.957 4.039l3.007-2.332z" fill="#FBBC05"/>
      <path d="M9 3.58c1.321 0 2.508.454 3.44 1.345l2.582-2.58C13.463.891 11.426 0 9 0A8.997 8.997 0 00.957 4.961L3.964 7.293C4.672 5.166 6.656 3.58 9 3.58z" fill="#EA4335"/>
    </svg>
  );
}

export default function LoginDialog({ open, onClose }: LoginDialogProps) {
  const t = useT();

  return (
    <Dialog open={open} onOpenChange={v => { if (!v) onClose(); }}>
      <DialogContent
        className="max-w-[400px] overflow-hidden rounded-[28px] border border-black/5 bg-card p-0 shadow-[0_24px_70px_-15px_rgba(0,0,0,0.35)]"
        dir="rtl"
      >
        {/* Header — light, Apple-like calm */}
        <div className="flex flex-col items-center px-8 pb-2 pt-10 text-center">
          <div className="mb-5 flex h-[68px] w-[68px] items-center justify-center rounded-[20px] bg-secondary shadow-[0_10px_24px_-8px_rgba(27,37,89,0.55)]">
            <img src={LOGO_ICON_URL} alt="Postaura" className="h-9 w-9 object-contain" />
          </div>
          <h2 className="text-[22px] font-bold leading-tight tracking-tight text-foreground">
            {t("login.title")}
          </h2>
          <p className="mt-2 text-[14px] leading-relaxed text-muted-foreground">
            {t("login.subtitle")}
          </p>
        </div>

        {/* Body */}
        <div className="px-8 pb-9 pt-7">
          <div className="flex flex-col gap-3">
            {/* Apple first — matches Apple HIG ordering */}
            <a
              href="/api/auth/apple"
              className="group flex h-[52px] w-full items-center justify-center gap-2.5 rounded-2xl bg-black text-[15px] font-semibold text-white transition-[transform,box-shadow] duration-200 ease-out hover:shadow-[0_8px_20px_-6px_rgba(0,0,0,0.5)] active:scale-[0.98]"
            >
              <AppleIcon />
              {t("login.apple")}
            </a>

            {/* Google */}
            <a
              href="/api/auth/google"
              className="group flex h-[52px] w-full items-center justify-center gap-2.5 rounded-2xl border border-border bg-card text-[15px] font-semibold text-foreground transition-[transform,background-color,box-shadow] duration-200 ease-out hover:bg-muted hover:shadow-[0_6px_16px_-8px_rgba(0,0,0,0.25)] active:scale-[0.98]"
            >
              <GoogleIcon />
              {t("login.google")}
            </a>
          </div>

          {/* Divider */}
          <div className="my-6 flex items-center gap-3">
            <span className="h-px flex-1 bg-border" />
            <span className="text-[10px] font-semibold uppercase tracking-[0.12em] text-muted-foreground">
              {t("login.secure")}
            </span>
            <span className="h-px flex-1 bg-border" />
          </div>

          <p className="text-center text-[11.5px] leading-relaxed text-muted-foreground">
            {t("login.agreePrefix")}{" "}
            <a href="/terms" className="font-medium text-secondary hover:underline">{t("login.terms")}</a>
            {" "}{t("login.and")}{" "}
            <a href="/privacy" className="font-medium text-secondary hover:underline">{t("login.privacy")}</a>
          </p>
        </div>
      </DialogContent>
    </Dialog>
  );
}
