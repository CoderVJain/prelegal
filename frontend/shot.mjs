import { chromium } from "playwright";

const URL = "http://localhost:8000/editor/?doc=Mutual-NDA.md";
const out = "C:/Users/jain2/Desktop/coding/prelegal/scripts/_shots";

const browser = await chromium.launch({ channel: "msedge" });
const ctx = await browser.newContext({ viewport: { width: 1440, height: 900 } });
const page = await ctx.newPage();
const errors = [];
page.on("console", (m) => m.type() === "error" && errors.push(m.text()));
await page.addInitScript(() =>
  sessionStorage.setItem("prelegal_signed_in", "true")
);
await page.goto(URL, { waitUntil: "networkidle" });
await page.waitForSelector("text=Chat with the assistant", { timeout: 15000 });

await page.fill(
  "textarea",
  "Party 1 is Acme Inc, signed by Jane Doe (CEO), legal@acme.com. Party 2 is Beta LLC, signed by John Roe (COO), legal@beta.com. Purpose: evaluating a partnership. Use sensible defaults for the rest."
);
await page.click('button:has-text("Send")');

// Wait for the assistant's response (preview fills in once data returns).
try {
  await page.waitForFunction(
    () =>
      document.body.innerText.includes("Acme") &&
      !document.body.innerText.includes("Assistant is typing"),
    null,
    { timeout: 90000 }
  );
} catch {
  console.log("WARN: condition not met before timeout");
}
await page.waitForTimeout(800);
await page.screenshot({ path: `${out}/chat.png`, fullPage: false });
console.log("errors=" + (errors.length ? errors.join(" | ") : "none"));
await browser.close();
