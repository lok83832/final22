const validPhone = require('../../phone.js');
const reply = (statusCode, accepted = false, requestId) => ({
  statusCode, headers: {'Content-Type':'application/json','Cache-Control':'no-store'},
  body: JSON.stringify({accepted,requestId})
});
exports.handler = async event => {
  if (event.httpMethod !== 'POST') return reply(405);
  if (!event.body || event.body.length > 20000) return reply(400);
  const fields = new URLSearchParams(event.body);
  const get = name => (fields.get(name) || '').trim();
  let payload, requestId;
  if (get('action') === 'gift') {
    const gift = get('gift');
    if (!/^[a-f0-9]{8}-(?:[a-f0-9]{4}-){3}[a-f0-9]{12}$/.test(get('requestId')) ||
        !['Установка сплит-системы','Технический дизайн-проект','Клининг квартиры после ремонта','Выберет при звонке'].includes(gift)) return reply(422);
    payload = new URLSearchParams({'form-name':'remont-gift',requestId:get('requestId'),gift});
  } else {
    if (get('consent') !== 'yes' || get('trap') || !validPhone(get('phone')) || !get('client') ||
        get('client').length > 70 || get('note').length > 750) return reply(422);
    payload = new URLSearchParams({'form-name':'remont'});
    for (const key of ['consent','client','phone','note','interior','kind','area','state','design','scope','repairType','estimate','duration','start']) {
      if (get(key)) payload.set(key,get(key));
    }
    if (get('scope') === 'Бесплатный замер' || get('action') === 'measure-quiz') {
      requestId = require('node:crypto').randomUUID();
      payload.set('note', ['Бесплатный замер. Номер заявки — ' + requestId,get('note')].filter(Boolean).join('\n'));
    }
  }
  try {
    const dest = new URL('/thanks/', process.env.URL);
    if (dest.protocol !== 'https:') return reply(503);
    const res = await fetch(dest, {method:'POST',body:payload,redirect:'manual',signal:AbortSignal.timeout(8000)});
    const redirected = [302,303].includes(res.status) && res.headers.get('location') &&
      new URL(res.headers.get('location'),dest).href === dest.href;
    if (redirected || (res.ok && (await res.text()).includes('data-remont-receipt'))) return reply(200,true,requestId);
  } catch { /* В ответ и журнал не попадают данные заявки. */ }
  return reply(502);
};
