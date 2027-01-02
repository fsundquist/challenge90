import type {SustainableScore,sustainableProgress} from './sustainable'
import {FACTIONS,type Faction} from './factions'
import {balanceInfo} from './balance'
import {bossInfo} from './boss'
import {weekInfo} from './weekly'
import {dates, kinds, stats, sumActivityDays, today, dayDone, dailyMinutes, type Activity, type Challenge, type Daily} from './domain'

export const XP_PER_DAY = 100
export const XP_THRESHOLDS = [0,1000,2000,3000,6000,9000] as const
export const factionLevels=(faction:Faction):{level:number;title:string;xp:number}[]=>XP_THRESHOLDS.map((xp,i)=>({level:i+1,title:FACTIONS[faction].units[i],xp}))

export function levelProgress(done:number,bonus=0,faction:Faction='iron_frontier') {
  const xp = Math.max(0, done) * XP_PER_DAY + Math.max(0,bonus)
  const levels=factionLevels(faction)
  const level = [...levels].reverse().find(l => xp >= l.xp) || levels[0]
  const next = levels.find(l => l.level === level.level + 1) || null
  return {xp, level, next, faction, levels, percent:next ? Math.min(100, (xp-level.xp)/(next.xp-level.xp)*100) : 100,
    remainingXp:next ? next.xp-xp : 0}
}

export function sharedBonuses(c:Challenge,daily:Daily,groupDaily:Daily[],now=today(),legacyBefore?:string){
 let run=0,streak=0,leader=0
 for(const d of dates(c).filter(d=>d<=now)){
  const own=dailyMinutes(daily[d])
  if(dayDone(daily[d],c.goal)){run++;if(run%7===0)streak+=50}else run=0
  // Only award when the day is closed and at least two people reached the goal.
  const eligible=groupDaily.map(m=>dailyMinutes(m[d])).filter(m=>m>=c.goal)
  if(d<now&&(!legacyBefore||d<legacyBefore)&&own>=c.goal&&eligible.length>=2&&Math.min(60,own)===Math.max(...eligible.map(m=>Math.min(60,m))))leader+=25
 }
 return {streak,leader}
}
export function activityBonuses(c:Challenge,entries:Activity[],now=today(),legacyBefore?:string){
 const ds=new Set(dates(c).filter(d=>d<=now)),typeMinutes=new Map<string,number>(),moderate:Record<string,number>={}
 for(const e of entries){
  if(!ds.has(e.activity_date)||e.minutes<=0)continue
  if(kinds.includes(e.kind as typeof kinds[number]))typeMinutes.set(e.kind,(typeMinutes.get(e.kind)||0)+e.minutes)
  if((!legacyBefore||e.activity_date<legacyBefore)&&e.intensity!=null&&e.intensity>=3&&e.intensity<=5)moderate[e.activity_date]=(moderate[e.activity_date]||0)+e.minutes
 }
 return {variation:[...typeMinutes.values()].filter(n=>n>=30).length*20,intensity:Object.values(moderate).filter(n=>n>=c.goal).length*5}
}
export type Achievement = {
  id:string; icon:string; name:string; description:string;
  current:number; target:number; unlocked:boolean
}
export function getRewards(c:Challenge, entries:Activity[], now=today(), groupDaily:Daily[]=[], faction:Faction='iron_frontier',legacyBefore?:string,balanceBefore?:string,pauses:ReadonlySet<string>=new Set()) {
  const elapsed = dates(c).filter(d => d <= now)
  const validDates = new Set(elapsed)
  const valid = entries.filter(e => validDates.has(e.activity_date) && e.minutes > 0)
  const daily = sumActivityDays(valid)
  const s = stats(c, daily, now,pauses)
  const types = new Set(valid.filter(e => kinds.includes(e.kind as typeof kinds[number])).map(e => e.kind)).size
  // A comeback is a 7-day run AFTER a missed day and at least one earlier completed day.
  // Today does not count as missed until it ends.
  let seenSuccess=false, seenMiss=false, comebackRun=0, comebackBest=0
  for (const day of elapsed) {
    if (dayDone(daily[day],c.goal)) {
      seenSuccess=true
      if (seenMiss) { comebackRun++; comebackBest=Math.max(comebackBest,comebackRun) }
    } else if (day < now) {
      if (seenSuccess) seenMiss=true
      comebackRun=0
    }
  }
  const badge=(id:string,icon:string,name:string,description:string,current:number,target:number):Achievement =>
    ({id, icon, name, description, current:Math.min(current,target),target,unlocked:current>=target})
  const achievements = [
    badge('first','🎯','Första steget','Första godkända dagen',s.done,1),
    badge('streak7','🔥','On fire','7 godkända dagar i rad (pausdagar hoppas över)',s.best,7),
    badge('streak14','⚡','Unstoppable','14 godkända dagar i rad (pausdagar hoppas över)',s.best,14),
    badge('bronze','🥉','Brons','30 godkända dagar',s.done,30),
    badge('silver','🥈','Silver','60 godkända dagar',s.done,60),
    badge('legend','🏆','Legend','90 godkända dagar',s.done,90),
    badge('variety','🌈','Allrounder','5 olika aktivitetstyper',types,5),
    badge('comeback','🤝','Comeback','7 dagar i rad efter en missad dag',comebackBest,7),
  ]
  const w=weekInfo(c,daily,groupDaily,now)
  const balance=legacyBefore?balanceInfo(c,balanceBefore?valid.filter(a=>a.activity_date<balanceBefore):valid,now):null
  const boss=legacyBefore?bossInfo(c,groupDaily,now):null
  if(balance)achievements.push(
    badge('balanced4','🛡️','Balanced Warrior','4 balanserade träningsveckor',balance.balanced,4),
    badge('strength20','💪','Iron Body','20 styrketräningsdagar (minst 15 min)',balance.strengthDays,20),
    badge('cardio8','❤️','Heart Upgrade','Konditionsmålet uppnått i 8 veckor',balance.cardioWeeks,8),
    badge('easy8','🧘','Recovery Master','8 veckor med två lugna aktivitetsdagar',balance.easyWeeks,8),
    badge('balanced10','🏅','Complete Athlete','10 balanserade träningsveckor',balance.balanced,10)
  )
  if(boss)achievements.push(badge('boss1','⚔️','Raid Team','Gruppen besegrade sin första boss',boss.wins,1),badge('boss13','🌟','Boss Master','Gruppen besegrade alla veckobossar',boss.wins,boss.weeks.length))
  const bonuses={...sharedBonuses(c,daily,groupDaily,now,legacyBefore),...activityBonuses(c,valid,now,legacyBefore),weekly:w.weekly,group:w.group,balance:balance?.xp||0,boss:boss?.xp||0}
  const bonus=Object.values(bonuses).reduce((a,b)=>a+b,0)
  return {...levelProgress(s.done,bonus,faction),bonuses,base:s.done*XP_PER_DAY,legacyBefore,balance,boss, achievements, unlocked:achievements.filter(a=>a.unlocked).length,sustainable:null as SustainableScore|null,xpAvailable:true}
}
export type Rewards = ReturnType<typeof getRewards>

// Existing level thresholds and earned achievements remain independent of the scoring policy.
export function withSustainableRewards(reward:Rewards,score:SustainableScore|null,progress?:ReturnType<typeof sustainableProgress>):Rewards{
 if(!score)return {...reward,xpAvailable:false}
 const legacy=new Set(['balanced4','strength20','cardio8','easy8','balanced10'])
 const achievements=reward.achievements.map(a=>legacy.has(a.id)?{...a,description:a.description+' · tidigare regler'}:a)
 if(progress){
  const badge=(id:string,icon:string,name:string,description:string,current:number,target:number):Achievement=>({id,icon,name,description,current:Math.min(current,target),target,unlocked:current>=target})
  achievements.push(badge('v115_regular','🎯','Hitta rytmen','Fem godkända dagar under en ny bonusvecka',progress.weeks.filter(w=>w.done>=5).length,1),
   badge('v115_balanced','🌿','Balanced Athlete','Kondition, styrka och rörlighet i samma vecka',progress.weeks.filter(w=>w.varied).length,1),
   badge('v115_recovery','🧘','Lugn rytm','Två lugna aktivitetsdagar i samma vecka',progress.weeks.filter(w=>w.easy>=2).length,1),
   badge('v115_comeback','🤝','Tillbaka i din takt','Återkomst efter minst tre missade dagar',score.comeback?1:0,1))
 }
 return {...reward,...levelProgress(0,score.xp,reward.faction),sustainable:score,xpAvailable:true,achievements,unlocked:achievements.filter(a=>a.unlocked).length}
}

// Presentation only. Never recalculate, add or subtract any XP here.
export function withCooperativeBosses(reward:Rewards,boss:import('./boss').CooperativeBossInfo):Rewards{
 const badge=(id:string,icon:string,name:string,description:string,target:number):Achievement=>({
  id,icon,name,description,current:Math.min(boss.wins,target),target,unlocked:boss.enabled&&boss.wins>=target
 })
 const achievements=[...reward.achievements.filter(a=>a.id!=='boss1'&&a.id!=='boss13'),
  badge('boss1','🤝','Första lagsegern','Ett gemensamt veckomål uppnått',1),
  badge('team3','🌱','Tillsammans framåt','Tre gemensamma veckomål uppnådda',Math.min(3,boss.weeks.length)),
  badge('team6','🏅','Stark gemenskap','Sex gemensamma veckomål uppnådda',Math.min(6,boss.weeks.length)),
  badge('boss13','🌟','Hela vägen tillsammans','Alla gemensamma veckomål uppnådda',boss.weeks.length)]
 return {...reward,boss,achievements,unlocked:achievements.filter(a=>a.unlocked).length}
}
