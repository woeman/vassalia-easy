const fs=require('fs'),vm=require('vm'),assert=require('assert'),path=require('path');
class Element{
 constructor(){this.style={};this.dataset={};this.children=[];this.classList={add(){},remove(){},toggle(){}};this.clientWidth=390;this.clientHeight=455;this.open=false;}
 append(...x){this.children.push(...x)} prepend(x){this.children.unshift(x)} replaceChildren(){this.children=[]}
 addEventListener(){} setAttribute(){} showModal(){this.open=true} close(){this.open=false} getBoundingClientRect(){return {left:0,top:0,width:390,height:455}}
}
const nodes=new Map(),doc={getElementById(k){if(!nodes.has(k))nodes.set(k,new Element());return nodes.get(k)},createElement(){return new Element()},body:new Element()};
const c=vm.createContext({console,document:doc,performance:{now:()=>0},Date,devicePixelRatio:1,setTimeout(){return 1},clearTimeout(){},requestAnimationFrame(){},ResizeObserver:class{observe(){}},location:{reload(){}}});
vm.runInContext(fs.readFileSync(path.join(__dirname,'../three-r147.js'),'utf8'),c);
vm.runInContext(`THREE.WebGLRenderer=class{constructor(){this.shadowMap={};this.domElement=new (document.createElement("canvas").constructor)()}setPixelRatio(){}setSize(){}render(){}}`,c);
vm.runInContext(fs.readFileSync(path.join(__dirname,'../game.js'),'utf8'),c);
function test(code){return vm.runInContext(code,c)}
assert.equal(test("world.children.length>30"),true);
assert.equal(test("lands.every(p=>p.polygon.length>=3&&p.decor&&p.ground&&p.label)"),true);
test("started=true; round=1; globalThis.baseStage=lands[4].stages.get('base'); globalThis.watchtowerStage=lands[4].stages.get('fort1')");
assert.equal(test("perform(1,lands[4],'fort',true)"),true);
assert.equal(test("lands[4].fort"),2);
assert.equal(test("lands[4].stages.get('base')===baseStage && lands[4].stages.get('fort1')===watchtowerStage"),true);
assert.equal(test("lands[4].stages.get('fort2').position.y<0"),true);
assert.equal(test("camZoom>=3.15"),true);
test("animate(1500)");assert.equal(test("lands[4].stages.get('fort2').position.y"),0);
assert.equal(test("perform(1,lands[4],'market',true)"),true);
assert.equal(test("realms[1].orders"),0);
assert.equal(test("perform(1,lands[4],'culture',true)"),false);
test("endRound()");
assert.equal(test("round"),2);
assert.equal(test("perform(1,lands[7],'scout',true)"),true);
assert.equal(test("scoutStatus(1,lands[7])"),1);
assert.equal(test("perform(1,lands[7],'claim',true)"),false);
test("endRound()");
assert.equal(test("scoutStatus(1,lands[7])"),2);
assert.equal(test("perform(1,lands[7],'claim',true)"),true);
assert.equal(test("lands[7].owner"),1);
test("animate(1500)");
console.log("Geometry instantiated, animation frame traversed, economy/orders/scout/claim passed.",test("world.children.length"));
for(let style of ['prosperity','culture','dominion']){
 test(`newMatch();started=true;realms[1].style='${style}';lands.forEach(p=>{p.polygon=shores;});rebuild=()=>{};refreshOwner=()=>{};renderUI=()=>{};notify=()=>{};redrawTrade=()=>{};launchScout=()=>{};showResults=(f,r)=>{globalResult=[f,r,round]};let globalResult=[];`.replace('let globalResult=[]','globalThis.globalResult=[]'));
 for(let j=0;j<12&&!test("finished");j++){test("for(let i=0;i<2;i++){let a=choice(1);if(a)perform(1,a.p,a.type,false)};endRound()");}
 console.log(style, test("JSON.stringify({result:globalResult,scores:[scores(1),scores(2),scores(3)],holdings:holdings(1).length})"));
}
test("newMatch();started=true;globalThis.globalResult=[]");
for(let i=0;i<10&&!test("finished");i++)test("let home=lands[4];if(home.owner===1){for(let j=0;j<2;j++){if(home.market<3)perform(1,home,'market',false);else if(home.fort<3)perform(1,home,'fort',false)}};endRound()".replace("let home=lands[4];","{let home=lands[4];").concat("}"));
console.log("Pure tall (markets, defence, save)",test("JSON.stringify({result:globalResult,holdings:holdings(1).length,score:scores(1),gold:realms[1].gold})"));
assert.equal(test("globalResult[0]"),1);
assert.equal(test("globalResult[1]"),"Prosperity");
assert.equal(test("holdings(1).length"),1);
