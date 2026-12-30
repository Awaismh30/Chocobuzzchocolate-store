import {useState} from 'react';
import {LuPhone} from 'react-icons/lu';
import {FaWhatsapp,FaInstagram} from 'react-icons/fa6';
import {Field,Note} from '../ui.jsx';
import {WHATSAPP} from '../lib.js';

export function About(){
  return <>
    <section className="wrap pt-6"><div className="rounded-[2rem] bg-violet p-8 text-white sm:p-14">
      <h1 className="max-w-2xl text-4xl font-extrabold sm:text-6xl">From a home kitchen to your heart</h1>
      <p className="mt-4 max-w-lg text-lg text-white/85">Premium, purely homemade chocolates, made with love in small batches.</p></div></section>
    <section className="wrap grid items-center gap-8 pt-16 md:grid-cols-2">
      <div><h2 className="text-3xl font-extrabold">Our story</h2><p className="mt-3 max-w-prose text-lg leading-relaxed text-soft">Choco Buzz began with a simple idea: chocolate should feel personal. Everything we make is purely homemade, in small batches, with attention in every step, so each box feels like a little celebration.</p></div>
      <img src="/jars.webp" alt="Choco Buzz jars of premium wrapped chocolates" width="1200" height="675" className="w-full rounded-3xl"/></section>
    <section className="wrap pt-16"><h2 className="text-3xl font-extrabold">Why Choco Buzz</h2>
      <dl className="mt-6 grid gap-x-10 sm:grid-cols-2">{[['Purely homemade','Crafted in a home kitchen with care.'],['Made with love','Every batch is a labour of love.'],['Many varieties','Dark, white and dry fruit creations.'],['Gift ready','Beautiful boxes for every occasion.']].map(([t,d])=>
        <div key={t} className="border-t-2 border-line py-5"><dt className="font-display text-xl font-extrabold text-price">{t}</dt><dd className="text-soft">{d}</dd></div>)}</dl></section>
    <section className="wrap pt-14"><h2 className="text-3xl font-extrabold">Ready for something sweet?</h2>
      <div className="mt-4 flex flex-wrap gap-3"><a href="/#shop" className="btn btn-main">See our chocolates</a><a href="/contact.html" className="btn btn-line">Contact us</a></div></section>
  </>;
}

export function Contact(){
  const [v,set]=useState({name:'',phone:'',message:''}),[note,setNote]=useState('');
  const bind=k=>({value:v[k],onChange:e=>set({...v,[k]:e.target.value})});
  function send(e){
    e.preventDefault();
    if(!v.name.trim()||!v.message.trim())return setNote('Enter your name and message.');
    setNote('');
    const text=['Hello Choco Buzz!','Name: '+v.name.trim(),v.phone.trim()&&'Phone: '+v.phone.trim(),'Message: '+v.message.trim()].filter(Boolean).join('\n');
    window.open(`https://wa.me/${WHATSAPP}?text=${encodeURIComponent(text)}`,'_blank','noopener');
  }
  return <section className="wrap grid gap-8 pt-8 md:grid-cols-2">
    <div><h1 className="text-5xl font-extrabold sm:text-6xl">Let’s talk</h1><p className="mt-3 text-soft">Questions, custom wishes or a big order? Reach us any way you like.</p>
      <div className="mt-6 space-y-3">{[['tel:+918446304470',LuPhone,'Call','+91 8446304470'],[`https://wa.me/${WHATSAPP}`,FaWhatsapp,'WhatsApp','Chat with us'],['https://instagram.com/chocobuzz_1',FaInstagram,'Instagram','@chocobuzz_1']].map(([href,Icon,t,d])=>
        <a key={t} href={href} target={href.startsWith('tel')?undefined:'_blank'} rel="noopener" className="panel flex items-center gap-4 p-4 transition hover:translate-x-1 hover:border-gold">
          <span className="grid size-12 place-items-center rounded-2xl bg-violet text-white"><Icon size={22}/></span><span><b className="block">{t}</b><span className="text-soft">{d}</span></span></a>)}</div></div>
    <form id="contactWhatsAppForm" onSubmit={send} noValidate className="panel space-y-4 self-start p-6">
      <Field label="Name" autoComplete="name" placeholder="Your name" {...bind('name')}/>
      <Field label="Phone (optional)" type="tel" autoComplete="tel" placeholder="Your phone number" {...bind('phone')}/>
      <Field label="Message" area rows="5" placeholder="How can we help you?" {...bind('message')}/>
      <Note>{note}</Note>
      <button className="btn btn-main w-full"><FaWhatsapp/>Send via WhatsApp</button>
    </form>
  </section>;
}

export function Privacy(){
  const H=p=><h2 className="mt-8 mb-2 text-2xl font-extrabold" {...p}/>;
  return <article className="wrap max-w-3xl pt-8 leading-relaxed">
    <h1 className="text-4xl font-extrabold">Choco Buzz privacy policy</h1>
    <p className="mt-4">Choco Buzz sells homemade chocolates from Akola, Maharashtra. This page explains what we do with your information on this website.</p>
    <H>What we collect</H><p>Your name, email address, mobile number, delivery address, PIN code and orders. If you continue with Google, we receive your name, email address and profile picture from Google.</p>
    <H>How we use it</H><p>To run your account, deliver your orders, send order, security and verification emails, and occasionally send offers. You can reply STOP to stop offers.</p>
    <H>Who helps us process it</H><p>Our database and sign-in provider (Supabase), our website host (Vercel), our payment provider (Razorpay), our email provider, Google (if you sign in with Google) and the India Post PIN code lookup (PIN code only). We do not sell your information. Card and UPI details are entered with Razorpay and are not stored by us.</p>
    <H>Your choices</H><p>You can change your details under My account. To delete your account, message us on <a className="underline" href={`https://wa.me/${WHATSAPP}`}>WhatsApp</a> or write to <a className="underline" href="mailto:chocobuzzchocolate@gmail.com">chocobuzzchocolate@gmail.com</a>. We may keep order and payment records where needed for accounting.</p>
  </article>;
}
