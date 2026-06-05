-- Insert sample order data for testing
INSERT INTO public.orders (order_number, order_date, customer_name, phone, address, total_amount, status)
VALUES 
  ('ORD-001', '4/11/2568', 'ทดสอบ ลูกค้า', '081-234-5678', '123 ถนนทดสอบ แขวงทดสอบ เขตทดสอบ กรุงเทพฯ 10100', 350.00, 'pending'),
  ('ORD-002', '4/11/2568', 'คุณสมชาย ใจดี', '082-345-6789', '456 ซอยสุขใจ แขวงบางนา เขตบางนา กรุงเทพฯ 10260', 850.00, 'pending')
RETURNING id, order_number;

-- Insert sample order items for the first order
INSERT INTO public.order_items (order_id, item_name, quantity, price)
SELECT 
  o.id,
  'สินค้าทดสอบ A',
  2,
  100.00
FROM public.orders o
WHERE o.order_number = 'ORD-001'
UNION ALL
SELECT 
  o.id,
  'สินค้าทดสอบ B',
  1,
  150.00
FROM public.orders o
WHERE o.order_number = 'ORD-001';

-- Insert sample order items for the second order
INSERT INTO public.order_items (order_id, item_name, quantity, price)
SELECT 
  o.id,
  'สินค้า Premium',
  1,
  500.00
FROM public.orders o
WHERE o.order_number = 'ORD-002'
UNION ALL
SELECT 
  o.id,
  'สินค้าทั่วไป',
  3,
  350.00
FROM public.orders o
WHERE o.order_number = 'ORD-002';