export const mainSwitches=[
 {id:'bone_lines',label:'Bones',group:'Player ESP',category:'Visuals',section:'Composition'},
 {id:'aim_active',label:'Aimbot',group:'Aim',category:'Aimbot',section:'Essentials'},
 {id:'trigger_active',label:'Triggerbot',group:'Triggerbot',category:'Aimbot',section:'Triggerbot'},
 {id:'boxes',label:'Boxes',group:'Player ESP',category:'Visuals',section:'Composition'}
];
export const mainSwitchFor=id=>mainSwitches.find(f=>f.id===id);
