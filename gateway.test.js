import test from 'node:test';
import assert from 'node:assert/strict';
import { buildApp } from './app.js';
import { signToken } from './jwt.js';

process.env.AUTH_LOGIN = 'student';
process.env.AUTH_PASSWORD = 'change-me';
process.env.JWT_SECRET = 'test-secret';
process.env.API_BASE_URL = 'https://example.test';
function authHeader(){
    const now=Math.floor(Date.now()/1000);
    const token = signToken({ login: 'student', iat: now, exp: now + 900 }, process.env.JWT_SECRET);
    return {authorization: `Bearer ${token}`};

}
function jsonResponse(body){
    return {ok: true, status: 200, json: async () => body};

}
test('GET /api/products returns the data of the external API', async (t)=>{
  const body ={data: [{id: 1}], pagination:{page: 1, totalPages: 6}};
  t.mock.method(globalThis, 'fetch', async () => jsonResponse(body));
  const app =buildApp({logger: false});
  t.after(()=>{app.close(); t.mock.restoreAll();})
    const response = await app.inject({ method: 'GET', url: '/api/products?page=1&limit=10', headers: authHeader() });
     assert.equal(response.statusCode, 200);
      assert.deepEqual(response.json(), body);
    });
test('the gateway forwards the query parameters', async (t) => {
     const calls =[];
     t.mock.method(globalThis, 'fetch', async (url) => { calls.push(url); return jsonResponse({ data: [] }); });
    const app = buildApp({ logger: false });
    t.after(() => { app.close(); t.mock.restoreAll(); });

    await app.inject({ method: 'GET', url: '/api/products?page=3&limit=5&search=lamp', headers: authHeader() });

    assert.equal(calls.length, 1);
    assert.ok(calls[0].startsWith('https://example.test/api/products?'));
    assert.ok(calls[0].includes('page=3'));
    assert.ok(calls[0].includes('limit=5'));
    assert.ok(calls[0].includes('search=lamp'));
});

test('without a token the gateway answers 401 and does not call the external API', async (t) => {
    const fetchMock = t.mock.method(globalThis, 'fetch', async () => jsonResponse({}));
    const app = buildApp({ logger: false });
    t.after(() => { app.close(); t.mock.restoreAll(); });

    const response = await app.inject({ method: 'GET', url: '/api/products' });

    assert.equal(response.statusCode, 401);
    assert.equal(fetchMock.mock.callCount(), 0);
});

test('with an expired token the gateway answers 401', async (t) => {
    const fetchMock = t.mock.method(globalThis, 'fetch', async () => jsonResponse({}));
    const app = buildApp({ logger: false });
    t.after(() => { app.close(); t.mock.restoreAll(); });
    const now = Math.floor(Date.now() / 1000);
    const expired = signToken({ login: 'student', iat: now - 1000, exp: now - 1 }, process.env.JWT_SECRET);

    const response = await app.inject({ method: 'GET', url: '/api/products', headers: { authorization: `Bearer ${expired}` } });

    assert.equal(response.statusCode, 401);
    assert.equal(fetchMock.mock.callCount(), 0);
});

test('the gateway answers 502 when the external API returns an error', async (t) => {
    t.mock.method(globalThis, 'fetch', async () => ({ ok: false, status: 500, json: async () => ({}) }));
    const app = buildApp({ logger: false });
    t.after(() => { app.close(); t.mock.restoreAll(); });

    const response = await app.inject({ method: 'GET', url: '/api/products', headers: authHeader() });

    assert.equal(response.statusCode, 502);
    assert.ok(response.json().error);
});

test('the gateway answers 502 when the external API is unreachable', async (t) => {
    t.mock.method(globalThis, 'fetch', async () => { throw new Error('connection refused'); });
    const app = buildApp({ logger: false });
    t.after(() => { app.close(); t.mock.restoreAll(); });

    const response = await app.inject({ method: 'GET', url: '/api/products', headers: authHeader() });

    assert.equal(response.statusCode, 502);
});

