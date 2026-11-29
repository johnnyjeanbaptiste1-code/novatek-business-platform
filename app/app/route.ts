import document from "./landing-document";
export function GET() { return new Response(document, {headers: {
  "Content-Type": "text/html; charset=utf-8", "Cache-Control": "no-cache",
  "X-Content-Type-Options": "nosniff", "X-Frame-Options": "DENY",
  "Referrer-Policy": "strict-origin-when-cross-origin",
  "Strict-Transport-Security": "max-age=31536000",
  "Permissions-Policy": "camera=(), microphone=(), geolocation=()",
  "Content-Security-Policy": "object-src 'none'; base-uri 'self'; frame-ancestors 'none'"
}}); }
