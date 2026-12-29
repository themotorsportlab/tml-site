import {getStore} from '@netlify/blobs';
const lazy = name => { let s; return () => (s ??= getStore({name, consistency: 'strong'})); };
// The website reads and writes only its own stores. The internal TML Broker app and its database are never referenced here.
const admin = lazy('tml-admin'), enquiries = lazy('tml-enquiries'), payments = lazy('tml-payments'), subs = lazy('tml-subs');
export const deps = (context = {}) => ({env: process.env, ip: context.ip, stores: {get admin() { return admin(); }, get enquiries() { return enquiries(); }, get payments() { return payments(); }, get subs() { return subs(); }}});
export const json = (status, data, headers = {}) => new Response(JSON.stringify(data), {status, headers: {'Content-Type': 'application/json', 'Cache-Control': 'no-store', ...headers}});
