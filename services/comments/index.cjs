const notify = require('./feishu.cjs');
// Waline server (layout follows walinejs/waline example/): configuration comes from Vercel environment variables
// (PG_* for the database, SECURE_DOMAINS, SITE_NAME, SITE_URL, SMTP_* ...).
const Application = require('@waline/vercel');

module.exports = Application({
  plugins: [],
  // Keep Waline's duplicate, per-IP and anti-spam checks before preSave.
  audit: false,
  // The page hides avatars. Waline 1.43.9's default avatar template also throws
  // on comments left without an email (trim on undefined), which breaks the list.
  avatarUrl: () => 'data:,',
  async preSave(comment) {
    if (!comment.user_id && !comment.nick?.trim()) return "Nickname required";
    if (comment.url !== '/story' || this.ctx?.state?.userInfo?.type === 'administrator') return;
    // Hold flagged submissions for manual review. Never promote a held entry.
    const text = [comment.nick, comment.comment, comment.link].filter(Boolean).join(' ');
    const links = text.match(/https?:\/\/(?:www\.)?|\bwww\./giu);
    const reason = comment.status !== 'approved' ? 'waline' : links?.length >= 2 ? 'multiple-links' : 'clear';
    if (reason !== 'clear') comment.status = 'waiting';
    if (this.ctx?.state) this.ctx.state.reviewReason = reason;
  },
  async postSave(comment) {
    const state = this.ctx?.state;
    if (state?.reviewReason) console.info('Comment moderation', comment.objectId, comment.status, state.reviewReason);
    await notify(comment, state?.userInfo);
  },
});
