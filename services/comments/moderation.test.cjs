const test = require('node:test');
const assert = require('node:assert/strict');
const { randomUUID } = require('node:crypto');
const http = require('node:http');

test('Waline saves before notifying, hides held entries, and rejects repeat submissions', async t => {
  // Use the installed server, but never production storage, spam API or webhooks.
  for (const key of Object.keys(process.env)) {
    if (!['PATH', 'HOME', 'TMPDIR', 'TZ'].includes(key)) delete process.env[key];
  }
  Object.assign(process.env, {
    PG_DB: 'example', JWT_TOKEN: randomUUID(), AKISMET_KEY: 'false',
    DISABLE_REGION: 'true', DISABLE_USERAGENT: 'true', DISABLE_AUTHOR_NOTIFY: 'true',
    STORY_FEISHU_WEBHOOK: 'https://open.feishu.cn/open-apis/bot/v2/hook/' + randomUUID(),
    STORY_FEISHU_SECRET: randomUUID(),
  });
  const rows = [], calls = [];
  const model = {
    async select(q) {
      if (q.ip) return rows.filter(r => r.ip === q.ip);
      if (q.comment) return rows.filter(r => r.comment === q.comment && r.nick === q.nick);
      if (q.objectId) return rows.filter(r => r.objectId === q.objectId);
      if (q.status) return rows.filter(r => !q.status[1].includes(r.status) && !q.rid);
      return [];
    },
    async count(q) { return (await this.select(q)).length; },
    async add(row) {
      const saved = {...row, objectId: rows.length + 1};
      rows.push(saved);
      return saved;
    },
  };
  const send = global.fetch;
  t.mock.method(global, 'fetch', async (url, opts) => {
    if (url === 'https://oauth.lithub.cc') return Response.json({services:[]});
    assert.equal(url, process.env.STORY_FEISHU_WEBHOOK);
    calls.push([rows.length, JSON.parse(opts.body).content.text]);
    return Response.json({code: 0});
  });
  const handler = require('./index.cjs');
  think.config('customModel', name => name === 'Comment' ? model : {select:async()=>[]});
  think.config('forbiddenWords', ['blocked-example']);
  const server = http.createServer(handler);
  await new Promise(resolve => server.listen(0, '127.0.0.1', resolve));
  t.after(() => server.close());
  const endpoint = 'http://127.0.0.1:' + server.address().port + '/api/comment';
  async function submit(comment, client, fields = {}) {
    const response = await send(endpoint, {method:'POST', headers:{'Content-Type':'application/json','X-Forwarded-For':'192.0.2.'+client},
      body:JSON.stringify({url:'/story', nick:'Guest', comment, ...fields})});
    return response.json();
  }
  const first = await submit('Hello! https://www.example.org', 1, {mail:'private-contact'});
  assert.equal(first.errno, 0);
  assert.equal(first.data.status, 'approved');
  assert.equal(first.data.mail, undefined);
  assert.notEqual((await submit('Hello! https://www.example.org', 2)).errno, 0);
  assert.notEqual((await submit('Again', 1)).errno, 0);
  assert.notEqual((await submit('No nickname', 3, {nick:' '})).errno, 0);
  const held = await submit('blocked-example', 4);
  assert.equal(held.data.status, 'waiting');
  const reply = await submit('https://a.example https://b.example', 5, {pid:1,rid:1});
  assert.equal(reply.data.status, 'waiting');
  assert.equal((await submit('[[doodle:0,1:1,2.3,4]]',6)).data.status, 'approved');
  const list = await (await send(endpoint+'?path=%2Fstory')).json();
  assert.deepEqual(list.data.data.map(row=>row.objectId),[1,4]);
  assert.equal(rows.length,4);
  assert.deepEqual(calls.map(c=>c[0]),[1,2,3,4]);
  assert.match(calls[0][1],/已公开/);
  assert.match(calls[1][1],/待审核/);
  assert.match(calls[2][1],/新回复.*待审核/);
  assert.match(calls[3][1],/涂鸦/);
});
