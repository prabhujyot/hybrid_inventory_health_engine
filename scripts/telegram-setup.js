import { loadEnvFile } from 'node:process';
import { readFile, writeFile } from 'node:fs/promises';

try {
 loadEnvFile('.env');
 const token = process.env.TELEGRAM_BOT_TOKEN;
 if (!/^\d+:[A-Za-z0-9_-]+$/.test(token || '')) {
  throw new Error('Add the BotFather token to TELEGRAM_BOT_TOKEN in .env.');
 }
 async function telegram(method, body) {
  let response;
  try {
   response = await fetch('https://api.telegram.org/bot' + token + '/' + method, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(body),
    signal: AbortSignal.timeout(10000)
   });
  } catch {
   throw new Error('Could not reach Telegram.');
  }
  const data = await response.json();
  if (!response.ok || !data.ok) throw new Error(data.description || 'Telegram rejected the request.');
  return data.result;
 }
 let chatId = process.env.TELEGRAM_CHAT_ID;
 if (!chatId) {
  const updates = await telegram('getUpdates', { allowed_updates: ['message'] });
  const chats = [...new Set(updates.map(update => update.message?.chat)
   .filter(chat => chat?.type === 'private').map(chat => String(chat.id)))];
  if (!chats.length) throw new Error('Send /start or a fresh message to your bot, then retry.');
  if (chats.length > 1) throw new Error('Multiple chats found. Set TELEGRAM_CHAT_ID in .env to your chat ID from this list: ' + chats.join(', '));
  [chatId] = chats;
 }
 await telegram('sendMessage', { chat_id: chatId, text: 'Stockroom test notification. Telegram is connected.' });
 const env = await readFile('.env', 'utf8');
 const line = 'TELEGRAM_CHAT_ID=' + chatId;
 const updated = /^TELEGRAM_CHAT_ID=.*$/m.test(env) ? env.replace(/^TELEGRAM_CHAT_ID=.*$/m, line) : env.trimEnd() + '\n' + line + '\n';
 if (env !== updated) await writeFile('.env', updated);
 console.log('Test notification sent. Telegram chat ID saved in .env.');
} catch (error) {
 console.error(error.message);
 process.exitCode = 1;
}
