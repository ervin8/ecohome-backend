SELECT pg_get_constraintdef(oid) 
FROM pg_constraint 
WHERE conname = 'users_role_check';