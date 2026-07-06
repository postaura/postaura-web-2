import { useState } from "react";
import { Send, Inbox, Share2, MailOpen, History } from "lucide-react";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import AdminLayout from "@/components/AdminLayout";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Skeleton } from "@/components/ui/skeleton";
import { toast } from "sonner";
import { trpc } from "@/lib/trpc";
import { useT } from "@/contexts/I18nContext";

export default function AdminBroadcast() {
  const t = useT();
  const utils = trpc.useUtils();

  const [title, setTitle] = useState("");
  const [body, setBody] = useState("");
  const [url, setUrl] = useState("");

  const contact = trpc.admin.contactMessages.useQuery({ limit: 100 });
  const social = trpc.admin.socialConnections.useQuery();
  const history = trpc.admin.broadcasts.useQuery();

  const send = trpc.admin.broadcast.useMutation({
    onSuccess: (r) => {
      toast.success(`${t("admin.bc.sent")} ${r.sent} · ${t("admin.bc.failed")} ${r.failed}`);
      setTitle("");
      setBody("");
      setUrl("");
      utils.admin.broadcasts.invalidate();
    },
    onError: (e) => toast.error(e.message),
  });

  const markRead = trpc.admin.markContactRead.useMutation({
    onSuccess: () => utils.admin.contactMessages.invalidate(),
  });

  const validBc = title.trim().length >= 2 && body.trim().length >= 2;

  return (
    <AdminLayout active="broadcast">
      <Tabs defaultValue="push" className="space-y-4">
        <TabsList>
          <TabsTrigger value="push" className="gap-1.5">
            <Send className="h-4 w-4" />
            {t("admin.bc.tab.push")}
          </TabsTrigger>
          <TabsTrigger value="contact" className="gap-1.5">
            <Inbox className="h-4 w-4" />
            {t("admin.bc.tab.contact")}
          </TabsTrigger>
          <TabsTrigger value="social" className="gap-1.5">
            <Share2 className="h-4 w-4" />
            {t("admin.bc.tab.social")}
          </TabsTrigger>
          <TabsTrigger value="history" className="gap-1.5">
            <History className="h-4 w-4" />
            {t("admin.bc.tab.history")}
          </TabsTrigger>
        </TabsList>

        {/* بثّ إشعار */}
        <TabsContent value="push">
          <Card className="mx-auto max-w-xl">
            <CardHeader>
              <CardTitle className="text-base">{t("admin.bc.pushTitle")}</CardTitle>
            </CardHeader>
            <CardContent className="space-y-4">
              <div className="space-y-2">
                <Label>{t("admin.bc.notifTitle")}</Label>
                <Input value={title} onChange={(e) => setTitle(e.target.value)} maxLength={120} />
              </div>
              <div className="space-y-2">
                <Label>{t("admin.bc.notifBody")}</Label>
                <Textarea value={body} onChange={(e) => setBody(e.target.value)} maxLength={500} rows={3} />
              </div>
              <div className="space-y-2">
                <Label>{t("admin.bc.notifUrl")}</Label>
                <Input dir="ltr" value={url} onChange={(e) => setUrl(e.target.value)} placeholder="https://postaura.ai/..." />
              </div>
              <Button
                className="w-full gap-1.5"
                disabled={!validBc || send.isPending}
                onClick={() => send.mutate({ title: title.trim(), body: body.trim(), url: url.trim() || undefined })}
              >
                <Send className="h-4 w-4" />
                {t("admin.bc.sendBtn")}
              </Button>
              <p className="text-center text-xs text-muted-foreground">{t("admin.bc.sendHint")}</p>
            </CardContent>
          </Card>
        </TabsContent>

        {/* صندوق التواصل */}
        <TabsContent value="contact">
          <Card>
            <CardContent className="p-4 md:p-6">
              {contact.isLoading ? (
                <div className="space-y-2">
                  {Array.from({ length: 5 }).map((_, i) => (
                    <Skeleton key={i} className="h-16 w-full" />
                  ))}
                </div>
              ) : (contact.data?.length ?? 0) === 0 ? (
                <p className="py-12 text-center text-muted-foreground">{t("admin.bc.contactEmpty")}</p>
              ) : (
                <div className="space-y-3">
                  {contact.data!.map((m) => (
                    <div
                      key={m.id}
                      className={`rounded-xl border p-4 ${m.isRead ? "bg-card" : "bg-primary/5 border-primary/30"}`}
                    >
                      <div className="flex items-start justify-between gap-3">
                        <div className="min-w-0">
                          <p className="font-semibold">{m.name}</p>
                          <p className="truncate text-sm text-muted-foreground" dir="ltr">{m.email}</p>
                        </div>
                        <div className="flex shrink-0 items-center gap-2">
                          {!m.isRead && <Badge>{t("admin.bc.new")}</Badge>}
                          <span className="text-xs text-muted-foreground">
                            {m.createdAt ? new Date(m.createdAt).toLocaleDateString() : ""}
                          </span>
                        </div>
                      </div>
                      <p className="mt-2 whitespace-pre-wrap text-sm">{m.message}</p>
                      {!m.isRead && (
                        <Button
                          size="sm"
                          variant="outline"
                          className="mt-3 gap-1.5"
                          disabled={markRead.isPending}
                          onClick={() => markRead.mutate({ id: m.id, isRead: true })}
                        >
                          <MailOpen className="h-3.5 w-3.5" />
                          {t("admin.bc.markRead")}
                        </Button>
                      )}
                    </div>
                  ))}
                </div>
              )}
            </CardContent>
          </Card>
        </TabsContent>

        {/* الربط الاجتماعي */}
        <TabsContent value="social">
          <Card>
            <CardContent className="p-4 md:p-6">
              {social.isLoading ? (
                <div className="space-y-2">
                  {Array.from({ length: 4 }).map((_, i) => (
                    <Skeleton key={i} className="h-12 w-full" />
                  ))}
                </div>
              ) : (social.data?.length ?? 0) === 0 ? (
                <p className="py-12 text-center text-muted-foreground">{t("admin.bc.socialEmpty")}</p>
              ) : (
                <div className="space-y-2">
                  {social.data!.map((s) => (
                    <div key={s.id} className="flex items-center justify-between rounded-lg border p-3">
                      <div>
                        <span className="font-medium capitalize">{s.platform}</span>
                        <span className="ms-2 text-sm text-muted-foreground">#{s.userId}</span>
                      </div>
                      <Badge
                        variant={
                          s.status === "connected" ? "default" : s.status === "error" ? "destructive" : "secondary"
                        }
                      >
                        {s.status}
                      </Badge>
                    </div>
                  ))}
                </div>
              )}
            </CardContent>
          </Card>
        </TabsContent>

        {/* سجل البثّ */}
        <TabsContent value="history">
          <Card>
            <CardContent className="p-4 md:p-6">
              {history.isLoading ? (
                <div className="space-y-2">
                  {Array.from({ length: 5 }).map((_, i) => (
                    <Skeleton key={i} className="h-12 w-full" />
                  ))}
                </div>
              ) : (history.data?.length ?? 0) === 0 ? (
                <p className="py-12 text-center text-muted-foreground">{t("admin.bc.historyEmpty")}</p>
              ) : (
                <div className="overflow-x-auto">
                  <Table>
                    <TableHeader>
                      <TableRow>
                        <TableHead>{t("admin.bc.hcol.title")}</TableHead>
                        <TableHead>{t("admin.bc.hcol.sent")}</TableHead>
                        <TableHead>{t("admin.bc.hcol.failed")}</TableHead>
                        <TableHead>{t("admin.bc.hcol.date")}</TableHead>
                      </TableRow>
                    </TableHeader>
                    <TableBody>
                      {history.data!.map((b) => (
                        <TableRow key={b.id}>
                          <TableCell>
                            <div className="flex flex-col">
                              <span className="font-medium">{b.title}</span>
                              <span className="max-w-xs truncate text-xs text-muted-foreground">{b.body}</span>
                            </div>
                          </TableCell>
                          <TableCell className="tabular-nums text-green-600">{b.sentCount}</TableCell>
                          <TableCell className="tabular-nums text-destructive">{b.failedCount}</TableCell>
                          <TableCell className="text-muted-foreground">
                            {b.createdAt ? new Date(b.createdAt).toLocaleString() : "—"}
                          </TableCell>
                        </TableRow>
                      ))}
                    </TableBody>
                  </Table>
                </div>
              )}
            </CardContent>
          </Card>
        </TabsContent>
      </Tabs>
    </AdminLayout>
  );
}
