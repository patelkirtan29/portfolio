import type {JournalPhoto} from '../../data/offScreenJournal';
type Props={photo?:JournalPhoto;label?:string;aspect?:number|string;className?:string};
export default function PhotoFrame({photo,label='Journal photograph',aspect,className=''}:Props){
 return <figure className={`journal-photo ${className}`}><div style={{aspectRatio:aspect||photo?.aspect||'4/3'}}>{photo?.src?<img src={photo.src} alt={photo.caption||label} loading="lazy"/>:<div className="journal-photo-empty"><span aria-hidden="true">+</span><strong>{label}</strong><small>Add photo in offScreenJournal.ts</small></div>}</div>{photo?.caption&&<figcaption>{photo.caption}</figcaption>}</figure>;
}
