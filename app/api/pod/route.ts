import { NextResponse } from "next/server";
import { readPod, mutatePod } from "@/lib/store";
import { body, failure, noCache } from "@/lib/http";
import { updatePod, validatePod } from "@/lib/model";
export const runtime = "nodejs";
export async function GET(request: Request) {
  try {
    return NextResponse.json(
      await readPod(request.headers.get("x-pod-token")),
      { headers: noCache },
    );
  } catch (error) {
    return failure(error);
  }
}
export async function PATCH(request: Request) {
  try {
    const raw = await body(request);
    const input = validatePod(raw);
    const pod = await mutatePod(request.headers.get("x-pod-token"), (current) =>
      updatePod(current, input, raw.renames || {}),
    );
    return NextResponse.json(pod, { headers: noCache });
  } catch (error) {
    return failure(error);
  }
}
