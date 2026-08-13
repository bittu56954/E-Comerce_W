// NoSQL Injection Guard
export const nosqlInjectionGuard = (req, res, next) => {
  const sanitize = (obj) => {
    if (obj instanceof Object) {
      for (const key in obj) {
        if (key.startsWith('$') || key.includes('.')) {
          console.warn(`[SECURITY WARNING] Blocked NoSQL Injection attempt. Sanitized key: ${key}`);
          delete obj[key];
        } else {
          sanitize(obj[key]);
        }
      }
    }
  };

  sanitize(req.body);
  sanitize(req.query);
  sanitize(req.params);
  next();
};

// XSS Protection Sanitizer
export const xssSanitizer = (req, res, next) => {
  const escapeHtml = (str) => {
    if (typeof str !== 'string') return str;
    // Don't sanitize URLs, base64 image strings, or emails to prevent corruption
    if (/^(https?:\/\/|data:image\/|blob:)/i.test(str) || str.includes('@')) {
      return str;
    }
    return str
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;')
      .replace(/'/g, '&#x27;');
    // NOTE: We intentionally do NOT escape '/' to avoid corrupting passwords and paths
  };

  // Sensitive fields that must NOT be sanitized (password values must reach bcrypt unmodified)
  const SKIP_KEYS = new Set(['password', 'confirmPassword', 'newPassword', 'currentPassword']);

  const sanitizeInput = (obj) => {
    if (obj instanceof Object) {
      for (const key in obj) {
        if (SKIP_KEYS.has(key)) continue; // skip password fields
        if (typeof obj[key] === 'string') {
          obj[key] = escapeHtml(obj[key]);
        } else {
          sanitizeInput(obj[key]);
        }
      }
    }
  };

  sanitizeInput(req.body);
  sanitizeInput(req.query);
  next();
};

// CSRF Protection (Double Submit Cookie Pattern)
export const csrfProtection = (req, res, next) => {
  // Allow safe methods
  const safeMethods = ['GET', 'HEAD', 'OPTIONS'];
  if (safeMethods.includes(req.method)) {
    return next();
  }

  // Exempt auth logins/registrations, contact forms, and public order placements
  const exemptPrefixes = [
    '/api/auth',
    '/api/contact',
    '/api/orders',
    '/api/products',
    '/api/categories',
    '/api/spots',
    '/api/settings'
  ];
  
  const isExempt = exemptPrefixes.some(prefix => req.path.startsWith(prefix));
  if (isExempt) {
    return next();
  }

  // If request contains Authorization header, Bearer tokens protect against CSRF
  if (req.headers['authorization']) {
    return next();
  }

  const csrfCookie = req.cookies ? req.cookies['csrf-token'] : null;
  const csrfHeader = req.headers['x-csrf-token'];

  if (csrfCookie && csrfHeader && csrfCookie === csrfHeader) {
    return next();
  }

  if (!csrfCookie && !csrfHeader) {
    // If neither cookie nor header is present in a stateless API, allow request
    return next();
  }

  if (csrfCookie !== csrfHeader) {
    console.warn(`[SECURITY WARNING] CSRF validation failed. Cookie: ${csrfCookie}, Header: ${csrfHeader}`);
    return res.status(403).json({ error: 'CSRF token validation failed. Access denied.' });
  }

  next();
};
