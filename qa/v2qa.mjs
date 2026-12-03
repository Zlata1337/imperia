import { chromium } from 'playwright';
import AxeBuilder from '@axe-core/playwright';
const B='http://localhost:4321';
const pages=['/','/aluminiy','/metalloplastik','/o-kompanii','/kontakti','/blog','/portfolio','/remont-i-regulirovka','/blog/kak-vybrat-steklopaket'];
const br=await chromium.launch();
for (const w of [360,768,1440]) {
  const ctx=await br.newContext({viewport:{width:w,height:900}}); const pg=await ctx.newPage();
  for (const u of pages) {
    await pg.goto(B+u,{waitUntil:'load'});
    const o=await pg.evaluate(()=>document.documentElement.scrollWidth-innerWidth);
    if(o>0) console.log('OVERFLOW',w,u,o);
  }
  await pg.goto(B+'/',{waitUntil:'load'}); await pg.waitForTimeout(3200);
  const g=await pg.evaluate(()=>{const r=s=>{const e=document.querySelector(s); if(!e) return null; const b=e.getBoundingClientRect(); return [Math.round(b.x),Math.round(b.y),Math.round(b.width),Math.round(b.height)]};
    const t=document.querySelector('.hero2__title'); 
    return {title:r('.hero2__title'), titleScrollW: t.scrollWidth-t.clientWidth, draw:r('.hero2__draw'), lede:r('.hero2__lede'), cta:r('.hero2__cta'), stats:r('.hero2__stats'), font:getComputedStyle(t).fontFamily.slice(0,20), fs:getComputedStyle(t).fontSize, fontsOk:document.fonts.check('500 40px "Onest Variable"'), mono:document.fonts.check('12px "JetBrains Mono Variable"')}});
  console.log(w, JSON.stringify(g));
  if (w!==768){ const a=await new AxeBuilder({page:pg}).analyze(); console.log('axe /',w,a.violations.map(v=>v.id+':'+v.nodes.length+' '+v.nodes.slice(0,2).map(n=>n.target.join(' ')).join(' | '))); }
  await pg.close();
}
const c2=await br.newContext({viewport:{width:1440,height:900}}); const pg=await c2.newPage();
for (const u of ['/aluminiy','/o-kompanii','/kontakti']) { await pg.goto(B+u,{waitUntil:'load'}); await pg.waitForTimeout(2600); const a=await new AxeBuilder({page:pg}).analyze(); console.log('axe',u,a.violations.map(v=>v.id+':'+v.nodes.length+' '+v.nodes.slice(0,2).map(n=>n.target.join(' ')).join(' | '))); }
await br.close();
