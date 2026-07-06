import { createContext, useCallback, useContext, useState, type ReactNode } from "react";
import LoginDialog from "@/components/LoginDialog";

/**
 * سياق مركزي لنافذة تسجيل الدخول. يوفّر openLogin() لأي مكوّن في الشجرة،
 * فتُعرض نافذة واحدة موحّدة (Google + Apple) من كل نقاط الدخول بدل
 * التوجيه المباشر لمزوّد واحد. مصدر الحقيقة الوحيد لتجربة الدخول.
 */
type LoginDialogContextValue = {
  openLogin: () => void;
  closeLogin: () => void;
};

const LoginDialogContext = createContext<LoginDialogContextValue | null>(null);

export function LoginDialogProvider({ children }: { children: ReactNode }) {
  const [open, setOpen] = useState(false);
  const openLogin = useCallback(() => setOpen(true), []);
  const closeLogin = useCallback(() => setOpen(false), []);

  return (
    <LoginDialogContext.Provider value={{ openLogin, closeLogin }}>
      {children}
      <LoginDialog open={open} onClose={closeLogin} />
    </LoginDialogContext.Provider>
  );
}

/** خطّاف فتح نافذة الدخول الموحّدة. استخدم openLogin() في أي زر تسجيل دخول. */
export function useLogin(): LoginDialogContextValue {
  const ctx = useContext(LoginDialogContext);
  if (!ctx) {
    throw new Error("useLogin must be used within <LoginDialogProvider>");
  }
  return ctx;
}
