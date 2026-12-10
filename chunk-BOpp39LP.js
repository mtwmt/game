import{t as z$1}from"./chunk-D6-RJ1Ef.js";import{t as O}from"./chunk-Dq0ZoNP2.js";import{t as g}from"./chunk-CFBCz-tf.js";import{a as se,n as S$1,r as le}from"./chunk-CKcsgGqx.js";import{C as Qy,D as Z,E as Vy,J as qh,O as Zy,R as ma,S as Qs,V as p,W as pd,Z as sa,at as wa,b as NC,c as FV,ct as zT,d as Gh,f as HD,i as DS,it as va,j as eC,lt as r,m as Hy,nt as vC,o as Ed,p as HT,q as qT,r as BT,s as Eo,st as ya,t as $T,u as GT,ut as s,v as L$1,w as Sd,x as Oy,z as nC}from"./main-SLM5UJHZ.js";var R=(a=>(a.WAITING=`waiting`,a.PLAYING=`playing`,a.WON=`won`,a.LOST=`lost`,a))(R||{});var G=(a=>(a.BEGINNER=`beginner`,a.INTERMEDIATE=`intermediate`,a.EXPERT=`expert`,a.CUSTOM=`custom`,a))(G||{});var _e={beginner:{width:9,height:9,mineCount:10,name:`初級`},intermediate:{width:16,height:16,mineCount:40,name:`中級`},expert:{width:30,height:16,mineCount:99,name:`專家`},custom:{width:16,height:16,mineCount:40,name:`自訂`}};var be={beginner:{width:8,height:8,mineCount:8,name:`初級`},intermediate:{width:11,height:11,mineCount:20,name:`中級`},expert:{width:12,height:15,mineCount:40,name:`專家`},custom:{width:11,height:11,mineCount:20,name:`自訂`}};var ue={MOBILE_HORIZONTAL_GUTTER:44,MOBILE_VERTICAL_GUTTER:264};var ve={cellSize:34,paddingHorizontal:ue.MOBILE_HORIZONTAL_GUTTER,paddingVertical:ue.MOBILE_VERTICAL_GUTTER};var me={width:11,height:12,mineCount:23};function Se(i,e){let t=z$1(i,e,ve),{width:n,height:a}=me;return t.width*t.height<n*a?r({},me):{width:t.width,height:t.height,mineCount:t.elementCount}}function xe(i,e){let t=Se(i,e);return{beginner:{width:8,height:8,mineCount:8,name:`初級`},intermediate:{width:11,height:11,mineCount:20,name:`中級`},expert:{width:t.width,height:t.height,mineCount:t.mineCount,name:`專家`},custom:{width:11,height:11,mineCount:20,name:`自訂`}}}function L(i,e,t){return i&&e&&t?xe(e,t):i?be:_e}var I={MIN_BOARD_SIZE:5,MAX_BOARD_SIZE:50,MIN_MINE_COUNT:1};var d=class{static isValidPosition(e,t,n){return e.x>=0&&e.x<t&&e.y>=0&&e.y<n}static isValidGameConfig(e,t,n){let a=e*t;return e>=I.MIN_BOARD_SIZE&&t>=I.MIN_BOARD_SIZE&&e<=I.MAX_BOARD_SIZE&&t<=I.MAX_BOARD_SIZE&&n>=I.MIN_MINE_COUNT&&n<a}static canMakeMove(e){return e.gameStatus===`playing`||e.gameStatus===`waiting`}static canRevealCell(e){return!e.isRevealed&&!e.isFlagged}static canToggleFlag(e){return!e.isRevealed}static checkWinCondition(e){let n=e.width*e.height-e.mineCount;return e.revealedCount===n}static checkGameOver(e){return e.isMine&&e.isRevealed}static getNeighborPositions(e,t,n){let a=[];for(let o=-1;o<=1;o++)for(let r=-1;r<=1;r++){if(o===0&&r===0)continue;let g={x:e.x+o,y:e.y+r};this.isValidPosition(g,t,n)&&a.push(g)}return a}static isValidFlagCount(e,t){return e<=t}};var B=class{static generateMinePositions(e,t,n,a){e*t;let r=/* @__PURE__ */ new Set;if(a){let _=d.getNeighborPositions(a,e,t);r.add(this.positionToString(a)),_.forEach(P=>{r.add(this.positionToString(P))})}let g=[];for(let _=0;_<e;_++)for(let P=0;P<t;P++){let Z={x:_,y:P};r.has(this.positionToString(Z))||g.push(Z)}let O=g.length,Ce=Math.min(n,O),Y=[],ye=this.shuffleArray([...g]);for(let _=0;_<Ce;_++)Y.push(ye[_]);return Y}static calculateNeighborMineCounts(e,t,n){for(let a=0;a<n;a++)for(let o=0;o<t;o++){let r=e[a][o];r.isMine||(r.neighborMineCount=this.countNeighborMines({x:o,y:a},e,t,n))}}static countNeighborMines(e,t,n,a){return d.getNeighborPositions(e,n,a).reduce((r,g)=>{return r+(t[g.y][g.x].isMine?1:0)},0)}static shuffleArray(e){let t=[...e];for(let n=t.length-1;n>0;n--){let a=Math.floor(Math.random()*(n+1));[t[n],t[a]]=[t[a],t[n]]}return t}static positionToString(e){return`${e.x},${e.y}`}static positionsEqual(e,t){return e.x===t.x&&e.y===t.y}};var we=250;var z={board:[],width:9,height:9,mineCount:10,revealedCount:0,flaggedCount:0,gameStatus:`waiting`,gameTime:0,isFirstClick:!0,difficulty:`beginner`};var $=class i{gameState=Z(r({},z));gameTimer=null;timerStartedAt=0;pausedAt=null;isMobile=!1;screenWidth=0;screenHeight=0;setDeviceType(e,t,n){this.isMobile=e,this.screenWidth=t||0,this.screenHeight=n||0}initializeGame(e=`beginner`){this.stopTimer();let n=L(this.isMobile,this.screenWidth,this.screenHeight)[e];if(!d.isValidGameConfig(n.width,n.height,n.mineCount)){console.error(`Invalid game configuration`);return}let a=s(r({},z),{width:n.width,height:n.height,mineCount:n.mineCount,difficulty:e,board:this.createEmptyBoard(n.width,n.height)});this.gameState.set(a)}createEmptyBoard(e,t){let n=[];for(let a=0;a<t;a++){n[a]=[];for(let o=0;o<e;o++)n[a][o]={position:{x:o,y:a},isMine:!1,isRevealed:!1,isFlagged:!1,neighborMineCount:0,id:`cell-${o}-${a}`}}return n}initializeMines(e,t){B.generateMinePositions(t.width,t.height,t.mineCount,e).forEach(a=>{t.board[a.y][a.x].isMine=!0}),B.calculateNeighborMineCounts(t.board,t.width,t.height)}revealCell(e){let t=this.gameState();if(!d.canMakeMove(t))return{success:!1,gameOver:!1,cellsRevealed:[],gameStatus:t.gameStatus};if(!d.isValidPosition(e,t.width,t.height))return{success:!1,gameOver:!1,cellsRevealed:[],gameStatus:t.gameStatus};let n=t.board[e.y][e.x];if(!d.canRevealCell(n))return{success:!1,gameOver:!1,cellsRevealed:[],gameStatus:t.gameStatus};t.isFirstClick&&(this.initializeMines(e,t),this.startTimer(),t.gameStatus=`playing`,t.isFirstClick=!1);let a=this.revealCellRecursive(e,t);return d.checkGameOver(t.board[e.y][e.x])?(t.gameStatus=`lost`,t.triggeredMinePosition=e,this.finishTimer(t),this.revealAllMines(t)):d.checkWinCondition(t)&&(t.gameStatus=`won`,this.finishTimer(t)),this.gameState.update(o=>s(r({},o),{board:t.board,revealedCount:t.revealedCount,gameStatus:t.gameStatus,gameTime:t.gameTime,isFirstClick:t.isFirstClick,triggeredMinePosition:t.triggeredMinePosition})),{success:!0,gameOver:t.gameStatus!==`playing`,cellsRevealed:a,gameStatus:t.gameStatus}}chordCell(e){let t=this.gameState();if(t.isFirstClick||!d.canMakeMove(t))return;let n=t.board[e.y]?.[e.x];if(!n?.isRevealed||n.neighborMineCount===0)return;let a=d.getNeighborPositions(e,t.width,t.height);if(a.filter(r=>t.board[r.y][r.x].isFlagged).length===n.neighborMineCount)for(let r of a){let g=this.gameState().board[r.y][r.x];if(!(g.isRevealed||g.isFlagged)&&(this.revealCell(r),this.gameState().gameStatus!==`playing`))break}}revealCellRecursive(e,t){let n=t.board[e.y][e.x],a=[];return n.isRevealed||n.isFlagged||(n.isRevealed=!0,t.revealedCount++,a.push(e),n.isMine)||n.neighborMineCount===0&&d.getNeighborPositions(e,t.width,t.height).forEach(r=>{let g=t.board[r.y][r.x];if(!g.isRevealed&&!g.isFlagged&&!g.isMine){let O=this.revealCellRecursive(r,t);a.push(...O)}}),a}toggleFlag(e){let t=this.gameState();if(!d.canMakeMove(t)||!d.isValidPosition(e,t.width,t.height))return!1;let n=t.board[e.y][e.x];if(!d.canToggleFlag(n))return!1;if(n.isFlagged)n.isFlagged=!1,t.flaggedCount--;else if(d.isValidFlagCount(t.flaggedCount+1,t.mineCount))n.isFlagged=!0,t.flaggedCount++;else return!1;return this.gameState.update(a=>s(r({},a),{board:t.board,flaggedCount:t.flaggedCount})),!0}revealAllMines(e){for(let t=0;t<e.height;t++)for(let n=0;n<e.width;n++){let a=e.board[t][n];a.isMine&&(a.isRevealed=!0)}}startTimer(){this.timerStartedAt=Date.now(),this.pausedAt=null,this.runTimer()}pauseTimer(){this.gameTimer!==null&&(this.stopTimer(),this.pausedAt=Date.now())}resumeTimer(){this.pausedAt!==null&&(this.timerStartedAt+=Date.now()-this.pausedAt,this.pausedAt=null,this.runTimer())}runTimer(){this.gameTimer=window.setInterval(()=>{let e=this.elapsedSeconds();e!==this.gameState().gameTime&&this.gameState.update(t=>s(r({},t),{gameTime:e}))},we)}elapsedSeconds(){let e=this.pausedAt??Date.now();return Math.max(0,Math.floor((e-this.timerStartedAt)/1e3))}finishTimer(e){e.gameTime=this.elapsedSeconds(),this.stopTimer()}stopTimer(){this.gameTimer!==null&&(clearInterval(this.gameTimer),this.gameTimer=null),this.pausedAt=null}resetGame(){let e=this.gameState().difficulty;this.initializeGame(e)}setDifficulty(e){this.initializeGame(e)}setCustomGame(e,t,n){if(!d.isValidGameConfig(e,t,n)){console.error(`Invalid custom game configuration`);return}this.stopTimer();let a=s(r({},z),{width:e,height:t,mineCount:n,difficulty:`custom`,board:this.createEmptyBoard(e,t)});this.gameState.set(a)}getRemainingMineCount(){let e=this.gameState();return e.mineCount-e.flaggedCount}cleanup(){this.stopTimer()}static ɵfac=function(t){return new(t||i)};static ɵprov=L$1({token:i,factory:i.ɵfac,providedIn:`root`})};var Te={hidden:null,flag:`flag`,open:null,mine:`mine`,boom:`mine`,wrong:`cross`};function Ee(i){return`\u7B2C ${i.y+1} \u5217\u7B2C ${i.x+1} \u6B04`}function S(i,e,t,n){return{state:e,count:e===`open`?i.neighborMineCount:0,icon:Te[e],playable:t,label:`${Ee(i.position)}\uFF0C${n}`}}function de(i){let e=i.neighborMineCount;return S(i,`open`,!1,e===0?`空白`:`\u5468\u570D ${e} \u9846\u5730\u96F7`)}function Ne(i,e){return i.isMine&&i.isFlagged?S(i,`flag`,!1,`正確標記的地雷`):i.isMine?e?.x===i.position.x&&e?.y===i.position.y?S(i,`boom`,!1,`引爆的地雷`):S(i,`mine`,!1,`地雷`):i.isFlagged?S(i,`wrong`,!1,`錯誤標記`):i.isRevealed?de(i):S(i,`hidden`,!1,`未翻開`)}function ge(i,e,t){if(e===`lost`)return Ne(i,t);if(i.isRevealed)return de(i);let n=e!==`won`;return i.isFlagged?S(i,`flag`,n,`已插旗`):S(i,`hidden`,n,`未翻開`)}function De(i,e){if(i&1){let t=eC();Qs(0,`label`,5)(1,`input`,17),va(`change`,function(){let a=qh(t).$implicit,o=nC();return Gh(o.selectDifficulty(a))}),Ed(),NC(2),Ed()}if(i&2){let t=e.$implicit,n=nC();DS(),Oy(`value`,t)(`checked`,n.isCurrentDifficulty(t)),DS(),Sd(` `,n.getDifficultyName(t),` `)}}function Ie(i,e){if(i&1){let t=eC();Qs(0,`span`),NC(1),Ed(),Qs(2,`span`,18)(3,`button`,19),va(`click`,function(){qh(t);let a=nC();return Gh(a.resetGame())}),NC(4,`再玩一次`),Ed()()}if(i&2){let t=nC();DS(),Sd(`踩到地雷了，完成 `,t.getProgressPercentage(),`%`)}}function Oe(i,e){if(i&1&&NC(0),i&2){let t=nC(2);Sd(` 新紀錄！用時\xA0`,t.formattedTime(),` `)}}function Pe(i,e){if(i&1&&NC(0),i&2){let t=nC(2);Zy(` 用時\xA0`,t.formattedTime(),`，最佳\xA0`,e,` `)}}function Fe(i,e){if(i&1&&NC(0),i&2){let t=nC(2);Sd(` 全部清除！用時\xA0`,t.formattedTime(),` `)}}function Re(i,e){if(i&1){let t=eC();Qs(0,`span`),HT(1,Oe,1,1)(2,Pe,1,2)(3,Fe,1,1),Ed(),Qs(4,`span`,18)(5,`button`,19),va(`click`,function(){qh(t);let a=nC();return Gh(a.resetGame())}),NC(6,`再玩一次`),Ed(),Qs(7,`button`,20),va(`click`,function(){qh(t);let a=nC();return Gh(a.setDifficulty(a.nextDifficulty()))}),NC(8),Ed()()}if(i&2){let t,n=nC();DS(),$T(n.record()?.isNew?1:(t=n.bestTimeText())?2:3,t),DS(7),Sd(` `,n.nextDifficultyLabel(),` `)}}function Ge(i,e){if(i&1&&(Qs(0,`span`),NC(1),Ed()),i&2){let t=nC();DS(),Sd(`已翻開 `,t.getProgressPercentage(),`%`)}}function Be(i,e){i&1&&(Qs(0,`span`),NC(1,`點任一格開始，第一下不會踩到地雷`),Ed())}function Ae(i,e){if(i&1&&ya(0,`app-icon`,10),i&2){let t=nC().$implicit;Oy(`name`,t.icon)}}function ke(i,e){if(i&1&&NC(0),i&2){let t=nC().$implicit;Sd(` `,t.count,` `)}}function Ve(i,e){if(i&1){let t=eC();Qs(0,`button`,22),va(`click`,function(){let a=qh(t).$index,o=nC().$index,r=nC(2);return Gh(r.onCellClick({x:a,y:o}))})(`contextmenu`,function(a){let o=qh(t).$index,r=nC().$index,g=nC(2);return Gh(g.onCellRightClick(a,{x:o,y:r}))})(`keydown.f`,function(){let a=qh(t).$index,o=nC().$index,r=nC(2);return Gh(r.onCellFlagKey({x:a,y:o}))}),HT(1,Ae,1,1,`app-icon`,10)(2,ke,1,1),Ed()}if(i&2){let t=e.$implicit,n=nC(3);vC(`cell--`+t.state),Vy(`cell--playable`,t.playable),Oy(`disabled`,n.isGameOver()),ma(`data-count`,t.count||null)(`aria-label`,t.label),DS(),$T(t.icon?1:t.count>0?2:-1)}}function Le(i,e){if(i&1&&qT(0,Ve,3,8,`button`,21,BT),i&2){let t=e.$implicit;GT(t)}}function $e(i,e){if(i&1&&(Qs(0,`div`,14),qT(1,Le,2,0,null,null,BT),Ed()),i&2){let t=nC();Oy(`appGridNav`,t.gameState().width),DS(),GT(t.cellViews())}}function We(i,e){i&1&&ya(0,`div`,15)}function Ue(i,e){if(i&1){let t=eC();Qs(0,`fieldset`,3)(1,`legend`,4),NC(2,`點擊格子時的操作`),Ed(),Qs(3,`label`,5)(4,`input`,23),va(`change`,function(){qh(t);let a=nC();return Gh(a.setGameMode(`dig`))}),Ed(),ya(5,`span`,24),NC(6,` 翻開 `),Ed(),Qs(7,`label`,5)(8,`input`,23),va(`change`,function(){qh(t);let a=nC();return Gh(a.setGameMode(`flag`))}),Ed(),ya(9,`app-icon`,25),NC(10,` 插旗 `),Ed()()}if(i&2){let t=nC();DS(4),Oy(`checked`,t.gameMode()===`dig`),DS(4),Oy(`checked`,t.gameMode()===`flag`)}}function He(i,e){i&1&&(Qs(0,`p`,16)(1,`span`),NC(2,`左鍵翻開，右鍵插旗`),Ed(),Qs(3,`span`),NC(4,`方向鍵移動、Enter 翻開、F 插旗`),Ed()())}var ze=3;var fe=`minesweeper-difficulty`;var X=`beginner`;var Xe=[`beginner`,`intermediate`,`expert`];var pe=class i{minesweeperService=p($);platformId=p(Eo);seoService=p(se);rulesOpen=!1;gameState=this.minesweeperService.gameState;GameStatus=R;Difficulty=G;difficultyConfigs=wa(()=>L(this.isMobile(),this.getScreenWidth(),this.getScreenHeight()));difficultyOptions=[`beginner`,`intermediate`,`expert`];isMobile=Z(this.checkIsMobile());isBoardReady=Z(!1);constructor(){sa(()=>this.isBoardReady.set(!0))}gameMode=Z(`dig`);gameRules=wa(()=>{let e=[`點擊格子來揭開它們，避免點到地雷`,`數字表示該格子周圍8格中地雷的數量`],t=this.isMobile()?[`用棋盤下方的「翻開／插旗」切換點擊的作用`,`翻開：點擊揭開格子`,`插旗：點擊標記／取消標記地雷`]:[`左鍵點擊揭開格子`,`右鍵點擊標記/取消標記地雷`],n=[`鍵盤：方向鍵移動，Enter 翻開，F 插旗`,`數字周圍的旗子插滿後，點那個數字可一次翻開周圍其餘格子`,`揭開所有非地雷格子即可獲勝`,`點到地雷就會失敗`,`第一次點擊保證不會踩到地雷`,`旗標數量不能超過地雷總數`];return{title:`踩地雷遊戲規則`,rules:[...e,...t,...n]}});remainingMines=wa(()=>this.minesweeperService.getRemainingMineCount());formattedTime=wa(()=>he(this.gameState().gameTime));record=O(()=>this.gameState().gameStatus===`won`,()=>{let{width:e,height:t,mineCount:n}=this.gameState();return`minesweeper:${e}x${t}:${n}`},()=>this.gameState().gameTime,`lower`);bestTimeText=wa(()=>{let e=this.record()?.previous;return e==null?null:he(e)});cellViews=wa(()=>{let{board:e,gameStatus:t,triggeredMinePosition:n}=this.gameState();return e.map(a=>a.map(o=>ge(o,t,n)))});remainingMinesText=wa(()=>String(this.remainingMines()).padStart(ze,`0`));statusIcon=wa(()=>{switch(this.gameState().gameStatus){case`won`:return`check`;case`lost`:return`mine`;default:return`restart`}});nextDifficulty=wa(()=>{let e=this.difficultyOptions;return e[(e.indexOf(this.gameState().difficulty)+1)%e.length]});nextDifficultyLabel=wa(()=>{let e=this.nextDifficulty(),t=this.getDifficultyName(e);return e===`beginner`?`\u56DE\u5230${t}`:`\u6311\u6230${t}`});isGameOver=wa(()=>{let e=this.gameState().gameStatus;return e===`lost`||e===`won`});ngOnInit(){this.seoService.updateSeoTags({title:`踩地雷`,description:`經典踩地雷遊戲線上玩！點擊格子避開隱藏的地雷,數字提示周圍地雷數量。支援多種難度,考驗你的邏輯推理和運氣。免費暢玩,支援手機電腦！`,keywords:`踩地雷,踩地雷遊戲,掃雷,Minesweeper,益智遊戲,邏輯遊戲,經典遊戲,免費遊戲`,type:`game`,url:`https://mtwmt.com/game/minesweeper`,canonical:`https://mtwmt.com/game/minesweeper`}),this.minesweeperService.setDeviceType(this.isMobile(),this.getScreenWidth(),this.getScreenHeight()),this.minesweeperService.initializeGame(this.loadDifficulty())}ngOnDestroy(){this.minesweeperService.cleanup()}onVisibilityChange(){this.syncTimer()}onRulesOpenChange(e){this.rulesOpen=e,this.syncTimer()}syncTimer(){document.hidden||this.rulesOpen?this.minesweeperService.pauseTimer():this.minesweeperService.resumeTimer()}onCellClick(e){if(this.gameState().board[e.y][e.x].isRevealed){this.minesweeperService.chordCell(e);return}this.isMobile()?this.gameMode()===`dig`?this.minesweeperService.revealCell(e):this.minesweeperService.toggleFlag(e):this.minesweeperService.revealCell(e)}onCellRightClick(e,t){e.preventDefault(),this.isMobile()||this.minesweeperService.toggleFlag(t)}onCellFlagKey(e){this.minesweeperService.toggleFlag(e)}setDifficulty(e){this.minesweeperService.setDifficulty(e),this.saveDifficulty(e)}loadDifficulty(){if(!FV(this.platformId))return X;try{let e=localStorage.getItem(fe);return e&&Xe.includes(e)?e:X}catch(e){return X}}saveDifficulty(e){if(FV(this.platformId))try{localStorage.setItem(fe,e)}catch(t){}}selectDifficulty(e){this.isCurrentDifficulty(e)||this.setDifficulty(e)}resetGame(){this.minesweeperService.resetGame()}getDifficultyName(e){return this.difficultyConfigs()[e].name}isCurrentDifficulty(e){return this.gameState().difficulty===e}getProgressPercentage(){let e=this.gameState(),t=e.width*e.height-e.mineCount;return t===0?0:Math.round(e.revealedCount/t*100)}checkIsMobile(){return FV(this.platformId)?/Android|webOS|iPhone|iPad|iPod|BlackBerry|IEMobile|Opera Mini/i.test(navigator.userAgent)||window.innerWidth<768:!1}getScreenWidth(){return FV(this.platformId)?window.innerWidth:0}getScreenHeight(){return FV(this.platformId)?window.innerHeight:0}setGameMode(e){this.gameMode.set(e)}static ɵfac=function(t){return new(t||i)};static ɵcmp=pd({type:i,selectors:[[`app-minesweeper`]],hostBindings:function(t,n){t&1&&va(`visibilitychange`,function(){return n.onVisibilityChange()},HD)},decls:32,vars:23,consts:[[1,`layout`,`mx-auto`,`flex`,`w-full`,`max-w-[max(24rem,calc(var(--cols)*var(--cell)+36px))]`,`flex-col`,`gap-[var(--stack-gap)]`],[`title`,`踩地雷`,3,`rulesOpenChange`,`gameRules`],[`aria-label`,`踩地雷`,1,`frame`],[1,`segmented`],[1,`sr-only`],[1,`segment`],[1,`status`],[`title`,`剩餘地雷`,1,`counter`],[`name`,`mine`,1,`counter-icon`],[`type`,`button`,1,`btn`,`btn--secondary`,`btn--icon`,3,`click`,`title`],[3,`name`],[`title`,`遊戲時間`,1,`counter`],[`aria-live`,`polite`,1,`message`],[`role`,`region`,`aria-label`,`踩地雷棋盤`,1,`well`,`board-well`],[`gridCell`,`.cell`,`gridExit`,`.message-actions .btn`,1,`board`,3,`appGridNav`],[`aria-hidden`,`true`,1,`board-placeholder`],[1,`hint`],[`type`,`radio`,`name`,`minesweeper-difficulty`,1,`sr-only`,3,`change`,`value`,`checked`],[1,`message-actions`],[`type`,`button`,1,`btn`,`btn--primary`,3,`click`],[`type`,`button`,1,`btn`,`btn--secondary`,3,`click`],[`type`,`button`,1,`cell`,3,`class`,`cell--playable`,`disabled`],[`type`,`button`,1,`cell`,3,`click`,`contextmenu`,`keydown.f`,`disabled`],[`type`,`radio`,`name`,`minesweeper-mode`,1,`sr-only`,3,`change`,`checked`],[`aria-hidden`,`true`,1,`mode-tile`],[`name`,`flag`,1,`mode-icon`]],template:function(t,n){if(t&1&&(Qs(0,`div`,0)(1,`app-game-header`,1),va(`rulesOpenChange`,function(o){return n.onRulesOpenChange(o)}),Ed(),Qs(2,`section`,2)(3,`fieldset`,3)(4,`legend`,4),NC(5,`難度`),Ed(),qT(6,De,3,3,`label`,5,zT),Ed(),Qs(8,`div`,6)(9,`div`,7),ya(10,`app-icon`,8),Qs(11,`span`,4),NC(12,`剩餘地雷`),Ed(),Qs(13,`span`),NC(14),Ed()(),Qs(15,`button`,9),va(`click`,function(){return n.resetGame()}),ya(16,`app-icon`,10),Ed(),Qs(17,`div`,11)(18,`span`,4),NC(19,`遊戲時間`),Ed(),Qs(20,`span`),NC(21),Ed()()(),Qs(22,`div`,12),HT(23,Ie,5,1)(24,Re,9,2)(25,Ge,2,1,`span`)(26,Be,2,0,`span`),Ed(),Qs(27,`div`,13),HT(28,$e,3,1,`div`,14)(29,We,1,0,`div`,15),Ed(),HT(30,Ue,11,2,`fieldset`,3)(31,He,5,0,`p`,16),Ed()()),t&2){let a;Hy(`--%NS%cols`,n.gameState().width)(`--%NS%rows`,n.gameState().height),Vy(`layout--touch`,n.isMobile()),DS(),Oy(`gameRules`,n.gameRules()),DS(5),GT(n.difficultyOptions),DS(8),Qy(n.remainingMinesText()),DS(),Vy(`restart--lost`,n.gameState().gameStatus===n.GameStatus.LOST)(`restart--won`,n.gameState().gameStatus===n.GameStatus.WON),Oy(`title`,n.isGameOver()?`再玩一次`:`重新開始`),ma(`aria-label`,n.isGameOver()?`再玩一次`:`重新開始`),DS(),Oy(`name`,n.statusIcon()),DS(5),Qy(n.formattedTime()),DS(),Vy(`message--danger`,n.gameState().gameStatus===n.GameStatus.LOST)(`message--success`,n.gameState().gameStatus===n.GameStatus.WON),DS(),$T((a=n.gameState().gameStatus)===n.GameStatus.LOST?23:a===n.GameStatus.WON?24:a===n.GameStatus.PLAYING?25:26),DS(5),$T(n.isBoardReady()?28:29),DS(2),$T(n.isMobile()?30:31)}},dependencies:[le,g,S$1],styles:[`
[_nghost-%COMP%] {
  display: block;
}
.layout[_ngcontent-%COMP%] {
  --%NS%cell: min( 28px, calc((var(--%NS%viewport-w) - var(--%NS%fit-x)) / var(--%NS%cols)), calc((100dvh - var(--%NS%fit-y) - 4 * (var(--%NS%control-h) + var(--%NS%frame-gap)) - 0px) / var(--%NS%rows)) );
}
.layout--touch[_ngcontent-%COMP%] {
  --%NS%cell: min( 44px, calc((var(--%NS%viewport-w) - var(--%NS%fit-x)) / var(--%NS%cols)), calc((100dvh - var(--%NS%fit-y) - 4 * (var(--%NS%control-h) + var(--%NS%frame-gap)) - 0px) / var(--%NS%rows)) );
}
.counter-icon[_ngcontent-%COMP%] {
  font-size: 18px;
}
.restart--lost[_ngcontent-%COMP%] {
  color: var(--%NS%color-cinnabar);
}
.restart--won[_ngcontent-%COMP%] {
  color: var(--%NS%color-moss);
}
.board-well[_ngcontent-%COMP%] {
  background: var(--%NS%color-grid);
}
.board[_ngcontent-%COMP%] {
  display: grid;
  grid-template-columns: repeat(var(--%NS%cols), var(--%NS%cell));
  grid-auto-rows: var(--%NS%cell);
  width: max-content;
  touch-action: none;
  -webkit-user-select: none;
  user-select: none;
}
.board-placeholder[_ngcontent-%COMP%] {
  width: calc(var(--%NS%cols) * var(--%NS%cell));
  height: calc(var(--%NS%rows) * var(--%NS%cell));
  max-width: 100%;
  background: var(--%NS%color-sand);
}
.cell[_ngcontent-%COMP%] {
  display: grid;
  place-items: center;
  font-size: calc(var(--%NS%cell) * 0.6);
  font-weight: 800;
  line-height: 1;
  color: var(--%NS%color-ink);
}
.cell[_ngcontent-%COMP%]:focus-visible {
  outline: 2px solid var(--%NS%color-ink);
  outline-offset: -3px;
}
.cell[_ngcontent-%COMP%]:focus-visible {
  position: relative;
  z-index: 1;
}
.cell[_ngcontent-%COMP%]:disabled {
  cursor: default;
}
.cell[_ngcontent-%COMP%]   app-icon[_ngcontent-%COMP%] {
  font-size: calc(var(--%NS%cell) * 0.62);
}
.cell--hidden[_ngcontent-%COMP%], 
.cell--flag[_ngcontent-%COMP%] {
  background: var(--%NS%color-sand);
  box-shadow: inset 3px 3px 0 var(--%NS%color-sand-hi), inset -3px -3px 0 var(--%NS%color-sand-lo);
}
.cell--playable[_ngcontent-%COMP%] {
  cursor: pointer;
}
.cell--%NS%playable[_ngcontent-%COMP%]:hover {
  background: var(--%NS%color-sand-hover);
}
.cell--%NS%playable[_ngcontent-%COMP%]:active {
  box-shadow: inset 3px 3px 0 var(--%NS%color-sand-lo), inset -3px -3px 0 var(--%NS%color-sand-hi);
  background: var(--%NS%color-paper);
}
.cell--open[_ngcontent-%COMP%], 
.cell--mine[_ngcontent-%COMP%], 
.cell--wrong[_ngcontent-%COMP%], 
.cell--boom[_ngcontent-%COMP%] {
  background: var(--%NS%color-paper);
  box-shadow: inset -1px -1px 0 var(--%NS%color-grid);
}
.cell--boom[_ngcontent-%COMP%] {
  background: var(--%NS%color-cinnabar);
}
.cell--open[data-count][_ngcontent-%COMP%]:not(:disabled) {
  cursor: pointer;
}
.cell[data-count="1"][_ngcontent-%COMP%] {
  color: #1f5fae;
}
.cell[data-count="2"][_ngcontent-%COMP%] {
  color: var(--%NS%color-moss);
}
.cell[data-count="3"][_ngcontent-%COMP%] {
  color: #c0392b;
}
.cell[data-count="4"][_ngcontent-%COMP%] {
  color: #6a3fb5;
}
.cell[data-count="5"][_ngcontent-%COMP%] {
  color: #a4580f;
}
.cell[data-count="6"][_ngcontent-%COMP%] {
  color: #0f7272;
}
.cell[data-count="7"][_ngcontent-%COMP%] {
  color: var(--%NS%color-ink);
}
.cell[data-count="8"][_ngcontent-%COMP%] {
  color: #7a6e5d;
}
.mode-icon[_ngcontent-%COMP%] {
  font-size: 20px;
}
.mode-tile[_ngcontent-%COMP%] {
  background: var(--%NS%color-sand);
  box-shadow: inset 2px 2px 0 var(--%NS%color-sand-hi), inset -2px -2px 0 var(--%NS%color-sand-lo);
  width: 18px;
  height: 18px;
}`]})};function he(i){let e=Math.floor(i/60),t=i%60;return`${e.toString().padStart(2,`0`)}:${t.toString().padStart(2,`0`)}`}export{pe as Minesweeper};