const { createHmac } = require('node:crypto');

function plain(value, limit) {
  return Array.from(String(value || '').trim()).slice(0, limit).join('')
    .replaceAll('<', '＜').replaceAll('>', '＞');
}

// Run only after Waline has persisted a guest comment. A failed webhook
// must never turn a successful save into an error or expose its URL in logs.
module.exports = async function notify(comment, actor) {
  if (comment.url !== '/story' || !['approved', 'waiting'].includes(comment.status) || actor?.type === 'administrator') return;
  const { STORY_FEISHU_WEBHOOK: url, STORY_FEISHU_SECRET: secret } = process.env;
  if (!url && !secret) return;
  const id = comment.objectId;
  try {
    if (!secret || !/^https:\/\/open\.feishu\.cn\/open-apis\/bot\/v2\/hook\/[a-f0-9-]{36}$/.test(url)) {
      throw new Error('Invalid notification configuration');
    }
    const timestamp = String(Math.floor(Date.now() / 1000));
    const sign = createHmac('sha256', timestamp + '\n' + secret).update('').digest('base64');
    const state = comment.status === 'waiting' ? '待审核，尚未公开' : '已公开';
    const body = comment.comment.replace(/(?:^|\n)\[\[doodle:[0-9a-fA-F,:.;]{1,65000}\]\]$/u, '\n[访客涂鸦]');
    const text = [
      (comment.pid ? '个人网站有新回复' : '个人网站有新留言') + '（' + state + '）',
      '署名  ' + plain(actor?.display_name || comment.nick, 50).replace(/[\r\n]/g, ' '),
      '联系方式  ' + (plain(comment.mail, 150).replace(/[\r\n]/g, ' ') || '未填写'),
      '', plain(body, 1000), '', '管理留言  https://comment.yuchao.tech/ui',
    ].join('\n');
    const response = await fetch(url, {
      method: 'POST', redirect: 'error', signal: AbortSignal.timeout(5000),
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ timestamp, sign, msg_type: 'text', content: { text } }),
    });
    if (!response.ok || (await response.json()).code !== 0) throw new Error('Delivery failed');
    console.info('Feishu comment delivered', id);
  } catch {
    console.error('Feishu comment notification failed', id);
  }
};
