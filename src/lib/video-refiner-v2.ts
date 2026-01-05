import path from "path";
import fs from "fs";
import { spawn } from "child_process";
import { BrowserAction } from "./ai-agent";

// Only import these on the server side
let ffmpegPath: string;

try {
    if (typeof window === 'undefined') {
        const ffmpegInstaller = require("@ffmpeg-installer/ffmpeg");
        ffmpegPath = ffmpegInstaller.path;
    }
} catch (e) {
    console.warn("FFmpeg binaries not found");
}

const VIDEO_DIR = path.join(process.cwd(), "public", "videos");

export async function refineVideo(videoUrl: string, actions: BrowserAction[]): Promise<string> {
    if (!ffmpegPath) {
        // Double check load
        try {
            const ffmpegInstaller = require("@ffmpeg-installer/ffmpeg");
            ffmpegPath = ffmpegInstaller.path;
        } catch (e) {
            throw new Error("FFmpeg binaries are missing on the server.");
        }
    }

    // Video URL to filename
    const videoFileName = videoUrl.split('/').pop();
    if (!videoFileName) throw new Error("Invalid video URL");

    // Check if files exist
    const inputPath = path.join(VIDEO_DIR, videoFileName);
    if (!fs.existsSync(inputPath)) {
        throw new Error(`Video file not found: ${inputPath}`);
    }

    const outputFileName = `refined-${videoFileName.replace('.webm', '.mp4')}`;
    const outputPath = path.join(VIDEO_DIR, outputFileName);

    console.log(`[Refine] Processing ${videoFileName} -> ${outputFileName} in ${VIDEO_DIR}`);

    // BUILD ZOOM FILTER CHAIN
    // We want to zoom in on specific timestamps
    // zoompan filter syntax: zoompan=z='if(between(t,start,end),1.5,1)':d=1:x='...':y='...'

    // We will build: X = if(between(t,T1,T2), X1, if(between(t,T3,T4), X2, CENTER))
    // But carefully.

    // Let's implement this "Additive Offset" approach. 

    let xOffsets = "";
    let zOffsets = "";
    let yOffsets = "";

    // SIMPLIFIED STRATEGY: "Smart Crop"
    // Instead of complex equations, let's use a simpler approach that is less prone to parsing errors.
    // We will assume CENTER zoom for now to prove stability, then add dynamic X/Y if stable.

    // We will build a 'select' filter to switch between normal and zoomed streams? 
    // Complexity is high.

    // Let's go back to basics. The string length or char encoding might be the issue.
    // Try reduced complexity: Just one zoom event to test?
    // No, user wants it working.

    // NEW STRATEGY: Use the 'sendcmd' filter or just simplified zoompan with NO coordinates first.
    // Just center zoom 2x when active.


    // Default Center Zoom 2x logic
    // We want to zoom into the specific coordinates if available.

    actions.forEach((action) => {
        if (!action.coordinates || !action.timestamp) return;

        // Time window: 0.5s before to 2.5s after action
        // Timestamps are in seconds for ffmpeg
        const startT = Math.max(0, (action.timestamp - 500) / 1000);
        const endT = (action.timestamp + 2500) / 1000;

        // Use Boolean Math instead of functions to avoid Comma Parsing Hell
        // (t>=start)*(t<=end) evaluates to 1 if inside, 0 if outside
        const active = `((t>=${startT})*(t<=${endT}))`;

        // Zoom: Add 1.0 to base 1.0 when active -> 2.0
        zOffsets += `+${active}`;

        // Coordinates
        const tX = action.coordinates.x;
        const tY = action.coordinates.y;

        // Panning Logic:
        const shiftX = Math.round(tX - 640); // 1280/2
        const shiftY = Math.round(tY - 360); // 720/2

        // Additive offsets: 0 if inactive, ShiftValue if active
        // Use parentheses to protect negative numbers
        xOffsets += `+(${shiftX}*${active})`;
        yOffsets += `+(${shiftY}*${active})`;
    });

    // Construct the filter string
    // Simplified: Just 1 + sum(active_windows). 
    // We remove 'min()' because its argument parser might be confusing commas inside 'between()' 
    // as separators for 'min', causing "too many args" errors on older FFmpeg builds.
    // If zooms overlap, it might go to 3x, which is acceptable/fun for a "furious typing" effect.
    const zoomExpr = `1${zOffsets}`;
    const xExpr = `(iw/2)-(iw/zoom/2)${xOffsets}`;
    const yExpr = `(ih/2)-(ih/zoom/2)${yOffsets}`;

    let filterComplex = `zoompan=z='${zoomExpr}':x='${xExpr}':y='${yExpr}':d=1:s=1280x720:fps=30`;

    // 2. Write Filter Script File
    // This bypasses Windows CLI character limit and escaping issues
    const scriptFileName = `filter-${Date.now()}.txt`;
    const scriptPath = path.join(VIDEO_DIR, scriptFileName);
    fs.writeFileSync(scriptPath, filterComplex);

    console.log(`[Refine] Filter script written to ${scriptPath}`);

    // 3. Spawn FFmpeg with -filter_complex_script
    return new Promise((resolve, reject) => {

        const args = [
            '-i', videoFileName,
            '-filter_complex_script', scriptFileName,
            '-c:v', 'libx264',
            '-preset', 'slow', // Better compression
            '-crf', '22',      // High quality
            '-c:a', 'aac',
            '-y',
            outputFileName
        ];

        console.log(`[Refine] Spawning: ${ffmpegPath} ${args.join(' ')}`);

        const proc = spawn(ffmpegPath, args, {
            cwd: VIDEO_DIR, // Execute in video dir to find script by filename
            stdio: 'pipe'
        });

        let errorLog = "";

        proc.stderr.on('data', (data) => {
            errorLog += data.toString();
        });

        proc.on('close', (code) => {
            // Cleanup Script
            try { fs.unlinkSync(scriptPath); } catch (e) { }

            if (code === 0) {
                console.log('[Refine] Success');
                resolve(`/videos/${outputFileName}`);
            } else {
                console.error('[Refine] Failed with code', code);
                console.error(errorLog);
                reject(new Error(`FFmpeg exited with code ${code}: ${errorLog.slice(-200)}`));
            }
        });

        proc.on('error', (err) => {
            console.error('[Refine] Spawn error:', err);
            reject(err);
        });
    });
}
