// Order columns that may be sent to a browser. review_token is left out: it
// reaches the customer by SMS only and is what authorises a review.
export const ORDER_COLUMNS = [
  'id', 'customer_name', 'delivery_location', 'momo_number', 'contact_phone', 'items',
  'total_amount', 'status', 'payment_channel', 'paid_at', 'branch_id', 'customer_id',
  'notes', 'wait_time_minutes', 'delivered_by', 'delivered_at', 'actioned_by',
  'actioned_at', 'created_at',
].join(', ')
