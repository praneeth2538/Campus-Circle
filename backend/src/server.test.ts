import test from 'node:test';
import assert from 'node:assert/strict';

const base = 'http://localhost:4000';

test('health endpoint identifies demo mode', async () => {
  const response = await fetch(`${base}/api/health`);
  assert.equal(response.status, 200);
  const body = await response.json() as { status: string; demo: boolean };
  assert.equal(body.status, 'ok');
  assert.equal(body.demo, true);
});

test('demo student login returns role-scoped session', async () => {
  const response = await fetch(`${base}/api/auth/login`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ email: 'student@campuscircle.demo', password: 'student123' }),
  });
  assert.equal(response.status, 200);
  const body = await response.json() as { token: string; user: { role: string } };
  assert.ok(body.token);
  assert.equal(body.user.role, 'STUDENT');
});

test('restaurant list contains seeded campus options', async () => {
  const response = await fetch(`${base}/api/restaurants`);
  assert.equal(response.status, 200);
  const body = await response.json() as unknown[];
  assert.ok(body.length >= 8);
});
