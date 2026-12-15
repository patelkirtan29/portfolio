import { useEffect, useId, useRef, useState } from 'react';
import { hikes, hikingSummary, movementLogs } from '../../data/offScreenJournal';
import JournalArt from './JournalArt';
import PhotoFrame from './PhotoFrame';
import './movement-trails.css';

type MovementMode = 'Walk Break' | 'Running Habit';

/** Sound exists only after an explicit click, and is disposed whenever the scene leaves view. */
function useCadence(mode: MovementMode) {
  const scene = useRef<HTMLDivElement>(null);
  const context = useRef<AudioContext | null>(null);
  const voices = useRef(new Set<OscillatorNode>());
  const gains = useRef(new Set<GainNode>());
  const [enabled, setEnabled] = useState(false);
  const [available, setAvailable] = useState(true);

  function dispose() {
    for (const voice of voices.current) {
      try { voice.stop(); } catch { /* A completed tone has already stopped. */ }
      voice.disconnect();
    }
    voices.current.clear();
    for (const gain of gains.current) gain.disconnect();
    gains.current.clear();
    const current = context.current;
    context.current = null;
    if (current && current.state !== 'closed') void current.close().catch(() => {});
  }

  useEffect(() => {
    const preference = window.matchMedia('(prefers-reduced-motion: reduce)');
    const stop = () => { setEnabled(false); dispose(); };
    const updatePreference = () => {
      setAvailable(!preference.matches && typeof window.AudioContext !== 'undefined');
      if (preference.matches) stop();
    };
    const visibility = () => { if (document.hidden) stop(); };
    const observer = typeof IntersectionObserver === 'undefined' ? null : new IntersectionObserver(
      ([entry]) => { if (!entry.isIntersecting) stop(); }, { threshold: 0 },
    );
    if (scene.current) observer?.observe(scene.current);
    updatePreference();
    preference.addEventListener('change', updatePreference);
    document.addEventListener('visibilitychange', visibility);
    return () => {
      observer?.disconnect();
      preference.removeEventListener('change', updatePreference);
      document.removeEventListener('visibilitychange', visibility);
      dispose();
    };
  }, []);

  useEffect(() => {
    if (!enabled) return;
    const pulse = () => {
      const current = context.current;
      if (!current || current.state !== 'running' || document.hidden) return;
      const oscillator = current.createOscillator();
      const gain = current.createGain();
      voices.current.add(oscillator);
      gains.current.add(gain);
      oscillator.type = 'sine';
      oscillator.frequency.value = mode === 'Walk Break' ? 180 : 230;
      gain.gain.setValueAtTime(0, current.currentTime);
      gain.gain.linearRampToValueAtTime(0.035, current.currentTime + 0.008);
      gain.gain.exponentialRampToValueAtTime(0.0001, current.currentTime + 0.11);
      oscillator.connect(gain);
      gain.connect(current.destination);
      oscillator.onended = () => {
        oscillator.disconnect(); gain.disconnect();
        voices.current.delete(oscillator); gains.current.delete(gain);
      };
      oscillator.start();
      oscillator.stop(current.currentTime + 0.12);
    };
    const timer = window.setInterval(pulse, mode === 'Walk Break' ? 780 : 440);
    return () => window.clearInterval(timer);
  }, [enabled, mode]);

  async function toggle() {
    if (enabled) { setEnabled(false); dispose(); return; }
    if (context.current) return;
    if (!available || document.hidden || window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;
    try {
      const current = new window.AudioContext();
      context.current = current;
      await current.resume();
      if (context.current === current && !document.hidden) setEnabled(true);
    } catch { dispose(); setEnabled(false); setAvailable(false); }
  }

  return { scene, enabled, available, toggle };
}

export function MovementJournal() {
  const [mode, setMode] = useState<MovementMode>('Walk Break');
  const cadence = useCadence(mode);
  const logs = movementLogs.filter(log => log.mode === mode);
  const walking = mode === 'Walk Break';

  return <div className="mt-journal movement-journal" data-mode={walking ? 'walk' : 'run'}>
    <section className="mt-opening">
      <p className="mt-eyebrow">A CHANGE OF PACE / MOVEMENT JOURNAL</p>
      <h2>A little movement.<br /><em>A different rhythm.</em></h2>
      <p>Walking is my daily break from routine. Running is a newer habit, and one that has been helping a lot.</p>
    </section>

    <section className="mt-movement-scene" ref={cadence.scene} aria-label="Movement rhythm">
      <div className="mt-mode-switch" role="group" aria-label="Choose a movement rhythm">
        <button type="button" aria-pressed={walking} onClick={() => setMode('Walk Break')}>Walk break <span>Routine reset</span></button>
        <button type="button" aria-pressed={!walking} onClick={() => setMode('Running Habit')}>Running habit <span>Finding a rhythm</span></button>
      </div>
      <div className="mt-movement-art"><JournalArt hobby="movement" large movementMode={mode} /></div>
      <div className="mt-scene-caption">
        <div><span className="mt-rhythm-dot" aria-hidden="true" /><span>{walking ? 'Space between the everyday.' : 'A habit, still taking shape.'}</span></div>
        <button className="mt-audio-button" type="button" aria-pressed={cadence.enabled} disabled={!cadence.available} onClick={() => void cadence.toggle()}>
          Cadence sound: {cadence.enabled ? 'on' : 'off'} <span aria-hidden="true">{cadence.enabled ? '◉' : '○'}</span>
        </button>
      </div>
      <p className="mt-small-note">An illustrative rhythm, with optional quiet sound. Sound starts only when enabled and stops when this scene leaves view.{!cadence.available && ' Sound is unavailable while reduced motion is preferred or audio is unsupported.'}</p>
    </section>

    <section className="mt-log-section" aria-label="Movement entries">
      <div className="mt-section-heading"><div><p className="mt-eyebrow">NOTES IN MOTION</p><h3>{walking ? 'The daily reset.' : 'The running pages.'}</h3></div><span className="mt-metric">{logs.length.toString().padStart(2, '0')} entries</span></div>
      <div className="mt-entry-grid">
        {logs.length ? logs.map(log => <article className="mt-entry" key={log.id}>
          <PhotoFrame photo={log.photo} label="A moment from this outing" aspect={1} />
          <div className="mt-entry-copy"><p className="mt-eyebrow">{log.mode}</p><h4>{log.routeTitle || 'An outing, ready for a name'}</h4><p className="mt-metric">{log.distanceOrDuration || 'Distance / duration not recorded'}</p><p>{log.reflection || 'A reflection has not been recorded yet.'}</p></div>
        </article>) : <>
          <article className="mt-entry mt-empty-entry"><PhotoFrame label={walking ? 'A photograph from a future walk' : 'A photograph from a future run'} aspect={1} /><div className="mt-entry-copy"><p className="mt-eyebrow">AN OPEN PAGE</p><h4>{walking ? 'The next walk belongs here.' : 'Room for the next run.'}</h4><p>A route, a moment, a thought on the way back. No outings have been recorded in this journal yet.</p></div></article>
          <article className="mt-entry mt-entry-prompt"><span className="mt-prompt-mark" aria-hidden="true">↗</span><p className="mt-eyebrow">A NOTE TO COME BACK TO</p><h4>{walking ? 'What caught your eye along the way?' : 'What made you want to head out again?'}</h4><p>Future entries can hold a route title, distance or duration, a reflection, and a photograph.</p></article>
        </>}
      </div>
    </section>
  </div>;
}

const formatElevation = (value: number) => `${value.toLocaleString('en-US')} ft`;

export function TrailsJournal() {
  const [elevation, setElevation] = useState(hikingSummary.averageElevationFt);
  const sliderId = useId();
  const reliefId = useId().replace(/:/g, '');
  const average = hikingSummary.averageElevationFt;
  const highest = hikingSummary.highestElevationFt;
  const context = elevation < average - 500 ? 'Below the supplied average' : elevation <= average + 500 ? 'Around the supplied average' : 'Towards the highest climb';
  const markerY = 332 - elevation / highest * 260;

  return <div className="mt-journal trails-journal">
    <section className="mt-opening"><p className="mt-eyebrow">ABOVE THE EVERYDAY / TRAIL JOURNAL</p><h2>A change<br /><em>in perspective.</em></h2><p>Multiple hikes, averaging around 5,000 ft. The highest climb so far reached 15,000 ft. A few numbers; a much wider view.</p></section>

    <section className="mt-elevation-explorer" aria-label="Explore the recorded elevation context">
      <div className="mt-elevation-title"><div><p className="mt-eyebrow">THE ELEVATION STUDY</p><label htmlFor={sliderId}>Move through the contours.</label></div><output htmlFor={sliderId} className="mt-elevation-output">{formatElevation(elevation)}</output></div>
      <div className="mt-relief">
        <div className="mt-relief-art" aria-hidden="true"><JournalArt hobby="trails" large elevation={elevation} /></div>
        <svg className="mt-contour-overlay" viewBox="0 0 1000 400" role="img" aria-label={`Illustrative contour relief at ${formatElevation(elevation)}. This is not an actual mountain map.`}>
          <defs><linearGradient id={reliefId} x1="0" y1="0" x2="0" y2="1"><stop offset="0" stopColor="#059669" stopOpacity=".2" /><stop offset="1" stopColor="#22d3ee" stopOpacity=".03" /></linearGradient></defs>
          <path d="M0 355 Q110 315 185 290 T350 235 T530 165 T690 100 Q730 20 780 70 T1000 230 L1000 400H0Z" fill={`url(#${reliefId})`} />
          {[0, 1, 2, 3, 4].map(index => <path key={index} d="M-50 345 Q100 295 200 280 T400 205 Q510 230 620 110 T800 90 T1050 215" transform={`translate(0 ${index * 25})`} fill="none" stroke="currentColor" strokeWidth="1" opacity={0.45 - index * 0.06} />)}
          <line x1="42" x2="958" y1={markerY} y2={markerY} stroke="#f07859" strokeWidth="1.5" strokeDasharray="4 7" />
          <circle cx="925" cy={markerY} r="6" fill="#f07859" />
        </svg>
        <span className="mt-relief-caption">An impression of altitude.<br />Visual context, not an actual mountain map.</span>
      </div>
      <div className="mt-elevation-controls"><input id={sliderId} type="range" min={0} max={highest} step={100} value={elevation} onChange={event => setElevation(Number(event.target.value))} aria-valuetext={`${formatElevation(elevation)}. ${context}.`} /><div className="mt-elevation-ticks"><span>0 ft</span><span>{formatElevation(average)}<small>supplied average</small></span><span>{formatElevation(highest)}<small>highest climb</small></span></div><p className="mt-context" aria-live="polite">{context}</p></div>
    </section>

    <section className="mt-log-section" aria-label="Recorded hikes"><div className="mt-section-heading"><div><p className="mt-eyebrow">THE SUMMIT NOTES</p><h3>Places that stay with you.</h3></div><p className="mt-small-note">Nearby recorded elevations are highlighted as you explore.</p></div>
      <div className="mt-hike-list">{hikes.map(hike => {
        const near = Math.abs(hike.elevationFt - elevation) <= 1000;
        return <article key={hike.id} className="mt-hike-card" data-highlighted={near}>
          <header><div><p className="mt-eyebrow">{near ? 'NEAR YOUR SELECTED ELEVATION' : 'RECORDED CLIMB'}</p><h4>{hike.peakName || (hike.elevationFt === highest ? 'Highest climb · name not recorded' : 'Peak name not recorded')}</h4></div><span className="mt-hike-height">{formatElevation(hike.elevationFt)}</span></header>
          <div className="mt-hike-notes"><p>{hike.summitNote || 'A summit note has not been recorded yet.'}</p>{hike.averageContext && <p>{hike.averageContext}</p>}<p className="mt-metric">{hike.date || 'Date not recorded'}</p>{typeof hike.elevationGainFt==='number'&&Number.isFinite(hike.elevationGainFt)&&hike.elevationGainFt>=0&&<p className="mt-metric">Elevation gain: {formatElevation(hike.elevationGainFt)}</p>}</div>
          <div className="mt-trail-gallery">{hike.trailPhotos.length ? hike.trailPhotos.map((photo, index) => <PhotoFrame key={`${photo.src}-${index}`} photo={photo} aspect="4/3" />) : <PhotoFrame label="A trail photograph belongs here" aspect="4/3" />}</div>
        </article>;
      })}</div>
    </section>
  </div>;
}
