import { test, expect, Page, ElectronApplication } from "@playwright/test";
import http from "http";
import type { AddressInfo } from "net";
import { launchElectronApp, closeApp } from "./launch-helpers";

/**
 * Settings → Agents → Models, end to end against a fake Anthropic endpoint
 * that, like a proxy, serves only the models it lists.
 *
 * Motivating incident: the tier → model ID mapping was hard-coded, the proxy
 * stopped serving claude-sonnet-4-5-20250929, and every analysis failed with
 * not_found_error with no way to point the app at a model it did serve.
 */
const SERVED_MODEL = "proxy-haiku";

test.describe("Anthropic model IDs", () => {
  test.describe.configure({ mode: "serial" });

  let electronApp: ElectronApplication;
  let page: Page;
  let server: http.Server;
  let baseUrl: string;
  const requestedModels: string[] = [];

  test.beforeAll(async ({}, testInfo) => {
    server = http.createServer((req, res) => {
      res.setHeader("content-type", "application/json");
      if (req.method === "GET" && req.url?.startsWith("/v1/models")) {
        res.end(
          JSON.stringify({
            data: [
              {
                type: "model",
                id: SERVED_MODEL,
                display_name: "Proxy Haiku",
                created_at: "2026-01-01T00:00:00Z",
              },
            ],
            has_more: false,
            first_id: SERVED_MODEL,
            last_id: SERVED_MODEL,
          }),
        );
        return;
      }
      if (req.method !== "POST" || !req.url?.startsWith("/v1/messages")) {
        res.writeHead(404);
        res.end(JSON.stringify({ type: "error", error: { type: "not_found_error", message: "" } }));
        return;
      }
      let body = "";
      req.on("data", (chunk) => (body += chunk));
      req.on("end", () => {
        const model = (JSON.parse(body) as { model: string }).model;
        requestedModels.push(model);
        if (model !== SERVED_MODEL) {
          res.writeHead(404);
          res.end(
            JSON.stringify({
              type: "error",
              error: { type: "not_found_error", message: `model: ${model}` },
            }),
          );
          return;
        }
        res.end(
          JSON.stringify({
            id: "msg_test",
            type: "message",
            role: "assistant",
            model,
            content: [{ type: "text", text: "p" }],
            stop_reason: "end_turn",
            stop_sequence: null,
            usage: { input_tokens: 1, output_tokens: 1 },
          }),
        );
      });
    });
    await new Promise<void>((resolve) => server.listen(0, "127.0.0.1", resolve));
    baseUrl = `http://127.0.0.1:${(server.address() as AddressInfo).port}`;

    // Health checks forced on: each check sends a real request with the model
    // a feature resolves to, which is how this test sees what goes on the wire.
    const result = await launchElectronApp({
      workerIndex: testInfo.workerIndex,
      extraEnv: { EXO_FORCE_LLM_HEALTH_CHECK: "true" },
    });
    electronApp = result.app;
    page = result.page;
  });

  test.afterAll(async () => {
    // Per-worker data dirs outlive this spec; leave no fake endpoint or
    // model override behind for the next one.
    if (page) {
      await page
        .evaluate(() =>
          window.api.settings.set({ anthropicApiKey: "", anthropicBaseUrl: "", modelTierIds: {} }),
        )
        .catch(() => {});
    }
    if (electronApp) await closeApp(electronApp);
    await new Promise<void>((resolve) => server.close(() => resolve()));
  });

  test("a model the endpoint doesn't serve fails the connection check", async () => {
    await page.evaluate(
      (url) => window.api.settings.set({ anthropicApiKey: "sk-ant-test", anthropicBaseUrl: url }),
      baseUrl,
    );
    await expect(page.locator("[data-testid='api-health-banner']")).toBeVisible({
      timeout: 15000,
    });
    // Sender lookup is probed first, and it defaults to the haiku tier.
    expect(requestedModels.at(-1)).toBe("claude-haiku-5-5");
  });

  test("the Models section suggests what the endpoint lists", async () => {
    await page.locator("button[aria-label='Settings']").click();
    await expect(page.locator("h1:has-text('Settings')")).toBeVisible({ timeout: 5000 });
    await page.locator("button:has-text('Agents')").click();

    const models = page.getByTestId("models-settings");
    await models.scrollIntoViewIfNeeded();
    await expect(page.getByTestId("anthropic-models-status")).toContainText(
      "1 model available from your API endpoint",
    );
    await expect(
      page.getByLabel("Pick a listed model for Haiku").locator(`option[value='${SERVED_MODEL}']`),
    ).toHaveText("Proxy Haiku");
    await expect(page.getByLabel("Haiku", { exact: true })).toHaveAttribute(
      "placeholder",
      "claude-haiku-5-5",
    );
  });

  test("pointing a tier at a served model fixes it, and only the override is stored", async () => {
    await page.getByLabel("Pick a listed model for Haiku").selectOption(SERVED_MODEL);
    await expect(page.getByLabel("Haiku", { exact: true })).toHaveValue(SERVED_MODEL);
    await page.getByLabel("Opus", { exact: true }).fill("   ");
    await page.getByTestId("models-settings").getByRole("button", { name: "Save" }).click();

    await expect(page.locator("[data-testid='api-health-banner']")).toHaveCount(0, {
      timeout: 15000,
    });
    expect(requestedModels.at(-1)).toBe(SERVED_MODEL);

    const cfg = (await page.evaluate(() => window.api.settings.get())) as {
      data?: { modelTierIds?: Record<string, string> };
    };
    expect(cfg.data?.modelTierIds).toEqual({ haiku: SERVED_MODEL });
  });
});
