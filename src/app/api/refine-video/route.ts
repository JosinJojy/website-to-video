
import { NextRequest, NextResponse } from "next/server";
import { refineVideo } from "@/lib/video-refiner-v2";

export async function POST(req: NextRequest) {
    try {
        const body = await req.json();
        const { videoUrl, actions } = body;

        console.log("Refining video:", videoUrl);

        if (!videoUrl || !actions) {
            return NextResponse.json(
                { error: "Video URL and actions are required" },
                { status: 400 }
            );
        }

        const refinedVideoUrl = await refineVideo(videoUrl, actions);

        return NextResponse.json({
            success: true,
            videoUrl: refinedVideoUrl
        });

    } catch (error: any) {
        console.error("Refine API Error:", error);
        return NextResponse.json(
            { error: error.message || "Refinement processing failed" },
            { status: 500 }
        );
    }
}
