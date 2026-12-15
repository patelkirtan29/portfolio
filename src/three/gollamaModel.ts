import type {BaseChamberState} from './chamberTypes';
export type GoLlamaAction='idle'|'unsigned'|'signed';
export type GoLlamaState=BaseChamberState&{sequence:number;action:GoLlamaAction;phase:number;worker:number;cameraYaw:number;cameraPitch:number};
export const AUTH_STEPS=[
 {title:'Credential lookup',short:'CredentialStore',body:'The hub looks up configured worker credentials. Worker identity, URL and username/password enter the token-issuance path.'},
 {title:'JWT mint + validate',short:'JWT',body:'The token endpoint creates a worker JWT. Subsequent Bearer requests are validated before protected hub endpoints are reached.'},
 {title:'Bearer verified',short:'Bearer middleware',body:'The authenticated request passes the hub boundary and continues toward a llama.cpp worker. Worker-side auth wiring carries credentials across that boundary.'},
] as const;
export const WORKER_ANGLES=[-.7,.7,2.45,3.83];
export function workerPosition(index:number):[number,number,number]{const a=WORKER_ANGLES[index%4]!;return [Math.sin(a)*3.25,.28,Math.cos(a)*3.25];}
export const WALKTHROUGH=[
 'An unsigned request meets the hub’s Bearer middleware. The capsule ricochets from the glass boundary; the impact ring marks rejection.',
 'Issue Worker JWT begins with configuration-backed CredentialStore lookup, then token issuance and JWT creation and validation.',
 'Bearer verified. The signed capsule passes an aperture matched to its authentication state, reaches the hub, and is routed to a llama.cpp worker.',
 'Kirtan’s merged contribution is PR 17, Auth: the credential store, worker token issuance, JWT creation and validation, Bearer middleware, worker authentication wiring and a worker proxy fix. The wider routing architecture belongs to the broader collaborative project.',
] as const;
