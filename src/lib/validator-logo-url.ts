const VALIDATOR_LOGO_HOST = "prod-validators.nyc3.digitaloceanspaces.com";
const LOGO_ID_PATTERN = /^[a-z0-9]{28}$/;

export function validatorLogoId(url: string | null): string | null {
  if (!url) return null;
  try {
    const source = new URL(url);
    if ((source.protocol !== "https:" && source.protocol !== "http:") || source.hostname !== VALIDATOR_LOGO_HOST || source.search || source.hash) return null;
    const id = source.pathname.slice(1);
    return LOGO_ID_PATTERN.test(id) ? id : null;
  } catch {
    return null;
  }
}

export function isValidatorLogoId(id: string): boolean {
  return LOGO_ID_PATTERN.test(id);
}

export function validatorLogoSource(id: string): string {
  return `https://${VALIDATOR_LOGO_HOST}/${id}`;
}
