import { useState } from "react";
import { Link } from "wouter";
import { Search, ShieldCheck, ShieldX, UserCog, UserPlus, Clock, X, Mail } from "lucide-react";
import AdminLayout from "@/components/AdminLayout";
import { Card, CardContent } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { Skeleton } from "@/components/ui/skeleton";
import { toast } from "sonner";
import { trpc } from "@/lib/trpc";
import { useT } from "@/contexts/I18nContext";
import { useAuth } from "@/_core/hooks/useAuth";

export default function AdminUsers() {
  const t = useT();
  const utils = trpc.useUtils();
  const { user } = useAuth();
  const isAdmin = user?.role === "admin";

  const [searchInput, setSearchInput] = useState("");
  const [search, setSearch] = useState("");

  // حالة حوار إضافة عضو فريق
  const [addOpen, setAddOpen] = useState(false);
  const [inviteEmail, setInviteEmail] = useState("");
  const [inviteRole, setInviteRole] = useState<"admin" | "mediator">("admin");

  const list = trpc.admin.listUsers.useQuery({ search, limit: 100, offset: 0 });

  // الدعوات المعلّقة (للأدمن فقط)
  const invites = trpc.admin.pendingInvites.useQuery(undefined, { enabled: isAdmin });

  const setRole = trpc.admin.setRole.useMutation({
    onSuccess: () => {
      utils.admin.listUsers.invalidate();
      toast.success(t("admin.common.save"));
    },
    onError: (e) => toast.error(e.message),
  });

  const addTeam = trpc.admin.addTeamMember.useMutation({
    onSuccess: ({ status }) => {
      utils.admin.listUsers.invalidate();
      utils.admin.pendingInvites.invalidate();
      setInviteEmail("");
      setAddOpen(false);
      toast.success(
        status === "promoted" ? t("admin.team.promotedOk") : t("admin.team.invitedOk"),
      );
    },
    onError: (e) => toast.error(e.message),
  });

  const cancelInvite = trpc.admin.cancelInvite.useMutation({
    onSuccess: () => {
      utils.admin.pendingInvites.invalidate();
      toast.success(t("admin.team.inviteCancelled"));
    },
    onError: (e) => toast.error(e.message),
  });

  const emailValid = /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(inviteEmail.trim());

  return (
    <AdminLayout active="users">
      <Card>
        <CardContent className="p-4 md:p-6">
          {/* شريط البحث + زر إضافة عضو فريق */}
          <div className="mb-4 flex flex-col gap-2 sm:flex-row sm:items-center">
            <form
              className="flex flex-1 gap-2"
              onSubmit={(e) => {
                e.preventDefault();
                setSearch(searchInput);
              }}
            >
              <div className="relative flex-1">
                <Search className="absolute start-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
                <Input
                  value={searchInput}
                  onChange={(e) => setSearchInput(e.target.value)}
                  placeholder={t("admin.users.search")}
                  className="ps-9"
                />
              </div>
              <Button type="submit">{t("admin.credit.lookup")}</Button>
            </form>

            {isAdmin && (
              <Dialog open={addOpen} onOpenChange={setAddOpen}>
                <DialogTrigger asChild>
                  <Button className="gap-1.5">
                    <UserPlus className="h-4 w-4" />
                    {t("admin.team.addMember")}
                  </Button>
                </DialogTrigger>
                <DialogContent>
                  <DialogHeader>
                    <DialogTitle>{t("admin.team.addMember")}</DialogTitle>
                    <DialogDescription>{t("admin.team.addDesc")}</DialogDescription>
                  </DialogHeader>
                  <form
                    className="space-y-4"
                    onSubmit={(e) => {
                      e.preventDefault();
                      if (!emailValid) return;
                      addTeam.mutate({ email: inviteEmail.trim(), role: inviteRole });
                    }}
                  >
                    <div className="space-y-1.5">
                      <label className="text-sm font-medium">{t("admin.team.emailLabel")}</label>
                      <div className="relative">
                        <Mail className="absolute start-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
                        <Input
                          type="email"
                          dir="ltr"
                          value={inviteEmail}
                          onChange={(e) => setInviteEmail(e.target.value)}
                          placeholder="name@example.com"
                          className="ps-9"
                          autoFocus
                        />
                      </div>
                    </div>
                    <div className="space-y-1.5">
                      <label className="text-sm font-medium">{t("admin.team.roleLabel")}</label>
                      <Select value={inviteRole} onValueChange={(v) => setInviteRole(v as "admin" | "mediator")}>
                        <SelectTrigger>
                          <SelectValue />
                        </SelectTrigger>
                        <SelectContent>
                          <SelectItem value="admin">{t("admin.role.admin")}</SelectItem>
                          <SelectItem value="mediator">{t("admin.role.mediator")}</SelectItem>
                        </SelectContent>
                      </Select>
                    </div>
                    <p className="text-xs text-muted-foreground">{t("admin.team.addHint")}</p>
                    <DialogFooter>
                      <Button type="button" variant="outline" onClick={() => setAddOpen(false)}>
                        {t("admin.common.cancel")}
                      </Button>
                      <Button type="submit" disabled={!emailValid || addTeam.isPending} className="gap-1.5">
                        <UserPlus className="h-4 w-4" />
                        {t("admin.team.addBtn")}
                      </Button>
                    </DialogFooter>
                  </form>
                </DialogContent>
              </Dialog>
            )}
          </div>

          {/* الدعوات المعلّقة */}
          {isAdmin && (invites.data?.length ?? 0) > 0 && (
            <div className="mb-4 rounded-lg border border-dashed bg-muted/30 p-3">
              <div className="mb-2 flex items-center gap-1.5 text-sm font-medium text-muted-foreground">
                <Clock className="h-3.5 w-3.5" />
                {t("admin.team.pendingTitle")}
              </div>
              <div className="flex flex-wrap gap-2">
                {invites.data!.map((inv) => (
                  <div
                    key={inv.id}
                    className="flex items-center gap-2 rounded-full border bg-background px-3 py-1 text-sm"
                  >
                    <span dir="ltr">{inv.email}</span>
                    <Badge variant={inv.role === "admin" ? "default" : "outline"} className="text-[10px]">
                      {inv.role === "admin" ? t("admin.role.admin") : t("admin.role.mediator")}
                    </Badge>
                    <button
                      type="button"
                      onClick={() => cancelInvite.mutate({ id: inv.id })}
                      disabled={cancelInvite.isPending}
                      className="text-muted-foreground transition-colors hover:text-destructive"
                      aria-label={t("admin.team.inviteCancel")}
                    >
                      <X className="h-3.5 w-3.5" />
                    </button>
                  </div>
                ))}
              </div>
            </div>
          )}

          {list.isLoading ? (
            <div className="space-y-2">
              {Array.from({ length: 6 }).map((_, i) => (
                <Skeleton key={i} className="h-12 w-full" />
              ))}
            </div>
          ) : (list.data?.rows.length ?? 0) === 0 ? (
            <p className="py-12 text-center text-muted-foreground">{t("admin.users.empty")}</p>
          ) : (
            <div className="overflow-x-auto">
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead>{t("admin.users.col.user")}</TableHead>
                    <TableHead>{t("admin.users.col.email")}</TableHead>
                    <TableHead>{t("admin.users.col.role")}</TableHead>
                    <TableHead>{t("admin.users.col.balance")}</TableHead>
                    <TableHead>{t("admin.users.col.plan")}</TableHead>
                    <TableHead>{t("admin.users.col.joined")}</TableHead>
                    <TableHead className="text-end">{t("admin.users.col.actions")}</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {list.data!.rows.map((u) => (
                    <TableRow key={u.id}>
                      <TableCell className="font-medium">
                        <Link href={`/admin/users/${u.id}`} className="text-primary hover:underline">
                          {u.name ?? `#${u.id}`}
                        </Link>
                      </TableCell>
                      <TableCell className="text-muted-foreground" dir="ltr">{u.email}</TableCell>
                      <TableCell>
                        <Badge variant={u.role === "admin" ? "default" : u.role === "mediator" ? "outline" : "secondary"}>
                          {u.role === "admin"
                            ? t("admin.role.admin")
                            : u.role === "mediator"
                              ? t("admin.role.mediator")
                              : t("admin.role.user")}
                        </Badge>
                      </TableCell>
                      <TableCell className="tabular-nums">${Number(u.creditBalance ?? 0).toFixed(2)}</TableCell>
                      <TableCell>{u.planTier && u.planTier !== "none" ? u.planTier : "—"}</TableCell>
                      <TableCell className="text-muted-foreground">
                        {u.createdAt ? new Date(u.createdAt).toLocaleDateString() : "—"}
                      </TableCell>
                      <TableCell className="text-end">
                        <DropdownMenu>
                          <DropdownMenuTrigger asChild>
                            <Button size="sm" variant="outline" className="gap-1.5" disabled={setRole.isPending}>
                              <UserCog className="h-3.5 w-3.5" />
                              {t("admin.users.col.role")}
                            </Button>
                          </DropdownMenuTrigger>
                          <DropdownMenuContent align="end">
                            {u.role !== "admin" && (
                              <DropdownMenuItem onClick={() => setRole.mutate({ userId: u.id, role: "admin" })}>
                                <ShieldCheck className="me-2 h-3.5 w-3.5" />
                                {t("admin.users.makeAdmin")}
                              </DropdownMenuItem>
                            )}
                            {u.role !== "mediator" && (
                              <DropdownMenuItem onClick={() => setRole.mutate({ userId: u.id, role: "mediator" })}>
                                <UserCog className="me-2 h-3.5 w-3.5" />
                                {t("admin.users.makeMediator")}
                              </DropdownMenuItem>
                            )}
                            {u.role !== "user" && (
                              <DropdownMenuItem onClick={() => setRole.mutate({ userId: u.id, role: "user" })}>
                                <ShieldX className="me-2 h-3.5 w-3.5" />
                                {t("admin.users.removeAdmin")}
                              </DropdownMenuItem>
                            )}
                          </DropdownMenuContent>
                        </DropdownMenu>
                      </TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
            </div>
          )}
        </CardContent>
      </Card>
    </AdminLayout>
  );
}
