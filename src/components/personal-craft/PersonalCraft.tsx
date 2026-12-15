import {useEffect,useRef,useState,type MouseEvent} from 'react';
import type {Profile} from '../../lib/profile';
import {PERSONAL_CRAFT,hasPersonalCraft} from '../../lib/personalCraft';
import {hobbyInfo,type HobbySlug} from '../../data/offScreenJournal';
import JournalArt from '../off-screen/JournalArt';
import './personal-craft.css';

const hobbies:HobbySlug[]=['kitchen','cellar','movement','trails'];
const notes:Record<HobbySlug,string[]>={kitchen:['Italian classics','Indian desserts','Food & curiosity'],cellar:['Napa Valley','Spain','Wine & pasta'],movement:['Walking breaks','A new running habit'],trails:['5,000 ft average','15,000 ft highest climb']};
type Props={profile:Profile;onNarrate?:(text:string,key:string)=>void;onStopNarration:()=>void;speaking:boolean;activeVoice:string|null;onQuestion:(question:string)=>void;onNavigate:(slug:HobbySlug,source:HTMLElement)=>void;paused?:boolean};
export default function PersonalCraft({profile,onNarrate,onStopNarration,speaking,activeVoice,onQuestion,onNavigate,paused=false}:Props){
 const [answer,setAnswer]=useState<HobbySlug|null>(null);
 const stopNarration=useRef(onStopNarration);stopNarration.current=onStopNarration;
 useEffect(()=>()=>stopNarration.current(),[]);
 if(!hasPersonalCraft(profile))return null;
 const navigate=(event:MouseEvent<HTMLAnchorElement>,slug:HobbySlug)=>{
  if(event.button!==0||event.metaKey||event.ctrlKey||event.shiftKey||event.altKey)return;
  const source=event.currentTarget.closest<HTMLElement>('[data-journal-card]');
  if(source){event.preventDefault();onNavigate(slug,source);}
 };
 const ask=(slug:HobbySlug)=>{const {craftId}=hobbyInfo[slug];setAnswer(slug);if(speaking&&activeVoice===`craft-${craftId}`){onStopNarration();return;}onNarrate?.(PERSONAL_CRAFT[craftId].story,`craft-${craftId}`);};
 return <section className="personal-craft section-space" id="personal-craft" aria-label="Off-Screen · Personal Craft">
  <div className="section-rule mono"><span>OFF-SCREEN · PERSONAL CRAFT</span><span>A LITTLE LIFE BEYOND THE WORK</span></div>
  <div className="section-heading craft-heading"><h2>Off-screen.<br/><em>Still making things.</em></h2><p>A kitchen, a table, a change of pace, a higher view. Step inside a few things I enjoy beyond the work.</p></div>
  <div className="craft-grid">{hobbies.map((slug,index)=>{const info=hobbyInfo[slug],craft=PERSONAL_CRAFT[info.craftId],isSpeaking=speaking&&activeVoice===`craft-${info.craftId}`;return <article className={`craft-card craft-${slug}`} data-flip-id={`off-screen-${slug}`} data-journal-card={slug} key={slug}>
   <a className="craft-card-link" href={`/off-screen/${slug}`} onClick={event=>navigate(event,slug)} aria-label={`Explore ${info.title}`}><span className="craft-sr-only">Explore {info.title}</span></a>
   <header><p className="craft-kicker"><span>0{index+1} / {info.eyebrow}</span><span className="craft-enter" aria-hidden="true">↗</span></p><h3>{info.title}</h3><p>{info.intro}</p></header>
   <JournalArt hobby={slug} paused={paused}/>
   <div className="craft-body"><div className="craft-tags">{notes[slug].map(note=><span key={note}>{note}</span>)}</div><div className="craft-card-footer"><span className="craft-explore">Open the journal <span aria-hidden="true">↗</span></span><button className="craft-ask" onClick={event=>{event.stopPropagation();ask(slug);}} aria-expanded={answer===slug} aria-controls={`craft-answer-${slug}`}>{isSpeaking?'Stop Herald':'Ask Herald'}<span aria-hidden="true">{isSpeaking?'■':'◉'}</span></button></div>
   <div id={`craft-answer-${slug}`} className="craft-readout" aria-live="polite" aria-atomic="true">{answer===slug&&<><p>{craft.story}</p>{!onNarrate&&<small>Voice is unavailable; read Herald’s answer here.</small>}<button className="craft-followup" onClick={event=>{event.stopPropagation();onQuestion(craft.question);}}>Continue with Herald <span aria-hidden="true">↗</span></button></>}</div></div>
  </article>;})}</div>
 </section>;
}
