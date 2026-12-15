import type {Profile} from './profile';
export function visitorStarters(profile:Profile){
 const systems=profile.projects.find(project=>project.id==='artifact-02');
 const ml=profile.projects.find(project=>project.id==='artifact-01');
 return [
  {label:'Explore the systems work',question:systems?`Walk me through the architecture of ${systems.title}.`:'Tell me about the systems work in your projects.'},
  {label:'Explore applied ML',question:ml?`Explain ${ml.title} and its evaluation results.`:'Tell me about your applied ML projects.'},
  {label:'Life outside work',question:'What do you enjoy outside work?'},
 ];
}
