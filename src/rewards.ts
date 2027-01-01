import {dates, kinds, stats, sumActivities, today, type Activity, type Challenge} from './domain'

export const XP_PER_DAY = 100
export const LEVELS = [
  {level:1, title:'Rookie', xp:0},
  {level:2, title:'Contender', xp:1000},
  {level:3, title:'Challenger', xp:2000},
  {level:4, title:'Warrior', xp:3000},
  {level:5, title:'Elite', xp:6000},
  {level:6, title:'Legend', xp:9000},
] as const

export function levelProgress(done:number) {
  const xp = Math.max(0, done) * XP_PER_DAY
  const level = [...LEVELS].reverse().find(l => xp >= l.xp) || LEVELS[0]
  const next = LEVELS.find(l => l.level === level.level + 1) || null
  return {xp, level, next, percent:next ? Math.min(100, (xp-level.xp)/(next.xp-level.xp)*100) : 100,
    remainingDays:next ? Math.ceil((next.xp-xp)/XP_PER_DAY) : 0}
}

export type Achievement = {
  id:string; icon:string; name:string; description:string;
  current:number; target:number; unlocked:boolean
}
export function getRewards(c:Challenge, entries:Activity[], now=today()) {
  const elapsed = dates(c).filter(d => d <= now)
  const validDates = new Set(elapsed)
  const valid = entries.filter(e => validDates.has(e.activity_date) && e.minutes > 0)
  const daily = sumActivities(valid)
  const s = stats(c, daily, now)
  const types = new Set(valid.filter(e => kinds.includes(e.kind as typeof kinds[number])).map(e => e.kind)).size
  // A comeback is a 7-day run AFTER a missed day and at least one earlier completed day.
  // Today does not count as missed until it ends.
  let seenSuccess=false, seenMiss=false, comebackRun=0, comebackBest=0
  for (const day of elapsed) {
    if ((daily[day] || 0) >= c.goal) {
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
    badge('streak7','🔥','On fire','7 godkända dagar i rad',s.best,7),
    badge('streak14','⚡','Unstoppable','14 godkända dagar i rad',s.best,14),
    badge('bronze','🥉','Brons','30 godkända dagar',s.done,30),
    badge('silver','🥈','Silver','60 godkända dagar',s.done,60),
    badge('legend','🏆','Legend','90 godkända dagar',s.done,90),
    badge('variety','🌈','Allrounder','5 olika aktivitetstyper',types,5),
    badge('comeback','🤝','Comeback','7 dagar i rad efter en missad dag',comebackBest,7),
  ]
  return {...levelProgress(s.done), achievements, unlocked:achievements.filter(a=>a.unlocked).length}
}
export type Rewards = ReturnType<typeof getRewards>
