import type {Artifact,Profile} from './profile';
import type {HeraldTelemetry} from './heraldBus';
import {canShowDedicatedStudy} from './projectEvidence';
/** These details are intentionally excluded from every generated dossier and proof card. */
export function publicCopy(text:string){return text.replace(/\(?571\)?[\s.\-]*259[\s.\-]*2305/g,'').replace(/\b3\.47\b/g,'').replace(/\s{2,}/g,' ').trim();}
const records:Record<string,{evidence:string;mechanism:string;boundary:string}>={
 'artifact-01':{evidence:'GWU course paper: 0.896 macro-F1 on held-out Smart-seq2; cross-technology pseudo-labelled evaluation is a separate result.',mechanism:'GeneAttention classifies six T-cell states; the study examines preprocessing, domain shift and attribution markers.',boundary:'Course research without clinical validation; chamber cell positions and marker weights are illustrative.'},
 'artifact-02':{evidence:'Implemented QueryServer, QuerySupervisor, Registry, UserSocket reconnect, ten-minute idle cleanup and similarity filtering.',mechanism:'A running query belongs to a supervised session, allowing a socket to disconnect and rejoin its current snapshot.',boundary:'The AWS multi-region blueprint was design work, not shipped; socket recovery does not imply durable recovery after a process crash.'},
 'artifact-03':{evidence:'In-progress course design for shared-prefix sparse decoding; no benchmark metrics yet.',mechanism:'Proposed batched indexing, union gather, prefix sharding with LSE merging and an overlap-aware scheduler.',boundary:'RULER and LongBench comparisons are planned; no throughput, latency or accuracy improvement is claimed.'},
 'artifact-04':{evidence:'Pipeline report: 385,288 deduplicated safety reports, approximately 1.9M drug records and 1.3M reaction records.',mechanism:'Streaming XML parsing, follow-up consolidation, retained age outliers and five-component PCA organize the analysis.',boundary:'PRR-inspired composite prototype; original live dashboard offline. Reports are not patients, and signals do not establish causality.'},
 'artifact-05':{evidence:'Merged PR #17, “Auth”: credential store, worker token issuance, JWT create/validate, Bearer middleware, worker auth wiring and proxy fix.',mechanism:'The contribution carries authentication across the Go hub and llama.cpp worker boundary.',boundary:'An authentication contribution to a larger system, without a security audit or measured throughput claim; chamber packets are a physical metaphor.'},
 'artifact-06':{evidence:'Hackathon project delivered a Python CLI and FastAPI/React dashboard for company-specific interview preparation and email-to-calendar.',mechanism:'Local Ollama/Llama 3 classifies interview emails; OAuth2-authenticated Gmail and Calendar connect extraction to an event workflow, alongside seven- and thirty-day preparation briefs.',boundary:'The chamber replays a conceptual workflow; it does not access an inbox, authorize Google APIs or claim a measured classification-accuracy rate.'},
};
function details(project:Artifact){if(canShowDedicatedStudy(project)&&records[project.id])return records[project.id]!;return {evidence:project.metric,mechanism:project.architecture,boundary:project.status||'Owner-provided project description; no independent verification is asserted.'};}
/** One chronological summary of this visitor's inspected artifacts, without audience ranking. */
export function composeDossier(profile:Profile,telemetry:HeraldTelemetry){
 const projects=telemetry.visitedArtifacts.map(id=>profile.projects.find(project=>project.id===id)).filter((project):project is Artifact=>!!project);
 const bullets=projects.map(project=>{
  const record=details(project);
  const activity=telemetry.inspectedSimulations[project.id]?.length?' Interactive chamber controls explored.':'';
  return publicCopy(`${project.title} — ${record.evidence}${activity} ${record.boundary}`);
 });
 return {bullets,projects:projects.map(project=>({id:project.id,title:publicCopy(project.title),links:project.links||[]}))};
}
export function dossierText(name:string,bullets:readonly string[]){
 return [publicCopy(`${name} / Inspected artifact brief`),'Based only on exhibits inspected in this session.','',...(bullets.length?bullets.map(bullet=>`• ${publicCopy(bullet)}`):['No artifacts inspected yet. Open an exhibit to start your brief.']),'','Contact: patelkirtan0810@gmail.com'].join('\n');
}
