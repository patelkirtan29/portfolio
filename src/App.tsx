import {lazy,Suspense,useEffect,useRef,useState} from 'react';
import {ArrowUpRight,ArrowDown,Sun,Moon,Volume2,VolumeX,SlidersHorizontal,Mic,ArrowRight,Play,Square,Check,Plus} from 'lucide-react';
import gsap from 'gsap';
import {ScrollTrigger} from 'gsap/ScrollTrigger';
import Lenis from 'lenis';
import 'lenis/dist/lenis.css';
import {AcousticField,Crest,WireSphere} from './components/Graphics';
import Chapters from './components/Chapters';
import ArtifactModal from './components/ArtifactModal';
import ProjectStudy from './components/ProjectStudy';
import IdentityEditor from './components/IdentityEditor';
import ConversationDrawer from './components/ConversationDrawer';
import AcousticHairline from './components/AcousticHairline';
import VisitorIdentity from './components/VisitorIdentity';
import OffScreenJournalPage from './components/off-screen/OffScreenJournalPage';
import {useOffScreenJournal} from './components/off-screen/useOffScreenJournal';
import {ProductionProofStrip,TransparencyLedger,RavenColophon} from './components/closing/ClosingChapters';
import {HeraldBus} from './lib/heraldBus';
import {summonKey} from './lib/summon';
import {useCouncilMic} from './lib/useCouncilMic';
import {loadProfile,persistProfile,validateProfile,hasLegacyDemoProjects,restorePublishedProfile,type Profile} from './lib/profile';
import {proclamation,type Tone,type Focus} from './lib/conversation';
import {useSpeech} from './lib/useSpeech';
const PersonalCraft=lazy(()=>import('./components/personal-craft/PersonalCraft'));
gsap.registerPlugin(ScrollTrigger);
function Mark(){return <svg viewBox="0 0 32 32" fill="none" aria-hidden="true"><path d="M4 13h8L25 6v20l-13-7H4zM12 19l3 8M28 11v10M8 13v6M12 13v6" stroke="currentColor" strokeWidth="1.4" strokeLinejoin="round"/></svg>;}
function Wave({active=false}:{active?:boolean}){return <div className={`signal-wave ${active?'is-speaking':''}`} aria-hidden="true">{Array.from({length:38},(_,i)=><i key={i} style={{height:`${10+Math.abs(Math.sin(i*1.2)*Math.cos(i*.3))*90}%`,animationDelay:`${i*-.085}s`}}/>)}</div>;}
function App(){
 const [initial]=useState(()=>{if(new URLSearchParams(window.location.search).get('profile')==='published'){const result=restorePublishedProfile();if(result.profile)return{profile:result.profile,notice:result.message};}return loadProfile();});
 const [profile,setProfile]=useState(initial.profile);
 const [notice,setNotice]=useState(initial.notice||'');
 const [profileRevision,setProfileRevision]=useState(0);
 const [theme,setTheme]=useState(()=>{try{return localStorage.getItem('herald-theme-v2')==='dark'?'dark':'light';}catch{return 'light';}});
 const tone:Tone='Measured & Regal',focus:Focus='Engineering';
 const heroVoice=useRef({held:false,pending:false});
 const [modal,setModal]=useState<'chat'|'artifact'|'editor'|null>(null);
 const [artifactId,setArtifactId]=useState<string|null>(null);
 const [unlocked,setUnlocked]=useState<Set<string>>(new Set());
 const [request,setRequest]=useState<{serial:number;artifactId:string}|null>(null);
 const requestSerial=useRef(0);
 const lenisRef=useRef<Lenis|null>(null);
 const speech=useSpeech();
 const [summonRequest,setSummonRequest]=useState<{serial:number;text:string;submit:boolean}|null>(null);
 const mic=useCouncilMic({open:modal==='chat',speaking:speech.speaking,onWake:text=>{if(modal===null)summon(text,!!text.trim());},onDismiss:()=>{if(modal==='chat')close();},onQuestion:text=>{if(modal==='chat')setSummonRequest({serial:++requestSerial.current,text,submit:true});}});
 const journalNav=useOffScreenJournal({scrollTo:top=>{if(lenisRef.current)lenisRef.current.scrollTo(top,{immediate:true,force:true});else window.scrollTo({top,behavior:'instant'});},onNavigate:()=>{heroVoice.current={held:false,pending:false};mic.holdEnd();speech.stop();setModal(null);}});
 useEffect(()=>{const frame=requestAnimationFrame(()=>{ScrollTrigger.refresh();lenisRef.current?.resize();});return()=>cancelAnimationFrame(frame);},[journalNav.journal]);
 const anyModal=modal!==null;
 const interactionLocked=anyModal;
 const selected=profile.projects.find(a=>a.id===artifactId)||null;
 const [sample,setSample]=useState(0);
 const sampleQuestions=['What are you most proud of?','Walk me through your hardest technical trade-off','What are you looking for next?'];
 const sampleScripts=[`${profile.name}. ${profile.projects[0].summary} ${profile.projects[0].outcomes}`,`${profile.projects[2].title}. ${profile.projects[2].architecture} ${profile.projects[2].lesson}`,`${profile.name}. ${profile.availability}`];
 useEffect(()=>{const url=new URL(window.location.href);if(url.searchParams.get('profile')==='published'){url.searchParams.delete('profile');window.history.replaceState(window.history.state,'',url.pathname+url.search+url.hash);}},[]);
 useEffect(()=>{document.documentElement.dataset.theme=theme;try{localStorage.setItem('herald-theme-v2',theme);}catch{}},[theme]);
 useEffect(()=>{
  const mm=gsap.matchMedia();
  mm.add('(prefers-reduced-motion:no-preference)',()=>{
   const lenis=new Lenis({duration:1.05,anchors:true,smoothWheel:true,prevent:node=>!!node.closest('[data-lenis-prevent]')});
   lenisRef.current=lenis;if(document.querySelector('dialog[open]'))lenis.stop();
   lenis.on('scroll',ScrollTrigger.update);const tick=(time:number)=>lenis.raf(time*1000);gsap.ticker.add(tick);
   gsap.utils.toArray<HTMLElement>('.reveal').forEach(el=>gsap.from(el,{y:28,opacity:0,duration:.8,ease:'power2.out',scrollTrigger:{trigger:el,start:'top 95%',once:true}}));
   return()=>{gsap.ticker.remove(tick);lenis.destroy();lenisRef.current=null;};
  });
  return()=>mm.revert();
 },[]);
 useEffect(()=>{if(!interactionLocked){lenisRef.current?.start();return;}lenisRef.current?.stop();const previous=document.body.style.overflow;document.body.style.overflow='hidden';return()=>{document.body.style.overflow=previous;};},[interactionLocked]);
 function summon(text='',submit=false){setSummonRequest({serial:++requestSerial.current,text,submit});changeModal('chat');}
 useEffect(()=>{const keydown=(event:KeyboardEvent)=>{if(event.defaultPrevented||event.repeat)return;const target=event.target;const editable=target instanceof Element&&!!target.closest('input,textarea,select,[contenteditable]:not([contenteditable="false"]),[role="textbox"],[role="combobox"]');const seed=summonKey(event,editable,modal!==null);if(seed!==null){event.preventDefault();summon(seed);}};window.addEventListener('keydown',keydown);return()=>window.removeEventListener('keydown',keydown);},[modal]);
 function changeModal(next:'chat'|'artifact'|'editor'|null){if(next!=='chat'){heroVoice.current={held:false,pending:false};mic.holdEnd();}speech.stop();setModal(next);}
 function close(){heroVoice.current={held:false,pending:false};mic.holdEnd();speech.stop();setModal(null);}

 function startHeroVoice(held=false){heroVoice.current={held,pending:true};speech.stop();summon();}
 function endHeroVoice(){heroVoice.current={held:false,pending:false};mic.holdEnd();}
 useEffect(()=>{if(modal==='chat'&&heroVoice.current.pending){heroVoice.current.pending=false;mic.holdStart();}},[modal,mic.holdStart]);
 useEffect(()=>{
  const down=(event:KeyboardEvent)=>{if(modal!==null||event.defaultPrevented||event.repeat||event.code!=='Space'||event.ctrlKey||event.metaKey||event.altKey||event.isComposing)return;if(event.target instanceof Element&&event.target.closest('input,textarea,select,button,a,summary,[contenteditable],[role="button"]'))return;event.preventDefault();startHeroVoice(true);};
  const up=(event:KeyboardEvent)=>{if(event.code==='Space'&&heroVoice.current.held){event.preventDefault();endHeroVoice();}};
  const blur=()=>{if(heroVoice.current.held)endHeroVoice();};
  window.addEventListener('keydown',down);window.addEventListener('keyup',up);window.addEventListener('blur',blur);
  return()=>{window.removeEventListener('keydown',down);window.removeEventListener('keyup',up);window.removeEventListener('blur',blur);};
 },[modal,mic.holdEnd]);
 function showArtifact(id:string){HeraldBus.visitArtifact(id);setArtifactId(id);changeModal('artifact');}
 function askArtifact(id:string){speech.stop();setRequest({serial:++requestSerial.current,artifactId:id});changeModal('chat');}
 function loadPublished(){const result=restorePublishedProfile();if(!result.profile){setNotice(result.message);return;}saveIdentity(result.profile);setNotice(result.message);}
 function saveIdentity(next:Profile){const valid=validateProfile(next);if(!valid)return{ok:false,message:'Please complete all required identity and artifact fields.'};speech.stop();HeraldBus.reset();setProfile(valid);setProfileRevision(r=>r+1);setUnlocked(new Set());setRequest(null);setSummonRequest(null);const result=persistProfile(valid);setNotice(result.ok?'':result.message);return result;}
 function samplePlay(index:number){setSample(index);if(speech.activeKey===`sample-${index}`){speech.stop();return;}speech.speak(sampleScripts[index],{key:`sample-${index}`,tone});}
 const contactLinks=<div className="profile-links">{profile.contacts?.email&&<a href={`mailto:${profile.contacts.email}`}>Email<ArrowUpRight size={11}/></a>}{profile.contacts?.linkedin&&<a href={profile.contacts.linkedin} target="_blank" rel="noreferrer">LinkedIn<ArrowUpRight size={11}/></a>}{profile.contacts?.github&&<a href={profile.contacts.github} target="_blank" rel="noreferrer">GitHub<ArrowUpRight size={11}/></a>}</div>;
 const automaticVoice=()=>speech.setEnabled(!speech.enabled);
 const themeToggle=()=>setTheme(t=>t==='light'?'dark':'light');
 const utilities=(footer=false)=><div className={`utility-strip ${footer?'footer-utilities':''}`}><button onClick={themeToggle} aria-label={`Switch to ${theme==='light'?'dark':'light'} theme`}>{theme==='light'?<Moon size={14}/>:<Sun size={14}/>}<span>{theme==='light'?'Light':'Dark'}</span></button><span className="utility-divider"/><button onClick={automaticVoice} aria-pressed={speech.enabled}>{speech.enabled?<Volume2 size={15}/>:<VolumeX size={15}/>}<span>Voice {speech.enabled?'on':'off'}</span></button><span className="utility-divider"/><button onClick={()=>changeModal('editor')}><SlidersHorizontal size={13}/><span>Customize Identity</span></button><span className="utility-divider"/><button onClick={()=>mic.setAmbient(!mic.ambient)} aria-pressed={mic.ambient}><Mic size={13}/><span>Hey wake {mic.ambient?'on':'off'}</span></button></div>;
 return <><div className="herald-site"><div className="portfolio-surface" hidden={journalNav.journal!==null}><a className="skip-link" href="#main-content">Skip to content</a><header className="site-header"><a className="brand" href="#doorman" aria-label="Herald home"><Mark/><span>Herald</span></a><nav aria-label="Main navigation"><a href="#doorman">Doorman</a><a href="#chapters">Chapters</a><a href="#artifacts">Projects</a><a href="#ledger">Ledger</a></nav><span className="header-archive">{profile.location.toUpperCase()} · MS CS ’27</span><AcousticHairline disabled={interactionLocked} onSummon={()=>summon()}/></header>
 <main id="main-content"><section className="hero" id="doorman"><AcousticField speaking={speech.speaking}/><div className="hero-topline mono"><span>A PERSONAL PRESENCE, REIMAGINED</span><span>PORTFOLIO / VOL. 001</span></div><div className="hero-grid"><div className="hero-copy"><div className="owner-line mono"><span className="small-cross">+</span>{profile.name.toUpperCase()}<span> / </span>{profile.role}</div><h1>Don’t read<br/>a résumé.<br/><em>Ask the Herald.</em></h1><p className="hero-subtitle">{profile.heroSubtitle || `${profile.name} — ${profile.role}.`}</p><p className="hero-philosophy">Why make people read about you when they can talk to someone who knows everything about you?</p><div className="hero-actions"><a className="text-button" href="#artifacts">Enter Exhibition<ArrowDown size={16}/></a></div>{utilities()}<p className="hero-availability mono">{profile.location} <span>·</span> {profile.isSample?'FICTIONAL SAMPLE — EDIT TO MAKE IT YOURS':profile.availability}</p>{contactLinks}</div><div className="hero-presence"><VisitorIdentity profile={profile} speaking={speech.speaking} listening={mic.listening} onAsk={()=>startHeroVoice()} onHoldStart={()=>startHeroVoice(true)} onHoldEnd={endHeroVoice} onPrompt={question=>summon(question,true)}/></div></div><div className="hero-bottom mono"><a href="#chapters">SCROLL TO GET ACQUAINTED<ArrowDown size={12}/></a><span>LESS BROADCAST. MORE UNDERSTANDING.</span></div></section>
 <Chapters profile={profile} onNavigate={top=>{if(lenisRef.current)lenisRef.current.scrollTo(top,{duration:.8,force:true});else window.scrollTo({top,behavior:'smooth'});}}/>
 <section className="artifacts section-space" id="artifacts"><div className="section-rule mono"><span>02 — THE EXHIBITION</span><span>SELECTED WORK / {profile.projects.length.toString().padStart(2,'0')} ARTIFACTS</span></div><div className="section-heading reveal"><h2>Objects of thought.<br/><em>Evidence of practice.</em></h2><p>Every project has a story.<br/>Open one. Go beneath the surface.</p></div>{hasLegacyDemoProjects(profile)&&<aside className="profile-refresh" role="status"><div><strong>An older saved demo is active.</strong><p>Load Kirtan’s latest six projects and detailed concept notes.</p></div><button type="button" onClick={loadPublished}>Load latest portfolio ↗</button></aside>}<div className="artifact-grid">{profile.projects.map((artifact,i)=><button className={`artifact-card artifact-card-${i%4+1} reveal`} key={artifact.id} onClick={()=>showArtifact(artifact.id)} aria-label={`Explore Artifact 0${i+1}: ${artifact.title}`}><div className={`artifact-visual artifact-visual-${i%4+1}`}><ProjectStudy artifact={artifact} preview/><span className="artifact-number mono">0{i+1}</span><span className="artifact-open"><ArrowUpRight size={20}/></span><span className="artifact-visual-label mono">{['GENES → ATTENTION → STATE','A QUERY BEYOND THE CONNECTION','SHARED PREFIX · OPEN QUESTIONS','EVIDENCE BEFORE SIGNAL','AUTHENTICATED INFERENCE','RESEARCH → PREP → WORKFLOW'][i]}</span></div><div className="artifact-caption"><div><span className="mono">0{i+1}</span><h3>{artifact.title}</h3></div><span className="artifact-meta mono">{artifact.category} · {artifact.year} · {artifact.metric}</span><p>{artifact.summary}</p>{artifact.status&&<span className="artifact-status mono">{artifact.status}</span>}<span className="artifact-vault-status mono">{unlocked.has(artifact.id)?<><Check size={11}/>VAULT NOTES REVEALED</>:<>DEEP NOTES AVAILABLE THROUGH HERALD<Plus size={11}/></>}</span></div></button>)}</div><div className="exhibition-bottom mono"><span>CONTEXT LIVES IN THE CONVERSATION.</span><button onClick={()=>changeModal('chat')}>ASK HERALD ABOUT THE WORK<ArrowUpRight size={13}/></button></div></section>
 <section className="ledger-section section-space" id="ledger"><div className="section-rule mono"><span>03 — THE TRANSPARENCY LEDGER</span><span>{profile.isSample?'ILLUSTRATIVE SAMPLE RECORD':'OWNER-PROVIDED RECORD'}</span></div><div className="section-heading reveal"><h2>A clear record.<br/><em>Nothing between the lines.</em></h2><p>{profile.bio}</p></div><div className="ledger-table-wrap reveal"><table className="ledger-table"><thead><tr><th>PERIOD</th><th>ROLE / PRACTICE</th><th>CONCRETE OUTCOME</th></tr></thead><tbody>{profile.career.map(c=><tr key={c.id}><td>{c.years}</td><td><strong>{c.role}</strong><span>{c.company}</span></td><td>{c.outcome}</td></tr>)}</tbody></table></div><ProductionProofStrip profile={profile} onAsk={question=>summon(question,true)} onNarrate={speech.supported?text=>speech.speak(text,{key:'production-proof',tone}):undefined} onStopNarration={speech.stop}/><TransparencyLedger profile={profile}/><div className="anatomy-grid"><article className="voice-anatomy reveal"><div className="anatomy-top mono"><span>01 / THE VOICE</span><span>{speech.speaking&&speech.activeKey?.startsWith('sample')?'SPEAKING':'READY WHEN YOU ARE'}</span></div><h3>Hear the thinking.</h3><p>Three questions. A more human introduction.</p><div className="sample-player"><button className="play-button" onClick={()=>samplePlay(sample)} aria-label={speech.activeKey===`sample-${sample}`?'Stop voice sample':'Play voice sample'}>{speech.activeKey===`sample-${sample}`?<Square size={17}/>:<Play size={18}/>}</button><Wave active={speech.speaking&&speech.activeKey===`sample-${sample}`}/></div><p className="speech-caption" aria-live="off">“{speech.activeKey===`sample-${sample}`?speech.caption:sampleScripts[sample]}”</p><div className="sample-questions">{sampleQuestions.map((q,i)=><button key={q} onClick={()=>samplePlay(i)} aria-pressed={speech.activeKey===`sample-${i}`}>{q}<ArrowUpRight size={14}/></button>)}</div>{!speech.supported&&<p className="mono speech-note">VOICE UNAVAILABLE · FULL TEXT ABOVE</p>}</article><article className="sphere-anatomy reveal"><div className="anatomy-top mono"><span>02 / THE RESONANCE</span><span>VOICE + TEXT</span></div><h3>Presence, given form.</h3><div className="wire-stage"><WireSphere speaking={speech.speaking}/></div><div className="telemetry"><div><strong>Sub-400ms</strong><span className="mono">TURN-TAKING / DESIGN TARGET</span></div><div><strong>100%</strong><span className="mono">GROUNDED IN SAVED PROFILE</span></div></div><p className="mono telemetry-note">SCRIPTED DEMO · NO LIVE MODEL OR MEASURED LATENCY</p></article></div></section>
 <section className="persona-section section-space" id="studio"><div className="section-rule mono"><span>04 — THE VOICE STUDIO</span><span>ONE STORY. ONE CONVERSATION.</span></div><div className="persona-grid"><div className="persona-preview reveal"><div className="mono preview-top"><span>HERALD / VOICE STUDIO</span><span>FIG. 02</span></div><div className="studio-crest"><Crest small speaking={speech.speaking}/></div><div className="opening-script"><span className="mono">OPENING PROCLAMATION</span><p key={`${profileRevision}`}>“{proclamation(tone,focus,profile)}”</p><div className="mono"><span>ONE CONVERSATION</span><span>VOICE + TEXT</span></div></div></div><div className="persona-controls reveal"><h2>Your story.<br/><em>Ready to be heard.</em></h2><p>One voice for the work, the ideas, and the person behind them.<br/>Ask a question or explore at your own pace.</p><dl className="persona-specs"><div><dt>Memory</dt><dd>Your projects, writing & career</dd></div><div><dt>Conversation</dt><dd>Voice, text & contextual follow-ups</dd></div><div><dt>Identity</dt><dd>Editable. Saved in this browser.</dd></div></dl><button className="primary-button full-width" onClick={()=>changeModal('chat')}>Test this Herald<ArrowUpRight size={18}/></button><button className="identity-text-button" onClick={()=>changeModal('editor')}>Make this story yours<SlidersHorizontal size={14}/></button></div></div></section>
 <Suspense fallback={<section className="section-space" aria-label="Off-Screen · Personal Craft"><p className="mono">OFF-SCREEN · PERSONAL CRAFT</p></section>}><PersonalCraft profile={profile} paused={journalNav.journal!==null} onNavigate={journalNav.open} onNarrate={speech.supported?(text,key)=>speech.speak(text,{key,tone}):undefined} onStopNarration={speech.stop} speaking={speech.speaking} activeVoice={speech.activeKey} onQuestion={question=>summon(question,true)}/></Suspense>
 <RavenColophon profile={profile}/></main>
 <footer className="site-footer"><div className="footer-top"><a className="brand" href="#doorman"><Mark/><span>Herald</span></a><p>Your story, spoken.</p>{contactLinks}{utilities(true)}</div><div className="footer-bottom mono"><span>© 2026 HERALD</span><span>{profile.isSample?'FICTIONAL SAMPLE PORTFOLIO':'OWNER-PROVIDED PORTFOLIO'} · BROWSER VOICE + SCRIPTED CONVERSATION</span><a href="#doorman">BACK TO THE THRESHOLD<ArrowUpRight size={12}/></a></div>{notice&&<p className="storage-notice" role="status">{notice}</p>}{speech.error&&<p className="storage-notice" role="status">{speech.error}</p>}</footer>
 </div>
 {journalNav.journal&&<OffScreenJournalPage hobby={journalNav.journal} theme={theme} onBack={journalNav.back} onTheme={themeToggle} onNarrate={speech.supported?(text,key)=>speech.speak(text,{key,tone}):undefined} onStopNarration={speech.stop} speaking={speech.speaking} activeVoice={speech.activeKey}/>}
 <ArtifactModal artifact={modal==='artifact'?selected:null} unlocked={selected?unlocked.has(selected.id):false} onClose={close} onUnlock={askArtifact} onAsk={askArtifact} speech={speech}/>
 <IdentityEditor open={modal==='editor'} profile={profile} onClose={close} onSave={saveIdentity}/>
 <ConversationDrawer key={profileRevision} open={modal==='chat'} onClose={close} tone={tone} focus={focus} profile={profile} speech={speech} onUnlock={id=>setUnlocked(current=>new Set([...current,id]))} onArtifact={showArtifact} request={request} summonRequest={summonRequest} mic={mic}/>
 </div></>;
}
export default App;
