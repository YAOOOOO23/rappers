"use strict";
(() => {
  const mount = document.getElementById("tongpin-player");
  const $ = id => mount.querySelector("#" + id);
  const {questions,cards,axes} = RAP_DATA;
  const total = questions.length;
  const key = "tongpin-rap:news:56:v1";
  const letters = ["A","B","C","D"];
  const tones = {"敢于表态":"#ee7154","观察日常":"#dfb45d","在意他人":"#dcb7cc","拆解打磨":"#acbbd1","即兴与幽默":"#f1a54f","想象造境":"#b8a9d9","凝聚同伴":"#a5c8a5","记录内心":"#a7c7c6"};
  function el(tag,cls,text) {
    const n=document.createElement(tag);
    if(cls)n.className=cls;
    if(text!==undefined)n.textContent=text;
    return n;
  }
  function button(text,cls,action) {
    const b=el("button",cls,text); b.type="button"; b.addEventListener("click",action); return b;
  }
  function link(text,url){
    const a=el("a","source-link",text+" ↗");a.href=url;a.rel="noopener noreferrer";a.target="_blank";return a;
  }
  const directorIndex=2;
  const fresh=()=>({answers:Array(total).fill(null),index:0,wordingVersion:2});
  function restore(){
    try {
      const s=JSON.parse(localStorage.getItem(key));
      if(s && Array.isArray(s.answers) && s.answers.length===total &&
        s.answers.every(v=>v===null || RapMatch.isAnswer(v)) &&
        Number.isInteger(s.index) && s.index>=0 && s.index<total){
        if(s.wordingVersion!==2 && RapMatch.isAnswer(s.answers[directorIndex])){
          // The director's new yes/no choices do not map to the old four answers.
          s.answers[directorIndex]=null;
          s.index=directorIndex;
          s.revisitDirector=true;
        }
        s.wordingVersion=2;
        return s;
      }
    } catch {}
    return fresh();
  }
  let state=restore(), screen="home",returnScreen="home", timer=null, lastResult=null;
  const count=()=>state.answers.filter(RapMatch.isAnswer).length;
  function persist(){try{localStorage.setItem(key,JSON.stringify(state));}catch{}}
  function stopTimer(){if(timer!==null){clearTimeout(timer);timer=null;}}
  function firstGap(){const i=state.answers.findIndex(a=>!RapMatch.isAnswer(a));return i<0?total-1:i;}
  function setURL(id,replace) {
    const hash="#"+(id==="quiz"?"q"+(state.index+1):id);
    if(location.hash===hash)return;
    try{if(replace)history.replaceState(null,"",hash);else history.pushState(null,"",hash);}catch{}
  }
  function show(id,{replace=false,focus=true}={}){
    stopTimer();
    if(id==="result" && count()<total)id="quiz";
    if(id==="booth" && screen!=="booth")returnScreen=screen;
    screen=id;
    for(const pane of ["home","quiz","result","booth"])$(pane).hidden=pane!==id;
    $("booth-button").hidden=id==="booth";
    if(id==="home"){
      const n=count();
      $("start").firstChild.textContent=n===total?"再测一次 ":n?"继续测试 ":"开始测试 ";
      $("saved-result").hidden=n!==total;
    }
    if(id==="quiz")drawQuestion();
    if(id==="result")drawResult();
    setURL(id,replace);persist();
    if(focus){
      const target=$(id==="quiz"?"q-title":id==="booth"?"booth-title":id==="result"?"match-name":"home-title");
      target?.focus({preventScroll:true});
      mount.scrollIntoView({block:"start",behavior:"instant"});
    }
  }
  function viaURL(focus=false){
    const m=/^#q(\d{1,2})$/.exec(location.hash);
    if(m){state.index=Math.min(Math.max(0,Number(m[1])-1),firstGap());return show("quiz",{replace:true,focus});}
    const id=location.hash.slice(1);
    show(["booth","result","home"].includes(id)?id:"home",{replace:true,focus});
  }
  function drawQuestion(){
    const i=state.index,q=questions[i],n=count();
    $("counter").textContent="第 "+(i+1)+" / "+total+" 题"+(q.role==="场上当事人"?"":" · "+q.role);
    $("answered").textContent=state.revisitDirector && i===directorIndex?"这题换了选项，请重选":"已答 "+n+" 题 · 还剩 "+(total-n)+" 题";
    $("progress").setAttribute("aria-valuenow",n);$("progress").firstElementChild.style.width=(n/total*100)+"%";
    $("q-title").textContent=q.text;
    const choices=q.options.map((label,j)=>{
      const b=button("","answer",()=>select(j)); b.setAttribute("aria-pressed",state.answers[i]===j);
      const l=el("span","letter",letters[j]);l.setAttribute("aria-hidden","true");
      b.append(l,el("span","",label));return b;
    });
    $("choices").replaceChildren(...choices);
    const story=$("backstory");
    if(story.getAttribute("data-question")!==String(i)){
      story.open=false;
      story.setAttribute("data-question",i);
    }
    $("source-note").textContent=q.origin;
    const links=[link(q.source,q.url)];
    if(q.extraURL)links.push(link(q.extraSource,q.extraURL));
    $("source-urls").replaceChildren(...links);
    $("prev").disabled=i===0;
    $("next").disabled=!RapMatch.isAnswer(state.answers[i]);
    $("next").textContent=i===total-1?"看我的结果 →":"下一题 →";
  }
  function select(j){
    if(screen!=="quiz" || timer!==null)return;
    state.answers[state.index]=j;persist();drawQuestion();
    timer=setTimeout(()=>{timer=null;advance();},160);
  }
  function advance(){
    if(screen!=="quiz" || !RapMatch.isAnswer(state.answers[state.index]))return;
    stopTimer();
    if(state.revisitDirector && state.index===directorIndex){
      delete state.revisitDirector;
      if(count()===total)return show("result");
      state.index=firstGap();
      return show("quiz",{replace:true});
    }
    if(state.index<total-1){state.index++;show("quiz",{replace:true});}
    else if(count()===total)show("result");
  }
  function restart(){state=fresh();lastResult=null;show("quiz");}
  $("start").addEventListener("click",()=>{if(count()===total)restart();else{state.index=firstGap();show("quiz");}});
  $("saved-result").addEventListener("click",()=>show("result"));
  $("brand").addEventListener("click",()=>show("home"));$("quiz-home").addEventListener("click",()=>show("home"));
  $("booth-button").addEventListener("click",()=>show("booth"));
  $("booth-back").addEventListener("click",()=>show(returnScreen));
  $("prev").addEventListener("click",()=>{if(state.index>0){state.index--;show("quiz",{replace:true});}});
  $("next").addEventListener("click",advance);
  window.addEventListener("popstate",()=>viaURL(true));

  const svgNS="http://www.w3.org/2000/svg";
  function svgEl(tag,attr){const n=document.createElementNS(svgNS,tag);for(const [k,v] of Object.entries(attr))n.setAttribute(k,v);return n;}
  function point(i,r,x,y){const a=i*2*Math.PI/axes.length-Math.PI/2;return [x+Math.cos(a)*r,y+Math.sin(a)*r];}
  function polygon(values,r,x,y){return values.map((v,i)=>point(i,r*v/4,x,y).join(",")).join(" ");}
  function radar(scores){
    const svg=svgEl("svg",{viewBox:"0 0 560 420",class:"radar",role:"img","aria-label":"十五项答题倾向雷达图，完整分数可在下方展开"});
    for(let level=1;level<=4;level++)svg.append(svgEl("polygon",{points:polygon(axes.map(()=>level),143,280,211),fill:"none",stroke:"#d2c9b7","stroke-width":1}));
    axes.forEach((a,i)=>{const [x,y]=point(i,143,280,211);svg.append(svgEl("line",{x1:280,y1:211,x2:x,y2:y,stroke:"#d9d3c3"}));});
    svg.append(svgEl("polygon",{points:polygon(scores,143,280,211),fill:"#ef754d","fill-opacity":.32,stroke:"#983d26","stroke-width":2.7}));
    axes.forEach((a,i)=>{
      const [x,y]=point(i,143*scores[i]/4,280,211);
      svg.append(svgEl("circle",{cx:x,cy:y,r:3,fill:"#8a3824"}));
      const [lx,ly]=point(i,163,280,211);const t=svgEl("text",{x:lx,y:ly+4,"text-anchor":lx>304?"start":lx<256?"end":"middle"});t.textContent=a[0];svg.append(t);
    });return svg;
  }
  function drawResult(){
    lastResult=RapMatch.match(state.answers,RAP_DATA);
    const {first,second,scores}=lastResult;
    const cover=el("div","result-cover");cover.style.setProperty("--cover",tones[first.group]||"#edac66");
    const top=el("div","cover-top");top.append(el("span","","同频唱片"),el("span","","SIDE B"));
    const name=el("h1","",first.name);name.id="match-name";name.tabIndex=-1;
    const bottom=el("div","cover-bottom");bottom.append(el("span","",first.group));if(first.rare)bottom.append(el("span","rare","小众人格"));
    cover.append(top,el("p","your-match","你最像的中文 Rapper"),name,el("p","card-title",first.title),bottom);
    const runner=el("div","runner-up");
    const jump=button(second.name+" ↓","runner-name",()=>{
      $("second-match").focus({preventScroll:true});
      $("second-match").scrollIntoView({block:"start"});
    });
    runner.append(el("span","","你也有一点像"),jump);
    const liner=el("div","liner");liner.append(el("span","section-kicker","你的歌词签名"),el("blockquote","lyric","“"+first.lyric+"”"),link(first.song,first.lyricURL),runner);
    const grid=el("div","result-grid");grid.append(cover,liner);
    const body=el("div","result-body"), actions=el("div","result-actions");
    actions.append(button("保存结果卡 ↓","primary",poster),button("再测一次","text-action",restart),
      button("回看答案","text-action",()=>{state.index=0;show("quiz");}));
    const reading=el("section","result-block");reading.append(el("h2","","你们像在哪里"),el("p","reading",first.reader));
    const leads=RapMatch.evidence(state.answers,RAP_DATA,first,second).slice(0,2);
    function receipt(section,row){
      const b=el("div","answer-receipt");b.append(el("span","receipt-label","第 "+row.question.num+" 题 · "+row.question.label),el("p","","你选了「"+row.option+"」"));section.append(b);
    }
    leads.forEach(row=>receipt(reading,row));
    const fact=el("p","clue",first.fact+" ");fact.append(link("作品线索",first.factURL));reading.append(fact);
    const plot=el("section","result-block");plot.append(el("h2","","你的人格雷达"),el("p","fineprint","每个选择看两个倾向。越靠外，越偏向该项右端的反应。"));
    const frame=el("div","radar-wrap");frame.append(radar(scores));plot.append(frame);
    const details=el("details","metrics-detail");details.append(el("summary","","查看 15 项分数和两端含义"));
    const metrics=el("div","metric-list");
    axes.forEach(([title,low,high],i)=>{const m=el("div","metric-one");m.append(el("b","",title+" "+scores[i]+"/4"),el("span","",low+" ↔ "+high));metrics.append(m);});
    details.append(metrics);plot.append(details);
    const other=el("section","result-block"),otherTitle=el("h2","","你也有一点像 "+second.name);
    otherTitle.id="second-match";otherTitle.tabIndex=-1;
    other.append(otherTitle,el("p","reading",second.reader));
    const alternate=RapMatch.evidence(state.answers,RAP_DATA,second,first,leads.map(row=>row.question.num))[0];
    receipt(other,alternate);
    body.append(actions,reading,other,plot,el("p","fineprint","人物卡取材于公开作品与舞台表现，供娱乐。"));
    $("result").replaceChildren(grid,body);
  }
  function poster(){
    if(!lastResult)return;
    const {first,scores}=lastResult,canvas=document.createElement("canvas");canvas.width=840;canvas.height=1170;
    const c=canvas.getContext("2d");if(!c)return;
    const W=canvas.width,m=56,font='"Microsoft YaHei","PingFang SC",sans-serif';
    c.fillStyle="#f7f4eb";c.fillRect(0,0,W,1170);c.fillStyle=tones[first.group]||"#eda867";c.fillRect(0,0,W,274);
    c.fillStyle="#23241e";c.textAlign="left";c.font="bold 22px "+font;c.fillText("同频唱片   /   说唱人格测试",m,51);
    c.fillRect(m,70,W-2*m,2);c.font="21px "+font;c.fillText("你最像的中文 Rapper",m,110);
    let size=76;do{c.font="bold "+size+"px "+font;size--;}while(c.measureText(first.name).width>W-2*m && size>30);
    c.fillText(first.name,m,195);c.font="bold 25px "+font;c.fillText(first.group+(first.rare?"   ·   小众人格":""),m,242);
    function lines(text,y,lineHeight,maxWidth) {
      let line="";
      const pieces=text.match(/.[，。！？、；：）」』》”’.,!?]*/gu) || [];
      for(const piece of pieces){
        if(line && c.measureText(line+piece).width>maxWidth){
          c.fillText(line,m,y);y+=lineHeight;line="";
        }
        line+=piece;
      }
      c.fillText(line,m,y);return y+lineHeight;
    }
    c.font="bold 32px "+font;let y=lines(first.title,331,43,W-2*m);
    c.fillStyle="#934426";c.font="bold 30px "+font;y=lines("“"+first.lyric+"”",y+16,42,W-2*m);
    c.fillStyle="#5c574c";c.font="21px "+font;y=lines(first.song,y+4,29,W-2*m);
    c.fillStyle="#282922";c.font="24px "+font;y=lines(first.reader,y+24,36,W-2*m);
    const cx=420,cy=Math.max(825,y+160),r=124,outer=146;
    function path(values){c.beginPath();values.forEach((v,i)=>{const [x,y]=point(i,r*v/4,cx,cy);if(i===0)c.moveTo(x,y);else c.lineTo(x,y);});c.closePath();}
    for(let n=1;n<=4;n++){path(axes.map(()=>n));c.strokeStyle="#cabfac";c.lineWidth=1.7;c.stroke();}
    path(scores);c.fillStyle="rgba(221,99,61,.32)";c.fill();c.strokeStyle="#963e25";c.lineWidth=3;c.stroke();
    axes.forEach((a,i)=>{const [x,y]=point(i,outer,cx,cy);c.textAlign=x>cx+20?"left":x<cx-20?"right":"center";c.fillStyle="#24251f";c.font="19px "+font;c.fillText(a[0],x,y+7);});
    c.textAlign="left";c.fillStyle="#615e54";c.font="20px "+font;c.fillText("你也有一点像 "+lastResult.second.name,m,1082);
    c.font="19px "+font;c.fillText("30 个说唱名场面   /   15 项倾向   /   56 位中文 Rapper",m,1120);
    const uri=canvas.toDataURL("image/png");$("poster-image").src=uri;$("poster-link").href=uri;$("poster-link").download="我的说唱人格-"+first.name+".png";
    $("poster-dialog").showModal();
  }
  $("poster-close").addEventListener("click",()=>$("poster-dialog").close());
  $("poster-dialog").addEventListener("click",e=>{if(e.target===$("poster-dialog"))$("poster-dialog").close();});
  function norm(v){return v.toLowerCase().replace(/[\s.·、]/g,"");}
  const moods=[
    [/好玩|好笑|幽默|抽象|搞笑|开心|接梗/,"即兴与幽默"],[/安静|走心|伤心|夜里|失眠|难过|内心/,"记录内心"],
    [/热血|打气|硬气|燃|态度/,"敢于表态"],[/故事|日常|叙事|街头/,"观察日常"],[/脑洞|想象|科幻|实验/,"想象造境"],
    [/朋友|热闹|合唱|组队/,"凝聚同伴"],[/技术|押韵|细节/,"拆解打磨"],[/温暖|陪伴|治愈/,"在意他人"]
  ];
  const lookup=cards.flatMap(card=>[card.name,...card.name.split(/\s+/),...card.alias.split(/[、，,／/；;]/),...(card.song.match(/《([^》]+)》/)||[]).slice(1)]
    .map(norm).filter(label=>label.length>=2).map(label=>({label,card}))).sort((a,b)=>b.label.length-a.label.length);
  let rotation=0;
  function recommend(request){
    const q=request.trim(),reply=$("reply");if(!q)return;
    const search=norm(q);
    const named=lookup.find(entry=>search.includes(entry.label))?.card;
    let pool=[],intro="";
    if(named){if(/类似|相似|相近|还有谁/.test(q)){pool=[RapMatch.neighbor(named,cards)];intro="这张人格卡跟"+named.name+"的最接近，听听这首。";}else{pool=[named];intro="从这位开始听";}}
    else if(/随便|盲选|抽一位|随机/.test(q)){pool=[cards[Math.floor(Math.random()*cards.length)]];intro="这次抽到";}
    else{const mood=moods.find(([re])=>re.test(q));if(mood){const set=cards.filter(c=>c.group===mood[1]);const i=rotation++%set.length;pool=[set[i],set[(i+1)%set.length]].filter((c,k,a)=>k===0||c.id!==a[0].id);intro="这两首可以先听听";}}
    reply.replaceChildren(el("p","fineprint",pool.length?intro:"这次没在 56 位歌手里找到。试试艺名、歌名，或者「想听点走心的」。"));
    for(const card of pool){const box=el("article","recommend");box.append(el("h3","",card.name),link(card.song,card.lyricURL),el("p","lq","“"+card.lyric+"”"),el("p","fineprint",card.fact));
      box.append(button("和这位相近的还有谁？","text-action",()=>recommend("和"+card.name+"相近的还有谁")));reply.append(box);}
  }
  for(const hint of ["想听点好玩的","来点走心的","随机抽一位"])$("suggestions").append(button(hint,"",()=>{ $("request").value=hint;recommend(hint); }));
  $("booth-form").addEventListener("submit",e=>{e.preventDefault();recommend($("request").value);});
  viaURL(false);
})();
