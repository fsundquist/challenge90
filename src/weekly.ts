import {dates,stats,today,dayDone,dailyMinutes,type Challenge,type Daily} from './domain'
export type {Daily} from './domain'
export const WEEKLY_XP=40
export const GROUP_DAY_XP=10
type Rule='days5'|'run3'|'days6'|'halves'|'perfect'
const rules:Rule[]=['days5','run3','days6','halves','perfect']
export function weekBlocks(c:Challenge):string[][]{
 const ds=dates(c)
 return Array.from({length:Math.ceil(ds.length/7)},(_,i)=>ds.slice(i*7,(i+1)*7))
}
const isDone=(daily:Daily,d:string,goal:number,now:string)=>d<=now&&dayDone(daily[d],goal)
export function weekMission(block:string[],number:number,daily:Daily,goal:number,now:string){
 const rule=rules[(number-1)%rules.length], done=block.map(d=>isDone(daily,d,goal,now))
 const count=done.filter(Boolean).length
 let current=0,target=0,name='',description=''
 if(rule==='days5'||rule==='days6'||rule==='perfect'){
  target=Math.min(block.length,rule==='days5'?5:rule==='days6'?6:block.length)
  current=count
  name=rule==='days5'?'Hitta rytmen':rule==='days6'?'Håll i':'Perfekt vecka'
  description=`Nå dagsmålet ${target} av ${block.length} dagar.`
 }else if(rule==='run3'){
  name='Tre i rad';target=Math.min(3,block.length);let run=0
  for(const d of done){run=d?run+1:0;current=Math.max(current,run)}
  description=`Nå dagsmålet ${target} dagar i rad under veckan.`
 }else{
  name='Jämn rytm';const split=Math.floor(block.length/2),first=Math.min(2,split),last=Math.min(2,block.length-split)
  target=first+last;current=Math.min(first,done.slice(0,split).filter(Boolean).length)+Math.min(last,done.slice(split).filter(Boolean).length)
  description=`Nå dagsmålet ${first} gånger under första ${split} dagarna och ${last} gånger under resten av veckan.`
 }
 return {name,description,current:Math.min(current,target),target,complete:target>0&&current>=target,xp:target>0&&current>=target?WEEKLY_XP:0}
}
export function weekInfo(c:Challenge,daily:Daily,groupDaily:Daily[],now=today()){
 const blocks=weekBlocks(c)
 const index=blocks.findIndex(b=>b.includes(now))
 const selected=index>=0?index:now<c.start_date?0:Math.max(0,blocks.length-1)
 const groupDay=(d:string)=>groupDaily.filter(m=>isDone(m,d,c.goal,now)).length
 const weeks=blocks.map((block,i)=>{
  const elapsed=block.filter(d=>d<=now)
  const ownDays=elapsed.filter(d=>isDone(daily,d,c.goal,now)).length
  const groupDays=elapsed.reduce((n,d)=>n+groupDay(d),0)
  const capacity=block.length*groupDaily.length
  const groupTarget=Math.ceil(capacity*0.8)
  const teamDays=elapsed.filter(d=>groupDaily.length>=2&&groupDay(d)===groupDaily.length).length
  return {number:i+1,start:block[0],end:block.at(-1)!,days:block,elapsed:elapsed.length,ownDays,
   ownMinutes:elapsed.reduce((n,d)=>n+dailyMinutes(daily[d]),0),
   groupMinutes:elapsed.reduce((n,d)=>n+groupDaily.reduce((s,m)=>s+dailyMinutes(m[d]),0),0),
   groupDays,capacity,groupTarget,teamDays,mission:weekMission(block,i+1,daily,c.goal,now),
   closed:block.at(-1)!<now}
 })
 const weekly=weeks.reduce((n,w)=>n+w.mission.xp,0)
 const group=groupDaily.length<2?0:dates(c).filter(d=>d<now&&isDone(daily,d,c.goal,now)&&groupDay(d)===groupDaily.length).length*GROUP_DAY_XP
 const s=stats(c,daily,now)
 return {weeks,selected,current:weeks[selected],weekly,group,groupToday:dates(c).includes(now)?groupDay(now):0,participants:groupDaily.length,
  records:{streak:s.best,weekDays:Math.max(0,...weeks.map(w=>w.ownDays)),weekMinutes:Math.max(0,...weeks.map(w=>w.ownMinutes))}}
}
export type WeekInfo=ReturnType<typeof weekInfo>
