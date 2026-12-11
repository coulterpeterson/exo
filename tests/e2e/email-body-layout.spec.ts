import { test, expect, Page, ElectronApplication } from "@playwright/test";
import http from "http";
import type { AddressInfo } from "net";
import { launchElectronApp, closeApp } from "./launch-helpers";

/**
 * How an HTML message is laid out in its frame.
 *
 * Height: shown at full height as soon as its text is laid out. Messages used
 * to open as a short box with a scrollbar and only grow later, because the
 * frame was measured on its `load` event, which waits for every image (a slow
 * tracking pixel or CDN is enough).
 *
 * Width: table-built templates keep their structure. The sanitizer used to
 * strip every layout attribute (width, colspan, align, ...), so a shipping
 * notice's full-width rows stopped spanning both columns and squeezed its
 * "PACKAGE CONTENTS" column to one letter wide, the text stacked vertically.
 */

let electronApp: ElectronApplication;
let page: Page;
let server: http.Server;
let imageBase: string;
/** Image responses held until `releaseImages`; after it, images are served at once. */
const pending: http.ServerResponse[] = [];
let released = false;

// A 1x1 transparent GIF, served at whatever size the <img> asks for.
const GIF = Buffer.from("R0lGODlhAQABAIAAAAAAAP///yH5BAEAAAAALAAAAAABAAEAAAIBRAA7", "base64");

function releaseImages(): void {
  released = true;
  for (const res of pending.splice(0)) res.end(GIF);
}

const PARAGRAPHS = Array.from(
  { length: 40 },
  (_, i) => `<p>Paragraph ${i + 1} of a message long enough to need far more than 200px.</p>`,
).join("");

test.describe("Email body layout", () => {
  test.describe.configure({ mode: "serial" });

  test.beforeAll(async ({}, testInfo) => {
    server = http.createServer((_req, res) => {
      res.setHeader("content-type", "image/gif");
      res.setHeader("cache-control", "no-store");
      if (released) res.end(GIF);
      else pending.push(res);
    });
    await new Promise<void>((resolve) => server.listen(0, "127.0.0.1", resolve));
    imageBase = `http://127.0.0.1:${(server.address() as AddressInfo).port}`;

    const result = await launchElectronApp({ workerIndex: testInfo.workerIndex });
    electronApp = result.app;
    page = result.page;
    await expect(
      page.locator("button").filter({ hasText: "Q3 Quarterly Report" }).first(),
    ).toBeVisible({ timeout: 15000 });
  });

  test.afterAll(async () => {
    releaseImages();
    if (electronApp) await closeApp(electronApp);
    await new Promise<void>((resolve) => server.close(() => resolve()));
  });

  const frame = () => page.locator("iframe[title='Email content']").first();

  /**
   * Add a copy of a demo message with this body under a fresh id (the body
   * cache is keyed by id and pre-warmed), then open it.
   */
  async function openWithBody(subject: string, body: string): Promise<void> {
    await page.evaluate(
      ({ subject, body }) => {
        type Row = { id: string; threadId: string; subject: string; body: string };
        const store = (window as unknown as Record<string, unknown>).__ZUSTAND_STORE__ as {
          getState: () => { emails: Row[] };
          setState: (s: { emails: Row[] }) => void;
        };
        const { emails } = store.getState();
        const template = emails.find((e) => e.subject.startsWith("Q3 Quarterly Report"))!;
        const id = `height-${subject.replace(/\W+/g, "-")}`;
        store.setState({ emails: [{ ...template, id, threadId: id, subject, body }, ...emails] });
      },
      { subject, body },
    );
    await page.keyboard.press("Escape"); // back to the list from any open message
    await page.locator("button").filter({ hasText: subject }).first().click();
    await expect(frame()).toBeVisible({ timeout: 5000 });
  }

  const frameHeight = async () => (await frame().boundingBox())?.height ?? 0;
  /** Whether the message scrolls inside its frame, rather than with the page. */
  const scrollsInside = () =>
    frame()
      .contentFrame()
      .locator("html")
      .evaluate((html) => html.scrollHeight > html.clientHeight);

  test("is sized to its text while an image is still loading", async () => {
    await openWithBody(
      "Slow pixel",
      `<html><body><img src="${imageBase}/pixel.gif" width="1" height="1">${PARAGRAPHS}</body></html>`,
    );
    // Held, so the frame's load event can't fire.
    await expect.poll(() => pending.length, { timeout: 5000 }).toBeGreaterThan(0);

    await expect.poll(frameHeight, { timeout: 2000 }).toBeGreaterThan(800);
    expect(await scrollsInside()).toBe(false);
  });

  test("grows when a late image takes up room", async () => {
    await openWithBody(
      "Late banner",
      `<html><body>${PARAGRAPHS}<img src="${imageBase}/banner.gif" style="display:block;width:100%;height:auto"></body></html>`,
    );
    await expect.poll(() => pending.length, { timeout: 5000 }).toBeGreaterThan(1);
    await expect.poll(frameHeight, { timeout: 2000 }).toBeGreaterThan(800);
    const before = await frameHeight();

    // A 1x1 image at full width becomes about as tall as the frame is wide.
    releaseImages();
    const width = (await frame().boundingBox())?.width ?? 0;
    await expect.poll(frameHeight, { timeout: 2000 }).toBeGreaterThan(before + width / 2);
    expect(await scrollsInside()).toBe(false);
  });

  test("a full-height template settles at its content height", async () => {
    // Templates often set html and body to 100% of the frame. Measured
    // naively, the frame then never shrinks to its content, and body margins
    // make it grow on every resize.
    await openWithBody(
      "Full height",
      `<html style="height:100%"><body style="height:100%;margin:12px"><p>Just one line.</p></body></html>`,
    );
    await expect.poll(frameHeight, { timeout: 2000 }).toBeLessThan(150);
    const settled = await frameHeight();
    await page.waitForTimeout(500);
    expect(await frameHeight()).toBe(settled);
  });

  test("a table keeps its column spans and sizes", async () => {
    // The shipping notice's structure: full-width rows span both columns,
    // over an icon column sized by its image and a label column.
    await openWithBody(
      "Column spans",
      `<table style="width:100%">
        <tr><td colspan="2" style="width:100%">Your package will arrive Saturday</td></tr>
        <tr>
          <td style="width:27px"><img width="27" height="20" src="data:image/gif;base64,${GIF.toString("base64")}"></td>
          <td style="width:100%">PACKAGE CONTENTS</td>
        </tr>
      </table>`,
    );
    const body = frame().contentFrame();
    await expect(body.locator("td", { hasText: "PACKAGE CONTENTS" })).toBeVisible();
    const layout = await body.locator("table").evaluate((table) => {
      const label = [...table.querySelectorAll("td")].find(
        (td) => td.textContent === "PACKAGE CONTENTS",
      )!;
      return {
        spannedWidth: table.querySelector("td[colspan]")?.getBoundingClientRect().width ?? 0,
        tableWidth: table.getBoundingClientRect().width,
        imageWidth: table.querySelector("img")!.getBoundingClientRect().width,
        labelHeight: label.getBoundingClientRect().height,
        lineHeight: parseFloat(getComputedStyle(label).lineHeight),
      };
    });
    expect(layout.spannedWidth).toBeGreaterThan(layout.tableWidth - 10);
    expect(layout.imageWidth).toBe(27);
    // On one line, not one letter per line.
    expect(layout.labelHeight).toBeLessThan(layout.lineHeight * 1.5);
  });

  test("a long unbroken link still wraps instead of widening the message", async () => {
    await openWithBody("Long link", `<p>https://example.com/${"a".repeat(400)}</p>`);
    const html = frame().contentFrame().locator("html");
    await expect(html).toBeVisible();
    expect(await html.evaluate((h) => h.scrollWidth <= h.clientWidth)).toBe(true);
  });
});
