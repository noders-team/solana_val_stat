import { getValidatorLogo } from "@/lib/validator-logo-cache";
import { isValidatorLogoId } from "@/lib/validator-logo-url";
import { hasValidatorLogoSource } from "@/lib/db";

export const runtime = "nodejs";

export async function GET(_request: Request, { params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  if (!isValidatorLogoId(id) || !hasValidatorLogoSource(id)) return new Response(null, { status: 404 });
  const image = await getValidatorLogo(id);
  if (!image) return new Response(null, { status: 404, headers: { "Cache-Control": "no-store" } });
  return new Response(new Uint8Array(image), {
    headers: {
      "Content-Type": "image/webp",
      "Cache-Control": "public, max-age=86400, stale-while-revalidate=604800",
      "X-Content-Type-Options": "nosniff",
    },
  });
}
