import crypto from "crypto";

export function generateNonce(): string {
  return crypto.randomBytes(16).toString("base64");
}

export function cspHeader(nonce: string) {
  // Conservative CSP for app — adjust as needed
  return (
    "default-src 'self'; " +
    `script-src 'self' 'nonce-${nonce}'; ` +
    "style-src 'self' 'unsafe-inline'; " +
    "img-src 'self' data: https://raw.githubusercontent.com https://user-images.githubusercontent.com; " +
    "connect-src 'self' https://api.github.com; " +
    "frame-ancestors 'none';"
  );
}

export function securityHeaders(nonce: string) {
  return {
    'Content-Security-Policy': cspHeader(nonce),
    'X-Content-Type-Options': 'nosniff',
    'X-Frame-Options': 'DENY',
    'Referrer-Policy': 'strict-origin-when-cross-origin',
    'Permissions-Policy': "geolocation=()",
  };
}
