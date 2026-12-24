/**
 * Where owners can buy a domain name. StacksGPT never buys or sells names:
 * each link opens the provider's own search with the chosen name filled in.
 */
export const DOMAIN_PROVIDERS = [
  { id: "hostinger", name: "Hostinger", url: "https://www.hostinger.com/domain-name-search?domain=" },
  { id: "godaddy", name: "GoDaddy", url: "https://www.godaddy.com/domainsearch/find?domainToCheck=" },
  { id: "namecheap", name: "Namecheap", url: "https://www.namecheap.com/domains/registration/results/?domain=" },
] as const;

export function buyLinks(domain: string): { id: string; name: string; href: string }[] {
  return DOMAIN_PROVIDERS.map(({ id, name, url }) => ({ id, name, href: url + encodeURIComponent(domain) }));
}
