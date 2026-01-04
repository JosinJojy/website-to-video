
import { chromium, Browser, Page, BrowserContext } from "playwright";
import path from "path";
import fs from "fs";
import { BrowserAction } from "./ai-agent";

// Ensure videos directory exists
const VIDEO_DIR = path.join(process.cwd(), "public", "videos");
if (!fs.existsSync(VIDEO_DIR)) {
    fs.mkdirSync(VIDEO_DIR, { recursive: true });
}

export async function generateVideo(url: string, actions: BrowserAction[]): Promise<string> {
    const timestamp = Date.now();
    const videoFileName = `video-${timestamp}.mp4`;
    const relativeVideoPath = `/videos/${videoFileName}`; // For frontend access

    // Note: Playwright's recordVideo feature creates .webm files usually, or requires valid ffmpeg setup.
    // We will use the built-in context recording.

    let browser: Browser | null = null;
    let context: BrowserContext | null = null;
    let page: Page | null = null;

    try {
        browser = await chromium.launch({
            headless: true, // Use headless for server-side execution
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

        // 1. Initial Navigation
        console.log(`Navigating to ${url}`);
        await page.goto(url, { waitUntil: "networkidle", timeout: 30000 });

        // 2. Execute Actions
        for (const action of actions) {
            console.log(`Executing: ${action.description}`);
            try {
                switch (action.action) {
                    case "click":
                        if (action.selector) await page.click(action.selector);
                        break;
                    case "type":
                        if (action.selector && action.value) await page.fill(action.selector, action.value);
                        break;
                    case "scroll":
                        if (action.value === "bottom") {
                            await page.evaluate(() => window.scrollTo(0, document.body.scrollHeight));
                        } else {
                            await page.mouse.wheel(0, 500);
                        }
                        break;
                    case "wait":
                        const ms = parseInt(action.value || "1000");
                        await page.waitForTimeout(ms);
                        break;
                    case "navigate":
                        if (action.value) await page.goto(action.value, { waitUntil: "networkidle" });
                        break;
                }
                // Small pause between actions for visual clarity in video
                await page.waitForTimeout(500);
            } catch (e) {
                console.error(`Failed to execute action ${action.description}:`, e);
            }
        }

        // Wait a bit at the end
        await page.waitForTimeout(2000);

    } catch (error) {
        console.error("Error generating video:", error);
        throw error;
    } finally {
        if (context) await context.close(); // This saves the video
        if (browser) await browser.close();
    }

    // Find the generated video file (Playwright names it randomly)
    // We need to rename it to our desired name
    const files = fs.readdirSync(VIDEO_DIR);
    // Filter for files created just now? Or simply find the one that matches our context behavior.
    // Since we run one at a time, we might just look for the most recent .webm file that isn't renamed yet?
    // Actually, context.close() saves the file. The file name is a hash.

    // A better way is to wait for the file to appear? 
    // Playwright docs say: The video is saved when the page or context is closed.
    // We can get the video path from the page if we saved it?

    // Workaround: We will search for the latest .webm file in that directory.
    // AND rename it to .mp4 (container might be webm but we can rename or just keep webm).
    // Let's keep it simple and return the most recent file.

    const recentFiles = fs.readdirSync(VIDEO_DIR)
        .filter(f => f.endsWith('.webm'))
        .map(f => ({ name: f, time: fs.statSync(path.join(VIDEO_DIR, f)).mtime.getTime() }))
        .sort((a, b) => b.time - a.time);

    if (recentFiles.length > 0) {
        const latestVideo = recentFiles[0].name;
        const oldPath = path.join(VIDEO_DIR, latestVideo);
        const newPath = path.join(VIDEO_DIR, videoFileName); // We can just call it .webm if we want

        // Let's stick to .webm extension if Playwright outputs webm to avoid format confusion
        const finalFileName = `video-${timestamp}.webm`;
        const finalPath = path.join(VIDEO_DIR, finalFileName);

        fs.renameSync(oldPath, finalPath);
        return `/videos/${finalFileName}`;
    }

    return "";
}
