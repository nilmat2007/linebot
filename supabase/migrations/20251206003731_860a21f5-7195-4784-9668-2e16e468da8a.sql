-- Delete duplicate chat logs before the fix (created before 2025-12-05 05:30:00)
-- Keep only records that are correctly logged to Bot BJ after the fix
DELETE FROM chat_logs 
WHERE created_at < '2025-12-05 05:30:00+00';