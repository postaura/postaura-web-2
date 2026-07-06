import{_ as u,g as j,s as q,a as H,b as K,t as Q,q as Z,l as F,c as J,F as X,K as Y,Q as tt,e as et,z as rt,H as at}from"./mermaid.core-XKOlEMyT.js";import{p as it}from"./chunk-4BX2VUAB-DyrdRS7D.js";import{p as nt}from"./treemap-KMMF4GRG-BV6jMZjL.js";import{d as I}from"./arc-DRR00C3M.js";import{o as ot}from"./ordinal-DILIJJjt.js";import{a as S,t as z,n as st}from"./string-0bvjYUJm.js";import"./index-C7o0Rp_e.js";import"./Studio-wOKKsAkd.js";import"./format-B5mT1gRK.js";import"./catalog-DRUH-yRG.js";import"./SocialStrip-BT7bhEvB.js";import"./index-DuB4QMQH.js";import"./switch-BccbLN_8.js";import"./index-Dh8hPZJW.js";import"./clock-BXeU-d44.js";import"./plus-BqInkq5K.js";import"./send-Cou9VC7m.js";import"./promptEngine-BVI3Sug7.js";import"./fonts-Dc999cdf.js";import"./info-Bj4ilIDe.js";import"./images-WmW-kOwv.js";import"./calendar-clock-DD7lPgFE.js";import"./circle-x-CYO8L_pj.js";import"./circle-check-DYjZmOP4.js";import"./rotate-cw-fnBsf1FG.js";import"./deviceFingerprint-Dtiu5idW.js";import"./SmartImage-Cg_pSJ51.js";import"./layers-DONuOY7W.js";import"./refresh-cw-VHfiuHkG.js";import"./eye-Bv2csk70.js";import"./_baseUniq-CLKi7WRL.js";import"./_basePickBy-aaU5f5UK.js";import"./clone-Cc9emM0w.js";import"./init-Dmth1JHB.js";function lt(t,r){return r<t?-1:r>t?1:r>=t?0:NaN}function ct(t){return t}function pt(){var t=ct,r=lt,g=null,x=S(0),o=S(z),l=S(0);function s(e){var i,c=(e=st(e)).length,d,y,h=0,p=new Array(c),n=new Array(c),v=+x.apply(this,arguments),w=Math.min(z,Math.max(-z,o.apply(this,arguments)-v)),f,C=Math.min(Math.abs(w)/c,l.apply(this,arguments)),$=C*(w<0?-1:1),m;for(i=0;i<c;++i)(m=n[p[i]=i]=+t(e[i],i,e))>0&&(h+=m);for(r!=null?p.sort(function(A,D){return r(n[A],n[D])}):g!=null&&p.sort(function(A,D){return g(e[A],e[D])}),i=0,y=h?(w-c*$)/h:0;i<c;++i,v=f)d=p[i],m=n[d],f=v+(m>0?m*y:0)+$,n[d]={data:e[d],index:i,value:m,startAngle:v,endAngle:f,padAngle:C};return n}return s.value=function(e){return arguments.length?(t=typeof e=="function"?e:S(+e),s):t},s.sortValues=function(e){return arguments.length?(r=e,g=null,s):r},s.sort=function(e){return arguments.length?(g=e,r=null,s):g},s.startAngle=function(e){return arguments.length?(x=typeof e=="function"?e:S(+e),s):x},s.endAngle=function(e){return arguments.length?(o=typeof e=="function"?e:S(+e),s):o},s.padAngle=function(e){return arguments.length?(l=typeof e=="function"?e:S(+e),s):l},s}var ut=at.pie,G={sections:new Map,showData:!1},T=G.sections,N=G.showData,dt=structuredClone(ut),mt=u(()=>structuredClone(dt),"getConfig"),gt=u(()=>{T=new Map,N=G.showData,rt()},"clear"),ft=u(({label:t,value:r})=>{if(r<0)throw new Error(`"${t}" has invalid value: ${r}. Negative values are not allowed in pie charts. All slice values must be >= 0.`);T.has(t)||(T.set(t,r),F.debug(`added new section: ${t}, with value: ${r}`))},"addSection"),ht=u(()=>T,"getSections"),vt=u(t=>{N=t},"setShowData"),St=u(()=>N,"getShowData"),L={getConfig:mt,clear:gt,setDiagramTitle:Z,getDiagramTitle:Q,setAccTitle:K,getAccTitle:H,setAccDescription:q,getAccDescription:j,addSection:ft,getSections:ht,setShowData:vt,getShowData:St},xt=u((t,r)=>{it(t,r),r.setShowData(t.showData),t.sections.map(r.addSection)},"populateDb"),yt={parse:u(async t=>{const r=await nt("pie",t);F.debug(r),xt(r,L)},"parse")},wt=u(t=>`
  .pieCircle{
    stroke: ${t.pieStrokeColor};
    stroke-width : ${t.pieStrokeWidth};
    opacity : ${t.pieOpacity};
  }
  .pieOuterCircle{
    stroke: ${t.pieOuterStrokeColor};
    stroke-width: ${t.pieOuterStrokeWidth};
    fill: none;
  }
  .pieTitleText {
    text-anchor: middle;
    font-size: ${t.pieTitleTextSize};
    fill: ${t.pieTitleTextColor};
    font-family: ${t.fontFamily};
  }
  .slice {
    font-family: ${t.fontFamily};
    fill: ${t.pieSectionTextColor};
    font-size:${t.pieSectionTextSize};
    // fill: white;
  }
  .legend text {
    fill: ${t.pieLegendTextColor};
    font-family: ${t.fontFamily};
    font-size: ${t.pieLegendTextSize};
  }
`,"getStyles"),At=wt,Dt=u(t=>{const r=[...t.values()].reduce((o,l)=>o+l,0),g=[...t.entries()].map(([o,l])=>({label:o,value:l})).filter(o=>o.value/r*100>=1).sort((o,l)=>l.value-o.value);return pt().value(o=>o.value)(g)},"createPieArcs"),Ct=u((t,r,g,x)=>{F.debug(`rendering pie chart
`+t);const o=x.db,l=J(),s=X(o.getConfig(),l.pie),e=40,i=18,c=4,d=450,y=d,h=Y(r),p=h.append("g");p.attr("transform","translate("+y/2+","+d/2+")");const{themeVariables:n}=l;let[v]=tt(n.pieOuterStrokeWidth);v??=2;const w=s.textPosition,f=Math.min(y,d)/2-e,C=I().innerRadius(0).outerRadius(f),$=I().innerRadius(f*w).outerRadius(f*w);p.append("circle").attr("cx",0).attr("cy",0).attr("r",f+v/2).attr("class","pieOuterCircle");const m=o.getSections(),A=Dt(m),D=[n.pie1,n.pie2,n.pie3,n.pie4,n.pie5,n.pie6,n.pie7,n.pie8,n.pie9,n.pie10,n.pie11,n.pie12];let b=0;m.forEach(a=>{b+=a});const W=A.filter(a=>(a.data.value/b*100).toFixed(0)!=="0"),E=ot(D);p.selectAll("mySlices").data(W).enter().append("path").attr("d",C).attr("fill",a=>E(a.data.label)).attr("class","pieCircle"),p.selectAll("mySlices").data(W).enter().append("text").text(a=>(a.data.value/b*100).toFixed(0)+"%").attr("transform",a=>"translate("+$.centroid(a)+")").style("text-anchor","middle").attr("class","slice"),p.append("text").text(o.getDiagramTitle()).attr("x",0).attr("y",-400/2).attr("class","pieTitleText");const O=[...m.entries()].map(([a,M])=>({label:a,value:M})),k=p.selectAll(".legend").data(O).enter().append("g").attr("class","legend").attr("transform",(a,M)=>{const R=i+c,B=R*O.length/2,V=12*i,U=M*R-B;return"translate("+V+","+U+")"});k.append("rect").attr("width",i).attr("height",i).style("fill",a=>E(a.label)).style("stroke",a=>E(a.label)),k.append("text").attr("x",i+c).attr("y",i-c).text(a=>o.getShowData()?`${a.label} [${a.value}]`:a.label);const _=Math.max(...k.selectAll("text").nodes().map(a=>a?.getBoundingClientRect().width??0)),P=y+e+i+c+_;h.attr("viewBox",`0 0 ${P} ${d}`),et(h,d,P,s.useMaxWidth)},"draw"),$t={draw:Ct},oe={parser:yt,db:L,renderer:$t,styles:At};export{oe as diagram};
