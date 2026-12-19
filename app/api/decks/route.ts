import { randomUUID } from "node:crypto";
import { NextResponse } from "next/server";
import { mutatePod, ApiError } from "@/lib/store";
import { body, failure, noCache } from "@/lib/http";
import { validateDeck, upsertDeck, text } from "@/lib/model";
export const runtime = "nodejs";
export async function PUT(request: Request) {
  try {
    const input = await body(request);
    const pod = await mutatePod(
      request.headers.get("x-pod-token"),
      (current) => {
        const values = validateDeck(input, current.members);
        const existingId = text(input.id, 36);
        const existing = current.decks.find((d) => d.id === existingId);
        if (existingId && !existing)
          throw new ApiError(
            "Ese deck ya fue eliminado. Actualizá la página.",
            409,
          );
        const now = new Date().toISOString();
        return upsertDeck(current, {
          ...values,
          id: existing?.id || randomUUID(),
          createdAt: existing?.createdAt || now,
          updatedAt: now,
        });
      },
    );
    return NextResponse.json(pod, { headers: noCache });
  } catch (error) {
    return failure(error);
  }
}
export async function DELETE(request: Request) {
  try {
    const input = await body(request);
    const id = text(input.id, 36, true);
    const pod = await mutatePod(
      request.headers.get("x-pod-token"),
      (current) => {
        if (!current.decks.some((d) => d.id === id))
          throw new ApiError("Ese deck ya fue eliminado.", 409);
        return { ...current, decks: current.decks.filter((d) => d.id !== id) };
      },
    );
    return NextResponse.json(pod, { headers: noCache });
  } catch (error) {
    return failure(error);
  }
}
