// Names are references to standard unit types from StarCraft and Brood War.
// This progression is specific to Challenge90, not an official game ranking.
export const FACTIONS={
 terran:{name:'Terran',units:['SCV','Marine','Firebat','Siege Tank','Valkyrie','Battlecruiser'],color:'blue'},
 protoss:{name:'Protoss',units:['Probe','Zealot','Dragoon','Dark Templar','Archon','Carrier'],color:'amber'},
 zerg:{name:'Zerg',units:['Drone','Zergling','Hydralisk','Lurker','Mutalisk','Ultralisk'],color:'violet'}
} as const
export type Faction=keyof typeof FACTIONS
export function isFaction(value:unknown):value is Faction{return typeof value==='string'&&Object.prototype.hasOwnProperty.call(FACTIONS,value)}
export const factionOf=(value:unknown):Faction=>isFaction(value)?value:'terran'
export const factionStyle:Record<Faction,{tile:string;ink:string;bar:string;selected:string}>={
 terran:{tile:'bg-blue-100',ink:'text-blue-800',bar:'#4779be',selected:'bg-blue-50 border-blue-500'},
 protoss:{tile:'bg-amber-100',ink:'text-amber-800',bar:'#b78321',selected:'bg-amber-50 border-amber-500'},
 zerg:{tile:'bg-violet-100',ink:'text-violet-800',bar:'#8758b5',selected:'bg-violet-50 border-violet-500'}
}
