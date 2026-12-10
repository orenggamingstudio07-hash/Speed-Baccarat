export function readLaunchSession(search = typeof window !== 'undefined' ? window.location.search : '') {
  const params = new URLSearchParams(search || '');
  const token = params.get('token');
  const partnerCode = params.get('partner_code');
  const gid = params.get('gid');
  const gameCode = params.get('game_code');
  const username = params.get('username');
  const userId = params.get('user_id');
  const currency = (params.get('currency') || 'INR').toUpperCase();
  const lang = (params.get('lang') || 'en').toLowerCase();
  const extsess = params.get('extsess');
  const closeUrl = params.get('close_url');

  return {
    token,
    partnerCode,
    gid,
    gameCode,
    username,
    userId,
    currency,
    lang,
    extsess,
    closeUrl,
  };
}

export function hasLaunchSession(session) {
  return Boolean(session?.token);
}

export function getCurrencySymbol(currency = 'INR') {
  switch (String(currency || 'INR').toUpperCase()) {
    case 'USD':
      return '$';
    case 'EUR':
      return '€';
    case 'GBP':
      return '£';
    case 'INR':
    default:
      return '₹';
  }
}

export function exitGame(closeUrl) {
  if (!closeUrl) return window.close();
  try {
    (window.top || window).location.href = closeUrl;
  } catch {
    window.location.href = closeUrl;
  }
}
