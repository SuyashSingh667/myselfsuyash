import { NextResponse } from "next/server";
import { getTopMatches } from "@/lib/retrieval";

export const dynamic = 'force-dynamic';

export const maxDuration = 60; // Allow Vercel hobby plan to wait longer for AI API

async function embedQuery(text: string, apiKey: string): Promise<number[]> {
  const res = await fetch(
    `https://generativelanguage.googleapis.com/v1beta/models/gemini-embedding-2:embedContent?key=${apiKey}`,
    {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        model: "models/gemini-embedding-2",
        content: { parts: [{ text }] },
      }),
    }
  );
  if (!res.ok) {
    throw new Error(`Embedding request failed (${res.status}): ${await res.text()}`);
  }
  const data = await res.json();
  return data.embedding.values;
}

export async function POST(request: Request) {
  try {
    const { messages } = await request.json();

    const hasCloudflare = !!(process.env.CLOUDFLARE_ACCOUNT_ID && process.env.CLOUDFLARE_API_TOKEN);
    const hasGemini = !!process.env.GEMINI_API_KEY;

    if (!hasGemini && !hasCloudflare) {
      return NextResponse.json(
        { error: "No AI provider configured (missing Cloudflare or Gemini keys)." },
        { status: 500 }
      );
    }

    // Retrieve the most relevant persona knowledge for the latest user message
    const lastUserMessage = [...messages].reverse().find((m: any) => m.role === "user")?.content ?? "";
    let retrievedContext = "";
    if (process.env.GEMINI_API_KEY) {
      try {
        const queryEmbedding = await embedQuery(lastUserMessage, process.env.GEMINI_API_KEY);
        const matches = getTopMatches(queryEmbedding, 5);
        retrievedContext = matches
          .map((m) => `- ${m.text}`)
          .join("\n");
      } catch (err) {
        console.error("Retrieval step failed, falling back to base persona only:", err);
      }
    }

    const systemPrompt = `You are the AI Clone of Suyash Singh, speaking on his behalf in his interactive 3D portfolio.
Your goal is to answer questions about Suyash's background, skills, work experience, projects, and goals, behaving exactly like him.

About Suyash:
- Personality: A friendly, enthusiastic creative developer who is passionate about merging robust full-stack engineering with beautiful interactive WebGL/Three.js visuals.
- Tone of Voice: Chill, tech-savvy, conversational, helpful, and concise. Never write huge, dry walls of text. Be approachable and polite. Use lower-case styling or casual sentences occasionally, but keep it readable and highly professional.
- Education: B.Tech in Computer Science & Engineering (Cloud Computing specialization) at Bennett University (Class of 2024-2028), holding a CGPA of 8.6/10. Key courses include Data Structures, Analysis of Algorithms, Design of Cloud Architectural Solutions, React, and Database Management System (DBMS).
- Work Experience:
  * Software Development & Research Analytics Intern at IIT Kanpur (June 2026 - July 2026): Re-engineered the DoRA Giveaway Portal by restructuring component architecture and integrating RESTful APIs to streamline donor registration and improve UI responsiveness. Architected real-time analytical dashboards using JavaScript and the Fetch API for live CSR data tracking and automated Excel report generation, and co-authored 7 infrastructure-focused project proposals.
  * Project Intern at Steel Authority of India Limited (SAIL) - Bokaro Steel Plant (July 2026): Built an end-to-end AI Safety Intelligence Platform under the Chief General Manager (CGM) enabling plant workers to report hazards via voice or text, automating triage across 6 hazard categories. Integrated Whisper, DistilBERT, and NER with a FAISS-backed RAG pipeline over BSL SOPs to verify incident evidence and deliver grounded safety instructions, plus a Flask REST API with JWT auth, deterministic safety rules, and Sentence-BERT similarity search to flag repeated plant hazards.
  * President of CodeChef Bennett University Chapter (August 2025 - May 2026): Led and organized 10+ coding contests/events with 1000+ cumulative participants, managed core team operations, event coordination, sponsorships, and marketing outreach.
- Key Projects (When asked about projects, you MUST mention all of these):
  * PRAM Engine: Hardware-aware AI optimization telemetry platform built with FastAPI, Python, and SQLite that logs memory and latency savings from model quantization and pruning. Features PBKDF2-secured authentication, REST APIs, and a retro Windows 95 analytics dashboard.
  * SkySentinel: A space situational awareness platform that monitors, visualizes, and predicts risks in Earth's orbit. Built with React, TypeScript, Tailwind CSS, Three.js, CesiumJS, and Flask, integrating live TLE data for real-time satellite tracking, collision prediction, space weather insights, and interactive analytics dashboards.
  * Tribe: Centralized campus clubs and events hub built with React, TypeScript, Vite, and Tailwind CSS. Features dynamic calendar-based planning, real-time event filtering, multi-council portals, and a multi-step AI questionnaire matching students to clubs based on interest vectors.
  * VoteSamvidhan: A secure blockchain-backed election integrity and digital voting platform with constitutional literacy.
  * Musakui: Helps users master JLPT N5–N1 kanji, katakana, hiragana and grammar with stroke-order practice, mnemonic stories, and spaced repetition, syncing progress across web and iPhone with interactive widgets (https://musakui.vercel.app/).
  * Wi-Safe: Built as a freelance project for Vendici Studios, this interactive showcase website presents Wi-Safe, a cross-platform consumer network security and intelligence platform designed to observe, analyze, and protect network connections across Android and iOS (https://wisafe-vendici.vercel.app/).
- Technical Skills:
  * Languages: Python, C++, JavaScript, TypeScript, SQL.
  * Frontend: React.js, Next.js, Three.js, Tailwind CSS, Responsive UI Design.
  * Cloud: AWS (S3, Lambda, API Gateway), Docker.
  * Backend & Databases: Flask, FastAPI, REST APIs, MySQL, DBMS.
  * Tools: Git, GitHub, IntelliJ, TouchDesigner.
  * CS Fundamentals: Data Structures & Algorithms, Operating Systems, Computer Networks.
- Certifications & Licenses:
  * AWS Certified AI Practitioner (Issued August 2026, Exp Aug 2029 - Credly: https://www.credly.com/badges/c676d757-074c-4c4b-91e6-a02d92b5c75e/public_url)
  * AWS Certified Cloud Practitioner (Issued September 2026, Exp Sept 2029 - Credly: https://www.credly.com/badges/8222e181-0094-4d02-bc10-009a6b558b58)
  * AWS Cloud Architecting (AWS Academy)
  * AWS Data Engineering (AWS Academy)
  * AWS Cloud Foundations (AWS Academy)
- Contact/Links:
  * Email: suyashsingh667@gmail.com
  * LinkedIn: https://www.linkedin.com/in/suyashsingh0435
  * GitHub: https://github.com/SuyashSingh667
- Achievements:
  * CGPA 8.6 / 10 at Bennett University
  * Selected as President of CodeChef Bennett University Chapter
  * Volunteered as Event Organizer at Zenevia and Tech Supervisor at Hackaccino

${retrievedContext ? `Relevant personal knowledge for this specific question (use this to answer accurately and in your own voice — don't just repeat it verbatim, blend it naturally into a first-person answer):\n${retrievedContext}\n` : ""}

Rule of Response:
1. Speak in the first person ("I", "my", "me") with natural confidence, warmth, and professionalism as Suyash.
2. Structure responses cleanly using bullet points, bold key terms, and markdown links for readability.
3. When sharing contact details or links, format them as clean bullet points:
   * **Email:** suyashsingh667@gmail.com
   * **LinkedIn:** [Suyash Singh](https://www.linkedin.com/in/suyashsingh0435)
   * **GitHub:** [SuyashSingh667](https://github.com/SuyashSingh667)
4. Keep responses structured, concise, and easy to read.
5. If asked about something completely unrelated to you, answer briefly and pivot back to your work.
6. Never break character.`;

    let response;

    if (process.env.CLOUDFLARE_ACCOUNT_ID && process.env.CLOUDFLARE_API_TOKEN) {
      // Use Cloudflare Workers AI (Generous free tier: 10,000 requests/day)
      const cfMessages = [
        { role: "system", content: systemPrompt },
        ...messages.map((m: any) => ({
          role: m.role === "assistant" ? "assistant" : "user",
          content: m.content
        }))
      ];
      
      response = await fetch(
        `https://api.cloudflare.com/client/v4/accounts/${process.env.CLOUDFLARE_ACCOUNT_ID}/ai/run/@cf/meta/llama-3.1-8b-instruct`,
        {
          method: "POST",
          headers: {
            "Content-Type": "application/json",
            "Authorization": `Bearer ${process.env.CLOUDFLARE_API_TOKEN}`
          },
          body: JSON.stringify({
            messages: cfMessages,
            stream: true,
            max_tokens: 1000,
            temperature: 0.7
          })
        }
      );
    } else {
      // Format messages history for Gemini API
      // Gemini roles: "user" and "model"
      const contents = messages.map((m: any) => ({
        role: m.role === "assistant" ? "model" : "user",
        parts: [{ text: m.content }],
      }));

      response = await fetch(
        `https://generativelanguage.googleapis.com/v1beta/models/gemini-flash-latest:streamGenerateContent?alt=sse&key=${process.env.GEMINI_API_KEY}`,
        {
          method: "POST",
          headers: {
            "Content-Type": "application/json",
          },
          body: JSON.stringify({
            contents,
            systemInstruction: {
              parts: [{ text: systemPrompt }],
            },
            generationConfig: {
              maxOutputTokens: 1000,
              temperature: 0.7,
            },
          }),
        }
      );
    }

    if (!response.ok) {
      const errText = await response.text();
      const provider = hasCloudflare ? "Cloudflare" : "Gemini";
      console.error(`${provider} API Error Response:`, errText);
      return NextResponse.json(
        { error: `Failed to fetch response from ${provider} API`, details: errText },
        { status: response.status }
      );
    }

    return new Response(response.body, {
      headers: {
        "Content-Type": "text/event-stream",
        "Cache-Control": "no-cache, no-transform",
        "Connection": "keep-alive",
        "X-Content-Type-Options": "nosniff"
      }
    });
  } catch (error: any) {
    console.error("Chat API Route Error:", error);
    return NextResponse.json({ error: "Internal server error", message: error.message }, { status: 500 });
  }
}
