import { test, describe, before, after } from 'node:test';
import assert from 'node:assert/strict';
import express from 'express';
import { authenticate } from '../middleware/authenticate.js';
import { authorizeRole } from '../middleware/authorizeRole.js';

describe('Milestone 2: Authentication & Role Authorization Middleware', () => {
  let app;
  let server;
  const PORT = 5098;

  before((_, done) => {
    app = express();
    app.use(express.json());

    // Public route
    app.get('/test/public', (_req, res) => res.json({ success: true, message: 'public' }));

    // Authenticated route
    app.get('/test/protected', authenticate, (req, res) => {
      res.json({ success: true, user: req.user });
    });

    // Mock protected route for role check testing
    app.get('/test/admin-only', (req, res, next) => {
      // simulate authenticated user
      req.user = { id: 'mock-user-id' };
      next();
    }, authorizeRole('admin'), (req, res) => {
      res.json({ success: true, profile: req.profile });
    });

    server = app.listen(PORT, done);
  });

  after((_, done) => {
    server.close(done);
  });

  test('Missing Authorization header returns 401 "Token required"', async () => {
    const res = await fetch(`http://localhost:${PORT}/test/protected`);
    assert.equal(res.status, 401);
    const body = await res.json();
    assert.equal(body.success, false);
    assert.equal(body.message, 'Token required');
  });

  test('Malformed Authorization header (no Bearer prefix) returns 401 "Token required"', async () => {
    const res = await fetch(`http://localhost:${PORT}/test/protected`, {
      headers: { Authorization: 'Basic dXNlcjpwYXNz' },
    });
    assert.equal(res.status, 401);
    const body = await res.json();
    assert.equal(body.success, false);
    assert.equal(body.message, 'Token required');
  });

  test('Invalid Bearer token returns 401 "Invalid token"', async () => {
    const res = await fetch(`http://localhost:${PORT}/test/protected`, {
      headers: { Authorization: 'Bearer invalid.fake.token' },
    });
    assert.equal(res.status, 401);
    const body = await res.json();
    assert.equal(body.success, false);
    assert.equal(body.message, 'Invalid token');
  });

  test('Role authorization blocks request with 503 when adminClient is not connected', async () => {
    // In test environment without valid DB connection, adminClient query triggers 503 Server not configured
    const res = await fetch(`http://localhost:${PORT}/test/admin-only`);
    // Should be 503 (Server not configured) or 403 (Forbidden)
    assert.ok([403, 503].includes(res.status));
    const body = await res.json();
    assert.equal(body.success, false);
  });
});
