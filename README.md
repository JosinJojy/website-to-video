# AI Demo Video SaaS

An AI-powered application that turns website URLs into professional marketing demo videos. It uses intelligent agentic workflows to navigate websites, record interactions, and automatically refine the footage with dynamic zoom effects.

## Features

- **Automated Recording**: Navigates websites using Playwright, controlled by Gemini AI vision.
- **AI Agent Navigation**: Interprets natural language instructions (e.g., "Search for X", "Click Y") to perform actions.
- **Professional Refinement**: Post-processes raw screen recordings using FFmpeg.
  - **Dynamic Zoom/Pan**: Automatically zooms in on user interactions (clicks, typing) to create a curated "demo" look.
  - High-quality MP4 output.
- **Modern UI**: Built with Next.js, TailwindCSS, and Lucide Icons.

## Tech Stack

- **Framework**: Next.js 16 (App Router)
- **AI**: Google Gemini (Actions & Vision)
- **Automation**: Playwright
- **Video Processing**: FFmpeg (via `@ffmpeg-installer` & `fluent-ffmpeg`)
- **Styling**: TailwindCSS

## Setup & Running

1.  **Install Dependencies**:

    ```bash
    npm install
    ```

2.  **Environment Variables**:
    Create a `.env.local` file and add your Gemini API key:

    ```env
    GEMINI_API_KEY=your_api_key_here
    ```

3.  **Run Development Server**:

    ```bash
    npm run dev
    ```

4.  **Usage**:
    - Open `http://localhost:3000`.
    - Enter a URL and instructions (e.g. "Go to youtube.com and search for 'Funny Cats'").
    - Click "Generate Video".
    - Once recorded, click "Refine with AI" to add professional zoom effects.

## Project Structure

- `src/app`: Next.js pages and API routes.
- `src/lib/ai-agent.ts`: Logic for the AI agent (Gemini) that plans and executes browser actions.
- `src/lib/browser-automation.ts`: Playwright handlers for recording the screen.
- `src/lib/video-refiner-v2.ts`: FFmpeg video processing logic (Zoom/Pan filtering).
- `public/videos`: generated raw and refined video files.

## Notes

- **FFmpeg**: Uses a local static binary via `@ffmpeg-installer` to ensure compatibility without system-wide installation.
- **Windows Support**: Includes specialized logic ("Filter Scripts") to handle complex FFmpeg commands on Windows systems.
