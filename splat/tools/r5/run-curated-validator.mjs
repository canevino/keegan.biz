/* Copyright (C) 2026 Keegan Andrulis. SPDX-License-Identifier: AGPL-3.0-only */
import {statSync,readFileSync} from 'node:fs';
import {validateCurated} from './validate-curated.mjs';
const read=(path,max)=>{const info=statSync(path);if(!info.isFile()||info.size>max||info.size<2)throw Error('file size or type');return JSON.parse(readFileSync(path,'utf8'));};
try{
 const [planPath,runPath,provenancePath]=process.argv.slice(2);
 if(process.argv.length!==5)throw Error('Usage: node run-curated-validator.mjs independent-plan.json captured-run.json independent-provenance.json');
 const plan=read(planPath,4*1024*1024),run=read(runPath,190*1024*1024),provenance=read(provenancePath,4*1024*1024);
 const result=validateCurated(plan,run,provenance);console.log(JSON.stringify(result,null,2));if(result.status!=='CURATED_STRUCTURAL_PASS')process.exitCode=1;
}catch(e){console.error(JSON.stringify({status:'FAIL',errors:[e.message],native:'HOLD'}));process.exitCode=1;}
