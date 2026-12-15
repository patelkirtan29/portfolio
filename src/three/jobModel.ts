import type {BaseChamberState} from './chamberTypes';
export const JOB_STAGES=[
 {name:'Recruiter Screen',at:16,title:'Research becomes a preparation brief.',text:'Company-specific interview preparation brings together news, role insights, past questions and seven- and thirty-day study roadmaps. This studio uses illustrative brief modules, not a live research response.'},
 {name:'Systems Round',at:56,title:'From a message to an authenticated action.',text:'The Python workflow uses local Llama 3 through Ollama to classify an interview email and extract meeting times. OAuth2-authenticated Gmail and Google Calendar APIs connect the result to calendar-event creation. The arc replays that integration conceptually.'},
 {name:'ML Applied Round',at:92,title:'One workflow, two usable interfaces.',text:'A Python CLI and a React dashboard backed by FastAPI expose preparation and scheduling. The project record reports deployment, integration and authentication validation, and reproducible setup. It does not supply extraction-accuracy measurements.'},
] as const;
export const JOB_BRIEFS=[{id:'seven',title:'7-Day Study Brief',detail:'Focused company research · role insights · past questions',short:'Research → practice → review'},{id:'thirty',title:'30-Day Study Brief',detail:'Company context · structured study roadmap · interview preparation',short:'Foundation → depth → rehearsal'}] as const;
export type JobScreenLayout={left:number;top:number;width:number;height:number;visible:boolean;transform?:string};
export type JobState=BaseChamberState&{timeline:number;stage:number;cameraEpoch:number;onOrbit?:()=>void;onLayout?:(screens:JobScreenLayout[])=>void};
export const jobProgress=(time:number,start:number,end:number)=>{const x=Math.max(0,Math.min(1,(time-start)/(end-start)));return x*x*(3-2*x);};
export const jobExpanded=(time:number,stage=0)=>((time>=70)!==(stage>0))?'thirty':'seven';
export const jobBriefOrder=(time:number,stage=0)=>jobExpanded(time,stage)==='thirty'?[JOB_BRIEFS[1],JOB_BRIEFS[0]]:[JOB_BRIEFS[0],JOB_BRIEFS[1]];

export const JOB_SCREENSHOT_SLOTS:{id:string;title:string;image?:string;caption:string}[]=[
 {id:"cli",title:"Original Python CLI screenshot",caption:"Original CLI capture · add a source image path when available"},
 {id:"dashboard",title:"Original React + FastAPI screenshot",caption:"Original dashboard capture · add a source image path when available"},
];

const CAMERA_KEYS:{at:number;position:[number,number,number];target:[number,number,number]}[]=[
 {at:0,position:[-2.2,4.2,13.5],target:[-1.7,.1,0]},
 {at:28,position:[-.7,4.4,12.6],target:[-.6,.3,0]},
 {at:58,position:[.3,4.8,12.5],target:[0,.15,0]},
 {at:78,position:[1.1,5,13],target:[.3,-.1,-.6]},
 {at:100,position:[2.5,4.4,13.5],target:[1.8,.1,0]},
];
export function jobCamera(time:number){const t=Math.max(0,Math.min(100,time));const end=CAMERA_KEYS.findIndex(key=>key.at>=t);const b=CAMERA_KEYS[end<0?CAMERA_KEYS.length-1:end]!,a=CAMERA_KEYS[Math.max(0,end-1)]!;const f=a===b?0:jobProgress(t,a.at,b.at);const mix=(from:readonly number[],to:readonly number[])=>from.map((v,i)=>v+(to[i]!-v)*f) as [number,number,number];return {position:mix(a.position,b.position),target:mix(a.target,b.target)};}

/** Map a real tablet's projected corners to a perspective-correct DOM screen. */
export function jobQuadTransform(quad:readonly (readonly number[])[],width=640,height=540):string|null{
 if(quad.length!==4||quad.some(p=>p.length!==2||!p.every(Number.isFinite)))return null;
 const [[x0,y0],[x1,y1],[x2,y2],[x3,y3]]=quad;
 const dx1=x1!-x2!,dx2=x3!-x2!,dx3=x0!-x1!+x2!-x3!,dy1=y1!-y2!,dy2=y3!-y2!,dy3=y0!-y1!+y2!-y3!,det=dx1*dy2-dx2*dy1;
 if(Math.abs(det)<1e-8||width<=0||height<=0)return null;
 const g=(dx3*dy2-dx2*dy3)/det,h=(dx1*dy3-dx3*dy1)/det;
 const a=x1!-x0!+g*x1!,b=x3!-x0!+h*x3!,d=y1!-y0!+g*y1!,e=y3!-y0!+h*y3!;
 return `matrix3d(${[a/width,d/width,0,g/width,b/height,e/height,0,h/height,0,0,1,0,x0!,y0!,0,1].join(',')})`;
}
