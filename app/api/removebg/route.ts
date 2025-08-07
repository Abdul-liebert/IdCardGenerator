import { NextRequest, NextResponse } from "next/server";

// Pastikan runner menggunakan Node.js, bukan Edge
export const runtime = "nodejs";

export async function POST(req: NextRequest) {
  const apiKey = process.env.REMOVE_BG_API_KEY;
  if (!apiKey) {
    return NextResponse.json({ error: "API key not found" }, { status: 500 });
  }

  const body = await req.formData();
  const file = body.get("image_file") as Blob;
  if (!file) {
    return NextResponse.json({ error: "No image uploaded" }, { status: 400 });
  }

  const form = new FormData();
  form.append("size", "auto");
  form.append("image_file", file);

  try {
    const res = await fetch("https://api.remove.bg/v1.0/removebg", {
      method: "POST",
      headers: { "X-Api-Key": apiKey },
      body: form,
    });

    if (!res.ok) {
      const errorText = await res.text();
      return NextResponse.json({ error: errorText }, { status: res.status });
    }

    const buffer = await res.arrayBuffer();
    return new Response(buffer, {
      headers: { "Content-Type": "image/png" },
    });
  } catch (err: any) {
    console.error("Remove.bg failed:", err);
    return NextResponse.json({ error: "Server error" }, { status: 500 });
  }
}
