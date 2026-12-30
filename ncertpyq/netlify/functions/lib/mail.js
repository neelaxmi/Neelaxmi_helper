"use strict";
const { tgSendMessage, esc } = require("./common");

const SUPPORT_EMAIL = "neelaxmi.support@gmail.com";

function renderEmail(title, rows, body) {
  const lines = rows.filter((r) => r[1] !== "" && r[1] != null)
    .map(([k, v]) => `<b>${esc(k)}:</b> ${/email/i.test(k) ? `<code>${esc(v)}</code>` : esc(v)}`);
  return `<b>📩 ${esc(title)}</b>\n\n${lines.join("\n")}${body ? `\n\n💬 ${esc(body)}` : ""}\n\n<i>Reply from Gmail to the email above.</i>`;
}

async function sendSupportMail({ html, markup }) {
  if (!process.env.TELEGRAM_BOT_TOKEN || !process.env.TELEGRAM_CHAT_ID) throw new Error("Telegram env vars are not set");
  await tgSendMessage(html, markup);
}

module.exports = { sendSupportMail, renderEmail, esc, SUPPORT_EMAIL };
