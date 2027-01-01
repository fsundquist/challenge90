import {createClient} from '@supabase/supabase-js'
import {isPublicSupabaseKey} from './privacyConfig'
const url=import.meta.env.VITE_SUPABASE_URL, key=import.meta.env.VITE_SUPABASE_ANON_KEY
export const supabase=url&&key&&url.startsWith('https://')&&isPublicSupabaseKey(key)?createClient(url,key):null
