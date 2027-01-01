import {describe,it,expect} from 'vitest'
import {isPublicSupabaseKey,validatePublicConfig,isPrivacyEmail} from '../src/privacyConfig'
const token=(role:string)=>'e30.'+btoa(JSON.stringify({role})).replace(/=/g,'')+'.signature'
describe('privacy configuration',()=>{
 it('permits only low-privilege client keys',()=>{
  expect(isPublicSupabaseKey('sb_publishable_test_123')).toBe(true)
  expect(isPublicSupabaseKey(token('anon'))).toBe(true)
  for(const key of ['sb_secret_test',token('service_role'),token('authenticated'),'invalid',''])expect(isPublicSupabaseKey(key)).toBe(false)
 })
 it('requires HTTPS, public key and configured public contact for authenticated build',()=>{
  const url='https://project.supabase.co',key=token('anon'),contact='privacy@example.org'
  expect(()=>validatePublicConfig(url,key,contact)).not.toThrow()
  expect(()=>validatePublicConfig('http://project.supabase.co',key,contact)).toThrow()
  expect(()=>validatePublicConfig(url,token('service_role'),contact)).toThrow()
  expect(()=>validatePublicConfig(url,key,'')).toThrow()
  expect(()=>validatePublicConfig(url,key,'mail@example.org?bcc=foo')).toThrow()
  expect(()=>validatePublicConfig('','',contact)).not.toThrow()
  expect(isPrivacyEmail('privacy@example.org')).toBe(true)
 })
})
