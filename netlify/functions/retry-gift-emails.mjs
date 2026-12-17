import { runtime } from '../../server/runtime.mjs';

export default async () => {
  if (process.env.LLT_AUTOMATION_ENABLED !== 'true') return;
  // Scheduled functions are not public HTTP endpoints on Netlify.
  const {service} = runtime();
  const results = await Promise.allSettled([service.retry(), service.reconcile()]);
  for (const [index, result] of results.entries()) {
    if (result.status !== 'rejected') continue;
    const http = result.reason?.statusCode;
    console.error(index === 0 ? 'Gift retries failed' : 'Paid checkout check failed',
      Number.isInteger(http) ? http : 'Review required');
  }
  if (results.some(result => result.status === 'rejected')) {
    throw new Error('Gift checks incomplete. Review Stripe, Netlify orders and email delivery.');
  }
  console.info('Paid checkout and queued email checks completed');
};
export const config = { schedule:'*/10 * * * *' };
