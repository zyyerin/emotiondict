import { test } from 'node:test';
import assert from 'node:assert/strict';
import { onRequest } from '../cloud-functions/api/generate-emotion.js';

const scene = '很想念旅行时的安静午后。';
const env = { ZHIPU_API_KEY: 'test-key' };
function call(text = scene, extra = {}) {
  return onRequest({
    request: new Request('https://example.org/api/generate-emotion', {
      method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ text })
    }), env, clientIp: '127.0.0.1', ...extra
  });
}
const answer = {
  倾向: 3, 强度: '2', 复杂度: 4, 粒度: 4, 现有词汇: '怀念、平静',
  生成的词汇: ['静盼', '拾晌', '柔念'].map(新词 => ({ 新词, 解释: '对过去的眷恋。' }))
};
const completion = content => Response.json({ choices: [{ message: { content } }] });

test('rejects invalid input and missing key before calling the model', async t => {
  const remote = t.mock.method(globalThis, 'fetch', () => { throw Error(); });
  for (const bad of ['  ', '啊'.repeat(201), null, 1]) {
    assert.equal((await call(bad)).status, 400);
  }
  assert.equal((await call(scene, { env: {} })).status, 503);
  assert.equal((await call(scene, { request: new Request('https://example.org') })).status, 405);
  assert.equal(remote.mock.callCount(), 0);
});

test('normalizes three choices and excludes original input from response', async t => {
  const remote = t.mock.method(globalThis, 'fetch', async () => completion('```json\n' + JSON.stringify(answer) + '\n```'));
  const response = await call();
  const [, options] = remote.mock.calls[0].arguments;
  const payload = JSON.parse(options.body);
  assert.equal(payload.model, 'glm-5.3-flash');
  assert.equal(payload.thinking.type, 'enabled');
  assert.equal(payload.reasoning_effort, 'low');
  assert.equal(JSON.parse(options.body).messages.at(-1).content, scene);
  assert.equal(response.headers.get('cache-control'), 'no-store');
  const data = await response.json();
  assert.deepEqual(data.choices.map(item => item.name), ['静盼', '拾晌', '柔念']);
  assert.equal(data.intensity, 2);
  assert.deepEqual(data.wordcloud, ['怀念', '平静']);
  assert.ok(!JSON.stringify(data).includes(scene));
});

test('malformed, duplicate, busy and timed out responses cannot be saved', async t => {
  const cases = [
    [502, () => completion('{')],
    [502, () => completion(JSON.stringify({ ...answer, 生成的词汇: Array(3).fill(answer.生成的词汇[0]) }))],
    [429, () => Response.json({error: {code: '1302'}}, { status: 429 })],
    [504, () => { throw new DOMException('', 'TimeoutError'); }]
  ];
  for (const [status, reply] of cases) {
    const remote = t.mock.method(globalThis, 'fetch', reply);
    const response = await call();
    assert.equal(response.status, status);
    assert.deepEqual(Object.keys(await response.json()), ['error']);
    remote.mock.restore();
  }
});

test('limits each client independently', async t => {
  const remote = t.mock.method(globalThis, 'fetch', async () => completion(JSON.stringify(answer)));
  for (let i = 1; i <= 7; i++) {
    assert.equal((await call(scene, { clientIp: '192.0.2.1' })).status, i > 6 ? 429 : 200);
  }
  assert.equal((await call(scene, { clientIp: '192.0.2.2' })).status, 200);
  assert.equal(remote.mock.callCount(), 7);
});

test('recovers once after provider capacity error within the same time budget', async t => {
  const remote = t.mock.method(globalThis, 'fetch', async () => completion(JSON.stringify(answer)));
  remote.mock.mockImplementationOnce(async () => Response.json({ error: { code: '1305' } }, { status: 429 }));
  const response = await call(scene, { clientIp: '192.0.2.5' });
  assert.equal(response.status, 200);
  assert.equal(remote.mock.callCount(), 2);
  assert.equal(remote.mock.calls[0].arguments[1].signal, remote.mock.calls[1].arguments[1].signal);
});
