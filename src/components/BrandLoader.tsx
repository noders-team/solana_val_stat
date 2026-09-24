import Image from "next/image";

export default function BrandLoader({ label = "Loading validator data…", compact = false }: { label?: string; compact?: boolean }) {
  return (
    <div className={`brand-loader${compact ? " brand-loader-compact" : ""}`} role="status" aria-live="polite">
      <Image src="/noders-loading.jpg" alt="" width={112} height={112} priority className="brand-loader-logo" />
      <p>{label}</p>
    </div>
  );
}
