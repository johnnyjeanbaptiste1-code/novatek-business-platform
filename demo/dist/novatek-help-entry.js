// Public help must not depend on authentication or workspace initialization.
import {mountNovaTekHelp} from './novatek-help.js';
mountNovaTekHelp({
 logo:'/brand-0.png',
 language:document.documentElement.lang,
 navigate:route=>{
  if(typeof window.navigate==='function'){
   if(typeof window.nvMenuAllows!=='function'||!window.nvMenuAllows(route))return false;
   window.navigate(route);
  }else{
   // The destination retains the platform's normal sign-in and access checks.
   location.assign('/?view='+encodeURIComponent(route));
  }
  return true;
 }
});
