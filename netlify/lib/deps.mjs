import {getStore} from '@netlify/blobs';
const lazy = name => { let s; return () => (s ??= getStore({name, consistency: 'strong'})); };
// The website reads and writes only its own stores. The internal TML Broker app and its database are never referenced here.
const admin = lazy('tml-admin'), enquiries = lazy('tml-enquiries'), payments = lazy('tml-payments'), subs = lazy('tml-subs'), visits = lazy('tml-visits');
export const deps = (context = {}) => ({env: process.env, ip: context.ip, country: context.geo?.country?.code, preview: !!context.deploy?.context && context.deploy.context !== 'production', stores: {get admin() { return admin(); }, get enquiries() { return enquiries(); }, get payments() { return payments(); }, get subs() { return subs(); }, get visits() { return visits(); }}});
export const json = (status, data, headers = {}) => new Response(JSON.stringify(data), {status, headers: {'Content-Type': 'application/json', 'Cache-Control': 'no-store', ...headers}});
