import { createClient } from 'https://esm.sh/@supabase/supabase-js@2'

const SUPABASE_URL = 'SUA_URL_DO_SUPABASE'
const SUPABASE_ANON_KEY = 'SUA_CHAVE_PUBLICA'

export const supabase = createClient(
  SUPABASE_URL,
  SUPABASE_ANON_KEY
)
