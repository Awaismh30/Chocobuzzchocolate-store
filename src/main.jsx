import {createRoot} from 'react-dom/client';
import {Layout} from './shell.jsx';
import Home from './pages/home.jsx';
import {About,Contact,Privacy} from './pages/info.jsx';
import Checkout from './pages/checkout.jsx';
import Success from './pages/success.jsx';
import Admin from './pages/admin.jsx';

// cards lean towards the mouse and catch a little light
if(matchMedia('(hover:hover) and (prefers-reduced-motion:no-preference)').matches){
  let last;
  addEventListener('pointermove',e=>{
    const el=e.target.closest?.('.lux');
    if(last&&last!==el){last.style.removeProperty('--rx');last.style.removeProperty('--ry')}
    last=el;if(!el)return;
    const r=el.getBoundingClientRect(),x=(e.clientX-r.left)/r.width,y=(e.clientY-r.top)/r.height;
    el.style.setProperty('--x',x*100+'%');el.style.setProperty('--y',y*100+'%');
    el.style.setProperty('--ry',(x-.5)*6+'deg');el.style.setProperty('--rx',(.5-y)*6+'deg');
  },{passive:true});
}

const page=document.body.dataset.page;
const shopPages={home:Home,about:About,contact:Contact,privacy:Privacy};
const Page=shopPages[page];
createRoot(document.getElementById('root')).render(
  Page?<Layout page={page}><Page/></Layout>:page==='checkout'?<Checkout/>:page==='success'?<Success/>:<Admin/>);
