export const categories=['Aimbot','Visuals','Misc'];
export function categoryFor(group){
 if(['Aim','Triggerbot'].includes(group))return 'Aimbot';
 if(['Player ESP','ESP builder','World','Widgets','Appearance'].includes(group))return 'Visuals';
 return 'Misc';
}
