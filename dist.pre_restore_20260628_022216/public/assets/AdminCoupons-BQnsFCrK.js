import{c as F,u as q,t as m,r as o,a as y,j as e,B as h,G as Q,I as Y,a3 as G,J}from"./index-C9X9fD0Y.js";import{A as V,C as R,b as $,c as D,a as L}from"./card-DrTJ05c_.js";import{I as p}from"./input-BARp3MRR.js";import{L as r}from"./label-CMlzsWNR.js";import{B as W}from"./badge-D7ODZStT.js";import{S as K}from"./switch-D-K348X8.js";import{T as M,a as U,b as g,c as t,d as H,e as i}from"./table-CGZTkEFf.js";import{S as I}from"./skeleton-BhHVbV8g.js";import{P as X}from"./plus-BqRijkAo.js";import{T as Z}from"./ticket-B-qVQuFL.js";import{U as ee}from"./users-BWLeITzu.js";import{P as ae}from"./power-BALu0jLo.js";import"./credit-card-DAkIGf1m.js";import"./refresh-cw-z1Km-hTU.js";import"./image-CeS-XNeH.js";import"./arrow-right-BqEidHiJ.js";import"./arrow-left-C5EY3rwJ.js";import"./index-D7iDDoAm.js";/**
 * @license lucide-react v0.453.0 - ISC
 *
 * This source code is licensed under the ISC license.
 * See the LICENSE file in the root directory of this source tree.
 */const se=F("PowerOff",[["path",{d:"M18.36 6.64A9 9 0 0 1 20.77 15",key:"dxknvb"}],["path",{d:"M6.16 6.16a9 9 0 1 0 12.68 12.68",key:"1x7qb5"}],["path",{d:"M12 2v4",key:"3427ic"}],["path",{d:"m2 2 20 20",key:"1ooewy"}]]);/**
 * @license lucide-react v0.453.0 - ISC
 *
 * This source code is licensed under the ISC license.
 * See the LICENSE file in the root directory of this source tree.
 */const te=F("Printer",[["path",{d:"M6 18H4a2 2 0 0 1-2-2v-5a2 2 0 0 1 2-2h16a2 2 0 0 1 2 2v5a2 2 0 0 1-2 2h-2",key:"143wyd"}],["path",{d:"M6 9V3a1 1 0 0 1 1-1h10a1 1 0 0 1 1 1v6",key:"1itne7"}],["rect",{x:"6",y:"14",width:"12",height:"8",rx:"1",key:"1ue0tg"}]]);function ie(s){const{code:c,amount:l,description:d}=s,n=window.open("","_blank","width=720,height=560");if(!n)return;const x=`<!DOCTYPE html>
<html lang="ar" dir="rtl">
<head>
<meta charset="utf-8" />
<title>Coupon ${c}</title>
<style>
  @import url('https://fonts.googleapis.com/css2?family=Tajawal:wght@400;500;700;800&display=swap');
  * { margin: 0; padding: 0; box-sizing: border-box; }
  body {
    font-family: 'Tajawal', sans-serif;
    display: flex; align-items: center; justify-content: center;
    min-height: 100vh; background: #0f172a; padding: 32px;
  }
  .card {
    width: 560px; border-radius: 28px; overflow: hidden;
    background: linear-gradient(135deg, #6d28d9 0%, #9333ea 45%, #db2777 100%);
    color: #fff; box-shadow: 0 30px 60px rgba(0,0,0,.35);
    position: relative;
  }
  .card::before, .card::after {
    content: ''; position: absolute; width: 44px; height: 44px;
    background: #0f172a; border-radius: 50%; top: 50%; transform: translateY(-50%);
  }
  .card::before { right: -22px; }
  .card::after { left: -22px; }
  .top { padding: 40px 44px 28px; }
  .brand { font-size: 15px; letter-spacing: 2px; opacity: .85; font-weight: 500; }
  .value { font-size: 64px; font-weight: 800; margin-top: 8px; line-height: 1; }
  .value small { font-size: 24px; font-weight: 700; }
  .desc { margin-top: 14px; font-size: 16px; opacity: .92; font-weight: 500; }
  .divider { border-top: 2px dashed rgba(255,255,255,.4); margin: 4px 44px; }
  .bottom { padding: 26px 44px 40px; text-align: center; }
  .label { font-size: 13px; opacity: .8; margin-bottom: 10px; letter-spacing: 1px; }
  .code {
    display: inline-block; font-family: 'Courier New', monospace; font-size: 34px;
    font-weight: 800; letter-spacing: 6px; background: rgba(255,255,255,.16);
    padding: 14px 32px; border-radius: 14px; border: 2px solid rgba(255,255,255,.3);
  }
  .hint { margin-top: 18px; font-size: 13px; opacity: .75; }
  @media print { body { background: #fff; padding: 0; } .card::before, .card::after { background: #fff; } }
</style>
</head>
<body>
  <div class="card">
    <div class="top">
      <div class="brand">POSTAURA — قسيمة رصيد</div>
      <div class="value">$${l.toFixed(2)} <small>رصيد مجاني</small></div>
      ${d?`<div class="desc">${O(d)}</div>`:""}
    </div>
    <div class="divider"></div>
    <div class="bottom">
      <div class="label">استخدم هذا الكود عند الدفع</div>
      <div class="code">${O(c)}</div>
      <div class="hint">أدخل الكود في صفحة حسابك للحصول على الرصيد · postaura.ai</div>
    </div>
  </div>
  <script>window.onload = () => { setTimeout(() => window.print(), 400); };<\/script>
</body>
</html>`;n.document.open(),n.document.write(x),n.document.close()}function O(s){return s.replace(/&/g,"&amp;").replace(/</g,"&lt;").replace(/>/g,"&gt;").replace(/"/g,"&quot;")}function we(){const s=q(),c=m.useUtils(),l=m.admin.coupons.useQuery(),[d,n]=o.useState(""),[x,N]=o.useState(""),[w,C]=o.useState(""),[k,T]=o.useState("0"),[A,B]=o.useState(!0),[f,P]=o.useState(""),S=m.admin.createCoupon.useMutation({onSuccess:()=>{c.admin.coupons.invalidate(),y.success(s("admin.coupon.created")),n(""),N(""),C(""),T("0"),P("")},onError:a=>y.error(a.message)}),z=m.admin.toggleCoupon.useMutation({onSuccess:()=>c.admin.coupons.invalidate(),onError:a=>y.error(a.message)}),[u,E]=o.useState(null),j=m.admin.couponRedemptions.useQuery({couponId:u?.id??0},{enabled:!!u}),v=parseFloat(x),_=d.trim().length>=3&&!isNaN(v)&&v>0;return e.jsxs(V,{active:"coupons",children:[e.jsxs("div",{className:"grid gap-5 lg:grid-cols-[360px_1fr]",children:[e.jsxs(R,{className:"h-fit",children:[e.jsx($,{children:e.jsxs(D,{className:"flex items-center gap-2 text-base",children:[e.jsx(X,{className:"h-4 w-4"}),s("admin.coupon.create")]})}),e.jsxs(L,{className:"space-y-4",children:[e.jsxs("div",{className:"space-y-2",children:[e.jsx(r,{children:s("admin.coupon.code")}),e.jsx(p,{dir:"ltr",value:d,onChange:a=>n(a.target.value.toUpperCase()),placeholder:"WELCOME10"}),e.jsx("p",{className:"text-xs text-muted-foreground",children:s("admin.coupon.codeHint")})]}),e.jsxs("div",{className:"space-y-2",children:[e.jsx(r,{children:s("admin.coupon.amount")}),e.jsx(p,{type:"number",min:"0",step:"0.01",dir:"ltr",value:x,onChange:a=>N(a.target.value)})]}),e.jsxs("div",{className:"space-y-2",children:[e.jsx(r,{children:s("admin.coupon.desc")}),e.jsx(p,{value:w,onChange:a=>C(a.target.value)})]}),e.jsxs("div",{className:"space-y-2",children:[e.jsx(r,{children:s("admin.coupon.maxRedemptions")}),e.jsx(p,{type:"number",min:"0",dir:"ltr",value:k,onChange:a=>T(a.target.value)})]}),e.jsxs("div",{className:"space-y-2",children:[e.jsx(r,{children:s("admin.coupon.expires")}),e.jsx(p,{type:"date",dir:"ltr",value:f,onChange:a=>P(a.target.value)})]}),e.jsxs("div",{className:"flex items-center justify-between rounded-lg border p-3",children:[e.jsx(r,{className:"cursor-pointer",children:s("admin.coupon.oncePerUser")}),e.jsx(K,{checked:A,onCheckedChange:B})]}),e.jsxs(h,{className:"w-full gap-1.5",disabled:!_||S.isPending,onClick:()=>S.mutate({code:d.trim(),creditAmount:v,description:w||void 0,maxRedemptions:parseInt(k)||0,oncePerUser:A,expiresAt:f?new Date(f).getTime():void 0}),children:[e.jsx(Z,{className:"h-4 w-4"}),s("admin.coupon.submit")]})]})]}),e.jsxs(R,{children:[e.jsx($,{children:e.jsx(D,{className:"text-base",children:s("admin.coupon.title")})}),e.jsx(L,{children:l.isLoading?e.jsx("div",{className:"space-y-2",children:Array.from({length:5}).map((a,b)=>e.jsx(I,{className:"h-12 w-full"},b))}):(l.data?.length??0)===0?e.jsx("p",{className:"py-12 text-center text-muted-foreground",children:s("admin.coupon.empty")}):e.jsx("div",{className:"overflow-x-auto",children:e.jsxs(M,{children:[e.jsx(U,{children:e.jsxs(g,{children:[e.jsx(t,{children:s("admin.coupon.col.code")}),e.jsx(t,{children:s("admin.coupon.col.amount")}),e.jsx(t,{children:s("admin.coupon.col.used")}),e.jsx(t,{children:s("admin.coupon.col.status")}),e.jsx(t,{className:"text-end",children:s("admin.coupon.col.actions")})]})}),e.jsx(H,{children:l.data.map(a=>e.jsxs(g,{children:[e.jsx(i,{className:"font-mono font-semibold",dir:"ltr",children:a.code}),e.jsxs(i,{className:"tabular-nums",dir:"ltr",children:["$",Number(a.creditAmount).toFixed(2)]}),e.jsxs(i,{className:"tabular-nums",children:[a.redeemedCount,a.maxRedemptions>0?` / ${a.maxRedemptions}`:` / ${s("admin.coupon.unlimited")}`]}),e.jsx(i,{children:e.jsx(W,{variant:a.active?"default":"secondary",children:a.active?s("admin.coupon.activeLabel"):s("admin.coupon.inactive")})}),e.jsx(i,{children:e.jsxs("div",{className:"flex items-center justify-end gap-1.5",children:[e.jsxs(h,{size:"sm",variant:"outline",className:"gap-1.5",onClick:()=>ie({code:a.code,amount:Number(a.creditAmount),description:a.description}),children:[e.jsx(te,{className:"h-3.5 w-3.5"}),s("admin.coupon.print")]}),e.jsxs(h,{size:"sm",variant:"outline",className:"gap-1.5",onClick:()=>E({id:a.id,code:a.code}),children:[e.jsx(ee,{className:"h-3.5 w-3.5"}),s("admin.coupon.redemptions")]}),e.jsxs(h,{size:"sm",variant:"outline",className:"gap-1.5",disabled:z.isPending,onClick:()=>z.mutate({id:a.id,active:!a.active}),children:[a.active?e.jsx(se,{className:"h-3.5 w-3.5"}):e.jsx(ae,{className:"h-3.5 w-3.5"}),a.active?s("admin.coupon.disable"):s("admin.coupon.enable")]})]})})]},a.id))})]})})})]})]}),e.jsx(Q,{open:!!u,onOpenChange:a=>!a&&E(null),children:e.jsxs(Y,{className:"max-w-lg",children:[e.jsx(G,{children:e.jsxs(J,{className:"flex items-center gap-2",children:[s("admin.coupon.redemptionsTitle"),e.jsx("span",{className:"font-mono text-primary",dir:"ltr",children:u?.code})]})}),j.isLoading?e.jsx("div",{className:"space-y-2",children:Array.from({length:3}).map((a,b)=>e.jsx(I,{className:"h-10 w-full"},b))}):(j.data?.length??0)===0?e.jsx("p",{className:"py-8 text-center text-sm text-muted-foreground",children:s("admin.coupon.redeemEmpty")}):e.jsx("div",{className:"max-h-[60vh] overflow-y-auto",children:e.jsxs(M,{children:[e.jsx(U,{children:e.jsxs(g,{children:[e.jsx(t,{children:s("admin.coupon.redeemUser")}),e.jsx(t,{children:s("admin.coupon.redeemAmount")}),e.jsx(t,{children:s("admin.coupon.redeemDate")})]})}),e.jsx(H,{children:j.data.map(a=>e.jsxs(g,{children:[e.jsx(i,{children:e.jsxs("div",{className:"flex flex-col",children:[e.jsx("span",{className:"font-medium",children:a.userName??`#${a.userId}`}),a.userEmail&&e.jsx("span",{className:"text-xs text-muted-foreground",dir:"ltr",children:a.userEmail})]})}),e.jsxs(i,{className:"tabular-nums",dir:"ltr",children:["$",Number(a.creditAmount).toFixed(2)]}),e.jsx(i,{className:"text-muted-foreground",children:a.createdAt?new Date(a.createdAt).toLocaleString():"—"})]},a.id))})]})})]})})]})}export{we as default};
