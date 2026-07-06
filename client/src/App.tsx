import { Toaster } from "@/components/ui/sonner";
import { TooltipProvider } from "@/components/ui/tooltip";
import { Route, Switch } from "wouter";
import { lazy, Suspense } from "react";
import ErrorBoundary from "./components/ErrorBoundary";
import { ThemeProvider } from "./contexts/ThemeContext";
import { I18nProvider } from "./contexts/I18nContext";
import { LoginDialogProvider } from "./contexts/LoginDialogContext";
import AppLayout from "./components/AppLayout";

// الصفحات تُحمّل كسولاً (code-splitting) لتقليل حجم الحزمة الأولية وتسريع أول رسم
const NotFound = lazy(() => import("@/pages/NotFound"));
const Home = lazy(() => import("./pages/Home"));
const Generator = lazy(() => import("./pages/Generator"));
const History = lazy(() => import("./pages/History"));
const Studio = lazy(() => import("./pages/Studio"));
const BusinessSetup = lazy(() => import("./pages/BusinessSetup"));
const Products = lazy(() => import("./pages/Products"));
const SocialConnect = lazy(() => import("./pages/SocialConnect"));
const PostsSchedule = lazy(() => import("./pages/PostsSchedule"));
const Onboarding = lazy(() => import("./pages/Onboarding"));
const Brands = lazy(() => import("./pages/Brands"));
const Credits = lazy(() => import("./pages/Credits"));
const Subscription = lazy(() => import("./pages/Subscription"));
const Gallery = lazy(() => import("./pages/Gallery"));
const About = lazy(() => import("./pages/About"));
const Contact = lazy(() => import("./pages/Contact"));
const Privacy = lazy(() => import("./pages/Privacy"));
const Terms = lazy(() => import("./pages/Terms"));
const Faq = lazy(() => import("./pages/Faq"));
const PaymentResult = lazy(() => import("./pages/PaymentResult"));
const AdminOverview = lazy(() => import("./pages/admin/AdminOverview"));
const AdminUsers = lazy(() => import("./pages/admin/AdminUsers"));
const AdminUserDetail = lazy(() => import("./pages/admin/AdminUserDetail"));
const AdminCredit = lazy(() => import("./pages/admin/AdminCredit"));
const AdminFinance = lazy(() => import("./pages/admin/AdminFinance"));
const AdminGenerations = lazy(() => import("./pages/admin/AdminGenerations"));
const AdminGallery = lazy(() => import("./pages/admin/AdminGallery"));
const AdminCoupons = lazy(() => import("./pages/admin/AdminCoupons"));
const AdminBroadcast = lazy(() => import("./pages/admin/AdminBroadcast"));
const AdminAudit = lazy(() => import("./pages/admin/AdminAudit"));
const AdminSubscriptions = lazy(() => import("./pages/admin/AdminSubscriptions"));
const AdminSettings = lazy(() => import("./pages/admin/AdminSettings"));
const AdminFraudMonitor = lazy(() => import("./pages/admin/AdminFraudMonitor"));

function PageFallback() {
  return (
    <div className="flex min-h-[60vh] w-full items-center justify-center">
      <div
        className="h-8 w-8 animate-spin rounded-full border-2 border-primary border-t-transparent"
        role="status"
        aria-label="جارٍ التحميل"
      />
    </div>
  );
}

function Router() {
  return (
    <Suspense fallback={<PageFallback />}>
      <Switch>
        <Route path="/" component={Home} />
        <Route path="/onboarding" component={Onboarding} />
        <Route path="/gallery" component={Gallery} />
        <Route path="/about" component={About} />
        <Route path="/contact" component={Contact} />
        <Route path="/privacy" component={Privacy} />
        <Route path="/terms" component={Terms} />
        <Route path="/faq" component={Faq} />
        <Route path="/payment/result" component={PaymentResult} />
        <Route path="/app">
          <AppLayout>
            <ErrorBoundary>
              <Generator />
            </ErrorBoundary>
          </AppLayout>
        </Route>
        <Route path="/app/studio">
          <AppLayout>
            <ErrorBoundary>
              <Studio />
            </ErrorBoundary>
          </AppLayout>
        </Route>
        <Route path="/app/history">
          <AppLayout>
            <History />
          </AppLayout>
        </Route>
        <Route path="/app/business">
          <AppLayout>
            <BusinessSetup />
          </AppLayout>
        </Route>
        <Route path="/app/products">
          <AppLayout>
            <Products />
          </AppLayout>
        </Route>
        <Route path="/app/brands">
          <AppLayout>
            <Brands />
          </AppLayout>
        </Route>
        <Route path="/app/credits">
          <AppLayout>
            <Credits />
          </AppLayout>
        </Route>
        <Route path="/app/subscription">
          <AppLayout>
            <Subscription />
          </AppLayout>
        </Route>
        <Route path="/app/social">
          <AppLayout>
            <SocialConnect />
          </AppLayout>
        </Route>
        <Route path="/app/posts">
          <AppLayout>
            <ErrorBoundary>
              <PostsSchedule />
            </ErrorBoundary>
          </AppLayout>
        </Route>
        <Route path="/admin" component={AdminOverview} />
        <Route path="/admin/users" component={AdminUsers} />
        <Route path="/admin/users/:id" component={AdminUserDetail} />
        <Route path="/admin/credit" component={AdminCredit} />
        <Route path="/admin/finance" component={AdminFinance} />
        <Route path="/admin/generations" component={AdminGenerations} />
        <Route path="/admin/gallery" component={AdminGallery} />
        <Route path="/admin/coupons" component={AdminCoupons} />
        <Route path="/admin/broadcast" component={AdminBroadcast} />
        <Route path="/admin/subscriptions" component={AdminSubscriptions} />
        <Route path="/admin/settings" component={AdminSettings} />
        <Route path="/admin/fraud" component={AdminFraudMonitor} />
        <Route path="/admin/audit" component={AdminAudit} />
        <Route path="/404" component={NotFound} />
        <Route component={NotFound} />
      </Switch>
    </Suspense>
  );
}

function App() {
  return (
    <ErrorBoundary>
      <I18nProvider>
        <ThemeProvider defaultTheme="light" switchable>
          <TooltipProvider>
            <LoginDialogProvider>
              <Toaster />
              <Router />
            </LoginDialogProvider>
          </TooltipProvider>
        </ThemeProvider>
      </I18nProvider>
    </ErrorBoundary>
  );
}

export default App;
