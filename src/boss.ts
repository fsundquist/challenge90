import {today,dayDone,type Challenge} from './domain'
import {weekBlocks,type Daily} from './weekly'
export const BOSS_DAY_DAMAGE=100
export const BOSS_TEAM_DAMAGE=50
export const BOSS_WIN_XP=100
// Original fictional encounters, in challenge week order.
export const BOSSES=[
 ['Void Titan','🪨'],['Frost Warden','❄️'],['Iron Sentinel','⚙️'],['Storm Hydra','🌩️'],['Ember Colossus','🔥'],
 ['Crystal Revenant','💎'],['Obsidian Maw','🌑'],['Neon Leviathan','⚡'],['Rift Serpent','🐍'],['Gravity Forge','🌀'],
 ['Nebula Guardian','🌌'],['Eclipse Beast','🌘'],['The Final Singularity','✦']
] as const
export function bossInfo(c:Challenge,group:Daily[],now=today()){
 const enabled=group.length>=2
 const weeks=weekBlocks(c).map((days,i)=>{
  const elapsed=days.filter(d=>d<=now)
  const done=(m:Daily,d:string)=>dayDone(m[d],c.goal)
  const contributions=group.map(m=>elapsed.filter(d=>done(m,d)).length*BOSS_DAY_DAMAGE)
  const teamDays=enabled?elapsed.filter(d=>d<now&&group.every(m=>done(m,d))).length:0
  const teamDamage=teamDays*BOSS_TEAM_DAMAGE
  // 80% of group member-days, rounded up; a built-in rest margin.
  const hp=enabled?Math.max(1,Math.ceil(days.length*group.length*.8))*BOSS_DAY_DAMAGE:0
  const damage=enabled?contributions.reduce((a,b)=>a+b,0)+teamDamage:0
  const won=enabled&&damage>=hp
  const [name,icon]=BOSSES[i%BOSSES.length]
  return {number:i+1,name,icon,start:days[0],end:days.at(-1)!,closed:days.at(-1)!<now,hp,damage,remaining:Math.max(0,hp-damage),won,contributions,teamDamage,xp:won?BOSS_WIN_XP:0}
 })
 const selected=Math.max(0,weeks.filter(w=>w.start<=now).length-1)
 return {enabled,weeks,selected,current:weeks[selected],wins:weeks.filter(w=>w.won).length,xp:weeks.reduce((n,w)=>n+w.xp,0)}
}
export type BossInfo=ReturnType<typeof bossInfo>

// Live cooperative rules. Keep bossInfo above intact for legacy XP reconstruction.
// Only the shared, already-authorized daily goal flags are used; no private pause data.
export function cooperativeBossInfo(c:Challenge,group:Daily[],now=today()){
 const enabled=group.length>=2
 const weeks=weekBlocks(c).map((days,i)=>{
  const elapsed=days.filter(d=>d<=now)
  const contributions=group.map(m=>elapsed.filter(d=>dayDone(m[d],c.goal)).length)
  const capacity=days.length*group.length
  const hp=enabled?Math.ceil(capacity*.8):0
  const damage=enabled?contributions.reduce((a,b)=>a+b,0):0
  const [name,icon]=BOSSES[i%BOSSES.length]
  return {number:i+1,name,icon,start:days[0],end:days.at(-1)!,closed:days.at(-1)!<now,
   hp,damage,remaining:Math.max(0,hp-damage),won:enabled&&damage>=hp,contributions,teamDamage:0,xp:0,
   capacity,days:days.length,started:days[0]<=now}
 })
 const selected=Math.max(0,weeks.filter(w=>w.start<=now).length-1)
 return {enabled,weeks,selected,current:weeks[selected],wins:weeks.filter(w=>w.won).length,xp:0,
  total:weeks.reduce((n,w)=>n+w.damage,0)}
}
export type CooperativeBossInfo=ReturnType<typeof cooperativeBossInfo>
