/* Copyright (C) 2026 Keegan Andrulis. SPDX-License-Identifier: AGPL-3.0-only */
// Audits a local Trace1 numeric report against the original synthetic click cue CSV.
// This is an evidence grader, not a physical audio/display acceptance test.
'use strict';
const FIELDS=['rafMs','submittedMs','audibleSeconds','mediaSeconds','beatSerial','attackSeconds','beatSeconds','nextBeatSeconds','bpm','confidence','held','rhythmicEvidence','jump','scene','headOpacity','roomOpacity','intro','transition','responseEnabled','fixtureHits','lightAudio','geometryRhythm','beatAccent','visible'];
const PASS_NOTE='Numeric estimated-audible and CPU submission evidence only; no physical speaker, displayed pixel, GPU-completion or aesthetic acceptance.';
const REQUESTED=112,ATTACK_MATCH=.12;
function parseCues(csv){
 const lines=String(csv).replace(/^\uFEFF/,'').trim().split(/\r?\n/);
 if(lines.shift()!=='index,cue,time_seconds,sample_index,section_bpm,accent_every_four'||lines.length!==218)throw Error('Wrong cue CSV header/count.');
 return lines.map((line,i)=>{const fields=line.split(',');if(fields.length!==6||fields.some(x=>!/^\d+(?:\.\d+)?$/.test(x)))throw Error('Malformed cue row '+(i+1));const [index,cue,t,sample,bpm,accent]=fields.map(Number),expected=i<188?2+i*.5:98.125+(i-188)*.4,expectedBpm=i<188?120:150;if(index!==i||cue!==i+1||Math.abs(t-expected)>1e-8||sample!==Math.round(t*48000)||bpm!==expectedBpm||accent!==((i<188?i:i-188)%4===0?1:0))throw Error('Cue differs from pinned fixture schedule at '+(i+1));return {cue,t,bpm,accent};});
}
const number=(v)=>typeof v==='number'&&Number.isFinite(v);
const median=a=>{if(!a.length)return null;const b=a.slice().sort((x,y)=>x-y),i=Math.floor(b.length/2);return b.length%2?b[i]:(b[i-1]+b[i])/2;};
const quantile=(a,q)=>{if(!a.length)return null;const b=a.slice().sort((x,y)=>x-y);return b[Math.max(0,Math.min(b.length-1,Math.ceil(b.length*q)-1))];};
const round=v=>number(v)?Math.round(v*1000)/1000:null;
function validate(report,expectedBuild){
 if(!report||report.version!==1||typeof expectedBuild!=='string'||!expectedBuild||report.build!==expectedBuild)throw Error('Report/build identity not verified.');
 if(JSON.stringify(report.fields)!==JSON.stringify(FIELDS)||!report.expected||report.expected.duration!==112||report.expected.firstCue!==2||report.expected.lastCue!==109.725)throw Error('Report schema/fixture mismatch.');
 if(report.status!=='captured')throw Error('Incomplete capture: '+String(report.reason||report.status));
 if(!Array.isArray(report.rows)||report.rows.length<2||report.rows.length>16000)throw Error('Invalid frame count.');
 const rows=report.rows;let prev=null,maxGap=0;
 for(let i=0;i<rows.length;i++){const r=rows[i],at=i+1;if(!Array.isArray(r)||r.length!==FIELDS.length||![r[0],r[1],r[2],r[3],r[14],r[15],r[22],r[23]].every(number)||r[1]<r[0]||r[2]<0||r[2]>112.5||r[3]<0||r[3]>112.5||r[23]<=0||!Number.isInteger(r[23]))throw Error('Invalid submitted frame '+at);
  if(prev&&(r[0]<=prev[0]||r[1]<=prev[1]||r[2]<prev[2]-.002||r[3]<prev[3]-.02||r[12]===true))throw Error('Discontinuity at frame '+at);
  if([10,11,12,16,17,18].some(k=>typeof r[k]!=='boolean')||!r[18]||!['head','room','portrait','interior'].includes(r[13])||![4,5,6,7,8,9].every(k=>r[k]===null||number(r[k]))||r[4]!==null&&(!Number.isSafeInteger(r[4])||r[4]<0)||r[9]!==null&&(r[9]<0||r[9]>1)||[19,20,21].some((k,j)=>!Array.isArray(r[k])||r[k].length!==(j===0?3:4)||!r[k].every(number)))throw Error('Invalid fields at frame '+at);
  if(r[11]&&(!number(r[5])||r[5]>r[2]+.000001||r[10]||!number(r[4])))throw Error('Noncausal claimed rhythmic evidence at frame '+at);
  if(prev)maxGap=Math.max(maxGap,r[0]-prev[0]);prev=r;
 }
 if(rows[0][2]>=1.5||rows.at(-1)[2]<111.5||rows.at(-1)[1]-rows[0][1]>140000||!number(report.maxRafGapMs)||Math.abs(report.maxRafGapMs-maxGap)>.002)throw Error('Truncated or inconsistent capture.');
 return rows;
}
function grade(report,csv,expectedBuild){
 const cues=parseCues(csv),rows=validate(report,expectedBuild),events=new Map(),issued=new Map();let prevBeat=0;
 for(const r of rows){
  const serial=r[4],attack=r[5];if(number(serial)&&serial<prevBeat)throw Error('Beat serial regressed during uninterrupted fixture.');
  const issuedNow=number(serial)&&serial>prevBeat; if(number(serial))prevBeat=serial;
  if(!r[11]||!number(attack))continue;
  const key=Math.round(attack*1000000);let e=events.get(key);if(!e){e={attack,first:r,serialFrame:null};events.set(key,e);}
  if(issuedNow&&!issued.has(serial)){issued.set(serial,key);e.serialFrame=r;}
 }
 const hits=[...events.values()].sort((a,b)=>a.attack-b.attack),claimed=new Set(),matched=[];
 for(const cue of cues){let best=-1,d=ATTACK_MATCH+1e-9;for(let i=0;i<hits.length;i++){if(claimed.has(i))continue;const delta=Math.abs(hits[i].attack-cue.t);if(delta<d){d=delta;best=i;}}
  if(best<0){matched.push({...cue,expectedBpm:cue.bpm,bpm:null,status:'no corroborated frame'});continue;}claimed.add(best);const e=hits[best],r=e.first,issuedRow=e.serialFrame;
  matched.push({...cue,expectedBpm:cue.bpm,status:issuedRow?'serial advanced':'corroborated only',attack:round(e.attack),attackErrorMs:round((e.attack-cue.t)*1000),firstObservedFromCueMs:round((r[2]-cue.t)*1000),firstObservedFromAttackMs:round((r[2]-e.attack)*1000),rafToSubmissionMs:round(r[1]-r[0]),serialDelayFromCueMs:issuedRow?round((issuedRow[2]-cue.t)*1000):null,bpm:round(r[8]),confidence:round(r[9]),scene:r[13],intro:r[16],transition:r[17],fixtureHits:r[19].slice(),lightAudio:r[20].slice(),geometryRhythm:r[21].slice(),beatAccent:round(r[22])});
 }
 function section(bpm){return summarize(matched.filter(r=>r.cue<189?bpm===120:bpm===150),bpm);}
 function summarize(list,expectedBpm){const good=list.filter(q=>number(q.attackErrorMs)),delay=good.map(q=>q.firstObservedFromCueMs),attackError=good.map(q=>q.attackErrorMs),bpmValues=good.map(q=>q.bpm).filter(number),first=good.slice(0,Math.min(8,good.length)),last=good.slice(-Math.min(8,good.length));return {expectedCues:list.length,corroborated:good.length,serialAdvanced:list.filter(q=>q.status==='serial advanced').length,missing:list.length-good.length,bpmMedian:round(median(bpmValues)),bpmWithin5:bpmValues.filter(x=>Math.abs(x-expectedBpm)<=5).length,attackErrorMedianMs:round(median(attackError)),attackAbsoluteErrorP95Ms:round(quantile(attackError.map(Math.abs),.95)),frameDelayMedianMs:round(median(delay)),frameDelayP95Ms:round(quantile(delay,.95)),earlyLateDelayChangeMs:good.length>=16?round(median(last.map(x=>x.firstObservedFromCueMs))-median(first.map(x=>x.firstObservedFromCueMs))):null};}
 const unexpected=hits.filter((_,i)=>!claimed.has(i)).map(e=>({attack:round(e.attack),serialAdvanced:!!e.serialFrame}));const transition=matched.slice(188),tempoChange=transition.find(q=>number(q.bpm)&&Math.abs(q.bpm-150)<=5);
 return {schema:1,build:report.build,fixtureComplete:true,nativeAcceptance:false,warning:PASS_NOTE,frameCount:rows.length,maxRafGapMs:round(report.maxRafGapMs),submitDurationP95Ms:round(quantile(rows.map(r=>r[1]-r[0]),.95)),sections:{bpm120:section(120),bpm150:section(150)},first150BpmEvidence:tempoChange?{cue:tempoChange.cue,timeSeconds:tempoChange.t,bpm:tempoChange.bpm}:null,unexpectedCorroboratedAttacks:unexpected,detail:matched};
}
module.exports={parseCues,grade};
if(require.main===module){const fs=require('node:fs');try{const [report,cues,build]=process.argv.slice(2);if(!report||!cues||!build)throw Error('Usage: node grade-audio-timing.cjs report.json original-cues.csv exact-build-id');console.log(JSON.stringify(grade(JSON.parse(fs.readFileSync(report,'utf8')),fs.readFileSync(cues,'utf8'),build),null,2));}catch(e){console.error(e.message);process.exitCode=1;}}
