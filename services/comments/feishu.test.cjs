const test = require('node:test');
const assert = require('node:assert/strict');
const { createHmac, randomUUID } = require('node:crypto');
const notify = require('./feishu.cjs');

test('only approved visitor messages from the story go to the signed private group', async t => {
  const calls = [];
  const secret = randomUUID();
  process.env.STORY_FEISHU_WEBHOOK = 'https://open.feishu.cn/open-apis/bot/v2/hook/' + randomUUID();
  process.env.STORY_FEISHU_SECRET = secret;
  t.mock.method(global, 'fetch', async (url, options) => {
    calls.push(JSON.parse(options.body));
    return Response.json({code: 0});
  });
  const item = { url: '/story', status: 'approved', nick: 'visitor', mail: 'contact', comment: '<at>hello</at>', objectId: 1 };
  for (const status of ['waiting', 'spam', 'deleted']) await notify({...item, status});
  await notify({...item, url: '/another'});
  await notify(item, {type:'administrator'});
  assert.equal(calls.length, 0);
  await notify(item);
  await notify({...item, pid: 1, mail: null});
  assert.equal(calls.length, 2);
  const {timestamp, sign, content} = calls[0];
  assert.equal(sign, createHmac('sha256', timestamp+'\n'+secret).digest('base64'));
  assert.match(content.text, /visitor.*contact.*hello.*comment\.yuchao\.tech\/ui/s);
  assert.doesNotMatch(content.text, /<at/);
  assert.match(calls[1].content.text, /新回复.*未填写/s);
  const log = t.mock.method(console, 'error', () => {});
  global.fetch.mock.mockImplementation(async () => Response.json({code: 1}));
  await notify(item);
  global.fetch.mock.mockImplementation(async () => { throw Error(secret); });
  await notify(item);
  assert.equal(log.mock.callCount(), 2);
  for (const call of log.mock.calls) assert.deepEqual(call.arguments, ['Feishu comment notification failed', 1]);
});
