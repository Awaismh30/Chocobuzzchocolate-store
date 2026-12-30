import {useState,useEffect} from 'react';
import {LuShoppingBag} from 'react-icons/lu';
import {useShop,Bar} from '../shell.jsx';
import {variant,money} from '../lib.js';

// price is only shown until the live price loads from the database
const ITEMS=[
  {name:'Mix Dry Fruits Bite',group:'Bites',img:'bite-dryfruit',price:15,unit:'per piece',text:'Crunchy mixed dry fruits in smooth handmade chocolate.',best:true},
  {name:'Nutella Bite',group:'Bites',img:'bite-nutella',price:20,unit:'per piece',text:'Rich, creamy and indulgent, a favourite for Nutella lovers.'},
  {name:'Plain Chocolate',group:'Bites',img:'bite-plain',price:10,unit:'per piece',text:'Classic homemade chocolate, simple, smooth and satisfying.'},
  {name:'Gift Pack (5 Dry Fruits Bites)',title:'Gift Pack',group:'Packs',img:'pack-gift',price:90,unit:'',text:'5 Dry Fruits Bites, ready to hand over.'},
  {name:'Jar Pack (6 Dry Fruits Bites + 1 Plain)',title:'Jar Pack',group:'Packs',img:'pack-jar',price:100,unit:'',text:'6 Dry Fruits Bites and 1 Plain Chocolate Bite in a jar.'},
  {name:'Sweet Pack (5 Dry Fruits Bites)',title:'Sweet Pack',group:'Packs',img:'pack-sweet',price:70,unit:'',text:'5 Dry Fruits Bites, wrapped and tied.'},
  {name:'Birthday Gift Box',group:'Gift boxes',img:'box-birthday',price:299,unit:'',text:'Bright, joyful flavours to make their day sweeter.'},
  {name:'Anniversary Gift Box',group:'Gift boxes',img:'box-anniversary',price:399,unit:'',text:'Romantic, rich chocolates for love worth celebrating.'},
];
const GROUPS=['All','Bites','Packs','Gift boxes'];

function Hero(){
  const [f,setF]=useState('Dark');
  const [word,setWord]=useState(0);
  const words=['birthdays','anniversaries','festivals','return gifts','thank-you surprises'];
  useEffect(()=>{if(matchMedia('(prefers-reduced-motion: reduce)').matches)return;const t=setInterval(()=>setWord(w=>(w+1)%words.length),2400);return ()=>clearInterval(t)},[]);
  const dark=f==='Dark';
  return <section className="wrap pt-4">
    <div className={'grid overflow-hidden rounded-[2rem] transition-colors duration-500 md:grid-cols-[1.15fr_.85fr] '+(dark?'bg-cocoa text-[#fff6ea]':'bg-[#f7e7bd] text-cocoa')}>
      <div className="flex flex-col justify-center gap-6 p-6 sm:p-10 lg:p-14">
        <h1 className="text-4xl leading-[1.02] font-extrabold sm:text-5xl lg:text-6xl">Make your special moments sweeter.</h1>
        <p className="max-w-md text-lg opacity-85">Handcrafted in small batches in Akola, for <span className="whitespace-nowrap"><b key={word} className="inline-block underline decoration-gold decoration-4 underline-offset-4 animate-pop">{words[word]}</b>.</span></p>
        <fieldset><legend className="mb-2 font-semibold">How do you like your chocolate?</legend>
          <div className="flex flex-wrap gap-3">{['Dark','White'].map(x=><button key={x} type="button" aria-pressed={f===x} onClick={()=>setF(x)}
            className={'flex items-center gap-3 rounded-2xl border-2 py-2 pr-5 pl-2 font-bold transition '+(f===x?'border-gold bg-white/15':'border-current/20 opacity-70 hover:opacity-100')}><Bar f={x} className="size-11"/>{x}</button>)}</div></fieldset>
        <div className="flex flex-wrap gap-3"><a href="#shop" className="btn btn-gold"><LuShoppingBag/>Shop chocolates</a><a href="#gifting" className="btn border-current/40">See gift boxes</a></div>
      </div>
      <video className="h-72 w-full object-cover md:h-full md:max-h-[38rem]" muted loop playsInline autoPlay poster="/hero.jpg" src="/hero.mp4" aria-hidden="true"/>
    </div>
  </section>;
}

function Card({item}){
  const {choose,products}=useShop();
  const p=variant(products,item.name,'Dark')||variant(products,item.name,'White');
  const title=item.title||item.name;
  return <article data-name={item.name} className="product panel flex flex-col overflow-hidden animate-sheet">
    <div className="relative aspect-square overflow-hidden bg-line">
      <img src={`/${item.img}.webp`} alt={`Choco Buzz ${title}`} loading="lazy" className="size-full object-cover transition-transform duration-500 hover:scale-105"/>
      {item.best&&<span className="absolute top-2 left-2 rounded-full bg-gold px-3 py-1 text-xs font-bold text-cocoa">Best seller</span>}
    </div>
    <div className="flex flex-1 flex-col gap-1.5 p-3 sm:p-4">
      <h3 className="text-base leading-tight font-extrabold sm:text-xl">{title}</h3>
      <p className="text-sm text-soft">{item.text}</p>
      <p className="mt-auto pt-2"><b className="font-display text-2xl text-price">{money(p?.price??item.price)}</b> <small className="text-soft">{item.unit}</small></p>
      <div className="flex flex-col gap-2 lg:flex-row">
        <button type="button" data-add={item.name} className="btn btn-line flex-1 !px-2" onClick={()=>choose(item.name,{add:true})}>Add to cart</button>
        <button type="button" data-order={item.name} className="btn btn-main flex-1 !px-2" onClick={()=>choose(item.name,{add:false})}>Order now</button>
      </div>
    </div>
  </article>;
}

export default function Home(){
  const [group,setGroup]=useState('All');
  useEffect(()=>{if(location.hash)document.querySelector(location.hash)?.scrollIntoView()},[]);
  return <>
    <Hero/>
    <section id="shop" className="wrap scroll-mt-28 pt-16">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div><h2 className="text-3xl font-extrabold sm:text-4xl">Pick your chocolates</h2><p className="mt-1 text-soft">Made fresh, in Dark or White. You choose when you add it.</p></div>
        <div role="group" aria-label="Filter products" className="flex flex-wrap gap-2">{GROUPS.map(g=><button key={g} type="button" aria-pressed={group===g} onClick={()=>setGroup(g)}
          className="rounded-full border border-line px-4 py-2 text-sm font-semibold aria-pressed:border-brand aria-pressed:bg-brand aria-pressed:text-onbrand">{g}</button>)}</div>
      </div>
      <div className="mt-6 grid grid-cols-2 gap-3 sm:gap-5 lg:grid-cols-4">{ITEMS.filter(i=>group==='All'||i.group===group).map(i=><Card key={group+i.name} item={i}/>)}</div>
    </section>

    <section id="gifting" className="wrap scroll-mt-28 pt-20">
      <div className="grid overflow-hidden rounded-[2rem] bg-violet text-white md:grid-cols-2">
        <div className="self-center p-6 sm:p-10">
          <h2 className="text-3xl font-extrabold sm:text-4xl">Say it with chocolate</h2>
          <p className="mt-3 max-w-md text-white/85">Beautifully packed, handmade gift boxes that turn birthdays and anniversaries into sweet memories. Want a personal message with yours? Ask us on WhatsApp.</p>
          <button type="button" className="btn btn-gold mt-6" onClick={()=>{setGroup('Gift boxes');document.querySelector('#shop').scrollIntoView({behavior:'smooth'})}}>Shop gift boxes</button>
        </div>
        <img src="/boxes.webp" alt="Choco Buzz gift boxes" loading="lazy" className="h-full max-h-[30rem] w-full object-cover"/>
      </div>
    </section>

    <section className="wrap pt-20">
      <h2 className="text-3xl font-extrabold sm:text-4xl">Chocolates for every mood</h2>
      <p className="mt-1 max-w-xl text-soft">Gold, purple and dark wrapped chocolates in handy jars, made with love and perfect for sharing.</p>
      <img src="/jars.webp" alt="Choco Buzz jars of wrapped chocolates" loading="lazy" width="1200" height="675" className="mt-6 w-full rounded-[2rem]"/>
    </section>
  </>;
}
