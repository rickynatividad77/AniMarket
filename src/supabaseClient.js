import { createClient } from '@supabase/supabase-js'

const supabaseUrl = 'https://jyqqufabucgguphsqatw.supabase.co'
const supabaseKey = 'sb_publishable_gzm3FmMq6A7HIB4kMNYcvA_BmHzWWtw'

export const supabase = createClient(supabaseUrl, supabaseKey)