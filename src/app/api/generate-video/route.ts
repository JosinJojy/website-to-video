
import { NextRequest, NextResponse } from "next/server";
import { interpretInstructions } from "@/lib/ai-agent";
import { generateVideo } from "@/lib/browser-automation";

export async function POST(req: NextRequest) {
    try {
        const body = await req.json();
        const { url, instructions } = body;

        if (!url || !instructions) {
            return NextResponse.json(
                { error: "URL and instructions are required" },
                { status: 400 }
            );
        }

        // 1. Interpret instructions using Gemini
        console.log("Interpreting instructions...");
        const actions = await interpretInstructions(instructions, url);

        if (actions.length === 0) {
            return NextResponse.json(
                { error: "Failed to interpret instructions or no actions generated." },
                { status: 500 }
            );
        }

        console.log("Generated Actions:", actions);

        // 2. Generate Video using Playwright
        console.log("Generating video...");
        const videoUrl = await generateVideo(url, actions);

        if (!videoUrl) {
            return NextResponse.json(
                { error: "Failed to record video." },
                { status: 500 }
            );
        }

        return NextResponse.json({
            success: true,
            videoUrl: videoUrl,
            actions: actions // Return actions for debugging/display
        });

    } catch (error) {
        console.error("API Error:", error);
        return NextResponse.json(
            { error: "Internal Server Error" },
            { status: 500 }
        );
    }
}
