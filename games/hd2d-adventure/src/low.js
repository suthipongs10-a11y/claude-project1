// A phone held sideways whose picture is low (most of the older ones, and the newer ones while the bars of the browser are there): the buttons are drawn a
// little closer to their corner, and what can be done and what is said stand at the feet of the traveller, one over the other, never on him.
import { $, css } from './ui.js';

css('low-css', `@media (orientation:landscape) and (max-height:385px){
body.touch #act{--k:.84}body.touch #act #bJump,body.touch #act #bDrop{font-size:12.5px}body.touch #act svg{width:24px;height:24px}body.touch #act #bAtk svg{width:38px;height:38px}body.touch #act #bAuto{font-size:14px}
body.touch #stick{left:calc(72px + var(--sl));top:calc(100% - 62px - var(--sb));width:100px;height:100px;margin:-50px}body.touch #nub{left:27px;top:27px}
body.touch.me #quick{right:216px;bottom:5px;gap:4px}body.touch.me #quick button{width:38px;height:38px}body.touch.me #quick .ic{--s:29px}
body.touch.me #uses{left:auto;right:calc(216px + var(--sr));bottom:50px;margin-bottom:0;transform:none;flex-flow:row wrap-reverse;justify-content:flex-end;gap:4px 6px;max-width:min(330px,calc(var(--vw) - 346px))}body.touch.me #uses button{min-height:34px;padding:1px 12px;font-size:14px;gap:6px}body.touch.me #uses small{font-size:13px}
/* two of them share one line, or what is said would stand on the traveller again */ body.touch.me #uses:has(button:nth-child(2)) button{padding:1px 10px;font-size:13.5px}body.touch.me #uses:has(button:nth-child(2)) small{display:none}body.touch.me:has(#hint:not(.off,:empty)) #uses button:nth-child(n+3){display:none}
body.touch.me:not(.lying) #hint{left:auto;right:calc(216px + var(--sr));bottom:calc(54px + var(--uh,0px));transform:none;max-width:min(300px,calc(var(--vw) - 346px));padding:3px 12px;font-size:13.5px;line-height:1.45}
body.touch.me #pty.on{order:-1;display:flex;flex-direction:row;gap:4px;width:max-content}body.touch.me #pty.solo{display:none}body.touch.me #pty button{display:block;width:26px;padding:0;background:none}body.touch.me #pty canvas{display:block;width:26px;height:26px}body.touch.me #pty :is(span,small){display:none}body.touch.me #pty .pl-bar{height:5px;margin:2px 0 0}
body.touch.tidy.me #top{left:calc(232px + var(--sl));right:calc(74px + var(--sr));width:auto;transform:none;top:8px}body.touch.tidy.me #cry{left:0;width:100%}
/* the one button that turns a view that stands still has no room under the menu here: it takes the place of the moon, which is in the menu as well */ body.touch.still #bL{display:grid;place-items:center;top:14px;right:68px}body.touch.still #tools #tNight{visibility:hidden}body.touch.tidy.still.me #top{right:calc(126px + var(--sr))}
body.touch.foiling #act #bFoil{--d:74px;--r:300px;width:74px;height:74px;bottom:50px}body.touch.me.foiling:not(.lying) :is(#uses,#hint){right:calc(296px + var(--sr));max-width:calc(var(--vw) - 426px)}
body.touch.me #quest{padding:2px 10px 3px;line-height:1.3}body.touch.me #quest b{font-size:14px;display:block;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}body.touch.me #quest span{font-size:13px}body.touch.me #quest small{display:none}
body.touch.me:has(#hint:not(.off,:empty)) #errand,body.touch.me:has(#uses button:nth-child(3)) #quest{visibility:hidden}
body.touch.play.me:has(#uses button):not(:has(#hint:not(.off,:empty)),:has(#deeds.on)) #errand{visibility:visible}body.touch.play.me:has(#uses button:nth-child(2)) #errand{visibility:hidden}body.touch.play.me:has(#uses button):not(:has(#deeds.on)) #tasks{visibility:visible}}
@media (orientation:landscape) and (max-height:385px) and (max-width:760px){body.touch.play.me:has(#cry.say.on) #top{left:calc(232px + var(--sl));right:calc(74px + var(--sr));top:4px;width:auto!important;transform:none}body.touch.play.me:is(.gifts,.still):has(#cry.say.on) #top{right:calc(126px + var(--sr))}body.touch.play.me:has(#cry.say.on):not(:has(#deeds.on)) #tasks{visibility:visible}}
@media (orientation:landscape) and (max-height:345px){body.touch.me:has(#hint:not(.off,:empty)) #quest{visibility:hidden}}
/* with the whole menu on the screen its lower row would lie on the coins */ @media (orientation:landscape) and (max-height:385px) and (max-width:700px){body.touch.me:not(.tidy) :is(#bSk,#bLog,#bPet,#bPal){top:86px}}`);

/* how high the buttons for what can be done stand: what is said goes on top of them */
new ResizeObserver(q => document.body.style.setProperty('--uh', Math.round(q[0].contentRect.height) + 'px')).observe($('uses'));
