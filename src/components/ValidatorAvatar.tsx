import { Avatar } from "@/components/ui/ui-kit/components/avatar";
import { validatorLogoId } from "@/lib/validator-logo-url";

function avatarSource(url: string | null): string | null {
  if (!url) return null;
  try {
    const source = new URL(url);
    if (source.protocol !== "https:" && source.protocol !== "http:") return null;
    // The identity feed still contains HTTP links, which browsers block on HTTPS pages.
    source.protocol = "https:";
    const logoId = validatorLogoId(source.toString());
    return logoId ? `/api/validator-logo/${logoId}` : source.toString();
  } catch {
    return null;
  }
}

const SIZE = { 28: "small", 36: "default", 48: "big" } as const;

/** The kit Avatar with the SolStat logo rules: the https upgrade and the logo proxy. The initial shows until the image loads. */
export default function ValidatorAvatar({ url, name, size = 36 }: { url: string | null; name: string | null; size?: 28 | 36 | 48; eager?: boolean }) {
  return <Avatar src={avatarSource(url) ?? undefined} name={name || "?"} alt="" size={SIZE[size]} />;
}
