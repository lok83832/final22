// Одна проверка для страницы и обработчика.
function validPhone(value) {
  const raw = String(value || '')
    .replace(/[\u200E\u200F\u202A-\u202E\u2066-\u2069]/g, '')
    .trim()
    .replace(/[\s\u00A0\u202F]+/g, ' ')
    .replace(/[\u2010-\u2015\u2212]/g, '-');
  if (!/^\+?[\d ()-]{10,28}$/.test(raw)) return false;
  const digits = raw.replace(/\D/g, '');
  const local = digits.replace(/^[78](?=\d{10}$)/, '');
  if (/^(\d)\1+$/.test(local) || /^(\d)\1+$/.test(digits.slice(-10))) return false;
  if (raw.startsWith('+') && !raw.startsWith('+7')) return /^[1-9]\d{9,14}$/.test(digits);
  return /^[3489]\d{9}$/.test(local) && (!raw.startsWith('+') || digits.length === 11);
}
if (typeof module !== 'undefined') module.exports = validPhone;
