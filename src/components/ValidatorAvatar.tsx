"use client";

import Image from "next/image";
import { useState } from "react";
import { validatorLogoId } from "@/lib/validator-logo-url";

function avatarSource(url: string | null): URL | null {
  if (!url) return null;
  try {
    const source = new URL(url);
    if (source.protocol !== "https:" && source.protocol !== "http:") return null;
    // The identity feed still contains HTTP links, which browsers block on HTTPS pages.
    source.protocol = "https:";
    return source;
  } catch {
    return null;
  }
}

export default function ValidatorAvatar({
  url,
  name,
  size = 36,
  eager = false,
}: {
  url: string | null;
  name: string | null;
  size?: 28 | 36 | 48;
  eager?: boolean;
}) {
  const source = avatarSource(url);
  const logoId = validatorLogoId(source?.toString() ?? null);
  const src = logoId ? `/api/validator-logo/${logoId}` : source?.toString() ?? null;
  const [failedSrc, setFailedSrc] = useState<string | null>(null);
  const [loadedSrc, setLoadedSrc] = useState<string | null>(null);
  const showImage = src && failedSrc !== src;
  const imageLoaded = showImage && loadedSrc === src;

  return (
    <span className={`validator-avatar validator-avatar-${size}`} aria-hidden="true">
      <span className={`validator-avatar-initial${imageLoaded ? " is-hidden" : ""}`}>{(name || "?").charAt(0).toUpperCase()}</span>
      {showImage ? (
        <Image
          src={src}
          alt=""
          width={size}
          height={size}
          unoptimized
          loading={eager ? "eager" : "lazy"}
          fetchPriority={eager ? "high" : undefined}
          decoding="async"
          className={imageLoaded ? "is-loaded" : ""}
          onLoad={() => setLoadedSrc(src)}
          onError={() => setFailedSrc(src)}
        />
      ) : null}
    </span>
  );
}
