import { createClient } from '@supabase/supabase-js';

const supabaseUrl =
  import.meta.env.VITE_SUPABASE_URL || 'https://tuntopcdktugpeqpwibu.supabase.co';
const supabaseAnonKey =
  import.meta.env.VITE_SUPABASE_ANON_KEY ||
  'sb_publishable_-NTpF63jJaO9WfvY7_jTDQ_fmvs5U6m';

export const supabase = createClient(supabaseUrl, supabaseAnonKey);
