import { describe, it, expect, vi, afterEach } from "vitest";

// نتحقق أن invokeLLM يمرّر temperature وseed إلى جسم الطلب (أساس إصلاح تكرار الهوك).
describe("invokeLLM — تمرير temperature وseed", () => {
  afterEach(() => {
    vi.restoreAllMocks();
  });

  it("يُدرج temperature وseed في جسم الطلب عند تمريرهما", async () => {
    let capturedBody: Record<string, unknown> = {};
    const fetchSpy = vi.spyOn(global, "fetch").mockImplementation(
      async (_url: RequestInfo | URL, init?: RequestInit) => {
        capturedBody = JSON.parse(String(init?.body ?? "{}"));
        return new Response(
          JSON.stringify({
            id: "x",
            created: 0,
            model: "test",
            choices: [{ index: 0, message: { role: "assistant", content: "{}" }, finish_reason: "stop" }],
          }),
          { status: 200, headers: { "content-type": "application/json" } },
        );
      },
    );

    const { invokeLLM } = await import("./_core/llm");
    await invokeLLM({
      messages: [{ role: "user", content: "hi" }],
      temperature: 0.95,
      seed: 12345,
    });

    expect(fetchSpy).toHaveBeenCalled();
    expect(capturedBody.temperature).toBe(0.95);
    expect(capturedBody.seed).toBe(12345);
  });

  it("لا يُدرج temperature/seed إذا لم تُمرَّر", async () => {
    let capturedBody: Record<string, unknown> = {};
    vi.spyOn(global, "fetch").mockImplementation(
      async (_url: RequestInfo | URL, init?: RequestInit) => {
        capturedBody = JSON.parse(String(init?.body ?? "{}"));
        return new Response(
          JSON.stringify({
            id: "x",
            created: 0,
            model: "test",
            choices: [{ index: 0, message: { role: "assistant", content: "{}" }, finish_reason: "stop" }],
          }),
          { status: 200, headers: { "content-type": "application/json" } },
        );
      },
    );

    const { invokeLLM } = await import("./_core/llm");
    await invokeLLM({ messages: [{ role: "user", content: "hi" }] });

    expect("temperature" in capturedBody).toBe(false);
    expect("seed" in capturedBody).toBe(false);
  });
});
