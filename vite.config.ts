import {defineConfig,loadEnv} from 'vite'
import react from '@vitejs/plugin-react'
import {validatePublicConfig} from './src/privacyConfig'
export default defineConfig(({mode,command})=>{
 const env=loadEnv(mode,'.','VITE_')
 // A deploy must never bundle a privileged key or an incomplete privacy contact.
 if(command==='build')validatePublicConfig(env.VITE_SUPABASE_URL||'',env.VITE_SUPABASE_ANON_KEY||'',env.VITE_PRIVACY_CONTACT||'')
 return {plugins:[react()],base:'./'}
})
