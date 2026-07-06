import { describe, it, expect } from "vitest";

/**
 * اختبار منطق «إضافة عضو فريق بالإيميل» والدعوة المعلّقة بمعزل عن قاعدة البيانات.
 * نعيد بناء نفس قواعد القرار المستخدمة في adminDb.addTeamMemberByEmail
 * و db.applyPendingInviteByEmail للتحقق من صحتها منطقياً.
 */

// تطبيع البريد كما في الكود الفعلي (trim + lowercase).
function normalizeEmail(email: string): string {
  return email.trim().toLowerCase();
}

type Role = "admin" | "mediator";

// محاكاة قرار الإضافة: إن وُجد مستخدم مسجّل بنفس البريد → ترقية فورية، وإلا دعوة معلّقة.
function decideAddTeam(
  registeredEmails: string[],
  email: string,
): "promoted" | "invited" {
  const e = normalizeEmail(email);
  const found = registeredEmails.some((r) => normalizeEmail(r) === e);
  return found ? "promoted" : "invited";
}

// محاكاة تطبيق الدعوة عند الدخول: تُطبَّق فقط إن وُجدت دعوة غير مُطبَّقة لنفس البريد.
function applyInvite(
  invites: { email: string; role: Role; applied: boolean }[],
  loginEmail: string | null | undefined,
): Role | null {
  if (!loginEmail) return null;
  const e = normalizeEmail(loginEmail);
  const inv = invites.find((i) => normalizeEmail(i.email) === e && !i.applied);
  return inv ? inv.role : null;
}

describe("team invite — قرار الإضافة", () => {
  it("يرقّي فوراً إذا كان البريد مسجّلاً (غير حساس لحالة الأحرف/الفراغات)", () => {
    expect(decideAddTeam(["user@example.com"], "  USER@example.com ")).toBe("promoted");
  });

  it("يحفظ دعوة معلّقة إذا لم يكن البريد مسجّلاً", () => {
    expect(decideAddTeam(["someone@x.com"], "new@y.com")).toBe("invited");
  });
});

describe("team invite — تطبيق الدعوة عند الدخول", () => {
  const invites = [
    { email: "admin@x.com", role: "admin" as Role, applied: false },
    { email: "med@x.com", role: "mediator" as Role, applied: false },
    { email: "used@x.com", role: "admin" as Role, applied: true },
  ];

  it("يطبّق دور الأدمن لبريد مدعوّ غير مُطبَّق", () => {
    expect(applyInvite(invites, "ADMIN@x.com")).toBe("admin");
  });

  it("يطبّق دور الوسيط لبريد مدعوّ غير مُطبَّق", () => {
    expect(applyInvite(invites, "med@x.com")).toBe("mediator");
  });

  it("لا يطبّق دعوة سبق تطبيقها", () => {
    expect(applyInvite(invites, "used@x.com")).toBeNull();
  });

  it("لا يطبّق شيئاً لبريد غير مدعوّ أو فارغ", () => {
    expect(applyInvite(invites, "stranger@x.com")).toBeNull();
    expect(applyInvite(invites, null)).toBeNull();
    expect(applyInvite(invites, undefined)).toBeNull();
  });
});

describe("delete failed contents — منطق الفلترة", () => {
  // محاكاة: يُحذف فقط ما حالته failed، ويُرجَع عددها.
  function countFailedToDelete(rows: { id: number; status: string }[]): number {
    return rows.filter((r) => r.status === "failed").length;
  }

  it("يحسب عدد الفاشلة فقط دون المساس بغيرها", () => {
    const rows = [
      { id: 1, status: "done" },
      { id: 2, status: "failed" },
      { id: 3, status: "failed" },
      { id: 4, status: "pending" },
    ];
    expect(countFailedToDelete(rows)).toBe(2);
  });

  it("يُرجع صفراً عند عدم وجود فاشلة", () => {
    expect(countFailedToDelete([{ id: 1, status: "done" }])).toBe(0);
    expect(countFailedToDelete([])).toBe(0);
  });
});
