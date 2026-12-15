import { useEffect, useRef, useState } from 'react';
import { gsap } from 'gsap';
import { recipes, showsAndVideos, wines, type Wine } from '../../data/offScreenJournal';
import PhotoFrame from './PhotoFrame';
import './kitchen-cellar.css';

export function KitchenJournal() {
  const [category, setCategory] = useState<'Italian Classic' | 'Indian Dessert'>('Italian Classic');
  const [recipeId, setRecipeId] = useState('');
  const [tab, setTab] = useState<'ingredients' | 'steps'>('ingredients');
  const [step, setStep] = useState(0);
  const choices = recipes.filter(recipe => recipe.category === category);
  const recipe = choices.find(entry => entry.id === recipeId) ?? choices[0];
  const selectedStep = Math.min(step, Math.max(0, (recipe?.steps.length ?? 0) - 1));
  const setSelection = (value: typeof category) => { setCategory(value); setRecipeId(''); setStep(0); };
  return <div className="kj-journal">
    <section className="kj-intro">
      <div><p className="kj-kicker">AT HOME, AT THE TABLE</p><h2>A little flour.<br />A lot of <em>curiosity.</em></h2><p className="kj-lede">Italian classics, especially pasta. The sweetness of Indian desserts. And the pleasure of making something with my hands.</p></div>
      <div className="kj-intro-art" aria-hidden="true"><svg viewBox="0 0 360 260" fill="none"><ellipse cx="180" cy="144" rx="117" ry="88" stroke="currentColor" strokeWidth="2"/><ellipse cx="180" cy="144" rx="90" ry="65" stroke="currentColor" opacity=".3"/><path d="M130 141c-20-41 72-68 78-25s-81 28-48 62 91-17 43-40-61 39-18 48m-27-74c-23 35 48 68 66 29m-86 18c20-24 59 6 66-30" stroke="currentColor" strokeWidth="6" strokeLinecap="round"/><path d="M36 66v142m-12-142v42q12 20 24 0V66m269 0v142m0-142q-30 38 0 70" stroke="currentColor" strokeWidth="3" strokeLinecap="round"/><path d="m221 73 11-20 13 20-14 10Z" fill="currentColor" opacity=".6"/></svg><span>PASTA · DESSERTS · CURIOSITY</span></div>
    </section>
    <section className="kj-pass-section" aria-labelledby="kj-pass-title">
      <div className="kj-section-heading"><div><p className="kj-kicker">01 / THE KITCHEN PASS</p><h3 id="kj-pass-title">From the counter.</h3></div><p>A place for recipes, small discoveries,<br />and notes for the next time.</p></div>
      <div className="kj-pass-layout"><div className="kj-pass-aside"><span className="kj-handnote">Something savory.<br />Something sweet.</span><div className="kj-category" aria-label="Recipe category">{(['Italian Classic', 'Indian Dessert'] as const).map(value => <button type="button" aria-pressed={category === value} key={value} onClick={() => setSelection(value)}>{value}<span aria-hidden="true">↗</span></button>)}</div><p>Recipes find their home here as I record them. The details come from the cooking.</p></div>
        <article className="kj-ticket"><header><div><p className="kj-kicker">KITCHEN PASS / {category === 'Italian Classic' ? 'PASTA' : 'DESSERT'}</p><h4>{recipe?.title ?? 'The next good thing.'}</h4></div><span className="kj-ticket-stamp">{recipe ? 'ON THE PASS' : 'OPEN TICKET'}</span></header>
          {choices.length > 0 && <label className="kj-recipe-select">Choose a recipe<select value={recipe?.id ?? ''} onChange={event => { setRecipeId(event.target.value); setStep(0); }}>{choices.map(entry => <option key={entry.id} value={entry.id}>{entry.title}</option>)}</select></label>}
          {recipe?.prepTime && <p className="kj-prep">PREPARATION / {recipe.prepTime}</p>}
          {!!recipe?.flavorTags.length && <div className="kj-flavors">{recipe.flavorTags.map(tag => <span key={tag}>{tag}</span>)}</div>}
          <div className="kj-ticket-tabs" role="tablist" aria-label="Recipe details"><button type="button" role="tab" id="kj-ingredients-tab" aria-controls="kj-ticket-panel" aria-selected={tab === 'ingredients'} onClick={() => setTab('ingredients')}>Ingredients</button><button type="button" role="tab" id="kj-steps-tab" aria-controls="kj-ticket-panel" aria-selected={tab === 'steps'} onClick={() => setTab('steps')}>Technique & steps</button></div>
          <div id="kj-ticket-panel" className="kj-ticket-panel" role="tabpanel" aria-labelledby={tab === 'ingredients' ? 'kj-ingredients-tab' : 'kj-steps-tab'}>
            {!recipe ? <div className="kj-empty-ticket"><span aria-hidden="true">{tab === 'ingredients' ? '＋' : '↗'}</span><h5>{tab === 'ingredients' ? 'The ingredients are still to come.' : 'Every recipe starts somewhere.'}</h5><p>{tab === 'ingredients' ? 'No ingredients have been recorded yet.' : 'No technique or cooking steps have been recorded yet.'} Add a real recipe to <code>recipes</code> in <code>offScreenJournal.ts</code> to fill this ticket.</p></div> : tab === 'ingredients' ? recipe.ingredients.length ? <ul className="kj-ingredients">{recipe.ingredients.map((ingredient, index) => <li key={`${index}-${ingredient}`}>{ingredient}</li>)}</ul> : <p className="kj-unrecorded">Ingredients not recorded yet.</p> : recipe.steps.length ? <div className="kj-technique"><p className="kj-step-count">STEP {String(selectedStep + 1).padStart(2, '0')} / {String(recipe.steps.length).padStart(2, '0')}</p><p className="kj-current-step" aria-live="polite">{recipe.steps[selectedStep]}</p><label className="kj-step-range">Move through the method<input type="range" min={0} max={Math.max(0, recipe.steps.length - 1)} value={selectedStep} onChange={event => setStep(Number(event.target.value))} /></label><div className="kj-step-buttons"><button type="button" disabled={selectedStep === 0} onClick={() => setStep(selectedStep - 1)}>← Previous</button><button type="button" disabled={selectedStep === recipe.steps.length - 1} onClick={() => setStep(selectedStep + 1)}>Next →</button></div></div> : <p className="kj-unrecorded">Technique and steps not recorded yet.</p>}
          </div>
          <footer><span>{recipe?.notes ? 'COOK’S NOTE' : 'A NOTE FOR LATER'}</span><p>{recipe?.notes || 'Leave room for a small discovery.'}</p></footer>
        </article></div>
    </section>
    <section className="kj-gallery" aria-label="Kitchen photo journal">{recipes.some(entry => entry.photos.length) ? recipes.flatMap(entry => entry.photos.map((photo, index) => <div className="kj-gallery-item" key={`${entry.id}-${index}`}><PhotoFrame photo={photo} label={entry.title} aspect={photo.aspect ?? '4/3'} /><p className="kj-gallery-caption">{entry.title}</p></div>)) : <><div className="kj-gallery-item"><PhotoFrame label="Italian classics & pasta" aspect="4/3" /><p className="kj-gallery-caption"><span>01</span> Italian classics & pasta</p></div><div className="kj-gallery-item"><PhotoFrame label="Indian desserts" aspect="4/3" /><p className="kj-gallery-caption"><span>02</span> Indian desserts</p></div></>}</section>
    <section className="kj-watch" aria-labelledby="kj-watch-title"><div className="kj-section-heading"><div><p className="kj-kicker">02 / OFF THE STOVE</p><h3 id="kj-watch-title">A seat at someone<br />else’s kitchen.</h3></div><p>Food shows and videos.<br />Another way to stay curious.</p></div><div className="kj-watch-list">{showsAndVideos.map((show, index) => <article key={show.id}><span className="kj-watch-number">{String(index + 1).padStart(2, '0')}</span><div><p className="kj-kicker">{show.format}</p><h4>{show.title}</h4>{show.note && <p>{show.note}</p>}{show.favoriteHighlight && <blockquote>{show.favoriteHighlight}</blockquote>}</div><span className="kj-watch-mark" aria-hidden="true">↗</span></article>)}</div></section>
  </div>;
}

function TastingBar({ label, value }: { label: string; value: number | null }) {
  const fill = useRef<HTMLSpanElement>(null);
  const known = value !== null && Number.isFinite(value) && value >= 0 && value <= 5;
  useEffect(() => {
    const node = fill.current;
    if (!node || !known || value === null) return;
    const preference = window.matchMedia('(prefers-reduced-motion: reduce)');
    let animation: gsap.core.Tween | undefined;
    const animate = () => { animation?.kill(); if (preference.matches) gsap.set(node, { scaleX: value / 5 }); else animation = gsap.to(node, { scaleX: value / 5, duration: 1.2, ease: 'elastic.out(1, 0.65)', overwrite: true }); };
    animate(); preference.addEventListener('change', animate);
    return () => { animation?.kill(); preference.removeEventListener('change', animate); };
  }, [known, value]);
  return <div className="cj-score"><div><span>{label}</span><span>{known ? `${value} / 5` : 'Not recorded'}</span></div>{known && <div className="cj-score-track"><span ref={fill} /></div>}</div>;
}

function BottleEntry({ wine }: { wine: Wine }) {
  return <article className="cj-bottle"><PhotoFrame photo={wine.bottlePhoto} label={wine.name} aspect="3/4" /><div className="cj-bottle-copy"><p className="cj-kicker">{wine.region} / {wine.body}</p><h4>{wine.name}</h4>{wine.pastaPairing && <div className="cj-pairing"><span>AT THE TABLE</span><p>{wine.pastaPairing}</p></div>}{wine.tastingNote && <p className="cj-tasting-note">{wine.tastingNote}</p>}<div className="cj-scores"><TastingBar label="Tannin" value={wine.scores.tannin} /><TastingBar label="Acidity" value={wine.scores.acidity} /><TastingBar label="Finish" value={wine.scores.finish} /></div></div></article>;
}

export function CellarJournal() {
  const [region, setRegion] = useState<Wine['region']>('Napa Valley');
  const [bodyPosition, setBodyPosition] = useState(0);
  const body: Wine['body'] = bodyPosition < 50 ? 'Medium-Bodied' : 'Full-Bodied';
  const matching = wines.filter(wine => wine.region === region && wine.body === body);
  const angle = Math.PI - (bodyPosition / 100) * Math.PI;
  const dotX = 170 + 125 * Math.cos(angle);
  const dotY = 155 - 125 * Math.sin(angle);
  return <div className="cj-journal"><section className="cj-intro"><p className="cj-kicker">GLASS & FORK / A PERSONAL CELLAR</p><h2>Good company.<br />Pasta. <em>A glass of wine.</em></h2><p>Medium-bodied and full-bodied wines, with an interest in Napa Valley and Spain. A place to remember what makes it to the table.</p><div className="cj-rule"><span>NAPA VALLEY</span><span aria-hidden="true">✦</span><span>SPAIN</span></div></section>
    <section className="cj-explorer" aria-labelledby="cj-explorer-title"><div className="cj-explorer-copy"><p className="cj-kicker">01 / FIND THE MOOD</p><h3 id="cj-explorer-title">Somewhere between<br /><em>medium & full.</em></h3><p>Two regions I’m drawn to. A spectrum of body. Choose a starting point for the bottle notes.</p><div className="cj-region" aria-label="Wine region">{(['Napa Valley', 'Spain'] as const).map(value => <button type="button" key={value} aria-pressed={region === value} onClick={() => setRegion(value)}>{value}</button>)}</div></div><div className="cj-dial"><div className="cj-arc" aria-hidden="true"><svg viewBox="0 0 340 190"><defs><linearGradient id="cj-body-gradient"><stop stopColor="#c48b51"/><stop offset="1" stopColor="#9f2943"/></linearGradient></defs><path d="M45 155 A125 125 0 0 1 295 155" fill="none" stroke="currentColor" opacity=".12" strokeWidth="14"/><path d="M45 155 A125 125 0 0 1 295 155" fill="none" stroke="url(#cj-body-gradient)" strokeWidth="3"/><circle cx={dotX} cy={dotY} r="10" fill="currentColor" stroke="var(--cj-paper)" strokeWidth="4"/><path d="M150 95h40l-4 27q-16 19-32 0l-4-27Zm20 43v24m-13 0h26" fill="none" stroke="currentColor" strokeWidth="2"/></svg><span>{body === 'Medium-Bodied' ? 'MEDIUM' : 'FULL'}<small>BODY</small></span></div><label className="cj-body-label" htmlFor="cj-body-slider">Explore body<input id="cj-body-slider" type="range" min="0" max="100" value={bodyPosition} aria-valuetext={body} onChange={event => setBodyPosition(Number(event.target.value))} /></label><div className="cj-dial-labels"><span>Medium-bodied</span><span>Full-bodied</span></div></div></section>
    <section className="cj-catalog" aria-labelledby="cj-catalog-title"><div className="cj-catalog-heading"><div><p className="cj-kicker">02 / BOTTLE NOTES</p><h3 id="cj-catalog-title">The cellar journal.</h3></div><p className="cj-filter-status" aria-live="polite">{region}<span> / </span>{body}</p></div>{matching.length > 0 ? <div className="cj-bottles">{matching.map(wine => <BottleEntry key={wine.id} wine={wine} />)}</div> : <div className="cj-empty-catalog"><div className="cj-empty-symbol" aria-hidden="true">✦</div><p className="cj-kicker">ROOM FOR A GOOD MEMORY</p><h4>{wines.length ? 'No bottles recorded for this mood yet.' : 'The first bottle note is still to come.'}</h4><p>I enjoy wine alongside pasta. Specific bottles, pairings, and tasting notes will appear here when they’re recorded.</p><div className="cj-record-slots"><span>Bottle & region</span><span>Pasta pairing</span><span>Tasting notes</span></div><p className="cj-data-prompt">Add a real bottle to <code>wines</code> in <code>offScreenJournal.ts</code>. The journal will make room for it.</p></div>}</section>
    <aside className="cj-closing"><span aria-hidden="true">“</span><p>A place at the table.<br /><em>Room for a new favorite.</em></p><span className="cj-kicker">THE NOTES WILL FOLLOW.</span></aside>
  </div>;
}
