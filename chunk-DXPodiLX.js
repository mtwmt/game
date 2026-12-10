import{t as O}from"./chunk-Dq0ZoNP2.js";import{a as se$1,n as S,r as le$1}from"./chunk-CKcsgGqx.js";import{D as Z,E as Vy,J as qh,O as Zy,R as ma,S as Qs,T as UD,V as p$1,W as pd,at as wa,b as NC,c as FV,d as Gh,f as HD,i as DS,it as va,j as eC,lt as r,m as Hy,nt as vC,o as Ed,p as HT,q as qT,r as BT,s as Eo,st as ya,t as $T,u as GT,ut as s,v as L,w as Sd,x as Oy,z as nC}from"./main-SLM5UJHZ.js";var C=(i=>(i.WAITING=`waiting`,i.PLAYING=`playing`,i.PAUSED=`paused`,i.GAME_OVER=`gameover`,i))(C||{});var p={boardSize:20,gameSpeed:150,minGameSpeed:70,speedUpEvery:5,speedUpStep:10,initialSnakeLength:1,scorePerFood:10,minSwipeDistance:30,directionQueueSize:2};function T(a){let e=Math.floor(a/p.scorePerFood),t=Math.floor(e/p.speedUpEvery);return Math.max(p.minGameSpeed,p.gameSpeed-t*p.speedUpStep)}var N={snake:{x:10,y:10},food:{x:5,y:5}};var ee=`RIGHT`;var te={UP:`DOWN`,DOWN:`UP`,LEFT:`RIGHT`,RIGHT:`LEFT`};var ne={ArrowUp:`UP`,ArrowDown:`DOWN`,ArrowLeft:`LEFT`,ArrowRight:`RIGHT`};var ie={title:`貪食蛇遊戲規則`,rules:[`使用方向鍵 (↑↓←→) 或觸控滑動控制蛇的移動方向`,`吃到紅色食物可以增加分數並讓蛇身變長`,`避免撞到邊界牆壁或蛇身本體，否則遊戲結束`,`按空白鍵可以暫停/繼續遊戲`,`遊戲目標是獲得最高分數，挑戰自己的極限`,`每吃 5 個食物速度會變快一點`]};var u=class{static isWithinBounds(e,t){return e.x>=0&&e.x<t&&e.y>=0&&e.y<t}static isCollidingWithSnake(e,t){return t.some(n=>n.x===e.x&&n.y===e.y)}static checkCollision(e,t,n){return this.isWithinBounds(e,n)?this.isCollidingWithSnake(e,t):!0}static isEatingFood(e,t){return e.x===t.x&&e.y===t.y}static isValidDirection(e,t){return te[e]!==t}static canMove(e){return e===`playing`}static isGameStarted(e){return e===`playing`||e===`paused`}static isGameOver(e){return e===`gameover`}static isPaused(e){return e===`paused`}static isSamePosition(e,t){return e.x===t.x&&e.y===t.y}static validateGameState(e){if(e.snake.length===0||e.boardSize<=0||e.score<0||!this.isWithinBounds(e.food,e.boardSize))return!1;for(let t of e.snake)if(!this.isWithinBounds(t,e.boardSize))return!1;return!0}};var y=class{static getNextHeadPosition(e,t){let n=r({},e);switch(t){case`UP`:n.y--;break;case`DOWN`:n.y++;break;case`LEFT`:n.x--;break;case`RIGHT`:n.x++}return n}static executeMove(e,t,n,i){let o=e[0],S=this.getNextHeadPosition(o,t);if(u.checkCollision(S,e,i))return{success:!1,ateFood:!1,collision:!0,newSnake:e};let g=u.isEatingFood(S,n),f=[S,...e];return g||f.pop(),{success:!0,ateFood:g,collision:!1,newSnake:f}}static generateFoodPosition(e,t){let n=t*t,i=0,o;do if(o={x:Math.floor(Math.random()*t),y:Math.floor(Math.random()*t)},i++,i>=n){let S=[];for(let h=0;h<t;h++)for(let g=0;g<t;g++){let f={x:g,y:h};u.isCollidingWithSnake(f,e)||S.push(f)}if(S.length>0)return S[Math.floor(Math.random()*S.length)];return{x:0,y:0}}while(u.isCollidingWithSnake(o,e));return o}static calculateScoreIncrement(e,t){return e?t:0}static detectSwipeDirection(e,t,n,i,o){let S=n-e,h=i-t,g=Math.abs(S),f=Math.abs(h);return Math.max(g,f)<o?null:g>f?S>0?`RIGHT`:`LEFT`:h>0?`DOWN`:`UP`}};var ae={snake:[r({},N.snake)],food:r({},N.food),direction:ee,score:0,gameStatus:`waiting`,boardSize:p.boardSize};var I=class a{platformId=p$1(Eo);isBrowser=FV(this.platformId);gameState=Z(r({},ae));gameTimer=null;directionQueue=[];initializeGame(){this.stopTimer(),this.directionQueue=[];let e=s(r({},ae),{snake:[r({},N.snake)],food:y.generateFoodPosition([N.snake],p.boardSize)});this.gameState.set(e)}startGame(){this.gameState().gameStatus===`waiting`&&(this.gameState.update(t=>s(r({},t),{gameStatus:`playing`})),this.startTimer())}pauseGame(){this.gameState().gameStatus===`playing`&&(this.gameState.update(t=>s(r({},t),{gameStatus:`paused`})),this.stopTimer(),this.directionQueue=[])}resumeGame(){this.gameState().gameStatus===`paused`&&(this.gameState.update(t=>s(r({},t),{gameStatus:`playing`})),this.startTimer())}togglePause(){let e=this.gameState();e.gameStatus===`playing`?this.pauseGame():e.gameStatus===`paused`&&this.resumeGame()}resetGame(){this.stopTimer(),this.initializeGame()}setDirection(e){let t=this.gameState();if(!u.canMove(t.gameStatus))return;let n=this.directionQueue[this.directionQueue.length-1]??t.direction;e===n||!u.isValidDirection(n,e)||this.directionQueue.length<p.directionQueueSize&&this.directionQueue.push(e)}moveSnake(){let e=this.gameState();if(!u.canMove(e.gameStatus))return;let t=this.directionQueue.shift()??e.direction,n=y.executeMove(e.snake,t,e.food,e.boardSize);if(!n.success){this.gameState.update(o=>s(r({},o),{gameStatus:`gameover`})),this.stopTimer();return}let i={snake:n.newSnake,direction:t};n.ateFood&&(i.score=e.score+p.scorePerFood,i.food=y.generateFoodPosition(n.newSnake,e.boardSize)),this.gameState.update(o=>r(r({},o),i)),i.score!==void 0&&T(i.score)!==T(e.score)&&this.startTimer()}startTimer(){this.isBrowser&&(this.stopTimer(),this.gameTimer=window.setInterval(()=>{this.moveSnake()},T(this.gameState().score)))}stopTimer(){this.gameTimer!==null&&(clearInterval(this.gameTimer),this.gameTimer=null)}cleanup(){this.stopTimer()}static ɵfac=function(t){return new(t||a)};static ɵprov=L({token:a,factory:a.ɵfac,providedIn:`root`})};var se=(a,e)=>e.direction;function ce(a,e){a&1&&(Qs(0,`span`),NC(1,` 按上方`),ya(2,`app-icon`,17),Qs(3,`span`,7),NC(4,`開始鈕`),Ed(),Qs(5,`span`,18),NC(6,`或空白鍵開始，方向鍵轉向`),Ed(),Qs(7,`span`,19),NC(8,`開始，用下方按鍵或滑動轉向`),Ed()())}function ue(a,e){a&1&&(Qs(0,`span`),NC(1,`已暫停`),Ed())}function le(a,e){if(a&1&&NC(0),a&2){let t=nC(2);Sd(` 新紀錄！得分\xA0`,t.score(),` `)}}function de(a,e){if(a&1&&NC(0),a&2){let t=nC(2);Zy(` 撞到了，得分\xA0`,t.score(),`，最高\xA0`,e,` `)}}function me(a,e){if(a&1&&NC(0),a&2){let t=nC(2);Sd(` 撞到了，得分\xA0`,t.score(),` `)}}function pe(a,e){if(a&1){let t=eC();Qs(0,`span`),HT(1,le,1,1)(2,de,1,2)(3,me,1,1),Ed(),Qs(4,`span`,20)(5,`button`,21),va(`click`,function(){qh(t);let i=nC();return Gh(i.resetGame())}),NC(6,`再玩一次`),Ed()()}if(a&2){let t,n=nC();DS(),$T(n.record()?.isNew?1:(t=n.record()?.previous)?2:3,t)}}function Se(a,e){a&1&&(Qs(0,`span`),NC(1,`吃到食物就變長，別撞牆`),Ed())}function he(a,e){if(a&1&&ya(0,`span`,22),a&2){let t=e.$implicit;vC(`dot--`+t)}}function ge(a,e){if(a&1){let t=eC();Qs(0,`button`,23),va(`click`,function(){let i=qh(t).$implicit,o=nC();return Gh(o.changeDirection(i.direction))}),ya(1,`app-icon`,9),Ed()}if(a&2){let t=e.$implicit;vC(`pad-key--`+t.direction),ma(`aria-label`,t.label),DS(),Oy(`name`,t.icon)}}var fe=4;var ye=3;var oe=class a{snakeService=p$1(I);seoService=p$1(se$1);gameState=this.snakeService.gameState;boardSize=p.boardSize;gameRules=ie;GameStatus=C;padKeys=[{direction:`UP`,icon:`arrow-up`,label:`向上`},{direction:`LEFT`,icon:`arrow-left`,label:`向左`},{direction:`DOWN`,icon:`arrow-down`,label:`向下`},{direction:`RIGHT`,icon:`arrow-right`,label:`向右`}];snake=wa(()=>this.gameState().snake);food=wa(()=>this.gameState().food);direction=wa(()=>this.gameState().direction);score=wa(()=>this.gameState().score);gameStatus=wa(()=>this.gameState().gameStatus);gameOver=wa(()=>u.isGameOver(this.gameState().gameStatus));gameStarted=wa(()=>u.isGameStarted(this.gameState().gameStatus));isPaused=wa(()=>u.isPaused(this.gameState().gameStatus));scoreText=wa(()=>String(this.score()).padStart(fe,`0`));lengthText=wa(()=>String(this.snake().length).padStart(ye,`0`));cells=wa(()=>{let e=Array(this.boardSize*this.boardSize).fill(`empty`),t=i=>i.y*this.boardSize+i.x;e[t(this.food())]=`food`,this.snake().forEach((i,o)=>{o!==0&&(e[t(i)]=`body`)});let n=this.snake()[0];return n&&(e[t(n)]=this.gameOver()?`crash`:`head`),e});mainAction=wa(()=>{switch(this.gameStatus()){case`playing`:return{icon:`pause`,label:`暫停`};case`paused`:return{icon:`play`,label:`繼續`};case`gameover`:return{icon:`restart`,label:`再玩一次`};default:return{icon:`play`,label:`開始`}}});record=O(()=>this.gameOver(),()=>`snake`,()=>this.score(),`higher`);rulesOpen=!1;touchStartX=0;touchStartY=0;ngOnInit(){this.seoService.updateSeoTags({title:`貪食蛇遊戲`,description:`經典貪食蛇遊戲線上玩！控制貪食蛇吃掉食物,避免撞到自己或牆壁。支援鍵盤方向鍵和觸控操作,考驗你的反應速度和策略規劃。免費暢玩,無需下載！`,keywords:`貪食蛇,貪食蛇遊戲,線上貪食蛇,Snake Game,經典遊戲,免費遊戲,益智遊戲,動作遊戲`,type:`game`,url:`https://mtwmt.com/game/snake`,canonical:`https://mtwmt.com/game/snake`}),this.snakeService.initializeGame()}ngOnDestroy(){this.snakeService.cleanup()}handleKeyPress(e){if(this.rulesOpen)return;let t=this.gameStatus();if(e.key===` `){e.preventDefault(),this.handleSpaceKey(t);return}if(t!==`playing`)return;let n=ne[e.key];n&&(e.preventDefault(),this.snakeService.setDirection(n))}handleSpaceKey(e){e===`waiting`?this.startGame():e===`gameover`?this.resetGame():(e===`playing`||e===`paused`)&&this.togglePause()}startGame(){this.snakeService.startGame()}resetGame(){this.snakeService.resetGame()}onVisibilityChange(){document.hidden&&this.autoPause()}onRulesOpenChange(e){this.rulesOpen=e,e&&this.autoPause()}autoPause(){this.gameStatus()===`playing`&&this.togglePause()}togglePause(){this.snakeService.togglePause()}onMainAction(){this.handleSpaceKey(this.gameStatus())}onTouchStart(e){e.preventDefault();let t=e.touches[0];this.touchStartX=t.clientX,this.touchStartY=t.clientY}onTouchMove(e){e.preventDefault()}onTouchEnd(e){if(this.gameStatus()!==`playing`)return;e.preventDefault();let t=e.changedTouches[0],n=y.detectSwipeDirection(this.touchStartX,this.touchStartY,t.clientX,t.clientY,p.minSwipeDistance);n&&this.snakeService.setDirection(n)}changeDirection(e){this.gameStatus()===`playing`&&this.snakeService.setDirection(e)}static ɵfac=function(t){return new(t||a)};static ɵcmp=pd({type:a,selectors:[[`app-snake`]],hostBindings:function(t,n){t&1&&va(`keydown`,function(o){return n.handleKeyPress(o)},UD)(`visibilitychange`,function(){return n.onVisibilityChange()},HD)},decls:34,vars:12,consts:[[1,`layout`,`mx-auto`,`flex`,`w-full`,`max-w-[max(24rem,calc(var(--cols)*var(--cell)+36px))]`,`flex-col`,`gap-[var(--stack-gap)]`],[`title`,`貪食蛇`,3,`rulesOpenChange`,`gameRules`],[`aria-label`,`貪食蛇`,1,`frame`],[1,`status`],[1,`counter-group`],[`aria-hidden`,`true`],[1,`counter`],[1,`sr-only`],[`type`,`button`,1,`btn`,`btn--primary`,`btn--icon`,3,`click`,`title`],[3,`name`],[`aria-live`,`polite`,1,`message`],[1,`well`,`board-well`],[`role`,`img`,1,`board`,3,`touchstart`,`touchmove`,`touchend`],[1,`dot`,3,`class`],[`role`,`group`,`aria-label`,`方向鍵`,1,`pad`,`only-touch-flex`],[`type`,`button`,1,`btn`,`btn--secondary`,`pad-key`,3,`class`],[1,`hint`,`only-mouse`],[`name`,`play`,1,`mx-1`],[1,`only-mouse`],[1,`only-touch`],[1,`message-actions`],[`type`,`button`,1,`btn`,`btn--primary`,3,`click`],[1,`dot`],[`type`,`button`,1,`btn`,`btn--secondary`,`pad-key`,3,`click`]],template:function(t,n){if(t&1&&(Qs(0,`div`,0)(1,`app-game-header`,1),va(`rulesOpenChange`,function(o){return n.onRulesOpenChange(o)}),Ed(),Qs(2,`section`,2)(3,`div`,3)(4,`div`,4)(5,`span`,5),NC(6,`分數`),Ed(),Qs(7,`span`,6)(8,`span`,7),NC(9,`分數`),Ed(),NC(10),Ed()(),Qs(11,`button`,8),va(`click`,function(){return n.onMainAction()}),ya(12,`app-icon`,9),Ed(),Qs(13,`div`,4)(14,`span`,5),NC(15,`長度`),Ed(),Qs(16,`span`,6)(17,`span`,7),NC(18,`長度`),Ed(),NC(19),Ed()()(),Qs(20,`div`,10),HT(21,ce,9,0,`span`)(22,ue,2,0,`span`)(23,pe,7,1)(24,Se,2,0,`span`),Ed(),Qs(25,`div`,11)(26,`div`,12),va(`touchstart`,function(o){return n.onTouchStart(o)})(`touchmove`,function(o){return n.onTouchMove(o)})(`touchend`,function(o){return n.onTouchEnd(o)}),qT(27,he,1,2,`span`,13,BT),Ed()(),Qs(29,`div`,14),qT(30,ge,2,4,`button`,15,se),Ed(),Qs(32,`p`,16),NC(33,`空白鍵暫停／繼續`),Ed()()()),t&2){let i;Hy(`--%NS%cols`,n.boardSize),DS(),Oy(`gameRules`,n.gameRules),DS(9),Sd(` `,n.scoreText(),` `),DS(),Oy(`title`,n.mainAction().label),ma(`aria-label`,n.mainAction().label),DS(),Oy(`name`,n.mainAction().icon),DS(7),Sd(` `,n.lengthText(),` `),DS(),Vy(`message--danger`,n.gameOver()),DS(),$T((i=n.gameStatus())===n.GameStatus.WAITING?21:i===n.GameStatus.PAUSED?22:i===n.GameStatus.GAME_OVER?23:24),DS(5),ma(`aria-label`,`貪食蛇棋盤，長度 `+n.snake().length),DS(),GT(n.cells()),DS(3),GT(n.padKeys)}},dependencies:[le$1,S],styles:[`
[_nghost-%COMP%] {
  display: block;
}
.layout[_ngcontent-%COMP%] {
  --%NS%rows: var(--%NS%cols);
  --%NS%cell: min( 20px, calc((var(--%NS%viewport-w) - var(--%NS%fit-x)) / var(--%NS%cols)), calc((100dvh - var(--%NS%fit-y) - 3 * (var(--%NS%control-h) + var(--%NS%frame-gap)) - 0px) / var(--%NS%rows)) );
}
@media (pointer: coarse) {
  .layout[_ngcontent-%COMP%] {
    --%NS%cell: min( 20px, calc((var(--%NS%viewport-w) - var(--%NS%fit-x)) / var(--%NS%cols)), calc((100dvh - var(--%NS%fit-y) - 2 * (var(--%NS%control-h) + var(--%NS%frame-gap)) - calc(2 * 52px + 4px + var(--%NS%frame-gap))) / var(--%NS%rows)) );
  }
}
.board-well[_ngcontent-%COMP%] {
  background: var(--%NS%color-led-bg);
}
.board[_ngcontent-%COMP%] {
  display: grid;
  grid-template-columns: repeat(var(--%NS%cols), var(--%NS%cell));
  grid-auto-rows: var(--%NS%cell);
  touch-action: none;
  -webkit-user-select: none;
  user-select: none;
}
.dot[_ngcontent-%COMP%] {
  display: grid;
  place-items: center;
}
.dot[_ngcontent-%COMP%]::before {
  content: "";
  width: 70%;
  height: 70%;
  background: var(--%NS%color-led-dot);
}
.dot--%NS%body[_ngcontent-%COMP%]::before {
  width: 90%;
  height: 90%;
  background: var(--%NS%color-honey);
}
.dot--%NS%head[_ngcontent-%COMP%]::before {
  width: 90%;
  height: 90%;
  background: var(--%NS%color-honey-hi);
  box-shadow: inset 0 0 0 1px var(--%NS%color-honey-lo);
}
.dot--%NS%crash[_ngcontent-%COMP%]::before {
  width: 100%;
  height: 100%;
  background: var(--%NS%color-cinnabar-soft);
  clip-path: polygon(22% 0, 50% 28%, 78% 0, 100% 22%, 72% 50%, 100% 78%, 78% 100%, 50% 72%, 22% 100%, 0 78%, 28% 50%, 0 22%);
}
.dot--%NS%food[_ngcontent-%COMP%]::before {
  background: var(--%NS%color-cinnabar);
}
.pad[_ngcontent-%COMP%] {
  display: grid;
  grid-template-columns: repeat(3, 64px);
  grid-template-rows: repeat(2, 52px);
  gap: 4px;
  justify-content: center;
}
.pad[_ngcontent-%COMP%]   .pad-key[_ngcontent-%COMP%] {
  width: 64px;
  height: 52px;
  padding: 0;
  font-size: 22px;
}
.pad-key--UP[_ngcontent-%COMP%] {
  grid-area: 1/2;
}
.pad-key--LEFT[_ngcontent-%COMP%] {
  grid-area: 2/1;
}
.pad-key--DOWN[_ngcontent-%COMP%] {
  grid-area: 2/2;
}
.pad-key--RIGHT[_ngcontent-%COMP%] {
  grid-area: 2/3;
}
.only-touch[_ngcontent-%COMP%], 
.only-touch-flex[_ngcontent-%COMP%] {
  display: none;
}
@media (pointer: coarse) {
  .only-touch[_ngcontent-%COMP%] {
    display: inline;
  }
  .only-touch-flex[_ngcontent-%COMP%] {
    display: grid;
  }
  .only-mouse[_ngcontent-%COMP%] {
    display: none;
  }
}`]})};export{oe as Snake};