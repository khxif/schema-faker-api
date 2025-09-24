import type { Context } from 'hono';
import { db } from '../db/index.js';
import { mockApiTable } from '../db/schema.js';
import { eq } from 'drizzle-orm';

export const getMockAPIs = async (c: Context) => {
  try {
    const user = c.get('user');
    if (!user) return c.json({ message: 'User not found' }, 404);

    const APIs = await db.select().from(mockApiTable).where(eq(mockApiTable.userId, user.id));

    return c.json({ data: APIs }, 200);
  } catch (error) {
    console.log(error);
    return c.json({ message: (error as Error).message || 'Failed to fetch mock APIs' }, 500);
  }
};

export async function createMockAPI(c: Context) {
  try {
    const user = c.get('user');
    if (!user) return c.json({ message: 'User not found' }, 404);

    const { path, schema, schemaType } = await c.req.json();
    if (!path || !schema || !schemaType) return c.json({ message: 'Missing Entries.' }, 400);

    const [existingEndpoint] = await db
      .select()
      .from(mockApiTable)
      .where(eq(mockApiTable.path, path))
      .limit(1);
    if (existingEndpoint) return c.json({ message: 'Path already exists' }, 400);

    await db.insert(mockApiTable).values({
      userId: user.id,
      path,
      schema,
      schemaType,
    });

    return c.json({ message: 'Mock API created successfully' }, 201);
  } catch (error) {
    console.log(error);
    return c.json({ message: (error as Error).message || 'Failed to create mock API' }, 500);
  }
}

export async function deleteMockAPI(c: Context) {
  try {
    const user = c.get('user');
    if (!user) return c.json({ message: 'User not found' }, 404);

    const id = c.req.param('id');
    if (!id) return c.json({ message: 'Missing API Id.' }, 400);

    const apiId = Number(id);
    if (isNaN(apiId)) return c.json({ message: 'Invalid API Id.' }, 400);

    const [existingEndpoint] = await db
      .select()
      .from(mockApiTable)
      .where(eq(mockApiTable.id, apiId))
      .limit(1);
    if (!existingEndpoint) return c.json({ message: 'Mock API not found' }, 404);

    if (existingEndpoint.userId !== user.id)
      return c.json({ message: 'You do not have permission to delete this mock API' }, 403);

    await db.delete(mockApiTable).where(eq(mockApiTable.id, apiId));

    return c.json({ message: 'Mock API deleted successfully' }, 200);
  } catch (error) {
    console.log(error);
    return c.json({ message: (error as Error).message || 'Failed to delete mock API' }, 500);
  }
}
