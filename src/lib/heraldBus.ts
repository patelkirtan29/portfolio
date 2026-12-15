import {useSyncExternalStore} from 'react';

export type HeraldTelemetry={
 readonly visitedArtifacts:readonly string[];
 readonly inspectedSimulations:Readonly<Record<string,readonly string[]>>;
 readonly proofs:readonly string[];
 readonly revision:number;
};
const empty=():HeraldTelemetry=>({visitedArtifacts:[],inspectedSimulations:{},proofs:[],revision:0});
let snapshot=empty();
const listeners=new Set<()=>void>();
function publish(next:Omit<HeraldTelemetry,'revision'>){snapshot={...next,revision:snapshot.revision+1};listeners.forEach(listener=>listener());}
/** In-memory visitor telemetry only: no cookies, network requests or cross-session tracking. */
export const HeraldBus={
 get visitedArtifacts(){return snapshot.visitedArtifacts;},
 get inspectedSimulations(){return snapshot.inspectedSimulations;},
 get proofs(){return snapshot.proofs;},
 getSnapshot:()=>snapshot,
 subscribe:(listener:()=>void)=>{listeners.add(listener);return()=>{listeners.delete(listener);};},
 visitArtifact:(id:string)=>{if(!/^artifact-0[1-6]$/.test(id)||snapshot.visitedArtifacts.includes(id))return;publish({...snapshot,visitedArtifacts:[...snapshot.visitedArtifacts,id]});},
 recordSimulation:(id:string,concept:string)=>{if(!/^artifact-0[1-6]$/.test(id)||!concept.trim())return;const current=snapshot.inspectedSimulations[id]||[];if(current.includes(concept))return;publish({...snapshot,visitedArtifacts:snapshot.visitedArtifacts.includes(id)?snapshot.visitedArtifacts:[...snapshot.visitedArtifacts,id],inspectedSimulations:{...snapshot.inspectedSimulations,[id]:[...current,concept]}});},
 recordProof:(id:string)=>{if(snapshot.proofs.includes(id))return;publish({...snapshot,proofs:[...snapshot.proofs,id]});},
 reset:()=>{publish(empty());},
};
export const useHeraldBus=()=>useSyncExternalStore(HeraldBus.subscribe,HeraldBus.getSnapshot,HeraldBus.getSnapshot);
