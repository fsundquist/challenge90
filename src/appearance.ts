export const APPEARANCES={
 modern:{name:'Modern',description:'Den nuvarande, rena designen med din fraktionsfärg.'},
 retro:{name:'Retro PC',description:'Fönster, metallgrå knappar och en klassisk skrivbordskänsla.'},
 rts:{name:'RTS',description:'En kontrollcentral som ändrar struktur, material och färg efter din fraktion.'}
} as const
export type Appearance=keyof typeof APPEARANCES
export function isAppearance(value:unknown):value is Appearance{return typeof value==='string'&&Object.prototype.hasOwnProperty.call(APPEARANCES,value)}
export function appearanceOf(value:unknown):Appearance{return isAppearance(value)?value:'modern'}
