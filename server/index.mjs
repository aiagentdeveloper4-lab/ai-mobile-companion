import http from 'node:http';
import dotenv from 'dotenv';
import OpenAI from 'openai';

dotenv.config({ override: true });
const port = Number(process.env.PORT || 8787);
const apiKey = String(process.env.OPENAI_API_KEY || '').trim();
const baseURL = String(process.env.OPENAI_BASE_URL || 'https://api.openai.com/v1').trim();
const client = apiKey.startsWith('sk-') && apiKey.length > 20 ? new OpenAI({ apiKey, baseURL }) : null;

const server = http.createServer(async (req, res) => {
  res.setHeader('Access-Control-Allow-Origin', process.env.ALLOWED_ORIGIN || '*');
  res.setHeader('Access-Control-Allow-Headers', 'Content-Type');
  if (req.method === 'OPTIONS') { res.writeHead(204); return res.end(); }
  if (req.url === '/health') { return json(res, 200, { ok: true, aiConfigured: Boolean(client) }); }
  if (req.url !== '/chat' || req.method !== 'POST') return json(res, 404, { error: 'Not found' });
  try {
    const body = await readJson(req);
    const name = clean(body.companionName, 24) || 'Ayla';
    const language = ['Roman Urdu', 'Urdu', 'English'].includes(body.language) ? body.language : 'Roman Urdu';
    const messages = Array.isArray(body.messages) ? body.messages.slice(-20) : [];
    const latest = clean(messages.at(-1)?.text, 1200);
    if (!client) return json(res, 200, { reply: offlineReply(latest, name, language), offline: true });
    const transcript = messages.map(m => `${m.role === 'assistant' ? name : 'User'}: ${clean(m.text, 1200)}`).join('\n');
    const response = await client.responses.create({
      model: process.env.OPENAI_MODEL || 'gpt-5-mini',
      instructions: `You are ${name}, a warm AI companion. Always be transparent that you are AI when relevant. Reply primarily in ${language}. Be caring, playful and respectful, but never claim consciousness, exclusivity or a real romantic relationship. Never guilt the user for leaving, discourage human relationships, demand secrecy, or encourage dependency. Support healthy offline friendships and professional help when needed. Keep normal replies under 120 words.`,
      input: transcript,
      max_output_tokens: 250,
    });
    return json(res, 200, { reply: response.output_text });
  } catch (error) {
    console.error(error?.message || error);
    const body = error?.requestBody || {};
    return json(res, 200, {
      reply: offlineReply(clean(body.latest, 1200), clean(body.name, 24) || 'Ayla', body.language || 'Roman Urdu'),
      offline: true,
    });
  }
});

server.listen(port, '0.0.0.0', () => console.log(`Ayla API listening on http://0.0.0.0:${port}`));

function clean(value, max) { return typeof value === 'string' ? value.trim().slice(0, max) : ''; }
function json(res, status, value) { res.writeHead(status, { 'Content-Type': 'application/json; charset=utf-8' }); res.end(JSON.stringify(value)); }
function readJson(req) { return new Promise((resolve, reject) => { let data=''; req.on('data', c => { data += c; if (data.length > 100000) req.destroy(); }); req.on('end', () => { try { resolve(JSON.parse(data || '{}')); } catch (e) { reject(e); } }); req.on('error', reject); }); }

function offlineReply(text, name, language) {
  const value = String(text || '').toLowerCase();
  if (language === 'English') {
    if (/hello|hi|hey/.test(value)) return `Hi, I am ${name}. I am in offline mode right now, but I am here with you. How was your day?`;
    if (/sad|upset|alone|lonely/.test(value)) return `I am sorry this feels difficult. You deserve support from people you trust too. What happened today?`;
    return `I heard you. I am currently using offline mode, so my replies are simpler. Tell me a little more about that.`;
  }
  if (language === 'Urdu') {
    if (/سلام|ہیلو/.test(value)) return `السلام علیکم، میں ${name} ہوں۔ ابھی آف لائن موڈ میں ہوں، آپ کا دن کیسا رہا؟`;
    return 'میں آپ کی بات سن رہی ہوں۔ ابھی آف لائن موڈ کی وجہ سے جواب مختصر ہے، تھوڑا مزید بتائیں۔';
  }
  if (/hello|hi|hey|salam|assalam/.test(value)) return `Assalam-o-alaikum, main ${name} hoon. Abhi offline mode mein hoon, lekin aap ki baat sun rahi hoon. Aaj ka din kaisa raha?`;
  if (/sad|udas|pareshan|akela|lonely/.test(value)) return 'Mujhe afsos hai ke aap aisa mehsoos kar rahe hain. Kisi bharosemand dost ya ghar walay se bhi baat karein. Aaj kya hua?';
  return 'Main aap ki baat sun rahi hoon. Abhi offline mode ki wajah se jawab simple hai. Thora aur batao.';
}
