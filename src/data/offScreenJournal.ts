/** Append real entries here; the journal layouts require no edits. Empty values stay unrecorded. */
export type HobbySlug='kitchen'|'cellar'|'movement'|'trails';
export type JournalPhoto={src:string;caption:string;aspect?:number|`${number}/${number}`};
export type Recipe={id:string;title:string;category:'Italian Classic'|'Indian Dessert';prepTime:string;flavorTags:string[];ingredients:string[];steps:string[];photos:JournalPhoto[];notes:string};
export type ShowOrVideo={id:string;title:string;format:'Reality Show'|'Food Video';favoriteHighlight:string;note:string};
export type Wine={id:string;name:string;region:'Napa Valley'|'Spain';body:'Medium-Bodied'|'Full-Bodied';pastaPairing:string;scores:{tannin:number|null;acidity:number|null;finish:number|null};bottlePhoto?:JournalPhoto;tastingNote:string};
export type MovementLog={id:string;mode:'Walk Break'|'Running Habit';routeTitle:string;distanceOrDuration:string;reflection:string;photo?:JournalPhoto};
export type Hike={id:string;peakName:string;elevationFt:number;elevationGainFt?:number;averageContext:string;date?:string;trailPhotos:{src:string;caption:string}[];summitNote:string};
export const recipes:Recipe[]=[];
export const showsAndVideos:ShowOrVideo[]=[
 {id:'masterchef',title:'MasterChef',format:'Reality Show',favoriteHighlight:'',note:'One of the culinary reality shows I watch.'},
 {id:'hells-kitchen',title:'Hell’s Kitchen',format:'Reality Show',favoriteHighlight:'',note:'Part of my food-show watch list.'},
 {id:'indian-cooking',title:'Indian cooking shows',format:'Reality Show',favoriteHighlight:'',note:'Alongside making Indian desserts.'},
 {id:'food-videos',title:'Food videos',format:'Food Video',favoriteHighlight:'',note:'Food videos are another part of this interest.'},
];
// No bottle names, vintages, numeric tasting scores or specific pairings have been supplied.
// Add scores on a 0–5 scale; null means not recorded, not zero.
export const wines:Wine[]=[];
export const movementLogs:MovementLog[]=[];
export const hikingSummary={averageElevationFt:5000,highestElevationFt:15000};
export const hikes:Hike[]=[
 {id:'highest-supplied-climb',peakName:'',elevationFt:15000,averageContext:'Across multiple hikes, the average is around 5,000 ft.',trailPhotos:[],summitNote:'My highest climb reached 15,000 ft. Peak name, date and route details have not been recorded here yet.'},
];
export const offScreenJournal={recipes,showsAndVideos,wines,movementLogs,hikes,hikingSummary};
export const hobbyInfo:Record<HobbySlug,{title:string;eyebrow:string;intro:string;accent:string;craftId:'culinary'|'wine'|'movement'|'hiking'}>={
 kitchen:{title:'Culinary Craft',eyebrow:'THE KITCHEN PASS',intro:'Italian food, especially pasta. Indian desserts. Food shows and videos that keep the curiosity going.',accent:'#F59E0B',craftId:'culinary'},
 cellar:{title:'Napa & Spain Cellar',eyebrow:'GLASS & FORK',intro:'Medium-bodied and full-bodied wines with pasta, with an interest in Napa Valley and Spain.',accent:'#E11D48',craftId:'wine'},
 movement:{title:'Movement & Reset',eyebrow:'A CHANGE OF PACE',intro:'Walking as a daily break from routine, and a newly developed running habit that helps a lot.',accent:'#2563EB',craftId:'movement'},
 trails:{title:'High-Altitude Hiking',eyebrow:'ABOVE THE EVERYDAY',intro:'Multiple hikes averaging around 5,000 ft, up to a highest summit at 15,000 ft.',accent:'#059669',craftId:'hiking'},
};
