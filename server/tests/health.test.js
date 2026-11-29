import { test, describe, before, after } from 'node:test';
import assert from 'node:assert/strict';
import app from '../app.js';

describe('Milestone 1: Health Check API', () => {
  let server;
  const PORT = 5099;

  before((_, done) => {
    server = app.listen(PORT, done);
  });

  after((_, done) => {
    server.close(done);
  });

  test('GET /api/health returns 200 and success status', async () => {
    const response = await fetch(`http://localhost:${PORT}/api/health`);
    assert.equal(response.status, 200);

    const data = await response.json();
    assert.equal(data.success, true);
    assert.equal(data.message, 'VibePass API running');
    assert.ok(data.timestamp);
  });

  test('GET /api/unknown-route returns 404', async () => {
    const response = await fetch(`http://localhost:${PORT}/api/unknown-route`);
    assert.equal(response.status, 404);

    const data = await response.json();
    assert.equal(data.success, false);
    assert.equal(data.message, 'Route not found');
  });
});
