import {tidy} from '../lib/visits.mjs';
import {deps} from '../lib/deps.mjs';
export default async () => { await tidy(deps().stores.visits); };
export const config = {schedule: '17 2 * * *'};
