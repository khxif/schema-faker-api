import type { Context } from 'hono';

export async function createMockAPI(c: Context) {
  try {
  } catch (error) {
    console.log(error);
    return c.json({ message: (error as Error).message || 'Failed to create mock API' }, 500);
  }
}
