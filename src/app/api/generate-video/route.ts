
import { NextRequest, NextResponse } from "next/server";
import { runAgenticSession } from "@/lib/browser-automation";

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

        // Run Agentic Session
        console.log("Starting Agentic Session...");
        const result = await runAgenticSession(url, instructions);

        if (!result || !result.videoUrl) {
            return NextResponse.json(
                { error: "Failed to record video or session failed." },
                { status: 500 }
            );
        }

        return NextResponse.json({
            success: true,
            videoUrl: result.videoUrl,
            actions: result.actionsTaken
        });

    } catch (error: any) {
        console.error("API Error:", error);
        return NextResponse.json(
            { error: error.message || "Internal Server Error" },
            { status: 500 }
        );
    }
}
