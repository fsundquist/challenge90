// Fixed IDs for this survey: do not reorder/reuse IDs in a future survey.
export const pollOptions=[
 {id:1,icon:'🎁',title:'Loot & kistor',description:'Hitta belöningar och sällsynta föremål när du klarar dagsmålet.'},
 {id:2,icon:'🎭',title:'Personlig karaktär',description:'Anpassa din avatar med utrustning, titlar och upplåsta föremål.'},
 {id:3,icon:'⚔️',title:'Veckouppdrag',description:'Nya individuella och gemensamma utmaningar varje vecka.'},
 {id:4,icon:'🗺️',title:'Världskarta',description:'Erövra territorier tillsammans genom att träna.'},
 {id:5,icon:'📊',title:'Avancerad träningsstatistik',description:'Grafer och statistik över din träningsutveckling.'},
 {id:6,icon:'🏅',title:'Personliga rekord',description:'Slå dina tidigare rekord inom olika aktiviteter.'},
 {id:7,icon:'🤝',title:'Lagkamper',description:'Dela upp gruppen i lag som tävlar mot varandra.'},
 {id:8,icon:'👥',title:'Flera grupper',description:'Skapa egna challenges och delta i flera grupper.'},
 {id:9,icon:'🐉',title:'Avancerade Boss Battles',description:'Fler animerade bossar med olika egenskaper och belöningar.'},
 {id:10,icon:'🏰',title:'Basbyggande',description:'Bygg och utveckla en egen bas med resurser du tjänar genom träning.'},
 {id:11,icon:'🎨',title:'Fler visuella teman',description:'Fler spelinspirerade utseenden och individuella anpassningar.'},
 {id:12,icon:'🏆',title:'Säsonger',description:'Nya challenges med unika belöningar och historik.'},
 {id:13,icon:'❤️',title:'Sociala funktioner',description:'Kommentarer, reaktioner och uppmuntran till andras pass.'},
 {id:14,icon:'⌚',title:'Apple Watch & Garmin',description:'Automatisk import av träningspass på sikt.'},
] as const
export const MAX_CHOICES=3
export type PollSnapshot={own:number[];voters:number;members:number;counts:number[]|null}
export function normalizeChoices(value:unknown):number[]|null{
 if(!Array.isArray(value)||value.length>MAX_CHOICES||value.some(n=>!Number.isInteger(n)||!pollOptions.some(o=>o.id===n))||new Set(value).size!==value.length)return null
 return [...value].sort((a,b)=>a-b)
}
export function toggleChoice(current:number[],id:number):number[]{
 if(current.includes(id))return current.filter(n=>n!==id)
 return normalizeChoices([...current,id])??current
}
export function voteResults(counts:number[],voters:number){
 return pollOptions.map((option,i)=>({...option,votes:counts[i]??0,percent:voters>0?Math.round((counts[i]??0)/voters*100):0}))
  .sort((a,b)=>b.votes-a.votes||a.id-b.id)
}
export function demoPoll(own:number[]):PollSnapshot{
 const example=[[1,4,5],[1,6,10],[3,4,14]]
 const votes=own.length?[...example,own]:example
 return {own,voters:votes.length,members:4,counts:own.length?pollOptions.map(o=>votes.filter(v=>v.includes(o.id)).length):null}
}
