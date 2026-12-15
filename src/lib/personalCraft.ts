import type {Profile} from './profile';
import type {CraftId} from '../three/craft/types';
export const PERSONAL_CRAFT:Record<CraftId,{title:string;question:string;story:string}>={
 culinary:{title:'Culinary Craft',question:'What do you enjoy cooking and watching?',story:'Outside work, Kirtan enjoys cooking Italian food, especially pasta, and making Indian desserts. He watches culinary reality shows including MasterChef, Hell’s Kitchen and Indian cooking shows, as well as food videos.'},
 wine:{title:'Wine & Pasta Notes',question:'What wines do you enjoy with pasta?',story:'Kirtan enjoys medium-bodied and full-bodied wines paired with pasta, with an interest in wines from Napa Valley and Spain.'},
 movement:{title:'Movement & Reset',question:'How do walking and running fit into your routine?',story:'Walking is a restorative break from Kirtan’s daily routine. He has also newly developed a running habit that helps a lot.'},
 hiking:{title:'High-Altitude Hiking',question:'Tell me about your hiking elevations.',story:'Kirtan enjoys high-altitude hiking. Across multiple hikes, the average is around 5,000 feet, with the highest climb reaching 15,000 feet.'},
};
export function hasPersonalCraft(profile:Profile){return profile.name.trim().toLowerCase()==='kirtan patel'&&!profile.isSample;}
export function personalCraftAnswer(question:string,profile:Profile):{topic:string;text:string}|undefined{
 if(!hasPersonalCraft(profile))return;
 const q=question.toLowerCase().normalize('NFKC');
 let id:CraftId|undefined;
 if(/\b(wine|wines|cellar|bottles?|tasting|napa|rioja|spain|bodied|swirl)\b/.test(q))id='wine';
 else if(/\b(hik\w*|trail\w*|altitude|elevation|summit|mountain|climb\w*)\b/.test(q))id='hiking';
 else if(/\b(walk\w*|running|run|movement|restorative)\b/.test(q))id='movement';
 else if(/\b(cook\w*|recipes?|food|pasta|desserts?|masterchef|kitchen|culinary)\b/.test(q))id='culinary';
 if(id)return {topic:`personal-${id}`,text:PERSONAL_CRAFT[id].story};
 if(/\b(outside work|hobbies|spare time|personal life|personal craft|off[ -]screen)\b/.test(q))return {topic:'personal',text:Object.values(PERSONAL_CRAFT).map(item=>item.story).join(' ')};
}
