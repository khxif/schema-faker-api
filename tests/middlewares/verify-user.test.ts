import type { Next } from 'hono';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { verifyUser } from '../../src/middlewares/verify-user.js';
vi.mock('../../src/db/index.js', () => ({
  db: {
    select: vi.fn().mockReturnValue({
      from: vi.fn().mockReturnThis(),
      where: vi.fn().mockReturnThis(),
      limit: vi.fn().mockResolvedValue([]),
    }),
  },
}));

describe('Verify User Middleware', () => {
  let mockContext: any;
  let mockNext: Next;

  beforeEach(() => {
    mockNext = vi.fn().mockResolvedValue(undefined);
    mockContext = {
      get: vi.fn(),
      set: vi.fn(),
      json: vi.fn().mockResolvedValue(undefined),
    };
  });

  afterEach(() => {
    vi.restoreAllMocks();
  });

  it('should return 404 if userId is undefined', async () => {
    mockContext.get.mockReturnValue(undefined);

    await verifyUser(mockContext, mockNext);

    expect(mockContext.json).toHaveBeenCalledWith({ message: 'User not found' }, 404);
    expect(mockNext).not.toHaveBeenCalled();
  });
});
