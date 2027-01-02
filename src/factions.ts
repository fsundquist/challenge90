// Original Challenge90 science-fiction factions and unit ranks.
// Canonical keys are also persisted in memberships and used by CSS.
// The v1.14 database migration upgrades existing memberships atomically.
export const FACTIONS={
 iron_frontier:{name:'Iron Frontier',units:['Field Tech','Patrol Scout','Flare Guard','Bastion Walker','Sky Lancer','Atlas Dreadnought'],color:'blue'},
 lumen_concord:{name:'Lumen Concord',units:['Lightwright','Prism Scout','Arc Strider','Veil Warden','Dawn Herald','Solar Citadel'],color:'amber'},
 sporeweave:{name:'Sporeweave',units:['Seedling','Rootstalker','Thorn Weaver','Veil Creeper','Sporewing','Crown Colossus'],color:'violet'}
} as const
export type Faction=keyof typeof FACTIONS
export function isFaction(value:unknown):value is Faction{return typeof value==='string'&&Object.prototype.hasOwnProperty.call(FACTIONS,value)}
export const factionOf=(value:unknown):Faction=>isFaction(value)?value:'iron_frontier'
export const factionStyle:Record<Faction,{tile:string;ink:string;bar:string;selected:string}>={
 iron_frontier:{tile:'bg-blue-100',ink:'text-blue-800',bar:'#4779be',selected:'bg-blue-50 border-blue-500'},
 lumen_concord:{tile:'bg-amber-100',ink:'text-amber-800',bar:'#b78321',selected:'bg-amber-50 border-amber-500'},
 sporeweave:{tile:'bg-violet-100',ink:'text-violet-800',bar:'#8758b5',selected:'bg-violet-50 border-violet-500'}
}
