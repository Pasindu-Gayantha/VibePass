import { test, describe, before, after } from 'node:test';
import assert from 'node:assert/strict';
import { validatePromoSchema } from '../validators/promoSchema.js';
import { isWeekendInColombo, validatePromoCode } from '../services/promoService.js';
import app from '../app.js';

describe('Milestone 3: Promo Code Validation Logic and Endpoints', () => {
  let server;
  const PORT = 5097;

  before((_, done) => {
    server = app.listen(PORT, done);
  });

  after((_, done) => {
    server.close(done);
  });

  test('validatePromoSchema validates quantity bounds (1 to 10)', () => {
    // Valid input
    const valid = validatePromoSchema.safeParse({
      code: 'welcome20',
      tier_id: 'a0eebc99-9c0b-4ef8-bb6d-6bb9bd380a11',
      quantity: 5,
    });
    assert.equal(valid.success, true);
    assert.equal(valid.data.code, 'WELCOME20'); // transformed to uppercase

    // Quantity 0 is rejected
    const invalidZero = validatePromoSchema.safeParse({
      code: 'WELCOME20',
      tier_id: 'a0eebc99-9c0b-4ef8-bb6d-6bb9bd380a11',
      quantity: 0,
    });
    assert.equal(invalidZero.success, false);

    // Quantity 11 is rejected
    const invalidEleven = validatePromoSchema.safeParse({
      code: 'WELCOME20',
      tier_id: 'a0eebc99-9c0b-4ef8-bb6d-6bb9bd380a11',
      quantity: 11,
    });
    assert.equal(invalidEleven.success, false);

    // Invalid UUID is rejected
    const invalidUUID = validatePromoSchema.safeParse({
      code: 'WELCOME20',
      tier_id: 'not-a-uuid',
      quantity: 2,
    });
    assert.equal(invalidUUID.success, false);
  });

  test('isWeekendInColombo correctly identifies weekend dates in Sri Lanka', () => {
    // 2026-11-21 is Saturday, 2026-11-22 is Sunday
    assert.equal(isWeekendInColombo('2026-11-21T18:00:00Z'), true);
    assert.equal(isWeekendInColombo('2026-11-22T10:00:00Z'), true);

    // 2026-11-18 is Wednesday (weekday)
    assert.equal(isWeekendInColombo('2026-11-18T12:00:00Z'), false);
    // Invalid date returns false
    assert.equal(isWeekendInColombo('invalid-date'), false);
  });

  test('validatePromoCode rejects unapproved promo codes', async () => {
    await assert.rejects(
      async () => {
        await validatePromoCode({
          userId: 'test-user',
          code: 'SUPER90',
          tierId: 'a0eebc99-9c0b-4ef8-bb6d-6bb9bd380a11',
          quantity: 2,
        });
      },
      (err) => {
        assert.equal(err.statusCode, 400);
        assert.match(err.message, /invalid/i);
        return true;
      }
    );
  });

  test('POST /api/promos/validate requires authentication (returns 401)', async () => {
    const res = await fetch(`http://localhost:${PORT}/api/promos/validate`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        code: 'WELCOME20',
        tier_id: 'a0eebc99-9c0b-4ef8-bb6d-6bb9bd380a11',
        quantity: 2,
      }),
    });

    assert.equal(res.status, 401);
    const body = await res.json();
    assert.equal(body.success, false);
    assert.equal(body.message, 'Token required');
  });

  test('GET /api/promos/my-status requires authentication (returns 401)', async () => {
    const res = await fetch(`http://localhost:${PORT}/api/promos/my-status`);
    assert.equal(res.status, 401);
    const body = await res.json();
    assert.equal(body.success, false);
    assert.equal(body.message, 'Token required');
  });
});
