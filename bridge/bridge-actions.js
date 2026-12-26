// What agents on other sites can use. Every site may call these: they return only what this public page shows for the same numbers.
import { SHARED } from '../site-actions-schema.js';
export function registerActions(actions) { SHARED.forEach(a => actions.register({ ...a, availability: 'bridge', callerOrigins: ['*'] })); }
