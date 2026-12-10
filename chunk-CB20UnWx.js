import{t as z}from"./chunk-D6-RJ1Ef.js";import{n as I,r as O,t as C}from"./chunk-BGc6gu-G.js";import{t as O$1}from"./chunk-Dq0ZoNP2.js";import{t as g}from"./chunk-CFBCz-tf.js";import{a as se,n as S$1,r as le}from"./chunk-CKcsgGqx.js";import{C as Qy,D as Z,E as Vy,F as ip,J as qh,R as ma,S as Qs,V as p,W as pd,at as wa,b as NC,c as FV,d as Gh,f as HD,i as DS,it as va,j as eC,lt as r,m as Hy,o as Ed,p as HT,q as qT,s as Eo,st as ya,t as $T,u as GT,ut as s,v as L,w as Sd,x as Oy,z as nC}from"./main-SLM5UJHZ.js";var S={width:14,height:10,petTypes:12,maxLevelTime:300};var T={MATCH_SCORE:10,MAX_SHUFFLES_PER_GAME:5,MAX_HINTS_PER_GAME:5,HINT_DISPLAY_TIME:3e3,PATH_ANIMATION_TIME:200,SELECTION_CLEAR_TIME:300,MAX_LEVELS:5,MAX_TURNS:2,TIMER_INTERVAL:1e3};function ge(s,e){let t={cellSize:42,paddingHorizontal:38,paddingVertical:234,gapTotal:0,borderTotal:6,minBoardSize:6,maxBoardWidth:10,maxBoardHeight:15,elementDensity:void 0},n=z(s,e,t),a=n.width*n.height;a%2!==0&&(n.height>t.minBoardSize?(n.height--,a=n.width*n.height):n.width>t.minBoardSize&&(n.width--,a=n.width*n.height));let r=Math.min(12,Math.max(6,Math.floor(a/2)));return{width:n.width,height:n.height,petTypes:r}}function D(s$1,e,t){if(s$1&&e&&t){let n=ge(e,t);return s(r({},n),{maxLevelTime:S.maxLevelTime})}return r({},S)}function R(s){return s===1?`classic`:s===2?`down`:s===3?`up`:s===4?`left`:`right`}var B=class{initializeBoard(e,t,n){let a=[],r=0,i=e*t,o=[];for(let c=0;c<i/2;c++){let u=c%n;o.push(u,u)}for(let c=o.length-1;c>0;c--){let u=Math.floor(Math.random()*(c+1));[o[c],o[u]]=[o[u],o[c]]}let l=0;for(let c=0;c<t;c++){a[c]=[];for(let u=0;u<e;u++)l<o.length?a[c][u]={id:r++,petType:o[l++],position:{x:u,y:c},selected:!1}:a[c][u]=null}return a}removeTiles(e,t,n){e[t.position.y][t.position.x]=null,e[n.position.y][n.position.x]=null}collapseBoardDown(e,t,n){for(let a=0;a<t;a++){let r=[];for(let i=n-1;i>=0;i--)e[i][a]&&r.unshift(e[i][a]);for(let i=0;i<n;i++)if(i<n-r.length)e[i][a]=null;else{let o=r[i-(n-r.length)];o&&(o.position={x:a,y:i},e[i][a]=o)}}}collapseBoardUp(e,t,n){for(let a=0;a<t;a++){let r=[];for(let i=0;i<n;i++)e[i][a]&&r.push(e[i][a]);for(let i=0;i<n;i++)if(i<r.length){let o=r[i];o&&(o.position={x:a,y:i},e[i][a]=o)}else e[i][a]=null}}collapseBoardLeft(e,t,n){for(let a=0;a<n;a++){let r=[];for(let i=0;i<t;i++)e[a][i]&&r.push(e[a][i]);for(let i=0;i<t;i++)if(i<r.length){let o=r[i];o&&(o.position={x:i,y:a},e[a][i]=o)}else e[a][i]=null}}collapseBoardRight(e,t,n){for(let a=0;a<n;a++){let r=[];for(let i=t-1;i>=0;i--)e[a][i]&&r.unshift(e[a][i]);for(let i=0;i<t;i++)if(i<t-r.length)e[a][i]=null;else{let o=r[i-(t-r.length)];o&&(o.position={x:i,y:a},e[a][i]=o)}}}getRemainingTileCount(e){return e.flat().filter(t=>t!==null).length}isGameComplete(e){return this.getRemainingTileCount(e)===0}hasValidMoves(e,t,n,a){for(let r=0;r<n;r++)for(let i=0;i<t;i++){let o=e[r][i];if(o)for(let l=0;l<n;l++)for(let c=0;c<t;c++){let u=e[l][c];if(!(!u||o.id===u.id||o.petType!==u.petType)&&a.findPath(o.position,u.position,e,t,n))return!0}}return!1}findValidPair(e,t,n,a){for(let r=0;r<n;r++)for(let i=0;i<t;i++){let o=e[r][i];if(o)for(let l=0;l<n;l++)for(let c=0;c<t;c++){let u=e[l][c];if(!u||o.id===u.id||o.petType!==u.petType)continue;if(a.findPath(o.position,u.position,e,t,n))return{tile1:o,tile2:u}}}return null}getElapsedTime(e,t=Date.now()){return Math.max(0,Math.floor((t-e)/1e3))}formatTime(e){let t=Math.floor(e/60),n=e%60;return`${t.toString().padStart(2,`0`)}:${n.toString().padStart(2,`0`)}`}};var V=class{findPath(e,t,n,a,r){let i=this.tryDirectPath(e,t,n,a,r);if(i)return i;let o=this.tryLShapePath(e,t,n,a,r);if(o)return o;let l=this.tryUShapePath(e,t,n,a,r);if(l)return l;return this.tryBoundaryPath(e,t,n,a,r)||null}tryDirectPath(e,t,n,a,r){return e.y===t.y&&this.isPathClear(e,t,`horizontal`,n,a,r)?[{start:e,end:t,direction:`horizontal`}]:e.x===t.x&&this.isPathClear(e,t,`vertical`,n,a,r)?[{start:e,end:t,direction:`vertical`}]:null}tryLShapePath(e,t,n,a,r){let i={x:e.x,y:t.y},o=!(i.x===e.x&&i.y===e.y)&&!(i.x===t.x&&i.y===t.y),l=this.isValidPosition(i,n,a,r),c=o&&l&&this.isPathClear(e,i,`vertical`,n,a,r),u=c&&this.isPathClear(i,t,`horizontal`,n,a,r);if(o&&l&&c&&u)return[{start:e,end:i,direction:`vertical`},{start:i,end:t,direction:`horizontal`}];let y={x:t.x,y:e.y},X=!(y.x===e.x&&y.y===e.y)&&!(y.x===t.x&&y.y===t.y),j=this.isValidPosition(y,n,a,r),q=X&&j&&this.isPathClear(e,y,`horizontal`,n,a,r),fe=q&&this.isPathClear(y,t,`vertical`,n,a,r);return X&&j&&q&&fe?[{start:e,end:y,direction:`horizontal`},{start:y,end:t,direction:`vertical`}]:null}tryUShapePath(e,t,n,a,r){for(let i=0;i<a;i++)if(i!==e.x&&i!==t.x){let o={x:i,y:e.y},l={x:i,y:t.y};if(this.isValidPosition(o,n,a,r)&&this.isValidPosition(l,n,a,r)&&this.isPathClear(e,o,`horizontal`,n,a,r)&&this.isPathClear(o,l,`vertical`,n,a,r)&&this.isPathClear(l,t,`horizontal`,n,a,r))return[{start:e,end:o,direction:`horizontal`},{start:o,end:l,direction:`vertical`},{start:l,end:t,direction:`horizontal`}]}for(let i=0;i<r;i++)if(i!==e.y&&i!==t.y){let o={x:e.x,y:i},l={x:t.x,y:i};if(this.isValidPosition(o,n,a,r)&&this.isValidPosition(l,n,a,r)&&this.isPathClear(e,o,`vertical`,n,a,r)&&this.isPathClear(o,l,`horizontal`,n,a,r)&&this.isPathClear(l,t,`vertical`,n,a,r))return[{start:e,end:o,direction:`vertical`},{start:o,end:l,direction:`horizontal`},{start:l,end:t,direction:`vertical`}]}return null}tryBoundaryPath(e,t,n,a,r){let i=[{y:-1,name:`top`},{y:r,name:`bottom`},{x:-1,name:`left`},{x:a,name:`right`}];for(let o of i){let l=this.tryBoundaryRoute(e,t,o,n,a,r);if(l)return l}return null}tryBoundaryRoute(e,t,n,a,r,i){if(`y`in n){let o={x:e.x,y:n.y},l={x:t.x,y:n.y};if(this.isPathClear(e,o,`vertical`,a,r,i)&&this.isPathClear(o,l,`horizontal`,a,r,i)&&this.isPathClear(l,t,`vertical`,a,r,i))return[{start:e,end:o,direction:`vertical`},{start:o,end:l,direction:`horizontal`},{start:l,end:t,direction:`vertical`}]}else{let o={x:n.x,y:e.y},l={x:n.x,y:t.y};if(this.isPathClear(e,o,`horizontal`,a,r,i)&&this.isPathClear(o,l,`vertical`,a,r,i)&&this.isPathClear(l,t,`horizontal`,a,r,i))return[{start:e,end:o,direction:`horizontal`},{start:o,end:l,direction:`vertical`},{start:l,end:t,direction:`horizontal`}]}return null}isPathClear(e,t,n,a,r,i){if(e.x===t.x&&e.y===t.y)return!0;if(n===`horizontal`){if(e.y!==t.y)return!1;let o=Math.min(e.x,t.x),l=Math.max(e.x,t.x);return this.checkLineEmpty(o+1,l,e.y,`horizontal`,a,r,i)}else{if(e.x!==t.x)return!1;let o=Math.min(e.y,t.y),l=Math.max(e.y,t.y);return this.checkLineEmpty(o+1,l,e.x,`vertical`,a,r,i)}}checkLineEmpty(e,t,n,a,r,i,o){for(let l=e;l<t;l++){let c=a===`horizontal`?l:n,u=a===`horizontal`?n:l;if(c>=0&&c<i&&u>=0&&u<o&&r[u][c])return!1}return!0}isValidPosition(e,t,n,a){return e.x<0||e.x>=n||e.y<0||e.y>=a?!0:!t[e.y][e.x]}};var v=class{static isValidPosition(e,t,n){return e.x>=0&&e.x<t&&e.y>=0&&e.y<n}static isValidGameConfig(e,t,n){let a=e*t;return!(e<=0||t<=0||n<=0||n>18||a%2!==0||a/2<n)}static canMakeMove(e){return e.gameStatus===`playing`&&e.levelStatus===`playing`}static canClickTile(e,t){return!(!e||!this.canMakeMove(t))}static canMatch(e,t){return!(e.id===t.id||e.petType!==t.petType)}static isLevelComplete(e){return e.remainingTiles===0}static isGameOver(e){return e.gameStatus===`timeup`||e.gameStatus===`nomoves`}static isGameComplete(e){return e.gameStatus===`complete`}static hasTimeRemaining(e){return e.countdownTime>0}static isValidLevel(e){return e>=1&&e<=T.MAX_LEVELS}static canUseShuffle(e){return e.totalShufflesUsed<e.maxShufflesPerGame&&e.gameStatus===`playing`&&e.remainingTiles>0&&this.hasTimeRemaining(e)}static canUseHint(e){return e.totalHintsUsed<e.maxHintsPerGame&&e.gameStatus===`playing`&&!e.showHint&&e.remainingTiles>0&&this.hasTimeRemaining(e)}static hasTilesRemaining(e){for(let t of e)for(let n of t)if(n!==null)return!0;return!1}static countRemainingTiles(e){let t=0;for(let n of e)for(let a of n)a!==null&&t++;return t}static isTileSelected(e,t){return t.some(n=>n.id===e.id)}static isHintTile(e,t){return t.showHint?t.hintTiles.some(n=>n.id===e.id):!1}static isValidLevelType(e){return[`classic`,`down`,`up`,`left`,`right`].includes(e)}};var Y={board:[],width:S.width,height:S.height,petTypes:S.petTypes,score:0,level:1,moves:0,remainingTiles:0,gameStatus:`waiting`,levelStatus:`playing`,gameTime:0,countdownTime:S.maxLevelTime,totalShufflesUsed:0,totalHintsUsed:0,maxShufflesPerGame:T.MAX_SHUFFLES_PER_GAME,maxHintsPerGame:T.MAX_HINTS_PER_GAME,hintTiles:[],showHint:!1};var U=class s$2{platformId=p(Eo);isBrowser=FV(this.platformId);gameState=Z(r({},Y));logic=new B;pathfinding=new V;gameTimer=null;countdownTimer=null;levelStartTime=0;pausedAt=null;isMobile=!1;screenWidth=0;screenHeight=0;setDeviceType(e,t,n){this.isMobile=e,this.screenWidth=t||0,this.screenHeight=n||0}initializeGame(){this.stopAllTimers();let e=D(this.isMobile,this.screenWidth,this.screenHeight),t=this.logic.initializeBoard(e.width,e.height,e.petTypes),n=s(r({},Y),{width:e.width,height:e.height,petTypes:e.petTypes,board:t,remainingTiles:this.logic.getRemainingTileCount(t),gameStatus:`playing`,countdownTime:e.maxLevelTime});this.gameState.set(n),this.startLevelTimer()}resetGame(){this.stopAllTimers();let e=D(this.isMobile,this.screenWidth,this.screenHeight),t=this.logic.initializeBoard(e.width,e.height,e.petTypes),n=s(r({},Y),{width:e.width,height:e.height,petTypes:e.petTypes,board:t,remainingTiles:this.logic.getRemainingTileCount(t),gameStatus:`playing`,countdownTime:e.maxLevelTime});this.gameState.set(n),this.startLevelTimer()}nextLevel(){let e=this.gameState();if(e.level>=T.MAX_LEVELS)return;this.stopAllTimers();let t=D(this.isMobile,this.screenWidth,this.screenHeight),n=this.logic.initializeBoard(t.width,t.height,t.petTypes),a=s(r({},e),{width:t.width,height:t.height,petTypes:t.petTypes,board:n,level:e.level+1,moves:0,remainingTiles:this.logic.getRemainingTileCount(n),gameStatus:`playing`,levelStatus:`playing`,gameTime:0,countdownTime:t.maxLevelTime,hintTiles:[],showHint:!1});this.gameState.set(a),this.startLevelTimer()}attemptMatch(e,t){let n=this.gameState();if(!v.canMakeMove(n))return{success:!1,path:null,tile1:e,tile2:t};if(!v.canMatch(e,t))return{success:!1,path:null,tile1:e,tile2:t};let a=this.pathfinding.findPath(e.position,t.position,n.board,n.width,n.height);return a?(this.logic.removeTiles(n.board,e,t),this.applyLevelGravity(n),this.dropDeadHint(n),n.score+=T.MATCH_SCORE,n.moves++,n.remainingTiles=this.logic.getRemainingTileCount(n.board),v.isLevelComplete(n)?(n.levelStatus=`completed`,n.level>=T.MAX_LEVELS&&(n.gameStatus=`complete`),this.finishLevelTimer(n)):this.logic.hasValidMoves(n.board,n.width,n.height,this.pathfinding)||(v.canUseShuffle(n)?this.shuffleTiles():(n.gameStatus=`nomoves`,n.levelStatus=`failed`,this.stopAllTimers())),this.gameState.set(r({},n)),{success:!0,path:a,tile1:e,tile2:t}):{success:!1,path:null,tile1:e,tile2:t}}shuffleTiles(){let e=this.gameState();if(!v.canUseShuffle(e))return;let t=[];for(let r=0;r<e.height;r++)for(let i=0;i<e.width;i++)e.board[r][i]&&t.push(e.board[r][i].petType);for(let r=t.length-1;r>0;r--){let i=Math.floor(Math.random()*(r+1));[t[r],t[i]]=[t[i],t[r]]}let n=0,a=Date.now();for(let r=0;r<e.height;r++)for(let i=0;i<e.width;i++)e.board[r][i]&&(e.board[r][i]={id:a++,petType:t[n++],position:{x:i,y:r},selected:!1});e.totalShufflesUsed++,this.clearHint(e),this.gameState.set(r({},e)),this.logic.hasValidMoves(e.board,e.width,e.height,this.pathfinding)||(v.canUseShuffle(e)?this.shuffleTiles():(e.gameStatus=`nomoves`,e.levelStatus=`failed`,this.stopAllTimers(),this.gameState.set(r({},e))))}useHint(){let e=this.gameState();if(!v.canUseHint(e))return;let t=this.logic.findValidPair(e.board,e.width,e.height,this.pathfinding);t&&(e.hintTiles=[t.tile1,t.tile2],e.showHint=!0,e.totalHintsUsed++,this.gameState.set(r({},e)))}clearHint(e){e.hintTiles=[],e.showHint=!1}dropDeadHint(e){if(!e.showHint)return;let[t,n]=e.hintTiles,a=i=>e.board[i.position.y][i.position.x]===i;a(t)&&a(n)&&this.pathfinding.findPath(t.position,n.position,e.board,e.width,e.height)||this.clearHint(e)}applyLevelGravity(e){switch(R(e.level)){case`classic`:break;case`down`:this.logic.collapseBoardDown(e.board,e.width,e.height);break;case`up`:this.logic.collapseBoardUp(e.board,e.width,e.height);break;case`left`:this.logic.collapseBoardLeft(e.board,e.width,e.height);break;case`right`:this.logic.collapseBoardRight(e.board,e.width,e.height)}}startLevelTimer(){this.isBrowser&&(this.levelStartTime=Date.now(),this.pausedAt=null,this.startTimerIntervals())}pauseTimers(){this.gameTimer===null&&this.countdownTimer===null||(this.stopAllTimers(),this.pausedAt=Date.now())}resumeTimers(){this.pausedAt!==null&&(this.levelStartTime+=Date.now()-this.pausedAt,this.pausedAt=null,this.startTimerIntervals())}startTimerIntervals(){this.gameTimer=window.setInterval(()=>{let e=this.gameState();e.gameTime=this.logic.getElapsedTime(this.levelStartTime),this.gameState.set(r({},e))},T.TIMER_INTERVAL),this.countdownTimer=window.setInterval(()=>{let e=this.gameState(),t=this.logic.getElapsedTime(this.levelStartTime),n=Math.max(0,S.maxLevelTime-t);e.countdownTime=n,n<=0&&(e.gameStatus=`timeup`,e.levelStatus=`failed`,this.clearHint(e),this.stopAllTimers()),this.gameState.set(r({},e))},T.TIMER_INTERVAL)}finishLevelTimer(e){e.gameTime=this.logic.getElapsedTime(this.levelStartTime,this.pausedAt??Date.now()),e.countdownTime=Math.max(0,S.maxLevelTime-e.gameTime),this.stopAllTimers()}stopAllTimers(){this.gameTimer&&(clearInterval(this.gameTimer),this.gameTimer=null),this.countdownTimer&&(clearInterval(this.countdownTimer),this.countdownTimer=null),this.pausedAt=null}getRemainingShuffles(){let e=this.gameState();return e.maxShufflesPerGame-e.totalShufflesUsed}getRemainingHints(){let e=this.gameState();return e.maxHintsPerGame-e.totalHintsUsed}formatTime(e){return this.logic.formatTime(e)}cleanup(){this.stopAllTimers()}static ɵfac=function(t){return new(t||s$2)};static ɵprov=L({token:s$2,factory:s$2.ɵfac,providedIn:`root`})};var ve=(s,e)=>e.tile?.id??`empty-`+s;function Se(s,e){if(s&1){let t=eC();Qs(0,`span`,15)(1,`button`,19),va(`click`,function(){let a=qh(t),r=nC();return Gh(r.onMessageAction(a))}),NC(2),Ed()()}s&2&&(DS(2),Sd(` `,e===`next`?`下一關`:`再玩一次`,` `))}function ye(s,e){if(s&1){let t=eC();Qs(0,`button`,22),va(`click`,function(){qh(t);let a=nC().$implicit,r=nC();return Gh(r.onTileClick(a.tile))}),ya(1,`app-pet-icon`,23),Ed()}if(s&2){let t=nC().$implicit,n=nC();Vy(`tile--selected`,t.selected)(`tile--hint`,t.hint)(`tile--hint-again`,t.hint&&n.hintAgain()),Oy(`disabled`,!n.isPlaying()),ma(`aria-label`,t.label)(`aria-pressed`,t.selected),DS(),Oy(`name`,t.pet)}}function Pe(s,e){s&1&&ya(0,`span`,21)}function xe(s,e){if(s&1&&HT(0,ye,2,10,`button`,20)(1,Pe,1,0,`span`,21),s&2){let t=e.$implicit;$T(t.tile&&t.pet?0:1)}}function Me(s,e){if(s&1&&(ip(),Qs(0,`svg`,18),ya(1,`polyline`),Ed()),s&2){let t=nC();ma(`viewBox`,`0 0 `+t.gameState().width+` `+t.gameState().height),DS(),ma(`points`,t.pathPoints())}}var be=[`timeup`,`nomoves`,`complete`];var _e=30;var he=.2;var we={classic:null,down:`消掉後，上面的牌會往下補`,up:`消掉後，下面的牌會往上補`,left:`消掉後，右邊的牌會往左補`,right:`消掉後，左邊的牌會往右補`};var pe=class s{petMatchService=p(U);isBrowser=FV(p(Eo));seoService=p(se);gameState=this.petMatchService.gameState;gameRules={title:`寵物連連看遊戲規則`,rules:[`點兩張相同的寵物，把它們消掉`,`兩張牌之間的連線最多只能轉 2 個彎，可以從棋盤外圍繞過去`,`連線不能穿過其他牌`,`每消掉一對得 10 分`,`每關限時 5 分鐘，時間到就結束`,`消掉所有牌就過關，共 5 關`,`第 2 關起，消掉後其他牌會往固定方向補位`,`重排和提示整場各有 5 次`,`提示框會留到那一對消掉為止；框還在時再按提示不扣次數。重排、換關，或那一對連不起來時，框會收掉`,`鍵盤：方向鍵移動，Enter 選牌`]};selectedIds=Z([]);path=Z(null);hintAgain=Z(!1);feedback=Z(``);pathTimeout;clearTimeoutId;rulesOpen=!1;level=wa(()=>this.gameState().level);score=wa(()=>this.gameState().score);remainingShuffles=wa(()=>{let e=this.gameState();return e.maxShufflesPerGame-e.totalShufflesUsed});remainingHints=wa(()=>{let e=this.gameState();return e.maxHintsPerGame-e.totalHintsUsed});isPlaying=wa(()=>v.canMakeMove(this.gameState()));scoreText=wa(()=>this.score().toString().padStart(4,`0`));countdownText=wa(()=>de(this.gameState().countdownTime));timeProgress=wa(()=>this.gameState().countdownTime/S.maxLevelTime);lowTime=wa(()=>this.gameState().countdownTime<=_e);cells=wa(()=>{let e=this.gameState(),t=this.selectedIds();return e.board.flat().map(n=>{if(!n)return{tile:null,pet:null,label:``,selected:!1,hint:!1};let a=I[n.petType];return{tile:n,pet:a,label:O[a],selected:t.includes(n.id),hint:v.isHintTile(n,e)}})});pathPoints=wa(()=>{let e=this.path();if(!e?.length)return``;let{width:t,height:n}=this.gameState(),a=(i,o)=>i<0?-he:i>=o?o+he:i+.5;return[e[0].start,...e.map(i=>i.end)].map(i=>`${a(i.x,t)},${a(i.y,n)}`).join(` `)});record=O$1(()=>be.includes(this.gameState().gameStatus),()=>`pet-match`,()=>this.score(),`higher`);recordSuffix=wa(()=>{let e=this.record();return e?.isNew?`，新紀錄！`:e?.previous?`\uFF0C\u6700\u9AD8\xA0${e.previous}`:``});message=wa(()=>{let e=this.gameState();switch(e.gameStatus){case`timeup`:return{text:`\u6642\u9593\u5230\uFF0C\u5F97\u5206\xA0${e.score}${this.recordSuffix()}`,tone:`danger`,action:`restart`};case`nomoves`:return{text:`\u6C92\u6709\u80FD\u6D88\u7684\u7D44\u5408\u4E86\uFF0C\u5F97\u5206\xA0${e.score}${this.recordSuffix()}`,tone:`danger`,action:`restart`};case`complete`:return{text:`\u5168\u90E8\u7834\u95DC\uFF01\u7E3D\u5206\xA0${e.score}${this.recordSuffix()}`,tone:`success`,action:`restart`}}return e.levelStatus===`completed`?{text:`\u7B2C ${e.level} \u95DC\u904E\u95DC\uFF0C\u7528\u6642 ${de(e.gameTime)}`,tone:`success`,action:`next`}:{text:this.feedback()||this.levelIntro(e.level),tone:`normal`,action:null}});ngOnInit(){this.seoService.updateSeoTags({title:`寵物連連看`,description:`可愛寵物連連看遊戲！找出相同的寵物圖案，用最多 2 個轉彎的線連接消除。支援多種關卡和重力補位效果，考驗你的眼力和策略。免費線上玩，支援手機電腦！`,keywords:`連連看,寵物連連看,益智遊戲,配對遊戲,消除遊戲,免費遊戲,線上遊戲,Match Game`,type:`game`,url:`https://mtwmt.com/game/pet-match`,canonical:`https://mtwmt.com/game/pet-match`}),this.isBrowser&&(this.petMatchService.setDeviceType(window.innerWidth<=768,window.innerWidth,window.innerHeight),this.petMatchService.initializeGame(),this.syncTimers())}ngOnDestroy(){this.clearTimers(),this.petMatchService.cleanup()}onVisibilityChange(){this.syncTimers()}onRulesOpenChange(e){this.rulesOpen=e,this.syncTimers()}syncTimers(){document.hidden||this.rulesOpen?this.petMatchService.pauseTimers():this.petMatchService.resumeTimers()}onTileClick(e){if(!v.canClickTile(e,this.gameState())||this.path())return;let t=this.selectedIds();if(t.includes(e.id)){this.selectedIds.set(t.filter(a=>a!==e.id));return}clearTimeout(this.clearTimeoutId);let n=t.length>=2?[e.id]:[...t,e.id];this.selectedIds.set(n),n.length===2&&this.checkMatch(n[0],n[1])}checkMatch(e,t){let n=this.gameState().board.flat(),a=n.find(l=>l?.id===e),r=n.find(l=>l?.id===t);if(!a||!r)return;let i=this.gameState().totalShufflesUsed,o=this.petMatchService.attemptMatch(a,r);if(o.success&&o.path){let l=this.gameState().totalShufflesUsed>i;this.feedback.set(l?`\u6C92\u6709\u80FD\u6D88\u7684\u7D44\u5408\uFF0C\u5DF2\u81EA\u52D5\u91CD\u6392\uFF0C\u5269 ${this.remainingShuffles()} \u6B21`:`\u6D88\u6389\u4E00\u5C0D +${T.MATCH_SCORE}`),this.path.set(o.path),this.selectedIds.set([]),this.pathTimeout=setTimeout(()=>this.path.set(null),T.PATH_ANIMATION_TIME);return}this.feedback.set(a.petType!==r.petType?`這兩張不是同一種寵物。`:`這兩張連不起來，連線最多轉兩個彎。`),this.clearTimeoutId=setTimeout(()=>this.selectedIds.set([]),T.SELECTION_CLEAR_TIME)}onMessageAction(e){e===`next`?this.nextLevel():this.resetGame()}nextLevel(){this.resetUi(),this.petMatchService.nextLevel()}resetGame(){this.resetUi(),this.petMatchService.resetGame()}shuffleTiles(){this.resetUi(),this.petMatchService.shuffleTiles(),this.feedback.set(`\u91CD\u6392\u597D\u4E86\uFF0C\u5269 ${this.remainingShuffles()} \u6B21`)}useHint(){if(this.selectedIds.set([]),this.gameState().showHint){this.hintAgain.update(e=>!e),this.feedback.set(`提示：虛線框那一對，不扣次數`);return}this.petMatchService.useHint(),this.feedback.set(this.gameState().showHint?`提示：虛線框的那一對`:``)}levelIntro(e){let t=we[R(e)];return t?`\u7B2C ${e} \u95DC\uFF1A${t}\u3002`:`點兩張相同的寵物。`}resetUi(){this.clearTimers(),this.selectedIds.set([]),this.path.set(null),this.feedback.set(``)}clearTimers(){clearTimeout(this.pathTimeout),clearTimeout(this.clearTimeoutId)}static ɵfac=function(t){return new(t||s)};static ɵcmp=pd({type:s,selectors:[[`app-pet-match`]],hostBindings:function(t,n){t&1&&va(`visibilitychange`,function(){return n.onVisibilityChange()},HD)},decls:40,vars:31,consts:[[1,`layout`,`mx-auto`,`flex`,`w-full`,`max-w-[max(24rem,calc(var(--cols)*var(--cell)+36px))]`,`flex-col`,`gap-[var(--stack-gap)]`],[`title`,`寵物連連看`,3,`rulesOpenChange`,`gameRules`],[`aria-label`,`寵物連連看`,1,`frame`],[1,`controls`],[`type`,`button`,1,`btn`,`btn--secondary`,3,`click`],[`type`,`button`,1,`btn`,`btn--secondary`,3,`click`,`disabled`],[`name`,`shuffle`],[1,`btn-count`],[`name`,`hint`],[1,`status`],[1,`counter-group`],[1,`counter`],[1,`counter`,`time-counter`],[`aria-hidden`,`true`,1,`timebar`],[`aria-live`,`polite`,1,`message`],[1,`message-actions`],[1,`well`,`board-well`],[`gridCell`,`.tile`,`gridExit`,`.message-actions .btn`,1,`board`,3,`appGridNav`],[`preserveAspectRatio`,`none`,`aria-hidden`,`true`,1,`path`],[`type`,`button`,1,`btn`,`btn--primary`,3,`click`],[`type`,`button`,1,`tile`,3,`tile--selected`,`tile--hint`,`tile--hint-again`,`disabled`],[`aria-hidden`,`true`,1,`tile`,`tile--empty`],[`type`,`button`,1,`tile`,3,`click`,`disabled`],[3,`name`]],template:function(t,n){if(t&1&&(Qs(0,`div`,0)(1,`app-game-header`,1),va(`rulesOpenChange`,function(r){return n.onRulesOpenChange(r)}),Ed(),Qs(2,`section`,2)(3,`div`,3)(4,`button`,4),va(`click`,function(){return n.resetGame()}),NC(5,`新遊戲`),Ed(),Qs(6,`button`,5),va(`click`,function(){return n.shuffleTiles()}),ya(7,`app-icon`,6),NC(8,` 重排 `),Qs(9,`span`,7),NC(10),Ed()(),Qs(11,`button`,5),va(`click`,function(){return n.useHint()}),ya(12,`app-icon`,8),NC(13,` 提示 `),Qs(14,`span`,7),NC(15),Ed()()(),Qs(16,`div`,9)(17,`span`,10),NC(18,` 關卡 `),Qs(19,`span`,11),NC(20),Ed()(),Qs(21,`span`,10),NC(22,` 分數 `),Qs(23,`span`,11),NC(24),Ed()(),Qs(25,`span`,10),NC(26,` 時間 `),Qs(27,`span`,12),NC(28),Ed()()(),Qs(29,`div`,13),ya(30,`span`),Ed(),Qs(31,`div`,14)(32,`span`),NC(33),Ed(),HT(34,Se,3,1,`span`,15),Ed(),Qs(35,`div`,16)(36,`div`,17),qT(37,xe,2,1,null,null,ve),HT(39,Me,2,2,`svg`,18),Ed()()()()),t&2){let a;Hy(`--%NS%cols`,n.gameState().width)(`--%NS%rows`,n.gameState().height),DS(),Oy(`gameRules`,n.gameRules),DS(5),Oy(`disabled`,!n.isPlaying()||n.remainingShuffles()<=0),ma(`aria-label`,`重排，剩 `+n.remainingShuffles()+` 次`),DS(4),Qy(n.remainingShuffles()),DS(),Oy(`disabled`,!n.isPlaying()||n.remainingHints()<=0),ma(`aria-label`,`提示，剩 `+n.remainingHints()+` 次`),DS(4),Qy(n.remainingHints()),DS(5),Qy(n.level()),DS(4),Qy(n.scoreText()),DS(3),Hy(`--%NS%progress`,n.timeProgress()),Vy(`time-counter--low`,n.lowTime()),ma(`aria-label`,`剩餘時間 `+n.countdownText()),DS(),Sd(` `,n.countdownText(),` `),DS(),Vy(`timebar--low`,n.lowTime()),DS(),Hy(`--%NS%progress`,n.timeProgress()),DS(),Vy(`message--danger`,n.message().tone===`danger`)(`message--success`,n.message().tone===`success`),DS(2),Qy(n.message().text),DS(),$T((a=n.message().action)?34:-1,a),DS(2),Oy(`appGridNav`,n.gameState().width),DS(),GT(n.cells()),DS(2),$T(n.pathPoints()?39:-1)}},dependencies:[le,g,S$1,C],styles:[`
[_nghost-%COMP%] {
  display: block;
}
.layout[_ngcontent-%COMP%] {
  --%NS%cell: min( 44px, calc((var(--%NS%viewport-w) - var(--%NS%fit-x)) / var(--%NS%cols)), calc((100dvh - var(--%NS%fit-y) - 3 * (var(--%NS%control-h) + var(--%NS%frame-gap)) - 0px) / var(--%NS%rows)) );
}
@media (min-width: 640px) {
  .layout[_ngcontent-%COMP%] {
    --%NS%cell: min( 44px, calc((var(--%NS%viewport-w) - var(--%NS%fit-x)) / var(--%NS%cols)), calc((100dvh - var(--%NS%fit-y) - 3 * (var(--%NS%control-h) + var(--%NS%frame-gap)) - calc(8px + var(--%NS%frame-gap))) / var(--%NS%rows)) );
  }
}
.controls[_ngcontent-%COMP%] {
  display: grid;
  grid-template-columns: repeat(3, minmax(0, 1fr));
  gap: 6px;
}
@media (min-width: 640px) {
  .controls[_ngcontent-%COMP%] {
    display: flex;
  }
}
@media (max-width: 399px) {
  .status[_ngcontent-%COMP%] {
    gap: 4px;
  }
  .status[_ngcontent-%COMP%]   .counter-group[_ngcontent-%COMP%] {
    gap: 4px;
  }
  .status[_ngcontent-%COMP%]   .counter[_ngcontent-%COMP%] {
    padding-inline: 6px;
  }
}
.timebar[_ngcontent-%COMP%] {
  border: 2px solid;
  border-color: var(--%NS%color-wood-lo) var(--%NS%color-wood-hi) var(--%NS%color-wood-hi) var(--%NS%color-wood-lo);
  display: none;
  height: 8px;
  background: var(--%NS%color-led-bg);
}
.timebar[_ngcontent-%COMP%]   span[_ngcontent-%COMP%] {
  display: block;
  width: calc(var(--%NS%progress) * 100%);
  height: 100%;
  background: var(--%NS%color-honey);
  transition: width 1s linear;
}
@media (min-width: 640px) {
  .timebar[_ngcontent-%COMP%] {
    display: block;
  }
}
.timebar--low[_ngcontent-%COMP%]   span[_ngcontent-%COMP%] {
  background: var(--%NS%color-cinnabar);
}
.time-counter[_ngcontent-%COMP%] {
  position: relative;
}
@media (max-width: 639px) {
  .time-counter[_ngcontent-%COMP%]::after {
    content: "";
    position: absolute;
    left: 0;
    bottom: 0;
    width: calc(var(--%NS%progress) * 100%);
    height: 3px;
    background: currentColor;
    transition: width 1s linear;
  }
}
.time-counter--low[_ngcontent-%COMP%] {
  color: var(--%NS%color-cinnabar-soft);
}
.board-well[_ngcontent-%COMP%] {
  align-self: center;
  max-width: 100%;
  background: var(--%NS%color-grid);
}
.board[_ngcontent-%COMP%] {
  position: relative;
  display: grid;
  grid-template-columns: repeat(var(--%NS%cols), var(--%NS%cell));
  grid-auto-rows: var(--%NS%cell);
  -webkit-user-select: none;
  user-select: none;
}
.tile[_ngcontent-%COMP%] {
  background: var(--%NS%color-sand);
  box-shadow: inset 2px 2px 0 var(--%NS%color-sand-hi), inset -2px -2px 0 var(--%NS%color-sand-lo);
  display: grid;
  place-items: center;
  margin: 1px;
  padding: 0;
  border: 0;
  cursor: pointer;
  touch-action: manipulation;
  -webkit-tap-highlight-color: transparent;
}
.tile[_ngcontent-%COMP%]:focus-visible {
  outline: 2px solid var(--%NS%color-ink);
  outline-offset: -4px;
}
.tile[_ngcontent-%COMP%]   app-pet-icon[_ngcontent-%COMP%] {
  width: 70%;
  height: 70%;
}
.tile[_ngcontent-%COMP%]:hover:not(:disabled) {
  background: var(--%NS%color-sand-hover);
}
.tile[_ngcontent-%COMP%]:disabled {
  cursor: default;
}
.tile--empty[_ngcontent-%COMP%] {
  background: none;
  box-shadow: none;
  cursor: default;
}
.tile--selected[_ngcontent-%COMP%], 
.tile--%NS%selected[_ngcontent-%COMP%]:hover:not(:disabled) {
  box-shadow: inset 2px 2px 0 var(--%NS%color-sand-lo), inset -2px -2px 0 var(--%NS%color-sand-hi);
  background: var(--%NS%color-paper);
  outline: 2px solid var(--%NS%color-ink);
  outline-offset: -5px;
}
.tile--hint[_ngcontent-%COMP%] {
  position: relative;
}
.tile--%NS%hint[_ngcontent-%COMP%]::after {
  content: "";
  position: absolute;
  inset: 3px;
  border: 2px dashed var(--%NS%color-cinnabar);
  pointer-events: none;
  animation: _ngcontent-%COMP%_hint-blink 0.5s steps(1) 4;
}
@media (prefers-reduced-motion: reduce) {
  .tile--%NS%hint[_ngcontent-%COMP%]::after {
    animation: none;
  }
}
.tile.tile--hint.tile--selected[_ngcontent-%COMP%], 
.tile.tile--%NS%hint[_ngcontent-%COMP%]:focus-visible {
  outline-offset: -2px;
}
.tile--%NS%hint-again[_ngcontent-%COMP%]::after {
  animation-name: _ngcontent-%COMP%_hint-blink-again;
}
@keyframes _ngcontent-%COMP%_hint-blink {
  50% {
    border-color: transparent;
  }
}
@keyframes _ngcontent-%COMP%_hint-blink-again {
  50% {
    border-color: transparent;
  }
}
.path[_ngcontent-%COMP%] {
  position: absolute;
  inset: 0;
  width: 100%;
  height: 100%;
  overflow: visible;
  pointer-events: none;
}
.path[_ngcontent-%COMP%]   polyline[_ngcontent-%COMP%] {
  fill: none;
  stroke: var(--%NS%color-cinnabar);
  stroke-width: 3px;
  stroke-linecap: round;
  stroke-linejoin: round;
  vector-effect: non-scaling-stroke;
}`]})};function de(s){let e=Math.floor(s/60),t=s%60;return`${e.toString().padStart(2,`0`)}:${t.toString().padStart(2,`0`)}`}export{pe as PetMatch};