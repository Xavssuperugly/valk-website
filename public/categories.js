export const categories=['Aimbot','Visuals','Misc','Profile'];
export function categoryFor(group){
 if(['Aim','Triggerbot'].includes(group))return 'Aimbot';
 if(['Player ESP','ESP builder','World','Widgets','Appearance'].includes(group))return 'Visuals';
 return 'Misc';
}
export const sections={Aimbot:['Essentials','Loadout','Smoothing','Triggerbot'],Visuals:['Composition','Appearance','Palette','Visibility','Mini radar','Player list','World overlay'],Misc:['Input','Application','On-screen','Personalise','Keybinds','Connection'],Profile:['Library']};
export function sectionFor(f){
 if(f.group==='Triggerbot')return 'Triggerbot';
 if(f.group==='Aim')return /^w\d_/.test(f.id)?'Loadout':/smooth|reaction|switch_delay|pause_after|spectated_speed/.test(f.id)?'Smoothing':'Essentials';
 if(f.group==='World')return 'World overlay';
 if(f.group==='Widgets')return /^radar/.test(f.id)?'Mini radar':/top_|player_list/.test(f.id)?'Player list':'On-screen';
 if(['Player ESP','ESP builder','Appearance'].includes(f.group))return f.type==='colour'?'Palette':/name|visible|distance|platform|rank|country/.test(f.id)?'Visibility':/player_list/.test(f.id)?'Player list':/thickness|size|style|opacity/.test(f.id)?'Appearance':'Composition';
 if(f.group==='Input')return 'Input';
 if(f.group==='Theme')return 'Personalise';
 if(f.type==='key')return 'Keybinds';
 return 'Application';
}
