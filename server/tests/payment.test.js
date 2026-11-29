import { test, describe, before, after } from 'node:test';
import assert from 'node:assert/strict';
import { verifyPaymentSchema } from '../validators/paymentSchema.js';
import { generateTicketHash } from '../services/paymentService.js';
import app from '../app.js';

describe('Milestone 5: Demo Payment Verification & Ticket Issuance', () => {
  let server;
  const PORT = 5095;

  before((_, done) => {
    server = app.listen(PORT, done);
  });

  after((_, done) => {
    server.close(done);
  });

  test('verifyPaymentSchema accepts valid booking_reference', () => {
    const valid = verifyPaymentSchema.safeParse({
      booking_reference: 'VP-LKSDF8-AB99',
    });
    assert.equal(valid.success, true);
    assert.equal(valid.data.booking_reference, 'VP-LKSDF8-AB99');
  });

  test('verifyPaymentSchema accepts valid order_id UUID', () => {
    const valid = verifyPaymentSchema.safeParse({
      order_id: 'a0eebc99-9c0b-4ef8-bb6d-6bb9bd380a11',
    });
    assert.equal(valid.success, true);
  });

  test('verifyPaymentSchema rejects empty payload', () => {
    const invalid = verifyPaymentSchema.safeParse({});
    assert.equal(invalid.success, false);
  });

  test('generateTicketHash produces unique 32-character hexadecimal hashes', () => {
    const hashes = new Set();
    for (let i = 0; i < 100; i++) {
      const hash = generateTicketHash();
      assert.equal(hash.length, 32);
      assert.match(hash, /^[0-9a-f]{32}$/);
      hashes.add(hash);
    }
    // All 100 hashes must be unique
    assert.equal(hashes.size, 100);
  });

  test('POST /api/payments/verify requires authentication (returns 401)', async () => {
    const res = await fetch(`http://localhost:${PORT}/api/payments/verify`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        booking_reference: 'VP-TEST-REF',
      }),
    });

    assert.equal(res.status, 401);
    const body = await res.json();
    assert.equal(body.success, false);
    assert.equal(body.message, 'Token required');
  });

  test('GET /api/tickets/my requires authentication (returns 401)', async () => {
    const res = await fetch(`http://localhost:${PORT}/api/tickets/my`);
    assert.equal(res.status, 401);
    const body = await res.json();
    assert.equal(body.success, false);
    assert.equal(body.message, 'Token required');
  });
});
