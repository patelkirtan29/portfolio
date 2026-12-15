import {useEffect,useState} from 'react';
import type {CSSProperties} from 'react';
import {hobbyInfo,type HobbySlug} from '../../data/offScreenJournal';
import {PERSONAL_CRAFT} from '../../lib/personalCraft';
import JournalArt from './JournalArt';
import {KitchenJournal,CellarJournal} from './KitchenCellarJournal';
import {MovementJournal,TrailsJournal} from './MovementTrailsJournal';
import './off-screen-journal.css';
type Props={hobby:HobbySlug;theme:string;onBack:()=>void;onTheme:()=>void;onNarrate?:(text:string,key:string)=>void;onStopNarration:()=>void;activeVoice:string|null;speaking:boolean};
export default function OffScreenJournalPage({hobby,theme,onBack,onTheme,onNarrate,onStopNarration,activeVoice,speaking}:Props){
 const info=hobbyInfo[hobby],story=PERSONAL_CRAFT[info.craftId].story,[spoken,setSpoken]=useState(false);
 const key=`journal-${hobby}`,active=speaking&&activeVoice===key;
 useEffect(()=>{setSpoken(false);return()=>onStopNarration();},[hobby,onStopNarration]);
 const ask=()=>{setSpoken(true);if(active)onStopNarration();else onNarrate?.(story,key);};
 return <main className={`offscreen-journal journal-${hobby}`} style={{'--journal-accent':info.accent} as CSSProperties}>
 <header className="journal-nav"><a href="/#personal-craft" onClick={event=>{if(event.button===0&&!event.metaKey&&!event.ctrlKey&&!event.shiftKey&&!event.altKey){event.preventDefault();onBack();}}}>← Back to Portfolio</a><span>OFF-SCREEN · {info.eyebrow}</span><div><button onClick={onTheme} aria-label={`Switch to ${theme==='dark'?'light':'dark'} theme`}>{theme==='dark'?'Light':'Dark'}</button><button className="journal-ask" onClick={ask}>{active?'Stop Herald':'Ask Herald'}</button></div></header>
 <div className="journal-page-content"><section className="journal-morph-surface" data-flip-id={`off-screen-${hobby}`} style={{viewTransitionName:'off-screen-journal'}}><div className="journal-introduction"><p className="journal-eyebrow">OFF-SCREEN · PERSONAL CRAFT</p><h1 tabIndex={-1}>{info.title}</h1><p>{info.intro}</p><small>A personal journal, with room for the next entry.</small></div><JournalArt hobby={hobby} large/></section>
 <div className="journal-spoken" aria-live="polite" aria-atomic="true">{spoken&&<><p>{story}</p>{!onNarrate&&<small>Voice is unavailable in this browser; the full answer is above.</small>}</>}</div>
 {hobby==='kitchen'?<KitchenJournal/>:hobby==='cellar'?<CellarJournal/>:hobby==='movement'?<MovementJournal/>:<TrailsJournal/>}
 <footer className="journal-footer"><span>HERALD / OFF-SCREEN NOTES</span><a href="/#personal-craft" onClick={event=>{if(event.button===0&&!event.metaKey&&!event.ctrlKey&&!event.shiftKey&&!event.altKey){event.preventDefault();onBack();}}}>Return to the portfolio</a></footer></div>
 </main>;
}
