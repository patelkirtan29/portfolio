import {lazy,Suspense} from 'react';
import type {Artifact} from '../lib/profile';
import {HeraldBus} from '../lib/heraldBus';
import {canShowDedicatedStudy} from '../lib/projectEvidence';
import ProjectSimulation,{ProjectPreview} from './ProjectSimulation';
const ImmunoChamber=lazy(()=>import('./immunonet/ImmunoChamber'));
const RagChamber=lazy(()=>import('./rag/RagChamber'));
const SibylChamber=lazy(()=>import('./sibyl/SibylChamber'));
const FaersChamber=lazy(()=>import('./faers/FaersChamber'));
const GoLlamaChamber=lazy(()=>import('./gollama/GoLlamaChamber'));
const JobIntelligenceChamber=lazy(()=>import('./job-intelligence/JobIntelligenceChamber'));
const chambers={'artifact-01':ImmunoChamber,'artifact-02':RagChamber,'artifact-03':SibylChamber,'artifact-04':FaersChamber,'artifact-05':GoLlamaChamber,'artifact-06':JobIntelligenceChamber};
export default function ProjectStudy({artifact,preview=false,onNarrate,onStopNarration}:{artifact:Artifact;preview?:boolean;onNarrate?:(text:string)=>void;onStopNarration?:()=>void}){
 const Chamber=chambers[artifact.id as keyof typeof chambers];
 if(!preview&&Chamber&&canShowDedicatedStudy(artifact))return <Suspense fallback={<div className="project-sim" role="status">Opening the {artifact.title} chamber…</div>}><div className="playable-study" onPointerDownCapture={event=>{if(event.target instanceof Element&&event.target.closest('button,input,select,canvas'))HeraldBus.recordSimulation(artifact.id,'interactive-study');}} onKeyDownCapture={event=>{if(['Enter',' ','ArrowLeft','ArrowRight','ArrowUp','ArrowDown','Home','End'].includes(event.key)&&event.target instanceof Element&&event.target.closest('button,input,select,canvas'))HeraldBus.recordSimulation(artifact.id,'interactive-study');}}><Chamber artifact={artifact} onNarrate={onNarrate} onStopNarration={onStopNarration}/></div></Suspense>;
 if(canShowDedicatedStudy(artifact))return preview?<ProjectPreview artifactId={artifact.id} title={artifact.title}/>:<ProjectSimulation artifactId={artifact.id} title={artifact.title}/>;
 return <div className={`project-sim ${preview?'project-sim-preview':''}`}><p className="sim-eyebrow">{preview?'CURRENT STACK':'CURRENT EDITED PROJECT · STACK INVENTORY'}</p><div className="edited-stack">{artifact.stack.map((technology,i)=><span key={`${i}-${technology}`}>{technology}</span>)}</div>{!preview&&<p className="sim-caption">{artifact.architecture}</p>}</div>;
}
