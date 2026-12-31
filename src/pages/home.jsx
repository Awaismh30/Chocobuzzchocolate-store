import {useState,useEffect} from 'react';
import {LuHouse,LuHeart,LuPalette,LuGift} from 'react-icons/lu';
import {useShop} from '../shell.jsx';
import {variant,money} from '../lib.js';

// price is only shown until the live price loads from the database
const BITES=[
  {name:'Mix Dry Fruits Bite',img:'bite-dryfruit',price:15,text:'Crunchy mixed dry fruits in smooth handmade chocolate.',best:true},
  {name:'Nutella Bite',img:'bite-nutella',price:20,text:'Rich, creamy and indulgent, a favourite for Nutella lovers.'},
  {name:'Plain Chocolate',img:'bite-plain',price:10,text:'Classic homemade chocolate, simple, smooth and satisfying.'},
];
const PACKS=[
  {name:'Gift Pack (5 Dry Fruits Bites)',title:'Gift Pack',img:'pack-gift',price:90,text:'5 Dry Fruits Bites'},
  {name:'Jar Pack (6 Dry Fruits Bites + 1 Plain)',title:'Jar Pack',img:'pack-jar',price:100,text:'6 Dry Fruits Bites + 1 Plain Chocolate Bite'},
  {name:'Sweet Pack (5 Dry Fruits Bites)',title:'Sweet Pack',img:'pack-sweet',price:70,text:'5 Dry Fruits Bites'},
];
const BOXES=[
  {name:'Birthday Gift Box',img:'box-birthday',price:299,text:'Bright, joyful flavours to make their day sweeter.'},
  {name:'Anniversary Gift Box',img:'box-anniversary',price:399,text:'Romantic, rich chocolates for love worth celebrating.'},
];

const Heading=({title,children})=><div data-rv="" className="mx-auto mb-8 max-w-2xl text-center">
  <h2 className="text-3xl sm:text-5xl">{title}</h2>
  <span aria-hidden="true" className="mx-auto mt-4 block h-1 w-14 rounded-full bg-gradient-to-r from-gold2 to-gold"/>
  <p className="mt-4 text-soft">{children}</p></div>;

function Hero(){
  const words=['birthdays 🎂','anniversaries 💝','festivals ✨','return gifts 🎁','thank-you surprises 🌸'];
  const [word,setWord]=useState(0);
  useEffect(()=>{if(matchMedia('(prefers-reduced-motion: reduce)').matches)return;const t=setInterval(()=>setWord(w=>(w+1)%words.length),2400);return ()=>clearInterval(t)},[]);
  return <section className="relative -mt-19 flex min-h-[min(94dvh,52rem)] items-end overflow-hidden pt-24 pb-6 md:items-center md:pb-10">
    <video className="absolute inset-0 size-full object-cover" muted loop playsInline autoPlay poster="/hero.jpg" src="/hero.mp4" aria-hidden="true"/>
    <div className="absolute inset-0 bg-gradient-to-t from-bg via-cocoa/10 to-cocoa/30"/>
    <div className="wrap relative">
      <div className="glass lux max-w-xl rounded-[2.25rem] p-6 sm:p-10">
        <p className="inline-block rounded-full bg-gradient-to-b from-gold2 to-gold px-4 py-1.5 text-xs font-bold text-cocoa shadow-md">Choco Buzz, premium homemade chocolates</p>
        <h1 className="mt-4 text-4xl leading-[1.08] sm:text-6xl">{['Make','Your','Special','Moments','Sweeter.'].map((w,i)=>
          <span key={w}><span className={'inline-block animate-rise '+(i===4?'bg-gradient-to-r from-[#9a6a1c] via-[#d99f33] to-[#9a6a1c] bg-clip-text text-transparent dark:from-gold2 dark:via-gold dark:to-gold2':'')} style={{animationDelay:i*.12+'s'}}>{w}</span> </span>)}</h1>
        <p className="mt-4">Chocolates made with love, handcrafted in small batches for birthdays, anniversaries and every moment worth celebrating.</p>
        <p className="mt-2 hidden text-soft sm:block">From rich Dry Fruit and Nutella bites to ready-to-gift packs, every piece is made fresh in Akola. Pick Dark or White chocolate, just the way you like it.</p>
        <p className="mt-4 text-lg font-bold">Perfect for <b key={word} className="inline-block whitespace-nowrap text-price animate-rise">{words[word]}</b></p>
        <ul className="mt-4 flex flex-wrap gap-2 text-xs font-semibold sm:text-sm">{['🌰 Dry fruit bites','🍫 Dark and White chocolate','🎁 Gift packs and boxes','📍 Handcrafted in Akola'].map(c=><li key={c} className="glass rounded-full px-3 py-1.5">{c}</li>)}</ul>
      </div>
    </div>
  </section>;
}

function Ticker(){
  const items=['🍫 Purely Homemade','✦ Made With Love','🎁 Gift-Ready Boxes','✦ Many Varieties','🌰 Dry Fruit Specials','✦ Small Batches'];
  return <div className="overflow-hidden bg-gradient-to-r from-[#d99f33] via-gold2 to-[#d99f33] py-3 font-bold text-cocoa shadow-[inset_0_1px_0_rgba(255,255,255,.7),0_10px_24px_-14px_rgba(53,18,74,.6)]">
    <div className="flex w-max animate-marquee hover:[animation-play-state:paused]">{[0,1,2,3].map(n=><div key={n} aria-hidden={n>0} className="flex">{items.map(t=><span key={t} className="px-6 whitespace-nowrap">{t}</span>)}</div>)}</div>
  </div>;
}

function Actions({name}){
  const {choose}=useShop();
  return <div className="flex flex-col gap-2 min-[420px]:flex-row">
    <button type="button" data-add={name} className="btn btn-line flex-1 !px-2 whitespace-nowrap" onClick={()=>choose(name,{add:true})}>Add to cart</button>
    <button type="button" data-order={name} className="btn btn-gold flex-1 !px-2 whitespace-nowrap" onClick={()=>choose(name,{add:false})}>Order Now</button>
  </div>;
}
function usePrice(item){
  const {products}=useShop();
  const p=variant(products,item.name,'Dark')||variant(products,item.name,'White');
  return money(p?.price??item.price);
}

function Card({item,unit,wide}){
  const price=usePrice(item), title=item.title||item.name;
  return <article data-rv="" className="flex">
    <div data-name={item.name} className="product panel lux group flex w-full flex-col p-2.5 sm:p-3">
      <div className={'relative overflow-hidden rounded-[20px] shadow-[0_12px_24px_-12px_rgba(42,20,12,.6)] '+(wide?'aspect-[4/3]':'aspect-square')}>
        <img src={`/${item.img}.webp`} alt={`Choco Buzz ${title}`} loading="lazy" className="size-full object-cover transition-transform duration-700 group-hover:scale-110"/>
        {item.best&&<span className="absolute top-2 left-2 rounded-full border border-white/50 bg-gold/80 px-3 py-1 text-xs font-bold text-cocoa backdrop-blur-md">★ Best Seller</span>}
      </div>
      <div className="flex flex-1 flex-col gap-1.5 px-1.5 pt-3 pb-1 text-center">
        <h3 className="text-base leading-tight sm:text-xl">{title}</h3>
        <p className="text-sm text-soft">{item.text}</p>
        <p className="mt-auto py-1"><b className="font-display text-2xl text-price">{price}</b>{unit&&<small className="text-soft"> {unit}</small>}</p>
        <Actions name={item.name}/>
      </div>
    </div>
  </article>;
}

function Pack({item}){
  const price=usePrice(item);
  return <article data-rv="">
    <div data-name={item.name} className="product panel lux flex gap-4 p-3">
      <img src={`/${item.img}.webp`} alt={`Choco Buzz ${item.title}`} loading="lazy" className="w-24 shrink-0 self-stretch rounded-[20px] object-cover sm:w-36"/>
      <div className="min-w-0 flex-1 py-1">
        <div className="flex items-baseline justify-between gap-2"><h3 className="text-lg sm:text-xl">{item.title}</h3><b className="font-display text-2xl text-price">{price}</b></div>
        <p className="mb-3 text-sm text-soft">{item.text}</p>
        <Actions name={item.name}/>
      </div>
    </div>
  </article>;
}

const piece=(img,pos,name,text)=>({img,pos,name,text});
const SIGNATURE=[
  piece('bite-plain','center','Dark Chocolate','Rich, deep and not too sweet, for true chocolate lovers.'),
  piece('pack-sweet','center','Milk Chocolate','Smooth, creamy and comforting, loved by all ages.'),
  piece('bite-dryfruit','85% 75%','White Chocolate','Silky and mellow with a gentle, buttery sweetness.'),
  piece('bite-dryfruit','15% 60%','Dry Fruit Specials','Crunchy dry fruits wrapped in chocolate for a premium bite.'),
];

export default function Home(){
  useEffect(()=>{if(location.hash)setTimeout(()=>document.querySelector(location.hash)?.scrollIntoView(),50)},[]);
  return <>
    <Hero/>
    <Ticker/>
    <section id="flavours" className="wrap scroll-mt-24 pt-20">
      <Heading title="Our Signature Chocolates">Every piece is shaped and finished by hand, so each bite feels personal.</Heading>
      <div className="grid grid-cols-2 gap-3 sm:gap-5 lg:grid-cols-4">{SIGNATURE.map(s=><article key={s.name} data-rv="" className="flex"><div className="panel lux w-full p-5 text-center">
        <img src={`/${s.img}.webp`} alt="" loading="lazy" style={{objectPosition:s.pos}} className="mx-auto size-24 rounded-full border-4 border-white/70 object-cover shadow-xl sm:size-32"/>
        <h3 className="mt-4 text-lg sm:text-xl">{s.name}</h3><p className="mt-2 text-sm text-soft">{s.text}</p></div></article>)}</div>
    </section>

    <section id="catalog" className="wrap scroll-mt-24 pt-20">
      <Heading title="Our Chocolate Bites">Handmade fresh, sold by the piece. Order as many as you like.</Heading>
      <div className="grid gap-4 sm:grid-cols-2 sm:gap-5 lg:grid-cols-3">{BITES.map(i=><Card key={i.name} item={i} unit="/ piece" wide/>)}</div>
    </section>

    <section id="packs" className="wrap scroll-mt-24 pt-20">
      <Heading title="Little Bites of Happiness">Premium quality ingredients, loaded with real dry fruits, no artificial flavours, homemade with love.</Heading>
      <div className="grid items-center gap-5 md:grid-cols-[.8fr_1.2fr]">
        <div data-rv="" className="panel p-3"><img src="/packs-poster.webp" alt="Choco Buzz Gift Pack, Jar Pack and Sweet Pack with prices" width="780" height="1170" loading="lazy" className="w-full rounded-[20px]"/></div>
        <div className="space-y-4">{PACKS.map(i=><Pack key={i.name} item={i}/>)}</div>
      </div>
    </section>

    <section id="mood" className="wrap scroll-mt-24 pt-20">
      <Heading title="Premium Chocolates for Every Mood">Gold, purple and dark wrapped chocolates in handy jars, made with love and perfect for sharing and gifting.</Heading>
      <div data-rv="" className="mx-auto max-w-3xl"><div className="panel lux p-3"><img src="/jars.webp" alt="Choco Buzz jars of premium wrapped chocolates" width="1200" height="675" loading="lazy" className="w-full rounded-[20px]"/></div></div>
    </section>

    <section id="occasions" className="wrap scroll-mt-24 pt-20">
      <Heading title="For Every Special Moment">Say it with chocolate. Beautifully packed, handmade gift boxes that turn birthdays and anniversaries into sweet memories.</Heading>
      <div className="mx-auto grid max-w-3xl grid-cols-2 gap-3 sm:gap-5">{BOXES.map(i=><Card key={i.name} item={i}/>)}</div>
    </section>

    <section id="gifts" className="mt-20 scroll-mt-20 bg-gradient-to-br from-cocoa via-[#3b1a26] to-violet py-16 text-[#fbf3ea]">
      <div className="wrap grid items-center gap-10 md:grid-cols-2">
        <div data-rv="" className="mx-auto w-full max-w-sm"><img src="/giftbox.webp" alt="Choco Buzz gift boxes. Small box, big happiness" width="760" height="810" loading="lazy" className="lux w-full rounded-[2rem] shadow-[0_40px_60px_-30px_rgba(0,0,0,.9)]"/></div>
        <div data-rv="">
          <h2 className="text-4xl sm:text-5xl">The Gift Box</h2>
          <p className="mt-3 opacity-95">Handcrafted chocolates, beautifully boxed and ready to give. Perfect for birthdays, festivals, anniversaries or just because.</p>
          <ol className="mt-6 space-y-3">{[['Pick your box','Choose a birthday or anniversary gift box.'],['Add a personal note','Send us the occasion and message on WhatsApp.'],['We pack it with love','Handmade fresh and boxed, ready to gift.']].map(([t,d],i)=>
            <li key={t} className="flex items-center gap-4 rounded-3xl border border-white/20 bg-white/10 p-4 shadow-[inset_0_1px_0_rgba(255,255,255,.25)] backdrop-blur-xl">
              <b className="grid size-11 shrink-0 place-items-center rounded-full bg-gradient-to-b from-gold2 to-gold text-cocoa">{i+1}</b><span><strong className="block">{t}</strong><span className="text-sm opacity-95">{d}</span></span></li>)}</ol>
        </div>
      </div>
    </section>

    <section className="wrap pt-20">
      <Heading title="Made Different, Made Better">No factory shortcuts. Just good chocolate and a lot of heart.</Heading>
      <Why/>
    </section>
  </>;
}

export const Why=()=><div className="grid grid-cols-2 gap-3 sm:gap-5 lg:grid-cols-4">{[[LuHouse,'Purely Homemade','Crafted in a home kitchen with care.'],[LuHeart,'Made With Love','Every batch is a labour of love.'],[LuPalette,'Many Varieties','Dark, milk, white and dry fruit creations.'],[LuGift,'Gift Ready','Beautiful boxes for every occasion.']].map(([Icon,t,d])=>
  <article key={t} className="flex"><div className="panel lux w-full p-5 text-center">
    <span className="mx-auto grid size-14 place-items-center rounded-2xl bg-gradient-to-b from-gold2 to-gold text-cocoa shadow-[inset_0_1px_0_rgba(255,255,255,.7),0_10px_20px_-10px_rgba(201,144,47,.9)]"><Icon size={24}/></span>
    <h3 className="mt-3 text-lg">{t}</h3><p className="mt-1 text-sm text-soft">{d}</p></div></article>)}</div>;
