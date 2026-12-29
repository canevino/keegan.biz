/* Copyright (C) 2026 Keegan Andrulis. SPDX-License-Identifier: AGPL-3.0-only */
import {readFileSync} from 'node:fs';
import {createHash} from 'node:crypto';
import * as api from './ascii-tone-calibration.mjs';
import {makeCandidate} from './candidate-patch.mjs';
import {runChecks} from './checks.mjs';
const source=readFileSync(new URL('../../engine/review-next1-ui2-effects-measured1.js',import.meta.url),'utf8');
const sha=b=>createHash('sha256').update(b).digest('hex');
if(sha(source)!=='dca93ca200b639ae592bc49084eb265e610abfaed16ae91a78a5c6e2146d9fa7')throw Error('Pinned source changed; requalify rather than patch.');
if(sha(makeCandidate(source))!=='43d7b3d4113d0bd7c828247581d973469ee6f8057c37b700bcf5a89a2353fca8')throw Error('Candidate byte mismatch');
console.log(JSON.stringify(runChecks(api,makeCandidate,source),null,2));
