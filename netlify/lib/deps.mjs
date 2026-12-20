import Stripe from 'stripe';
import {getStore} from '@netlify/blobs';
import {load} from './content.mjs';
const env = process.env;
const lazy = name => { let s; return () => (s ??= getStore({name, consistency: 'strong'})); };
const payments = lazy('tml-payments'), content = lazy('tml-content'), media = lazy('tml-media'), admin = lazy('tml-admin');
export const deps = (context = {}) => ({
  env,
  ip: context.ip,
  get stripe() { return new Stripe((env.STRIPE_SECRET_KEY || '').trim(), {maxNetworkRetries: 2}); },
  get store() { return payments(); },
  content: () => load(content()),
  stores: {get content() { return content(); }, get media() { return media(); }, get admin() { return admin(); }, get payments() { return payments(); }},
});
