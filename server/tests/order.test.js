import { test, describe, before, after } from 'node:test';
import assert from 'node:assert/strict';
import { createOrderSchema } from '../validators/orderSchema.js';
import { generateBookingReference } from '../services/bookingService.js';
import app from '../app.js';

describe('Milestone 4: Order Creation & Booking Logic', () => {
  let server;
  const PORT = 5096;

  before((_, done) => {
    server = app.listen(PORT, done);
  });

  after((_, done) => {
    server.close(done);
  });

  test('createOrderSchema accepts valid attendee booking payload', () => {
    const validData = {
      tier_id: 'a0eebc99-9c0b-4ef8-bb6d-6bb9bd380a11',
      quantity: 2,
      customer_name: 'Pasindu Gimhana',
      customer_email: 'pasindu@vibepass.demo',
      customer_phone: '0771234567',
      payment_method: 'credit_debit_card',
      promo_code: 'welcome20',
    };

    const parsed = createOrderSchema.safeParse(validData);
    assert.equal(parsed.success, true);
    assert.equal(parsed.data.quantity, 2);
    assert.equal(parsed.data.promo_code, 'WELCOME20'); // normalized to uppercase
  });

  test('createOrderSchema rejects invalid quantities (< 1 or > 10)', () => {
    const base = {
      tier_id: 'a0eebc99-9c0b-4ef8-bb6d-6bb9bd380a11',
      customer_name: 'Pasindu Gimhana',
      customer_email: 'pasindu@vibepass.demo',
      customer_phone: '0771234567',
      payment_method: 'credit_debit_card',
    };

    const zero = createOrderSchema.safeParse({ ...base, quantity: 0 });
    assert.equal(zero.success, false);

    const eleven = createOrderSchema.safeParse({ ...base, quantity: 11 });
    assert.equal(eleven.success, false);
  });

  test('createOrderSchema rejects invalid payment method (must be demo methods)', () => {
    const invalidMethod = createOrderSchema.safeParse({
      tier_id: 'a0eebc99-9c0b-4ef8-bb6d-6bb9bd380a11',
      quantity: 1,
      customer_name: 'Pasindu',
      customer_email: 'pasindu@demo.com',
      customer_phone: '0771234567',
      payment_method: 'paypal', // invalid
    });
    assert.equal(invalidMethod.success, false);
  });

  test('generateBookingReference produces unique VP-* references', () => {
    const ref1 = generateBookingReference();
    const ref2 = generateBookingReference();

    assert.ok(ref1.startsWith('VP-'));
    assert.ok(ref2.startsWith('VP-'));
    assert.notEqual(ref1, ref2);
  });

  test('POST /api/orders requires authentication (returns 401)', async () => {
    const res = await fetch(`http://localhost:${PORT}/api/orders`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        tier_id: 'a0eebc99-9c0b-4ef8-bb6d-6bb9bd380a11',
        quantity: 2,
        customer_name: 'Pasindu',
        customer_email: 'pasindu@demo.com',
        customer_phone: '0771234567',
        payment_method: 'credit_debit_card',
      }),
    });

    assert.equal(res.status, 401);
    const body = await res.json();
    assert.equal(body.success, false);
    assert.equal(body.message, 'Token required');
  });

  test('GET /api/orders/my requires authentication (returns 401)', async () => {
    const res = await fetch(`http://localhost:${PORT}/api/orders/my`);
    assert.equal(res.status, 401);
    const body = await res.json();
    assert.equal(body.success, false);
    assert.equal(body.message, 'Token required');
  });

  test('GET /api/orders/:id requires authentication (returns 401)', async () => {
    const res = await fetch(`http://localhost:${PORT}/api/orders/some-id`);
    assert.equal(res.status, 401);
    const body = await res.json();
    assert.equal(body.success, false);
    assert.equal(body.message, 'Token required');
  });
});
