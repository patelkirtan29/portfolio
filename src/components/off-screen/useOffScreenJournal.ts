import {useCallback,useEffect,useRef,useState} from 'react';
import {flushSync} from 'react-dom';
import {gsap} from 'gsap';
import {Flip} from 'gsap/Flip';
import {hobbyInfo,type HobbySlug} from '../../data/offScreenJournal';
gsap.registerPlugin(Flip);
const parse=(path:string):HobbySlug|null=>{const match=path.match(/^\/off-screen\/(kitchen|cellar|movement|trails)\/?$/);return match?match[1] as HobbySlug:null;};
type NativeTransition={finished:Promise<void>;skipTransition:()=>void};
type Options={scrollTo:(top:number)=>void;onNavigate:()=>void};
export function useOffScreenJournal(options:Options){
 const [journal,setJournal]=useState<HobbySlug|null>(()=>parse(window.location.pathname));
 const current=useRef(journal),latest=useRef(options);latest.current=options;
 const portfolioScroll=useRef(0),portfolioUrl=useRef(journal?'/#personal-craft':window.location.pathname+window.location.search+window.location.hash);
 const tween=useRef<gsap.core.Timeline|null>(null),native=useRef<NativeTransition|null>(null),generation=useRef(0),alive=useRef(true);
 const navigate=useCallback((next:HobbySlug|null,source?:HTMLElement,push=true)=>{
  if(current.current===next)return;
  const previous=current.current,slug=next||previous;if(!slug)return;
  latest.current.onNavigate();tween.current?.kill();native.current?.skipTransition();
  const ticket=++generation.current;
  if(next&&previous===null){portfolioScroll.current=window.scrollY;portfolioUrl.current=window.location.pathname+window.location.search+window.location.hash;}
  const card=document.querySelector<HTMLElement>(`[data-journal-card="${slug}"]`);
  const origin=source||(previous?document.querySelector<HTMLElement>('.journal-morph-surface'):card);
  const reduced=window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  const startTransition=(document as unknown as {startViewTransition?:(update:()=>void)=>NativeTransition}).startViewTransition;
  let changed=false;
  const update=()=>{
   if(!alive.current||ticket!==generation.current)return;
   changed=true;
   if(push){const url=next?`/off-screen/${next}`:portfolioUrl.current;window.history.pushState({...window.history.state,heraldJournal:next,portfolioScroll:portfolioScroll.current},'',url);}
   current.current=next;flushSync(()=>setJournal(next));
   latest.current.scrollTo(next?0:portfolioScroll.current);
  };
  const finish=()=>{if(!alive.current||ticket!==generation.current)return;if(card)card.style.viewTransitionName='';const focus=next?document.querySelector<HTMLElement>('.offscreen-journal h1'):card?.querySelector<HTMLElement>('a');focus?.focus({preventScroll:true});};
  if(!reduced&&startTransition){
   if(origin)origin.style.viewTransitionName='off-screen-journal';
   if(!next&&card)card.style.viewTransitionName='off-screen-journal';
   try{const transition=startTransition.call(document,update);native.current=transition;void transition.finished.then(finish,()=>{if(!changed)update();finish();});return;}catch{/* The existing GSAP path also handles browsers without native transitions. */}
  }
  const state=!reduced&&origin?Flip.getState(origin,{props:'borderRadius,backgroundColor'}):null;
  update();
  const destination=next?document.querySelector<HTMLElement>('.journal-morph-surface'):card;
  if(state&&destination)tween.current=Flip.from(state,{targets:destination,duration:.65,ease:'power3.inOut',scale:true,onComplete:finish});else finish();
 },[]);
 const open=useCallback((slug:HobbySlug,source:HTMLElement)=>navigate(slug,source),[navigate]);
 const back=useCallback(()=>{if(current.current&&history.state?.heraldJournal===current.current&&history.length>1)history.back();else navigate(null);},[navigate]);
 useEffect(()=>{alive.current=true;const prior=history.scrollRestoration;history.scrollRestoration='manual';const pop=()=>navigate(parse(window.location.pathname),undefined,false);window.addEventListener('popstate',pop);return()=>{alive.current=false;generation.current++;window.removeEventListener('popstate',pop);history.scrollRestoration=prior;tween.current?.kill();native.current?.skipTransition();};},[navigate]);
 useEffect(()=>{const title=journal?`${hobbyInfo[journal].title} — Off-Screen · Herald`:'Herald — Your story, spoken.';document.title=title;},[journal]);
 return {journal,open,back};
}
