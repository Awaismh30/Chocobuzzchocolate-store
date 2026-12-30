import {createRoot} from 'react-dom/client';
import {Layout} from './shell.jsx';
import Home from './pages/home.jsx';
import {About,Contact,Privacy} from './pages/info.jsx';
import Checkout from './pages/checkout.jsx';
import Success from './pages/success.jsx';
import Admin from './pages/admin.jsx';

const page=document.body.dataset.page;
const shopPages={home:Home,about:About,contact:Contact,privacy:Privacy};
const Page=shopPages[page];
createRoot(document.getElementById('root')).render(
  Page?<Layout page={page}><Page/></Layout>:page==='checkout'?<Checkout/>:page==='success'?<Success/>:<Admin/>);
