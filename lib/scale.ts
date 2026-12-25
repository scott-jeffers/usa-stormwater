/**
 * Inline boot script for laptop sizing. The site was drawn on a very large monitor,
 * so on a smaller screen the whole page shrinks as Chrome's zoom button would do it:
 * 80% in windows up to 1600 px wide, growing evenly to 100% at 2000. Phones, and
 * tablets without a mouse, stay at 100%. It sets --k and the class "shrunk" on <html>;
 * the "smaller screens" block in app/globals.css does the shrinking.
 *
 * It goes by the outer width of the window, which the visitor's own zoom does not
 * change, so that zoom still works on top of this one. Firefox does count its own zoom
 * in the outer width: the same glass with new pixels is a zoom, not a new window.
 */
export const SCALE_BOOT_SCRIPT = `(function(){try{
var root=document.documentElement,can=window.CSS&&CSS.supports&&CSS.supports("zoom","0.8"),was=null;
function fit(){
var w=Math.min(outerWidth||innerWidth,screen.availWidth||Infinity),dpr=devicePixelRatio,glass=w*dpr;
if(was&&was.dpr!==dpr&&Math.abs(glass/was.glass-1)<.02)return;
was={dpr:dpr,glass:glass};
var small=Math.min(screen.width,screen.height)<600||!matchMedia("(any-pointer: fine)").matches;
var k=!can||small?1:Math.round(Math.min(1,Math.max(.8,w/2000))*100)/100;
root.classList.toggle("shrunk",k<1);root.style.setProperty("--k",k);
}
fit();addEventListener("resize",fit);
}catch(e){}})();`;
