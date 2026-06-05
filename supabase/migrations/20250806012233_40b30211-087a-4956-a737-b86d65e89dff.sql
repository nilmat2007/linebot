-- Insert sample data for testing
INSERT INTO public.recipients (name, line_id, type) VALUES 
('ตัวอย่างผู้ใช้ 1', 'U1234567890abcdef', 'user'),
('กลุ่มทดสอบ', 'C9876543210fedcba', 'group'),
('ผู้ใช้ทดสอบ 2', 'U1111222233334444', 'user');

INSERT INTO public.templates (name, type, content, alt_text) VALUES 
('ข้อความต้อนรับ', 'text', 'สวัสดีครับ ยินดีต้อนรับสู่บริการของเรา', NULL),
('Flex Message ตัวอย่าง', 'flex', '{"type":"bubble","body":{"type":"box","layout":"vertical","contents":[{"type":"text","text":"สวัสดี","weight":"bold","size":"xl"}]}}', 'Flex Message'),
('รูปภาพตัวอย่าง', 'image', 'https://via.placeholder.com/300x200', 'รูปภาพตัวอย่าง');

-- Insert sample message history (using existing bot)
INSERT INTO public.message_history (bot_id, recipient_ids, messages, status) 
SELECT 
  b.id,
  '["U1234567890abcdef"]'::jsonb,
  '[{"type":"text","text":"ข้อความทดสอบจากระบบ"}]'::jsonb,
  'SUCCESS'
FROM public.bots b 
LIMIT 1;