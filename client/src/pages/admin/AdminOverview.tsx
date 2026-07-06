import { useState } from "react";
import {
  Users,
  UserPlus,
  CreditCard,
  DollarSign,
  Sparkles,
  TrendingUp,
  AlertTriangle,
  MailWarning,
} from "lucide-react";
import {
  AreaChart,
  Area,
  XAxis,
  YAxis,
  Tooltip,
  ResponsiveContainer,
  CartesianGrid,
} from "recharts";
import AdminLayout from "@/components/AdminLayout";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Skeleton } from "@/components/ui/skeleton";
import { trpc } from "@/lib/trpc";
import { useT } from "@/contexts/I18nContext";

function StatCard({
  icon: Icon,
  label,
  value,
  accent,
}: {
  icon: typeof Users;
  label: string;
  value: string | number;
  accent?: string;
}) {
  return (
    <Card>
      <CardContent className="flex items-center gap-4 p-5">
        <div className={`flex h-12 w-12 items-center justify-center rounded-xl ${accent ?? "bg-primary/10 text-primary"}`}>
          <Icon className="h-6 w-6" />
        </div>
        <div className="min-w-0">
          <p className="truncate text-sm text-muted-foreground">{label}</p>
          <p className="text-2xl font-bold tabular-nums">{value}</p>
        </div>
      </CardContent>
    </Card>
  );
}

export default function AdminOverview() {
  const t = useT();
  const [days] = useState(14);
  const overview = trpc.admin.overview.useQuery();
  const series = trpc.admin.timeseries.useQuery({ days });

  const s = overview.data;
  const failRate =
    s && s.totalContents > 0 ? Math.round((s.failedContents / s.totalContents) * 100) : 0;
  const chartData = (series.data ?? []).map((d) => ({
    date: new Date(d.date).toLocaleDateString(undefined, { month: "short", day: "numeric" }),
    users: d.signups,
    gens: d.generations,
  }));

  return (
    <AdminLayout active="overview">
      {overview.isLoading || !s ? (
        <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
          {Array.from({ length: 8 }).map((_, i) => (
            <Skeleton key={i} className="h-24 rounded-xl" />
          ))}
        </div>
      ) : (
        <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
          <StatCard icon={Users} label={t("admin.ov.users")} value={s.totalUsers} />
          <StatCard icon={UserPlus} label={t("admin.ov.newUsers7")} value={s.newUsers7d} accent="bg-blue-500/10 text-blue-600" />
          <StatCard icon={CreditCard} label={t("admin.ov.subscribers")} value={s.subscribers} accent="bg-emerald-500/10 text-emerald-600" />
          <StatCard icon={DollarSign} label={t("admin.ov.revenue")} value={`$${s.paidRevenue.toFixed(2)}`} accent="bg-amber-500/10 text-amber-600" />
          <StatCard icon={Sparkles} label={t("admin.ov.generations")} value={s.totalContents} accent="bg-violet-500/10 text-violet-600" />
          <StatCard icon={TrendingUp} label={t("admin.ov.gen7")} value={s.contents7d} accent="bg-cyan-500/10 text-cyan-600" />
          <StatCard icon={AlertTriangle} label={t("admin.ov.failRate")} value={`${failRate}%`} accent="bg-red-500/10 text-red-600" />
          <StatCard icon={MailWarning} label={t("admin.ov.unreadContact")} value={s.unreadContact} accent="bg-pink-500/10 text-pink-600" />
        </div>
      )}

      <Card className="mt-6">
        <CardHeader>
          <CardTitle className="text-base">{t("admin.ov.chartTitle")}</CardTitle>
        </CardHeader>
        <CardContent>
          {series.isLoading ? (
            <Skeleton className="h-72 w-full" />
          ) : (
            <div className="h-72 w-full" dir="ltr">
              <ResponsiveContainer width="100%" height="100%">
                <AreaChart data={chartData} margin={{ top: 10, right: 10, left: -10, bottom: 0 }}>
                  <defs>
                    <linearGradient id="gU" x1="0" y1="0" x2="0" y2="1">
                      <stop offset="5%" stopColor="hsl(var(--primary))" stopOpacity={0.4} />
                      <stop offset="95%" stopColor="hsl(var(--primary))" stopOpacity={0} />
                    </linearGradient>
                    <linearGradient id="gG" x1="0" y1="0" x2="0" y2="1">
                      <stop offset="5%" stopColor="#8b5cf6" stopOpacity={0.4} />
                      <stop offset="95%" stopColor="#8b5cf6" stopOpacity={0} />
                    </linearGradient>
                  </defs>
                  <CartesianGrid strokeDasharray="3 3" className="stroke-muted" />
                  <XAxis dataKey="date" tick={{ fontSize: 12 }} />
                  <YAxis tick={{ fontSize: 12 }} allowDecimals={false} />
                  <Tooltip />
                  <Area type="monotone" dataKey="users" name={t("admin.ov.chartUsers")} stroke="hsl(var(--primary))" fill="url(#gU)" strokeWidth={2} />
                  <Area type="monotone" dataKey="gens" name={t("admin.ov.chartGens")} stroke="#8b5cf6" fill="url(#gG)" strokeWidth={2} />
                </AreaChart>
              </ResponsiveContainer>
            </div>
          )}
        </CardContent>
      </Card>
    </AdminLayout>
  );
}
