import { createClient } from '@supabase/supabase-js';

const supabaseUrl = 'https://eulfssiztvdetwlnycit.supabase.co';
const supabaseAnonKey = 'sb_publishable_N_oqytKRPHXIO1X5g-j89A_pEc9P3oD';

export const supabase = createClient(supabaseUrl, supabaseAnonKey);
