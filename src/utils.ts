export function createPageUrl(pageName: string): string {
  // Convert page name to route path
  return `/${pageName.toLowerCase()}`;
}