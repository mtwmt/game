import{t as C$1}from"./chunk-BGc6gu-G.js";import{a as se,i as re,n as S$1,r as le}from"./chunk-CKcsgGqx.js";import{A as de,C as Qy,D as Z$1,E as Vy,F as ip,H as pI,M as fm,Q as sp,R as ma,S as Qs,V as p,W as pd,Y as qo,b as NC,c as FV,i as DS,nt as vC,o as Ed,p as HT,q as qT,r as BT,s as Eo,st as ya,t as $T,u as GT,w as Sd,x as Oy,z as nC}from"./main-SLM5UJHZ.js";var C=class e{link=re;static ɵfac=function(n){return new(n||e)};static ɵcmp=pd({type:e,selectors:[[`app-sponsor`]],decls:8,vars:5,consts:[[`aria-label`,`隨喜贊助`,1,`sponsor`],[1,`sponsor-link`],[`name`,`cup`,1,`sponsor-cup`],[1,`sponsor-text`],[1,`sponsor-title`],[1,`sponsor-sub`]],template:function(n,r){n&1&&(Qs(0,`aside`,0)(1,`a`,1),ya(2,`app-icon`,2),Qs(3,`span`,3)(4,`span`,4),NC(5),Ed(),Qs(6,`span`,5),NC(7,`隨喜贊助`),Ed()()()()),n&2&&(DS(),ma(`href`,r.link.href,fm)(`target`,r.link.target)(`rel`,r.link.rel)(`aria-label`,r.link.label),DS(4),Qy(r.link.title))},dependencies:[S$1],styles:[`
[_nghost-%COMP%] {
  display: block;
}
.sponsor[_ngcontent-%COMP%] {
  text-align: center;
}
.sponsor-link[_ngcontent-%COMP%] {
  display: inline-flex;
  align-items: center;
  gap: 14px;
  width: min(216px, 100%);
  padding: 14px 18px;
  background: var(--%NS%color-sand);
  box-shadow: inset 3px 3px 0 var(--%NS%color-sand-hi), inset -3px -3px 0 var(--%NS%color-sand-lo);
  color: var(--%NS%color-ink);
  text-align: left;
  text-decoration: none;
}
.sponsor-link[_ngcontent-%COMP%]:focus-visible {
  outline: 2px solid var(--%NS%color-honey);
  outline-offset: 3px;
}
.sponsor-link[_ngcontent-%COMP%] {
  scroll-margin: 8px;
}
.sponsor-link[_ngcontent-%COMP%]:hover {
  background: var(--%NS%color-sand-hover);
}
.sponsor-link[_ngcontent-%COMP%]:active {
  box-shadow: inset 3px 3px 0 var(--%NS%color-sand-lo), inset -3px -3px 0 var(--%NS%color-sand-hi);
}
.sponsor-link[_ngcontent-%COMP%]:active    > *[_ngcontent-%COMP%] {
  translate: 1px 1px;
}
.sponsor-cup[_ngcontent-%COMP%] {
  width: 40px;
  height: 40px;
  margin-inline: -2px;
  --%NS%icon-accent: var(--%NS%color-honey-lo);
}
.sponsor-text[_ngcontent-%COMP%] {
  display: flex;
  flex-direction: column;
  gap: 4px;
}
.sponsor-title[_ngcontent-%COMP%] {
  font-size: 16px;
  font-weight: 700;
  line-height: 1.2;
}
.sponsor-sub[_ngcontent-%COMP%] {
  font-size: 13px;
  line-height: 1.2;
  color: var(--%NS%color-disabled-ink);
}`]})};function $(e,t){if(e&1&&ya(0,`app-pet-icon`,8),e&2){let n=nC().$implicit;Oy(`name`,n)}}function q(e,t){if(e&1&&(Qs(0,`span`,7),HT(1,$,1,1,`app-pet-icon`,8),Ed()),e&2){let n=t.$implicit,r=t.$index;Vy(`pet--gone`,!n)(`pet--picked`,r===4||r===7),DS(),$T(n?1:-1)}}function j(e,t){if(e&1&&(Qs(0,`div`,0),qT(1,q,2,5,`span`,4,BT),ip(),Qs(3,`svg`,5),ya(4,`polyline`,6),Ed()()),e&2){let n=nC();DS(),GT(n.petCells)}}function U(e,t){e&1&&ya(0,`app-icon`,11)}function V(e,t){if(e&1&&NC(0),e&2){let n=nC().$implicit;Sd(` `,n,` `)}}function Y(e,t){if(e&1&&(Qs(0,`span`,10),HT(1,U,1,0,`app-icon`,11)(2,V,1,1),Ed()),e&2){let n=t.$implicit;Vy(`mine-cell--hidden`,n<0),ma(`data-count`,n>0?n:null),DS(),$T(n===-2?1:n>0?2:-1)}}function Q(e,t){if(e&1&&(Qs(0,`div`,1),qT(1,Y,3,4,`span`,9,BT),Ed()),e&2){let n=nC();DS(),GT(n.mineCells)}}function W(e,t){e&1&&(Qs(0,`div`,2),ip(),Qs(1,`svg`,12)(2,`g`,13),ya(3,`path`,14)(4,`path`,15),Ed()(),sp(),Qs(5,`span`,16),NC(6,`將`),Ed(),Qs(7,`span`,17),NC(8,`帥`),Ed(),Qs(9,`span`,18),NC(10,`炮`),Ed()())}function J(e,t){if(e&1&&ya(0,`span`,20),e&2){let n=t.$implicit;vC(`snake-dot--`+n)}}function X(e,t){if(e&1&&(Qs(0,`div`,3),qT(1,J,1,2,`span`,19,BT),Ed()),e&2){let n=nC();DS(),GT(n.snakeDots)}}var Z=[-1,-1,1,0,0,-1,2,1,0,1,-2,2,0,1,-1,-1,1,0,1,-1];var nn=[`fox`,`frog`,`panda`,`rabbit`,`cat`,null,null,`cat`,`bear`,`rabbit`,`dog`,`pig`];var en=8;var tn=/* @__PURE__ */ new Set([17,18,19,20,28,36]);var on=16;var an=13;var S=class e{kind=qo.required();mineCells=Z;petCells=nn;snakeDots=Array.from({length:en*6},(t,n)=>n===on?`head`:n===an?`food`:tn.has(n)?`body`:`empty`);static ɵfac=function(n){return new(n||e)};static ɵcmp=pd({type:e,selectors:[[`app-game-thumb`]],hostAttrs:[`aria-hidden`,`true`],inputs:{kind:[1,`kind`]},decls:4,vars:1,consts:[[1,`thumb`,`thumb--pets`],[1,`thumb`,`thumb--mines`],[1,`thumb`,`thumb--chess`],[1,`thumb`,`thumb--snake`],[1,`pet`,3,`pet--gone`,`pet--picked`],[`viewBox`,`0 0 4 3`,`preserveAspectRatio`,`none`,1,`pet-line`],[`points`,`0.5,1.5 3.5,1.5`],[1,`pet`],[3,`name`],[1,`mine-cell`,3,`mine-cell--hidden`],[1,`mine-cell`],[`name`,`flag`],[`viewBox`,`0 0 40 30`,`preserveAspectRatio`,`xMidYMid slice`],[1,`chess-lines`],[`d`,`M0 5h40M0 15h40M0 25h40M5 0v30M15 0v30M25 0v30M35 0v30`],[`d`,`M15 5l10 10M25 5 15 15`],[1,`piece`,`piece--black`,2,`left`,`50%`,`top`,`16.7%`],[1,`piece`,`piece--red`,2,`left`,`25%`,`top`,`83.3%`],[1,`piece`,`piece--red`,2,`left`,`75%`,`top`,`50%`],[1,`snake-dot`,3,`class`],[1,`snake-dot`]],template:function(n,r){if(n&1&&HT(0,j,5,0,`div`,0)(1,Q,3,0,`div`,1)(2,W,11,0,`div`,2)(3,X,3,0,`div`,3),n&2){let c;$T((c=r.kind())===`pet-match`?0:c===`minesweeper`?1:c===`chinese-chess`?2:c===`snake`?3:-1)}},dependencies:[S$1,C$1],styles:[`
[_nghost-%COMP%] {
  border: 3px solid;
  border-color: var(--%NS%color-wood-lo) var(--%NS%color-wood-hi) var(--%NS%color-wood-hi) var(--%NS%color-wood-lo);
  display: block;
  overflow: hidden;
  aspect-ratio: 4/3;
}
.thumb[_ngcontent-%COMP%] {
  position: relative;
  display: grid;
  width: 100%;
  height: 100%;
}
.thumb--pets[_ngcontent-%COMP%] {
  grid-template-columns: repeat(4, 1fr);
  grid-template-rows: repeat(3, 1fr);
  gap: 1px;
  background: var(--%NS%color-grid);
}
.pet[_ngcontent-%COMP%] {
  background: var(--%NS%color-sand);
  box-shadow: inset 2px 2px 0 var(--%NS%color-sand-hi), inset -2px -2px 0 var(--%NS%color-sand-lo);
  display: grid;
  place-items: center;
}
.pet[_ngcontent-%COMP%]   app-pet-icon[_ngcontent-%COMP%] {
  width: 72%;
  height: 72%;
}
.pet--picked[_ngcontent-%COMP%] {
  box-shadow: inset 2px 2px 0 var(--%NS%color-sand-lo), inset -2px -2px 0 var(--%NS%color-sand-hi);
  background: var(--%NS%color-paper);
  outline: 2px solid var(--%NS%color-ink);
  outline-offset: -4px;
}
.pet--gone[_ngcontent-%COMP%] {
  background: var(--%NS%color-grid);
  box-shadow: none;
}
.pet-line[_ngcontent-%COMP%] {
  position: absolute;
  inset: 0;
  width: 100%;
  height: 100%;
  pointer-events: none;
}
.pet-line[_ngcontent-%COMP%]   polyline[_ngcontent-%COMP%] {
  fill: none;
  stroke: var(--%NS%color-cinnabar);
  stroke-width: 3px;
  stroke-linecap: round;
  vector-effect: non-scaling-stroke;
}
.thumb--mines[_ngcontent-%COMP%] {
  grid-template-columns: repeat(5, 1fr);
  grid-template-rows: repeat(4, 1fr);
  background: var(--%NS%color-paper);
  container-type: size;
}
.mine-cell[_ngcontent-%COMP%] {
  display: grid;
  place-items: center;
  box-shadow: inset -1px -1px 0 var(--%NS%color-grid);
  font-size: 16cqh;
  font-weight: 800;
  line-height: 1;
}
.mine-cell[_ngcontent-%COMP%]   app-icon[_ngcontent-%COMP%] {
  font-size: 20cqh;
}
.mine-cell--hidden[_ngcontent-%COMP%] {
  background: var(--%NS%color-sand);
  box-shadow: inset 2px 2px 0 var(--%NS%color-sand-hi), inset -2px -2px 0 var(--%NS%color-sand-lo);
}
.mine-cell[data-count="1"][_ngcontent-%COMP%] {
  color: #1f5fae;
}
.mine-cell[data-count="2"][_ngcontent-%COMP%] {
  color: var(--%NS%color-moss);
}
.thumb--chess[_ngcontent-%COMP%] {
  display: block;
  background: var(--%NS%color-paper);
  container-type: size;
}
.thumb--chess[_ngcontent-%COMP%]   svg[_ngcontent-%COMP%] {
  display: block;
  width: 100%;
  height: 100%;
}
.chess-lines[_ngcontent-%COMP%]   path[_ngcontent-%COMP%] {
  fill: none;
  stroke: var(--%NS%color-wood-hi);
  stroke-width: 1px;
  vector-effect: non-scaling-stroke;
}
.piece[_ngcontent-%COMP%] {
  position: absolute;
  display: grid;
  place-items: center;
  width: 28cqh;
  height: 28cqh;
  translate: -50% -50%;
  border-radius: 50%;
  background: var(--%NS%color-sand-hi);
  box-shadow: inset 0 0 0 2px currentColor, 0 2px 0 var(--%NS%color-sand-lo);
  font-family: var(--%NS%font-kai);
  font-size: 17cqh;
  font-weight: 700;
  line-height: 1;
}
.piece--red[_ngcontent-%COMP%] {
  color: var(--%NS%color-piece-red);
}
.piece--black[_ngcontent-%COMP%] {
  color: var(--%NS%color-ink);
}
.thumb--snake[_ngcontent-%COMP%] {
  grid-template-columns: repeat(8, 1fr);
  grid-template-rows: repeat(6, 1fr);
  background: var(--%NS%color-led-bg);
  padding: 4%;
}
.snake-dot[_ngcontent-%COMP%] {
  display: grid;
  place-items: center;
}
.snake-dot[_ngcontent-%COMP%]::before {
  content: "";
  width: 64%;
  height: 64%;
  background: var(--%NS%color-led-dot);
}
.snake-dot--%NS%body[_ngcontent-%COMP%]::before {
  width: 90%;
  height: 90%;
  background: var(--%NS%color-honey);
}
.snake-dot--%NS%head[_ngcontent-%COMP%]::before {
  width: 90%;
  height: 90%;
  background: var(--%NS%color-honey-hi);
  box-shadow: inset 0 0 0 1px var(--%NS%color-honey-lo);
}
.snake-dot--%NS%food[_ngcontent-%COMP%]::before {
  background: var(--%NS%color-cinnabar);
}`]})};var rn=(e,t)=>t.route;function sn(e,t){if(e&1&&(Qs(0,`li`)(1,`a`,10),ya(2,`app-game-thumb`,11),Qs(3,`span`,12)(4,`span`,13),NC(5),Ed(),Qs(6,`span`,14),NC(7),Ed(),Qs(8,`span`,15),NC(9),Ed()(),ya(10,`app-icon`,16),Ed()()),e&2){let n=t.$implicit;DS(),Oy(`routerLink`,n.route),DS(),Oy(`kind`,n.thumb),DS(3),Qy(n.title),DS(2),Qy(n.description),DS(2),Qy(n.meta)}}function ln(e,t){e&1&&(Qs(0,`p`,9),NC(1,`留言載入中…`),Ed())}var cn=`https://giscus.app`;var K=class e{platformId=p(Eo);isBrowser=FV(this.platformId);seoService=p(se);destroyRef=p(de);commentsReady=Z$1(!1);games=[{title:`寵物連連看`,description:`連線最多轉兩個彎，把相同的寵物消掉。`,meta:`限時過關，共 5 關`,route:`/pet-match`,thumb:`pet-match`},{title:`踩地雷`,description:`用數字推理地雷在哪，翻開所有安全的格子。`,meta:`初級、中級、專家`,route:`/minesweeper`,thumb:`minesweeper`},{title:`中國象棋`,description:`和朋友對下，或挑戰電腦。`,meta:`雙人、對電腦、殘局`,route:`/chinese-chess`,thumb:`chinese-chess`},{title:`貪食蛇`,description:`吃到食物就變長，別撞到牆或自己。`,meta:`鍵盤或觸控`,route:`/snake`,thumb:`snake`}];ngOnInit(){this.seoService.updateSeoTags({title:`線上小遊戲中心`,description:`免費線上小遊戲平台,提供貪食蛇、寵物連連看、中國象棋、踩地雷等經典遊戲。支援電腦手機跨平台遊玩,無需下載即可開始。挑戰你的反應力、邏輯思維和策略規劃能力！`,keywords:`線上遊戲,免費遊戲,小遊戲,貪食蛇,寵物連連看,中國象棋,踩地雷,益智遊戲,休閒遊戲,網頁遊戲,HTML5遊戲`,type:`website`,url:`https://mtwmt.com/game/`,canonical:`https://mtwmt.com/game/`}),this.isBrowser&&this.loadGiscus()}loadGiscus(){let t=c=>{c.origin===cn&&(this.commentsReady.set(!0),window.removeEventListener(`message`,t))};window.addEventListener(`message`,t),this.destroyRef.onDestroy(()=>window.removeEventListener(`message`,t));let n=document.createElement(`script`);n.src=`https://giscus.app/client.js`,n.setAttribute(`data-repo`,`mtwmt/game`),n.setAttribute(`data-repo-id`,`R_kgDOPz6_7Q`),n.setAttribute(`data-category`,`General`),n.setAttribute(`data-category-id`,`DIC_kwDOPz6_7c4Cwrwj`),n.setAttribute(`data-mapping`,`pathname`),n.setAttribute(`data-strict`,`0`),n.setAttribute(`data-reactions-enabled`,`1`),n.setAttribute(`data-emit-metadata`,`1`),n.setAttribute(`data-input-position`,`top`),n.setAttribute(`data-theme`,`noborder_dark`),n.setAttribute(`data-lang`,`zh-TW`),n.setAttribute(`crossorigin`,`anonymous`),n.setAttribute(`data-loading`,`lazy`),n.setAttribute(`async`,``);let r=document.getElementById(`comments`);r&&r.appendChild(n)}static ɵfac=function(n){return new(n||e)};static ɵcmp=pd({type:e,selectors:[[`app-home`]],decls:15,vars:3,consts:[[1,`home`,`mx-auto`,`flex`,`w-full`,`max-w-[880px]`,`flex-col`,`gap-6`,`sm:gap-8`],[1,`flex`,`flex-col`,`gap-2`],[`title`,`遊戲中心`,3,`showHome`,`showStar`],[1,`lead`],[`aria-label`,`遊戲`],[1,`games`],[`aria-labelledby`,`comments-title`,1,`comments`],[`id`,`comments-title`],[`id`,`comments`],[1,`comments-loading`],[1,`game-tile`,3,`routerLink`],[1,`game-thumb`,3,`kind`],[1,`game-text`],[1,`game-title`],[1,`game-desc`],[1,`game-meta`],[`name`,`play`,1,`game-go`]],template:function(n,r){n&1&&(Qs(0,`div`,0)(1,`div`,1),ya(2,`app-game-header`,2),Qs(3,`p`,3),NC(4,`打開瀏覽器就能玩，不用下載、沒有廣告。`),Ed()(),Qs(5,`nav`,4)(6,`ul`,5),qT(7,sn,11,5,`li`,null,rn),Ed()(),ya(9,`app-sponsor`),Qs(10,`section`,6)(11,`h2`,7),NC(12,`留言`),Ed(),Qs(13,`div`,8),HT(14,ln,2,0,`p`,9),Ed()()()),n&2&&(DS(2),Oy(`showHome`,!1)(`showStar`,!0),DS(5),GT(r.games),DS(7),$T(r.commentsReady()?-1:14))},dependencies:[pI,le,S,S$1,C],styles:[`
[_nghost-%COMP%] {
  display: block;
}
.lead[_ngcontent-%COMP%] {
  margin: 0;
  font-size: 15px;
  line-height: 1.5;
  color: var(--%NS%color-chalk-muted);
}
.games[_ngcontent-%COMP%] {
  display: grid;
  gap: 8px;
  margin: 0;
  padding: 0;
  list-style: none;
}
@media (min-width: 720px) {
  .games[_ngcontent-%COMP%] {
    grid-template-columns: 1fr 1fr;
    gap: 16px;
  }
}
.game-tile[_ngcontent-%COMP%] {
  background: var(--%NS%color-wood);
  border: 3px solid;
  border-color: var(--%NS%color-wood-hi) var(--%NS%color-wood-lo) var(--%NS%color-wood-lo) var(--%NS%color-wood-hi);
  display: flex;
  align-items: center;
  gap: 8px;
  height: 100%;
  padding: 12px 10px;
  color: var(--%NS%color-chalk);
  text-decoration: none;
  touch-action: manipulation;
}
.game-tile[_ngcontent-%COMP%]:focus-visible {
  outline: 2px solid var(--%NS%color-honey);
  outline-offset: 2px;
}
@media (min-width: 720px) {
  .game-tile[_ngcontent-%COMP%] {
    gap: 16px;
    padding: 12px;
  }
}
.game-tile[_ngcontent-%COMP%]:hover {
  border-color: #6e5847 #1a1410 #1a1410 #6e5847;
}
.game-tile[_ngcontent-%COMP%]:hover   .game-title[_ngcontent-%COMP%] {
  text-decoration: underline;
  text-underline-offset: 4px;
}
.game-tile[_ngcontent-%COMP%]:active {
  border-color: var(--%NS%color-wood-lo) var(--%NS%color-wood-hi) var(--%NS%color-wood-hi) var(--%NS%color-wood-lo);
}
.game-thumb[_ngcontent-%COMP%] {
  flex-shrink: 0;
  width: 96px;
}
@media (min-width: 720px) {
  .game-thumb[_ngcontent-%COMP%] {
    width: min(160px, 18vw);
  }
}
.game-text[_ngcontent-%COMP%] {
  display: flex;
  flex: 1;
  flex-direction: column;
  gap: 4px;
  min-width: 0;
}
.game-title[_ngcontent-%COMP%] {
  font-size: 18px;
  font-weight: 700;
  line-height: 1.25;
}
.game-desc[_ngcontent-%COMP%] {
  font-size: 15px;
  line-height: 1.5;
  color: var(--%NS%color-chalk-muted);
}
.game-meta[_ngcontent-%COMP%] {
  font-size: 13px;
  color: var(--%NS%color-chalk-faint);
}
.game-go[_ngcontent-%COMP%] {
  font-size: 16px;
  color: var(--%NS%color-honey);
}
.comments[_ngcontent-%COMP%]   h2[_ngcontent-%COMP%] {
  margin: 0 0 12px;
  font-size: 18px;
  font-weight: 700;
}
.comments[_ngcontent-%COMP%]   #comments[_ngcontent-%COMP%] {
  min-height: 240px;
}
.comments-loading[_ngcontent-%COMP%] {
  margin: 0;
  font-size: 13px;
  color: var(--%NS%color-chalk-faint);
}`]})};export{K as Home};