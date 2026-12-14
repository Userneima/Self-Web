const notify = require('./feishu.cjs');
// Waline server (layout follows walinejs/waline example/): configuration comes from Vercel environment variables
// (PG_* for the database, SECURE_DOMAINS, SITE_NAME, SITE_URL, SMTP_* ...).
const Application = require('@waline/vercel');

module.exports = Application({
  plugins: [],
  // The page hides avatars. Waline 1.43.9's default avatar template also throws
  // on comments left without an email (trim on undefined), which breaks the list.
  avatarUrl: () => 'data:,',
  async preSave(comment) {
    if (!comment.user_id && !comment.nick?.trim()) return "Nickname required";
  },
  async postSave(comment) { await notify(comment, this.ctx?.state?.userInfo); },
});
