import { NextResponse } from "next/server";
import { createPod, limitCreation } from "@/lib/store";
import { body, failure, noCache } from "@/lib/http";
import { validatePod } from "@/lib/model";
export const runtime = "nodejs";
export async function POST(request: Request) {
  try {
    const input = validatePod(await body(request));
    await limitCreation(
      request.headers.get("x-forwarded-for")?.split(",")[0].trim() || "local",
    );
    return NextResponse.json(await createPod(input), {
      status: 201,
      headers: noCache,
    });
  } catch (error) {
    return failure(error);
  }
}
