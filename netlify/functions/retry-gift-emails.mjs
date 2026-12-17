import { runtime } from '../../server/runtime.mjs';

export default async () => {
  if (process.env.LLT_AUTOMATION_ENABLED !== 'true') return;
  // Scheduled functions are not public HTTP endpoints on Netlify.
  const {service} = runtime();
  const results = await Promise.allSettled([service.retry(), service.reconcile()]);
  if (results.some(result => result.status === 'rejected')) {
    throw new Error('Gift checks incomplete. Review Stripe, Netlify orders and email delivery.');
  }
};
export const config = { schedule:'*/10 * * * *' };
