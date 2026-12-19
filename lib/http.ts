import { NextResponse } from "next/server";
import { ApiError } from "./store";
export function failure(error: unknown) {
  if (error instanceof ApiError)
    return NextResponse.json(
      { error: error.message },
      { status: error.status },
    );
  if (error instanceof SyntaxError)
    return NextResponse.json(
      { error: "El formato de los datos no es válido." },
      { status: 400 },
    );
  if (error instanceof Error && !(error instanceof TypeError))
    return NextResponse.json({ error: error.message }, { status: 400 });
  return NextResponse.json(
    { error: "No pudimos guardar el cambio. Probá de nuevo en un momento." },
    { status: 503 },
  );
}
export async function body(request: Request): Promise<Record<string, unknown>> {
  const origin = request.headers.get("origin");
  if (origin && new URL(origin).host !== new URL(request.url).host)
    throw new ApiError("Solicitud no permitida.", 403);
  const value = await request.text();
  if (value.length > 12000)
    throw new ApiError("Los datos son demasiado grandes.", 413);
  const parsed = JSON.parse(value);
  if (!parsed || typeof parsed !== "object" || Array.isArray(parsed))
    throw new ApiError("Datos inválidos.");
  return parsed;
}
export const noCache = { "Cache-Control": "private, no-store" };
