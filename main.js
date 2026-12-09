const classes=[
 ["Phones","Handsets locked to a carrier or a single app store."],
 ["Tablets","Slates with a sealed OS and no sideloading."],
 ["Consoles","Game systems that only run signed software."],
 ["Laptops","Managed machines with a locked boot chain."],
 ["Readers","E-readers limited to one store."],
 ["Streamers","Set-top boxes with a closed launcher."]
];
const pos=[[145,10],[82,85],[208,85],[20,160],[145,160],[270,160]];
const svg=document.getElementById("stack"),NS="http://www.w3.org/2000/svg";
const mk=(t,a)=>{const e=document.createElementNS(NS,t);for(const k in a)e.setAttribute(k,a[k]);return e};
classes.forEach((c,i)=>{
  const [x,y]=pos[i],h=i<3?70:50,top=i<3?[x,x+100]:[x,x+100];
  const g=mk("g",{class:"ing",role:"button",tabindex:"0","aria-pressed":i===0?"true":"false","aria-label":c[0]});
  g.appendChild(mk("polygon",{class:"base",points:`${x},${y} ${x+100},${y} ${x+110},${y+h} ${x-10},${y+h}`}));
  g.appendChild(mk("polygon",{class:"face",points:`${x},${y} ${x+100},${y} ${x-10},${y+h}`}));
  const t=mk("text",{x:x+50,y:y+h-12});t.textContent=c[0];g.appendChild(t);
  const pick=()=>{svg.querySelectorAll(".ing").forEach(n=>n.setAttribute("aria-pressed","false"));
    g.setAttribute("aria-pressed","true");
    document.getElementById("rt").textContent=c[0];document.getElementById("rp").textContent=c[1]};
  g.addEventListener("click",pick);
  g.addEventListener("keydown",e=>{if(e.key==="Enter"||e.key===" "){e.preventDefault();pick()}});
  svg.appendChild(g);
});
