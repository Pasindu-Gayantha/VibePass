
import { adminClient } from '../config/supabase.js';

export async function getAdminSalesStats() {
  if (!adminClient) {
    const error = new Error('Database service unavailable.');
    error.statusCode = 503;
    throw error;
  }

  let ticketsSold = 0;
  let demoRevenue = 0;

  const pageSize = 500;
  let start = 0;

  while (true) {
    const { data, error } = await adminClient
      .from('orders')
      .select('quantity, total_amount')
      .eq('payment_status', 'demo_paid')
      .order('id', { ascending: true })
      .range(start, start + pageSize - 1);

    if (error) throw error;

    const page = data || [];

    for (const order of page) {
      const quantity = Number(order.quantity);
      const total = Number(order.total_amount);

      if (!Number.isFinite(quantity) || !Number.isFinite(total)) {
        throw new Error('Invalid paid order amount in database.');
      }

      ticketsSold += quantity;
      demoRevenue += total;
    }

    if (page.length < pageSize) break;

    start += pageSize;
  }

  return {
    ticketsSold,
    demoRevenue: Math.round(demoRevenue * 100) / 100,
  };
}
