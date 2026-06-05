-- Add line_id and bot_id columns to orders table to track which LINE user and bot the order belongs to
ALTER TABLE orders 
ADD COLUMN line_id text,
ADD COLUMN bot_id uuid REFERENCES bots(id);

-- Add index for better performance when querying by line_id
CREATE INDEX idx_orders_line_id ON orders(line_id);