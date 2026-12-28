import { NextResponse } from "next/server";

export async function POST(request: Request) {
  try {
    const apiKey = process.env.GEMINI_API_KEY;
    if (!apiKey) {
      return NextResponse.json(
        { error: "GEMINI_API_KEY belum terbaca. Pastikan sudah ada di .env.local dan restart npm run dev." },
        { status: 500 }
      );
    }

    const { prompt, coupleNames } = await request.json();
    const systemPrompt = `Kamu adalah desainer undangan digital berbahasa Indonesia.
Jawab HANYA dengan JSON murni tanpa teks tambahan:
{
  "primaryColor": "#hex warna utama yang kontras dan elegan",
  "backgroundColor": "#hex warna latar lembut yang serasi",
  "subtitle": "Subjudul singkat 2-4 kata",
  "openingMessage": "Kalimat pembuka undangan yang sopan dan hangat dalam Bahasa Indonesia (2 kalimat)"
}
Nama mempelai/acara: ${coupleNames || "Acara Spesial"}.
Permintaan pengguna: ${prompt}`;

    const models = [
      "gemini-3.5-flash-lite",
      "gemini-3.8-flash",
      "gemini-2.5-flash",
    ];
    let rawText = "";
    let lastError = "";

    for (const model of models) {
      try {
        const res = await fetch(
          `https://generativelanguage.googleapis.com/v1beta/models/${model}:generateContent`,
          {
            method: "POST",
            headers: {
              "Content-Type": "application/json",
              "x-goog-api-key": apiKey,
            },
            body: JSON.stringify({
              contents: [{ parts: [{ text: systemPrompt }] }],
              generationConfig: {
                responseMimeType: "application/json",
              },
            }),
            signal: AbortSignal.timeout(15000),
          }
        );

        if (res.ok) {
          const data = await res.json();
          rawText = data?.candidates?.[0]?.content?.parts?.[0]?.text || "";
          if (rawText) break;
        } else {
          lastError = `${model} (${res.status}): ${(await res.text()).slice(0, 120)}`;
        }
      } catch (e) {
        lastError = `${model}: ${e instanceof Error ? e.message : "timeout"}`;
      }
    }

    if (!rawText) {
      return NextResponse.json(
        { error: `AI belum merespons. Detail: ${lastError}` },
        { status: 502 }
      );
    }

    const cleanJson = rawText
      .replace(/^```json\s*/i, "")
      .replace(/```$/i, "")
      .trim();
    const suggestion = JSON.parse(cleanJson);
    return NextResponse.json({ suggestion });
  } catch (err) {
    return NextResponse.json(
      { error: err instanceof Error ? err.message : "Terjadi kesalahan AI" },
      { status: 500 }
    );
  }
}
