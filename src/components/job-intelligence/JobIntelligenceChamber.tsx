import {useCallback,useEffect,useId,useLayoutEffect,useRef,useState} from 'react';
import {gsap} from 'gsap';
import {Flip} from 'gsap/Flip';
import type {Artifact} from '../../lib/profile';
import {HeraldBus} from '../../lib/heraldBus';
import ThreeHost from '../../three/ThreeHost';
import {createJobEngine} from '../../three/jobEngine';
import {JOB_STAGES,JOB_SCREENSHOT_SLOTS,jobBriefOrder,jobExpanded,type JobScreenLayout,type JobState} from '../../three/jobModel';
import './job-intelligence.css';
gsap.registerPlugin(Flip);
type Props={artifact?:Artifact;onNarrate?:(text:string)=>void;onStopNarration?:()=>void};
export default function JobIntelligenceChamber({artifact,onNarrate,onStopNarration}:Props){
 const [timeline,setTimeline]=useState(16),[stage,setStage]=useState(0),[cameraEpoch,setCameraEpoch]=useState(0),[orbitRevision,setOrbitRevision]=useState(0),[dark,setDark]=useState(false),[reducedMotion,setReducedMotion]=useState(false),[playing,setPlaying]=useState(false),[guided,setGuided]=useState(false),[dock,setDock]=useState(true),[provenance,setProvenance]=useState(false);
 const overlays=useRef<(HTMLDivElement|null)[]>([]),flipRoot=useRef<HTMLDivElement>(null),flip=useRef<ReturnType<typeof Flip.getState>|null>(null),tween=useRef<ReturnType<typeof Flip.from>|null>(null),closeRef=useRef<HTMLButtonElement>(null),provenanceRef=useRef<HTMLButtonElement>(null),dialogRef=useRef<HTMLDivElement>(null);
 const progressId=useId(),dockId=useId(),dialogId=useId();const callbacks=useRef({onNarrate,onStopNarration});callbacks.current={onNarrate,onStopNarration};const expanded=jobExpanded(timeline,stage),previousExpanded=useRef(expanded);const timelineRef=useRef(timeline);timelineRef.current=timeline;
 const record=(concept:string)=>HeraldBus.recordSimulation(artifact?.id||'artifact-06',concept);
 const capture=useCallback(()=>{tween.current?.kill();if(flipRoot.current)flip.current=Flip.getState(flipRoot.current.querySelectorAll('[data-flip-id]'));},[]);
 const setTime=useCallback((value:number)=>{if(jobExpanded(value,stage)!==previousExpanded.current){capture();previousExpanded.current=jobExpanded(value,stage);}setTimeline(value);},[capture,stage]);
 useLayoutEffect(()=>{if(flip.current){if(!reducedMotion)tween.current=Flip.from(flip.current,{duration:.65,ease:'power2.inOut',absolute:true,scale:true});flip.current=null;}previousExpanded.current=expanded;},[expanded,stage,reducedMotion]);
 useEffect(()=>{const query=window.matchMedia('(prefers-reduced-motion: reduce)');const update=()=>{setDark(document.documentElement.dataset.theme==='dark');setReducedMotion(query.matches);if(query.matches){setPlaying(false);tween.current?.kill();flip.current=null;}};update();query.addEventListener('change',update);const observer=new MutationObserver(update);observer.observe(document.documentElement,{attributes:true,attributeFilter:['data-theme']});return()=>{observer.disconnect();query.removeEventListener('change',update);tween.current?.kill();callbacks.current.onStopNarration?.();};},[]);
 useEffect(()=>{if(!playing||reducedMotion)return;const timer=window.setInterval(()=>{const next=Math.min(100,timelineRef.current+.5);setTime(next);if(next>=100)setPlaying(false);},70);return()=>window.clearInterval(timer);},[playing,reducedMotion,setTime]);
 useEffect(()=>{if(guided){callbacks.current.onStopNarration?.();callbacks.current.onNarrate?.(`${JOB_STAGES[stage]!.title} ${JOB_STAGES[stage]!.text}`);}},[guided,stage]);
 useEffect(()=>{if(provenance)closeRef.current?.focus();},[provenance]);
 const orbit=useCallback(()=>setOrbitRevision(v=>v+1),[]);
 const layout=useCallback((screens:JobScreenLayout[])=>{screens.forEach((screen,i)=>{const node=overlays.current[i];if(node){node.style.left=`${screen.left}px`;node.style.top=`${screen.top}px`;node.style.width=`${screen.width}px`;node.style.height=`${screen.height}px`;node.style.transform=screen.transform||'';node.style.visibility=screen.visible?'visible':'hidden';}});},[]);
 const state:JobState={timeline,stage,cameraEpoch,dark,reducedMotion,onOrbit:orbit,onLayout:layout};void orbitRevision;
 const stop=()=>{setPlaying(false);setGuided(false);callbacks.current.onStopNarration?.();};
 const selectStage=(index:number)=>{stop();capture();setStage(index);setTime(JOB_STAGES[index]!.at);setCameraEpoch(v=>v+1);record(`Explore ${JOB_STAGES[index]!.name}`);};
 const close=()=>{setProvenance(false);provenanceRef.current?.focus();};
 return <section className="job-chamber" data-theme={dark?'dark':'light'} aria-label="Job Intelligence Agent interactive studio">
 <header className="job-heading"><div><p className="job-kicker">JOB INTELLIGENCE / HACKATHON 2025</p><h3>06 · Job Intelligence Agent</h3></div><span className="job-replay-label">Conceptual replay</span></header>
 <p className="job-intro">Ollama Llama 3 · FastAPI · React · Google OAuth2</p>
 <div className="job-scene" ref={flipRoot}>
  <ThreeHost factory={createJobEngine} state={state} label="3D Job Intelligence studio. Drag to orbit; use the timeline below to replay intake, classification and calendar placement." fallback={<div className="job-fallback"><h4>Python CLI → Ollama / Llama 3 → Google Calendar</h4><p>React + FastAPI dashboard · company-specific 7- and 30-day preparation briefs.</p><p>3D is unavailable. All replay controls and brief modules remain available below.</p></div>}/>
  <div className="job-scene-labels" aria-hidden="true"><span>01 / PYTHON CLI</span><span>02 / OLLAMA · LLAMA 3</span><span>03 / REACT + FASTAPI</span></div>
  {[0,1].map(surface=><div key={surface} ref={el=>{overlays.current[surface]=el;}} className={`job-screen job-screen-${surface}`} aria-label={surface===0?'CLI preparation modules':'Dashboard preparation modules'}>
    <div className="job-screen-title">{surface===0?'$ python job_agent.py':'FastAPI / React'}<small>{surface===0?'PYTHON CLI STREAM':'7-Day and 30-Day Study Brief'}</small></div>
    {surface===0&&<pre className="job-terminal-code">{`[gmail] intake authenticated via OAuth2
[message] interview invitation received
[ollama] local model: llama3
[classify] extracting interview stage...
[stage] ${JOB_STAGES[stage]!.name}
[extract] meeting time → calendar draft
[calendar] ${timeline>=78?'event slot locked':'awaiting classification'}
[research] company context + role insights
[brief] 7-day focused preparation
[brief] 30-day study roadmap
[api] FastAPI → React dashboard
─────────────────────────────────
> conceptual workflow replay
> no live mailbox connected`}</pre>}
    <div className="job-screen-stage" data-flip-id={`job-${surface}-stage`}>{JOB_STAGES[stage]!.name}</div><div className="job-brief-list">{jobBriefOrder(timeline,stage).map(brief=><article key={brief.id} data-flip-id={`job-${surface}-${brief.id}`} className={`job-brief ${expanded===brief.id?'is-expanded':''}`}><h4>{brief.title}</h4><p>{brief.short}</p>{expanded===brief.id&&<span>{brief.detail}</span>}</article>)}</div>
  </div>)}
  <div className="job-core-label" aria-hidden="true"><strong>Ollama</strong><span>Local Llama 3</span><small>classify · extract</small></div>
  <div className="job-arc-label" aria-hidden="true">Google Calendar / OAuth2 <span>{timeline>=78?'Illustrative slot locked':'Conceptual calendar handoff'}</span></div>
  <div className="job-scene-footer"><span>{reducedMotion?'Manual timeline · reduced motion':'Drag to orbit · scrub to resume camera choreography'}</span><span>No live account connection</span></div>
 </div>
 <div className="job-timeline"><div><label htmlFor={progressId}>PIPELINE TIMELINE</label><output htmlFor={progressId}>{Math.round(timeline)}%</output></div><input id={progressId} type="range" min="0" max="100" step="1" value={timeline} aria-valuetext={`${Math.round(timeline)} percent, ${timeline<28?'email intake':timeline<60?'local classification':timeline<78?'OAuth2 calendar handoff':'preparation brief delivery'}`} onChange={e=>{stop();setTime(Number(e.target.value));setCameraEpoch(v=>v+1);}} onPointerUp={()=>record('Scrub conceptual pipeline')} onKeyUp={e=>{if(['ArrowLeft','ArrowRight','Home','End','PageUp','PageDown'].includes(e.key))record('Scrub conceptual pipeline');}}/><div className="job-timeline-ticks"><span>0% Intake</span><span>28 Classify</span><span>60 Calendar</span><span>100% Briefs</span></div></div>
 <div className="job-dock-bar"><button className="job-dock-toggle" aria-controls={dockId} aria-expanded={dock} onClick={()=>setDock(v=>!v)}>{dock?'− Hide studio controls':'+ Studio controls'}</button></div>
 {dock&&<nav className="job-dock" id={dockId} aria-label="Studio controls"><div className="job-stage-selector" role="group" aria-label="Interview stage">{JOB_STAGES.map((item,index)=><button key={item.name} aria-pressed={stage===index} onClick={()=>selectStage(index)}>{item.name}</button>)}</div><button onClick={()=>{stop();setTime(0);setCameraEpoch(v=>v+1);setPlaying(!reducedMotion);record('Replay pipeline');}}>↻ Replay pipeline</button><button aria-pressed={guided} onClick={()=>{if(guided){stop();return;}setPlaying(false);capture();setStage(0);setTime(JOB_STAGES[0].at);setCameraEpoch(v=>v+1);setGuided(true);record('Guided walkthrough');}}>▷ {guided?'Stop walkthrough':'Guided walkthrough'}</button><button ref={provenanceRef} aria-expanded={provenance} aria-controls={dialogId} onClick={()=>{stop();setProvenance(true);record('Open provenance');}}>Provenance ↗</button></nav>}
 <details className="job-notes" open={guided||undefined}><summary>Workflow notes / {JOB_STAGES[stage]!.name}</summary><div aria-live="polite"><p className="job-kicker">{JOB_STAGES[stage]!.name} / {playing?'REPLAYING':'EXPLORE'}</p><h4>{JOB_STAGES[stage]!.title}</h4><p>{JOB_STAGES[stage]!.text}</p>{guided&&<div className="job-guide-nav"><button disabled={stage===0} onClick={()=>{capture();setStage(v=>v-1);setTime(JOB_STAGES[stage-1]!.at);setCameraEpoch(v=>v+1);}}>← Previous</button><button disabled={stage===2} onClick={()=>{capture();setStage(v=>v+1);setTime(JOB_STAGES[stage+1]!.at);setCameraEpoch(v=>v+1);}}>Next stage →</button></div>}{playing&&<button onClick={stop}>Pause replay</button>}{reducedMotion&&<p>Replay starts at intake. Move the timeline manually to explore each step.</p>}</div></details>
 <p className="job-footnote">This is an illustrative browser replay, with no Gmail access, OAuth sign-in, live research or running model. Brief modules describe the documented outputs; they are not generated company advice.</p>
 {provenance&&<div className="job-provenance" id={dialogId} ref={dialogRef} role="dialog" aria-modal="true" aria-labelledby={`${dialogId}-title`} onKeyDown={event=>{
  if(event.key==='Escape'){
   event.preventDefault();
   event.stopPropagation();
   close();
  }
  if(event.key==='Tab'){
   const nodes=dialogRef.current?.querySelectorAll<HTMLElement>('button,a[href]');
   if(nodes?.length){
    const first=nodes[0]!,last=nodes[nodes.length-1]!;
    if(event.shiftKey&&document.activeElement===first){
     event.preventDefault();
     last.focus();
    }else if(!event.shiftKey&&document.activeElement===last){
     event.preventDefault();
     first.focus();
    }
   }
  }
 }}><div className="job-provenance-heading"><div><p className="job-kicker">SOURCE RECORD / ARTIFACT 06</p><h4 id={`${dialogId}-title`}>Documented delivery. Illustrative staging.</h4></div><button ref={closeRef} onClick={close} aria-label="Close provenance">Close ×</button></div><p>The supplied portfolio content records a built and deployed hackathon agent, company-specific briefs using LinkedIn and live company research, local Ollama / Llama 3 email-stage classification and meeting-time extraction, OAuth2-authenticated Gmail-to-Calendar integration, a Python CLI, and a React + FastAPI dashboard.</p><p>API integration and authentication validation, plus reproducible setup documentation, are recorded. No extraction-accuracy rate, benchmark, ongoing service reliability or interview-outcome improvement is established.</p><div className="job-screenshot-slots">{JOB_SCREENSHOT_SLOTS.map(slot=><figure key={slot.id}>{slot.image?<img src={slot.image} alt={slot.title}/>:<div className="job-empty-image">{slot.title}<br/><small>Awaiting supplied image</small></div>}<figcaption>{slot.image?slot.caption:"Source image slot · intentionally empty"}</figcaption></figure>)}</div><p className="job-source">Sources: portfolio artifact-06; career-ops/output/portfolio-content.md. The 3D tablets and cards above are conceptual interface representations, not original screenshots.</p><a href="https://github.com/patelkirtan29/aws_hackathon" target="_blank" rel="noreferrer">View project repository ↗</a></div>}
 </section>;
}
