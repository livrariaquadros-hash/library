import { createClient } from 'https://esm.sh/@supabase/supabase-js@2'

const SUPABASE_URL = 'https://onpzqcopqagjnkyaflnn.supabase.co/rest/v1/'
const SUPABASE_ANON_KEY = 'sb_publishable_ESVcf-UyYvrc2S7t_yHQQQ_ihoBmvSJ'

export const supabase = createClient(
  SUPABASE_URL,
  SUPABASE_ANON_KEY
)
