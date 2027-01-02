export const APPEARANCES={
 modern:{name:'Modern',description:'Den nuvarande, rena designen med din fraktionsfärg.'},
 retro:{name:'Retro PC',description:'Fönster, metallgrå knappar och en klassisk skrivbordskänsla.'},
 rts:{name:'Sci-fi / RTS',description:'En futuristisk kontrollcentral med din valda fraktion.'},
 garden:{name:'Garden',description:'En grön trädgård som växer med dina godkända dagar.'},
 fantasy:{name:'Fantasy',description:'En sagolik upptäcktsresa med magiska etapper och egna nivånamn.'},
 nordic:{name:'Nordic',description:'Lugn, avskalad träningsdesign med neutrala nivåer.'}
} as const
export type Appearance=keyof typeof APPEARANCES
export function isAppearance(value:unknown):value is Appearance{return typeof value==='string'&&Object.prototype.hasOwnProperty.call(APPEARANCES,value)}
export function appearanceOf(value:unknown):Appearance{return isAppearance(value)?value:'modern'}

export const worldModes=['rts','garden','fantasy','nordic'] as const
export const classicModes=['modern','retro'] as const
export type NewWorld='garden'|'fantasy'|'nordic'
export const isNewWorld=(mode:Appearance):mode is NewWorld=>mode==='garden'||mode==='fantasy'||mode==='nordic'
export const calmWorld=(mode:Appearance)=>mode==='garden'||mode==='nordic'
const worldTitles:Record<NewWorld,readonly string[]>={
 garden:['Frö','Grodd','Grönskande','Blomstrande','Trädgårdsvän','Trädgårdsmästare'],
 fantasy:['Vandrare','Upptäckare','Vägvisare','Beskyddare','Stjärnväktare','Sagomästare'],
 nordic:['Startklar','På gång','Kämpe','Uthållig','Rutinerad','Legenden']
}
export const worldLevelTitle=(mode:Appearance,level:number,fallback:string)=>isNewWorld(mode)?worldTitles[mode][level-1]??fallback:fallback
// Presentation only: one completed milestone per 15 qualified days.
export const worldMilestones=(done:number,duration=90)=>Array.from({length:6},(_,i)=>({target:Math.ceil(duration*(i+1)/6),unlocked:done>=Math.ceil(duration*(i+1)/6)}))
