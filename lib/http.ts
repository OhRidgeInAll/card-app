export const USER_AGENT = 'personal-card-collection-app';

export function sleep(ms: number): Promise<void> {
  return new Promise((resolve) => setTimeout(resolve, ms));
}
