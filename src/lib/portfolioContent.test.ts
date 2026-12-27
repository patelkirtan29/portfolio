import {describe,it,expect} from 'vitest';
import {defaultProfile,validateProfile} from './profile';
import {reply} from './conversation';
describe('Kirtan portfolio content',()=>{
 it('replaces sample data with all six supplied projects',()=>{expect(defaultProfile.name).toBe('Kirtan Patel');expect(defaultProfile.isSample).toBe(false);expect(defaultProfile.location).toContain('Arlington');expect(defaultProfile.projects).toHaveLength(6);expect(defaultProfile.projects[0].title).toContain('ImmunoNet');expect(defaultProfile.projects[5].title).toContain('Job Intelligence');});
 it('preserves safe contacts, project status and evidence links through validation',()=>{const input={...structuredClone(defaultProfile),contacts:{email:'patelkirtan0810@gmail.com',linkedin:'https://www.linkedin.com/in/kirtan29/',github:'https://github.com/patelkirtan29'}};input.projects[0]={...input.projects[0],status:'Course project',links:[{label:'Source',url:'https://github.com/patelkirtan29/NNDL-Immunonet'}]};const p=validateProfile(input);expect(p?.contacts?.email).toBe('patelkirtan0810@gmail.com');expect(p?.projects[0].links?.[0].url).toContain('NNDL-Immunonet');expect(p?.projects[0].status).toBe('Course project');});
 it('rejects unsafe source link schemes',()=>{const input=structuredClone(defaultProfile);input.projects[0]={...input.projects[0],links:[{label:'Bad',url:'javascript:alert(1)'}]};expect(validateProfile(input)).toBe(null);});
 it('routes sixth artifact and contact questions to current profile facts',()=>{const answer=reply('Show Artifact 06 architecture','Engineer','Sharp & Technical',defaultProfile);expect(answer.artifactId).toBe('artifact-06');expect(answer.text).toMatch(/Ollama|FastAPI/);expect(reply('How can I contact you?','Recruiter','Sharp & Technical',defaultProfile).text).toContain('patelkirtan0810@gmail.com');});
 it('keeps scientific metrics and in-progress work qualified',()=>{const immuno=defaultProfile.projects[0],sibyl=defaultProfile.projects[2];expect(immuno.outcomes).toContain('0.896');expect(immuno.outcomes).toContain('0.439');expect(immuno.outcomes.toLowerCase()).toContain('held-out');expect(immuno.outcomes.toLowerCase()).toContain('pseudo');expect(sibyl.status?.toLowerCase()).toContain('progress');expect(sibyl.metric).not.toMatch(/\d+(?:\.\d+)?\s*[x×]/);expect(sibyl.outcomes.toLowerCase()).toMatch(/no .*results|no .*speedup|results .*not|not .*results|evaluation .*planned/);});
});

describe('portfolio refresh review regressions',()=>{
 it('answers direct repository questions and attaches current source links',()=>{const a=reply('What is ImmunoNet GitHub?','Engineer','Sharp & Technical',defaultProfile);expect(a.text).toContain('https://github.com/patelkirtan29/NNDL-Immunonet');expect(a.sources?.[0].url).toContain('NNDL-Immunonet');});
});

describe('distinct skills and research replies',()=>{
 it('labels familiar tools separately from proven capabilities',()=>{const text=reply('What are your skills?','Engineer','Sharp & Technical',defaultProfile).text;expect(text).toContain('Project-proven');expect(text).toContain('Also familiar with');expect(text).toContain('CUDA');});
 it('describes next research directions as interests instead of completed projects',()=>{const text=reply('What are your research interests?','Curious','Sharp & Technical',defaultProfile).text;expect(text).toContain('Exploring next');expect(text).toContain('interests');expect(text).toContain('AlphaFold');});
});
