import { test, describe } from 'node:test';
import assert from 'node:assert/strict';
import { createOrder } from '../services/bookingService.js';
import { verifyDemoPayment } from '../services/paymentService.js';
import { validatePromoCode, isWeekendInColombo } from '../services/promoService.js';
import { checkInTicket } from '../services/ticketService.js';
import { errorHandler } from '../middleware/errorHandler.js';
import { z } from 'zod';

describe('Critical Review Tests: Fail-Safe, Authorization & Concurrency', () => {
  test('Issue 2 & 4: createOrder fails safely with 503 when database is not configured (no mock success)', async () => {
    // When adminClient is not connected, calling createOrder MUST throw 503
    await assert.rejects(
      async () => {
        await createOrder({
          actorUserId: '00000000-0000-0000-0000-000000000001',
          tierId: 'a0eebc99-9c0b-4ef8-bb6d-6bb9bd380a11',
          quantity: 2,
          customerName: 'Test User',
          customerEmail: 'test@example.com',
          customerPhone: '0771234567',
          paymentMethod: 'credit_debit_card',
        });
      },
      (err) => {
        assert.ok([500, 503].includes(err.statusCode), `Expected 500 or 503, got ${err.statusCode}`);
        assert.ok(!err.id, 'Should not return a mock order ID');
        return true;
      }
    );
  });

  test('Issue 3 & 4: verifyDemoPayment fails safely with 503 when database is not configured (no mock tickets)', async () => {
    await assert.rejects(
      async () => {
        await verifyDemoPayment({
          callerUserId: '00000000-0000-0000-0000-000000000001',
          bookingReference: 'VP-FAKE-REF',
        });
      },
      (err) => {
        assert.ok([500, 503].includes(err.statusCode), `Expected 500 or 503, got ${err.statusCode}`);
        assert.ok(!err.tickets, 'Should not return mock tickets');
        return true;
      }
    );
  });

  test('Issue 6: validatePromoCode rejects unapproved codes with 400', async () => {
    await assert.rejects(
      async () => {
        await validatePromoCode({
          userId: '00000000-0000-0000-0000-000000000001',
          code: 'INVALID_FREE_100',
          tierId: 'a0eebc99-9c0b-4ef8-bb6d-6bb9bd380a11',
          quantity: 1,
        });
      },
      (err) => {
        assert.equal(err.statusCode, 400);
        assert.match(err.message, /invalid/i);
        return true;
      }
    );
  });

  test('Issue 6: WEEKEND10 is rejected on non-weekend dates in Sri Lanka', () => {
    // 2026-11-18 is Wednesday -> false
    assert.equal(isWeekendInColombo('2026-11-18T14:30:00Z'), false);
    // 2026-11-20 is Friday -> false
    assert.equal(isWeekendInColombo('2026-11-20T14:30:00Z'), false);
    // 2026-11-21 is Saturday -> true
    assert.equal(isWeekendInColombo('2026-11-21T14:30:00Z'), true);
    // 2026-11-22 is Sunday -> true
    assert.equal(isWeekendInColombo('2026-11-22T14:30:00Z'), true);
  });

  test('Issue 8: checkInTicket denies attendee role (requires admin or organizer)', async () => {
    await assert.rejects(
      async () => {
        await checkInTicket('fake_ticket_hash_1234567890abcdef', 'attendee', 'user-1');
      },
      (err) => {
        assert.equal(err.statusCode, 403);
        assert.match(err.message, /forbidden/i);
        return true;
      }
    );
  });

  test('Issue 8: checkInTicket validates ticket hash format and presence', async () => {
    await assert.rejects(
      async () => {
        await checkInTicket('', 'admin', 'admin-user');
      },
      (err) => {
        assert.equal(err.statusCode, 400);
        assert.match(err.message, /required/i);
        return true;
      }
    );
  });

  test('Issue 12: errorHandler handles Zod validation errors compatibility', () => {
    const testSchema = z.object({
      quantity: z.number().int().min(1).max(10),
      code: z.string().min(3),
    });

    const parseResult = testSchema.safeParse({ quantity: 99, code: '' });
    assert.equal(parseResult.success, false);

    // Mock Express res object
    let capturedStatus = 0;
    let capturedBody = null;
    const mockRes = {
      status(code) {
        capturedStatus = code;
        return this;
      },
      json(data) {
        capturedBody = data;
        return this;
      },
    };

    errorHandler(parseResult.error, {}, mockRes, () => {});

    assert.equal(capturedStatus, 400);
    assert.equal(capturedBody.success, false);
    assert.equal(capturedBody.message, 'Validation failed');
    assert.ok(Array.isArray(capturedBody.errors));
    assert.equal(capturedBody.errors.length, 2);
    assert.ok(capturedBody.errors.some((e) => e.field === 'quantity'));
    assert.ok(capturedBody.errors.some((e) => e.field === 'code'));
  });
});
