
import { chromium, Browser, Page, BrowserContext } from "playwright";
import path from "path";
import fs from "fs";
import { BrowserAction, generateBrowserActions } from "./ai-agent";

// Ensure videos directory exists
const VIDEO_DIR = path.join(process.cwd(), "public", "videos");
if (!fs.existsSync(VIDEO_DIR)) {
    fs.mkdirSync(VIDEO_DIR, { recursive: true });
}

async function capturePageState(page: Page): Promise<string> {
    // We capture a simplified DOM structure to save tokens and reduce noise for the LLM
    return await page.evaluate(() => {
        const relevantTags = ['button', 'a', 'input', 'select', 'textarea', 'h1', 'h2', 'h3', 'label', 'span', 'div'];

        function isVisible(el: Element): boolean {
            const style = window.getComputedStyle(el);
            return style.display !== 'none' && style.visibility !== 'hidden' && style.opacity !== '0';
        }

        function cleanAttributes(el: Element): string {
            let str = `<${el.tagName.toLowerCase()}`;

            if (el.id) str += ` id="${el.id}"`;
            if (el.className && typeof el.className === 'string') str += ` class="${el.className.split(' ').slice(0, 2).join(' ')}"`; // Limit classes

            // Critical accessibility attributes
            if (el.getAttribute('role')) str += ` role="${el.getAttribute('role')}"`;
            if (el.getAttribute('aria-label')) str += ` aria-label="${el.getAttribute('aria-label')}"`;
            if (el.getAttribute('name')) str += ` name="${el.getAttribute('name')}"`;
            if (el.getAttribute('placeholder')) str += ` placeholder="${el.getAttribute('placeholder')}"`;
            if (el.getAttribute('type')) str += ` type="${el.getAttribute('type')}"`;
            if (el.tagName === 'A') str += ` href="${el.getAttribute('href')}"`;

            str += '>';
            return str;
        }

        function traverse(node: Element, depth: number): string {
            if (depth > 20) return ""; // Increased depth limit significantly
            if (!isVisible(node)) return "";

            // If it's a leaf node with text
            if (node.children.length === 0 && node.textContent && node.textContent.trim().length > 0) {
                // relaxed relevance check: include anything with text unless very long
                if (node.textContent.trim().length < 200) {
                    return `${cleanAttributes(node)}${node.textContent.trim().substring(0, 200)}</${node.tagName.toLowerCase()}>`;
                }
            }

            // If it's a container (form, div, etc)
            let inner = "";
            for (const child of Array.from(node.children)) {
                inner += traverse(child, depth + 1);
            }

            // Always include buttons, links, inputs regardless of inner content
            if (inner.length > 0 || ['button', 'a', 'input', 'select', 'textarea'].includes(node.tagName.toLowerCase())) {
                return `${cleanAttributes(node)}${inner}</${node.tagName.toLowerCase()}>`;
            }
            // Include divs/spans only if they have relevant children
            if (inner.length > 0) {
                return `${cleanAttributes(node)}${inner}</${node.tagName.toLowerCase()}>`;
            }

            return "";
        }

        return traverse(document.body, 0);
    });
}

export async function runAgenticSession(url: string, instructions: string): Promise<{ videoUrl: string, actionsTaken: BrowserAction[] }> {
    const timestamp = Date.now();
    const videoFileName = `video-${timestamp}.mp4`; // Intent; Playwright decides ext

    let browser: Browser | null = null;
    let context: BrowserContext | null = null;
    let page: Page | null = null;
    const actionsTaken: BrowserAction[] = [];

    try {
        browser = await chromium.launch({
            headless: true,
            args: ['--no-sandbox', '--disable-setuid-sandbox']
        });

        context = await browser.newContext({
            viewport: { width: 1280, height: 720 },
            recordVideo: {
                dir: VIDEO_DIR,
                size: { width: 1280, height: 720 },
            },
        });

        page = await context.newPage();

        console.log(`[Agent] Navigating to ${url}`);
        await page.goto(url, { waitUntil: "domcontentloaded", timeout: 30000 });
        await page.waitForTimeout(3000); // Allow hydration


        // 1. Capture State ONCE
        console.log("[Agent] Capturing initial page state...");
        const pageState = await capturePageState(page);

        // 2. Generate Plan
        console.log("[Agent] Generating action plan...");
        const actions = await generateBrowserActions(instructions, url, pageState);
        console.log(`[Agent] Plan generated: ${actions.length} actions.`);

        if (actions.length === 0) {
            console.error("[Agent] No actions generated.");
        }

        // 3. Execute Plan
        const startTime = Date.now();
        console.log(`[Agent] Starting execution at ${startTime}`);

        for (const action of actions) {
            if (action.action === "done") break;

            // Time relative to start of video execution (approx)
            action.timestamp = Date.now() - startTime;

            try {
                console.log(`[Agent] Executing: ${action.action} ${action.selector || ""} ${action.value || ""}`);

                switch (action.action) {
                    case "click":
                        if (action.selector) {
                            const el = page.locator(action.selector).first();
                            await el.waitFor({ state: 'visible', timeout: 8000 });

                            // Capture coordinates for zoom
                            const box = await el.boundingBox();
                            if (box) {
                                action.coordinates = {
                                    x: box.x + box.width / 2,
                                    y: box.y + box.height / 2
                                };
                            }

                            // Highlight before clicking for video clarity
                            await el.evaluate((node) => { (node as HTMLElement).style.border = '2px solid red'; });
                            await page.waitForTimeout(500); // Visual pause
                            await el.click({ timeout: 5000 });
                        }
                        break;
                    case "type":
                        if (action.selector && action.value) {
                            const el = page.locator(action.selector).first();
                            await el.waitFor({ state: 'visible', timeout: 8000 });

                            // Capture coordinates for zoom
                            const box = await el.boundingBox();
                            if (box) {
                                action.coordinates = {
                                    x: box.x + box.width / 2,
                                    y: box.y + box.height / 2
                                };
                            }

                            await el.evaluate((node) => { (node as HTMLElement).style.border = '2px solid blue'; });
                            await el.fill(action.value, { timeout: 5000 });
                        }
                        break;
                    case "scroll":
                        if (action.value === "bottom") {
                            await page.evaluate(() => window.scrollTo(0, document.body.scrollHeight));
                        } else if (action.value === "top") {
                            await page.evaluate(() => window.scrollTo(0, 0));
                        } else {
                            await page.mouse.wheel(0, 500);
                        }
                        break;
                    case "wait":
                        const ms = parseInt(action.value || "1000");
                        await page.waitForTimeout(ms);
                        break;
                    case "navigate":
                        if (action.value) await page.goto(action.value, { waitUntil: "domcontentloaded" });
                        break;
                }

                // Calculate duration
                action.duration = (Date.now() - startTime) - (action.timestamp || 0);

                actionsTaken.push(action);
                await page.waitForTimeout(1000);

            } catch (err: any) {
                console.error(`[Agent] Step failed: ${err.message}`);
                // Continue to next step? Often yes, because maybe the wait wasn't long enough or selector was fuzzy.
            }
        }

        // Wait longer at the end to ensure video captures the result of the last action (e.g. navigation)
        await page.waitForTimeout(5000);

    } catch (error) {
        console.error("[Agent] Session failed:", error);
        throw error;
    } finally {
        if (context) await context.close();
        if (browser) await browser.close();
    }

    // Rename video logic (same as before)
    const recentFiles = fs.readdirSync(VIDEO_DIR)
        .filter(f => f.endsWith('.webm'))
        .map(f => ({ name: f, time: fs.statSync(path.join(VIDEO_DIR, f)).mtime.getTime() }))
        .sort((a, b) => b.time - a.time);

    if (recentFiles.length > 0) {
        // Wait slightly to ensure handle release?
        const latestVideo = recentFiles[0].name;
        // Check if created recently (within last 1 min)
        if (Date.now() - recentFiles[0].time < 60000) {
            // Rename
            const newName = `video-${Date.now()}.webm`;
            fs.renameSync(path.join(VIDEO_DIR, latestVideo), path.join(VIDEO_DIR, newName));
            return { videoUrl: `/videos/${newName}`, actionsTaken };
        }
    }

    return { videoUrl: "", actionsTaken };
}
