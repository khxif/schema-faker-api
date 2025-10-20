import type { Next } from 'hono';
import jwt, { type JwtPayload } from 'jsonwebtoken';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { verifyToken } from '../../src/middlewares/verify-token.js';

describe('Verify Token Middleware', () => {
  let mockContext: any;
  let mockNext: Next;

  beforeEach(() => {
    mockNext = vi.fn().mockResolvedValue(undefined);
    mockContext = {
      req: { header: vi.fn() },
      set: vi.fn(),
      json: vi.fn().mockResolvedValue(undefined),
    };
  });

  afterEach(() => {
    vi.restoreAllMocks();
  });

  vi.mock('../../src/db/index.ts', () => ({
    db: {
      select: vi.fn().mockReturnValue({
        from: vi.fn().mockReturnThis(),
        where: vi.fn().mockReturnThis(),
        limit: vi.fn().mockResolvedValue([]),
      }),
    },
  }));

  it('should return 401 if Authorization header is missing', async () => {
    mockContext.req.header.mockReturnValue(undefined);
    await verifyToken(mockContext, mockNext);

    expect(mockContext.json).toHaveBeenCalledWith({ message: 'Authorization header missing' }, 401);
    expect(mockNext).not.toHaveBeenCalled();
  });

  it('should return 401 if Decoded is undefined', async () => {
    mockContext.req.header.mockReturnValue('Bearer invalidtoken');

    vi.spyOn(jwt, 'verify').mockReturnValue(undefined as any);
    await verifyToken(mockContext, mockNext);

    expect(mockContext.json).toHaveBeenCalledWith({ message: 'Invalid JWT' }, 401);
    expect(mockNext).not.toHaveBeenCalled();
  });

  it('returns 500 if jwt.verify throws an error', async () => {
    mockContext.req.header.mockReturnValue('Bearer invalidtoken');
    vi.spyOn(jwt, 'verify').mockImplementation(() => {
      throw new Error('jwt error');
    });

    await verifyToken(mockContext, mockNext);

    expect(mockContext.json).toHaveBeenCalledWith({ message: 'Invalid JWT' }, 500);
    expect(mockNext).not.toHaveBeenCalled();
  });

  it('sets userId and calls next if token is valid', async () => {
    const decoded = { id: 'user123' };
    mockContext.req.header.mockReturnValue('Bearer validtoken');
    vi.spyOn(jwt, 'verify' as any).mockReturnValue(decoded);

    await verifyToken(mockContext, mockNext);

    expect(mockContext.set).toHaveBeenCalledWith('userId', 'user123');
    expect(mockNext).toHaveBeenCalled();
  });
});
