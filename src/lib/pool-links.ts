/** Current official destinations for links embedded in the bundled pool-fit registry. */
const replacementUrls: Record<string, string> = {
  "https://dynosol.xyz/": "https://www.dynosol.io/",
  "https://aeropool.io/apply": "https://phase.cc/apply",
  "https://docs.jpool.one/technical-details/smart-strategy/inclusion-and-removal-criteria": "https://docs.jpool.one/validator-docs/delegation-strategy/inclusion-and-removal-criteria",
  "https://forms.gle/JhKfVrsivv1d1dSY9": "https://docs.jpool.one/validator-docs/delegation-strategy/how-to-join-jpool-delegation-program",
};

const applicationUrls: Record<string, string> = {
  dynosol: "https://www.dynosol.io/",
  jagpool: "https://www.jagpool.xyz/apply",
  jpool: replacementUrls["https://forms.gle/JhKfVrsivv1d1dSY9"],
  phase: "https://phase.cc/apply",
};

export function currentPoolUrl(url: string): string {
  return replacementUrls[url] ?? url;
}

export function poolApplicationUrl(pool: string, url?: string): string | undefined {
  return applicationUrls[pool] ?? (url ? currentPoolUrl(url) : undefined);
}
