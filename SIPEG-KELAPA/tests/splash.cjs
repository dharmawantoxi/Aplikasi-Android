// Splash timing and accessibility against a fake DOM/timer; no real browser or Apps Script.
const assert=require('node:assert/strict'),fs=require('node:fs'),{JSDOM}=require('jsdom');
const html=fs.readFileSync('SIPEG-KELAPA/index.html','utf8').replace(/<script\s+(?:defer\s+)?src="[^"]+"><\/script>/g,'');
const logo=fs.readFileSync('SIPEG-KELAPA/splash-logo.jpg');
assert(logo.length>10000);assert(logo.subarray(0,2).equals(Buffer.from([0xff,0xd8])));
assert(html.includes('prefers-reduced-motion:reduce'));assert(html.includes('splash-fallback-hide 0s 3s forwards'));
function app(){let timeouts=[],cleared=[];const dom=new JSDOM(html,{runScripts:'dangerously',url:'https://example.invalid/',beforeParse(w){
 const native=w.setTimeout.bind(w),clear=w.clearTimeout.bind(w);
 w.setTimeout=(fn,delay,...args)=>{if(delay===3000){timeouts.push(fn);return 9900+timeouts.length}return native(fn,delay,...args)};
 w.clearTimeout=id=>{cleared.push(id);if(id<9900)clear(id)};
 }});return {dom,w:dom.window,d:dom.window.document,timeouts,cleared};}
let a=app();assert.equal(a.timeouts.length,1);assert(!a.d.querySelector('#splash').hidden);assert(a.d.querySelector('#login').hasAttribute('inert'));assert(a.d.querySelector('#app').hasAttribute('inert'));
let img=a.d.querySelector('.splash-logo');assert.equal(img.alt,'Logo DharmawanToxi');assert(Buffer.from(img.src.split(',')[1],'base64').equals(logo),'same locally bundled logo');assert(a.d.querySelector('.splash-title').textContent.includes('SANTAN KELAPA'));assert.equal(a.d.querySelector('.splash-track').getAttribute('aria-hidden'),'true');
a.timeouts[0]();assert(a.d.querySelector('#splash').hidden);assert(!a.d.querySelector('#login').hasAttribute('inert'));assert(!a.d.querySelector('#app').hasAttribute('inert'));a.w.close();
a=app();a.d.querySelector('#splashSkip').focus();a.d.querySelector('#splashSkip').click();assert(a.d.querySelector('#splash').hidden);assert(!a.d.querySelector('#login').hasAttribute('inert'));assert.equal(a.d.activeElement.name,'username');assert(a.cleared.includes(9901),'skip cancels timer');a.w.close();
console.log('Splash screen timing, skip, accessibility and embedded logo checks passed (stubbed DOM).');
