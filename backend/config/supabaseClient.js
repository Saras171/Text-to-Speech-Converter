// File: backend/config/supabaseClient.js

// Third-Party Imports (NPM PACKAGES IMPORT)
import { createClient } from '@supabase/supabase-js';
import dotenv from 'dotenv';

dotenv.config(); // Environment Setup

// Supabase Client Initialization
export const supabase = createClient(
    process.env.SUPABASE_URL,
     process.env.SUPABASE_KEY);
