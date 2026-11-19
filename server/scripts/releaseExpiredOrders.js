// Manual cleanup for pending reservations older than 30 minutes.
// Run from the server directory: node scripts/releaseExpiredOrders.js
// Do not schedule this until the SQL migration is installed and verified.
import { adminClient } from '../config/supabase.js';

if (!adminClient) {
  console.error('Server-only database configuration is missing.');
  process.exitCode = 1;
} else {
  const { data: orders, error } = await adminClient
    .from('orders')
    .select('id')
    .eq('payment_status', 'pending')
    .lt('pending_expires_at', new Date().toISOString())
    .order('pending_expires_at', { ascending: true })
    .limit(100);
  if (error) {
    console.error('Cleanup query failed:', error.message);
    process.exitCode = 1;
  } else {
    let released = 0;
    for (const order of orders || []) {
      const { data, error: releaseError } = await adminClient.rpc(
        'release_vibepass_pending_order',
        { p_order_id: order.id, p_actor_user_id: null, p_expiry_only: true },
      );
      if (releaseError) {
        console.error('Failed to release order:', order.id, releaseError.message);
        process.exitCode = 1;
      } else if (data?.released) {
        released++;
      }
    }
    console.log(`Expired pending bookings checked: ${(orders || []).length}; released: ${released}`);
  }
}
