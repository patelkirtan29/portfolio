import type {Texture,WebGLRenderer} from 'three';
export type CraftId='culinary'|'wine'|'movement'|'hiking';
export type CraftState={dark:boolean;toss:number;region:'napa'|'spain';body:'medium'|'full';movement:'walk'|'run';altitude:number;tour:boolean};
export type CraftScene={frame:(dt:number,elapsed:number,state:CraftState)=>void;resize:(width:number,height:number,dpr:number)=>void;setActive?:(active:boolean)=>void;dispose:()=>void};
export type CraftFactory=(renderer:WebGLRenderer,environment:Texture,software:boolean)=>CraftScene;
