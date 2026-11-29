// Retell signature format: https://docs.retellai.com/features/secure-webhook
const enc = new TextEncoder();
export async function verifySignature(raw, signature, key, now = Date.now()) {
  const match = /^v=(\d{13}),d=([a-f0-9]{64})$/i.exec(signature || '');
  if (!key || !match || Math.abs(now - Number(match[1])) > 300000) return false;
  const cryptoKey = await crypto.subtle.importKey('raw', enc.encode(key), {name:'HMAC', hash:'SHA-256'}, false, ['verify']);
  const digest = Uint8Array.from(match[2].match(/../g), byte => parseInt(byte, 16));
  return crypto.subtle.verify('HMAC', cryptoKey, digest, enc.encode(raw + match[1]));
}
export async function hash(value) {
  return [...new Uint8Array(await crypto.subtle.digest('SHA-256', enc.encode(value)))].map(v => v.toString(16).padStart(2,'0')).join('');
}
export function pairingCode() {
  return [...crypto.getRandomValues(new Uint8Array(6))].map(v => v.toString(16).padStart(2,'0')).join('').toUpperCase();
}
export function invoiceSummary(workspace, id) {
  const invoice = workspace.invoices?.find(i => i.id === id && !i.deletedAt);
  if (!invoice) return null;
  const lines = invoice.lines;
  if (!Array.isArray(lines) || lines.some(l => !Number.isFinite(l.qty) || !Number.isFinite(l.price) || l.qty < 0 || l.price < 0)) return null;
  const discount = Number(invoice.discount || 0), tax = Number(invoice.tax || 0);
  if (!Number.isFinite(discount) || !Number.isFinite(tax) || discount < 0 || tax < 0) return null;
  const total = Math.round(Math.max(0, lines.reduce((n,l)=>n+l.qty*l.price,0)-discount)*(1+tax/100)*100);
  const payments = (workspace.payments || []).filter(p => p.invoice === id && !p.deletedAt && !['failed','pending','void','voided','cancelled','canceled','refunded'].includes(String(p.status || '').toLowerCase()));
  const paid = payments.reduce((n,p)=>n+(Number.isFinite(Number(p.amount)) && Number(p.amount)>0 ? Math.round(Number(p.amount)*100) : 0),0);
  const status = ['Draft','Sent','Overdue','Paid','Void','Voided','Cancelled','Canceled','Partial','Partially paid'].find(s=>s.toLowerCase()===String(invoice.status).toLowerCase()) || 'Recorded';
  const closed = ['paid','void','voided','cancelled','canceled'].includes(status.toLowerCase());
  return {invoiceId:id,status,total:total/100,recordedPayments:paid/100,remainingBalance:closed?0:Math.max(0,total-paid)/100,currency:/^[A-Z]{3}$/.test(workspace.businessProfile?.currency || '')?workspace.businessProfile.currency:null,dueDate:/^\d{4}-\d{2}-\d{2}$/.test(invoice.due || '')?invoice.due:null,source:'Saved workspace records; not confirmation of bank settlement.'};
}
export const schema = [
  'CREATE TABLE IF NOT EXISTS novatek_voice_sessions (call_id TEXT PRIMARY KEY, code_hash TEXT UNIQUE NOT NULL, expires INTEGER NOT NULL, user_id TEXT, revoked INTEGER NOT NULL DEFAULT 0, reads INTEGER NOT NULL DEFAULT 0)',
  'CREATE TABLE IF NOT EXISTS novatek_voice_tickets (id TEXT PRIMARY KEY, call_id TEXT UNIQUE NOT NULL, user_id TEXT NOT NULL, subject TEXT NOT NULL, summary TEXT NOT NULL, status TEXT NOT NULL, created INTEGER NOT NULL)',
  'CREATE TABLE IF NOT EXISTS novatek_voice_audit (id TEXT PRIMARY KEY, call_id TEXT NOT NULL, user_id TEXT, action TEXT NOT NULL, created INTEGER NOT NULL)',
  'CREATE TABLE IF NOT EXISTS novatek_voice_limits (id TEXT PRIMARY KEY, count INTEGER NOT NULL, expires INTEGER NOT NULL)',
];
