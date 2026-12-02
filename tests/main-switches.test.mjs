import test from 'node:test';import assert from 'node:assert/strict';
import {mainSwitches,mainSwitchFor} from '../public/main-switches.js';
import {sectionFor} from '../public/categories.js';
test('main switches match native section placements and binding IDs',()=>{
 assert.deepEqual(mainSwitches.map(f=>f.id),['aim_active','trigger_active','boxes']);
 for(const f of mainSwitches)assert.equal(sectionFor({...f,type:'toggle'}),f.section);
 assert.equal(mainSwitchFor('names'),undefined);
});
