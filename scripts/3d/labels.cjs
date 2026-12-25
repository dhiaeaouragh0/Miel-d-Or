const fs=require('fs');const {chromium}=require('/home/dhiae/gifts/node_modules/playwright');const D=__dirname;
const H=JSON.parse(fs.readFileSync(D+'/honeys.json'));
(async()=>{const b=await chromium.launch({args:['--disable-gpu']});const p=await b.newPage({viewport:{width:2100,height:760}});
for(const [k,h] of Object.entries(H)){const size=h.fr.length>9?150:h.fr.length>7?176:196;
const side=(x)=>`<div class="s" style="left:${x}px"><i>Miel d'Algérie</i><b>عسل جزائري</b></div>`;
await p.goto('file://'+D+'/type.html');await p.setContent(`<base href="file://${D}/"><style>@font-face{font-family:L;src:url(file://${D}/fonts/Lalezar-Regular.ttf)}@font-face{font-family:R;src:url(file://${D}/fonts/ReadexPro.ttf);font-weight:200 700}
*{box-sizing:border-box}body{margin:0;width:2100px;height:760px;background:#FFF5DF;position:relative;overflow:hidden;font-family:L;color:#2B1505}
svg{position:absolute;left:0;top:0}.f{position:absolute;left:700px;width:700px;top:0;height:760px;text-align:center}
.m{position:absolute;top:44px;left:0;right:0;font:400 84px/1 L;color:#FFF5DF;letter-spacing:.02em}
.n{position:absolute;top:318px;left:0;right:0;font-size:${size}px;line-height:1;height:200px;display:flex;align-items:center;justify-content:center;color:${h.acc}}
.a{position:absolute;top:520px;left:0;right:0;font-size:150px;line-height:1.15;color:#2B1505}
.s{position:absolute;top:380px;width:700px;text-align:center}.s i{display:block;font:500 60px/1.2 R;font-style:normal}.s b{display:block;font:400 92px/1.3 L;color:${h.acc}}</style>
<svg width="2100" height="760" viewBox="0 0 2100 760"><path fill="${h.acc}" d="M0 0H2100V190C2060 190 2050 250 2010 250S1960 180 1910 180 1850 300 1800 300 1750 190 1690 190 1640 240 1600 240 1540 200 1490 196 1430 270 1385 270 1340 200 1290 200 1240 232 1200 232 1140 206 1050 206 950 206 905 236 860 206 815 204 760 290 712 290 660 190 610 190 560 236 520 236 470 186 420 186 360 310 305 310 250 190 195 190 140 246 100 246 50 190 0 190Z"/></svg>
${side(0)}<div class="f"><div class="m">MIEL D'OR</div><div class="n">${h.fr}</div><div class="a" lang="ar" dir="rtl">${h.ar}</div></div>${side(1400)}`);
await p.evaluate(()=>document.fonts.ready);await p.waitForTimeout(150);await p.screenshot({path:`${D}/labels/${k}.png`});}
await b.close()})()
