import {useEffect,useRef,useState} from 'react';
import {LuEye,LuEyeOff,LuX,LuMoon,LuSun} from 'react-icons/lu';
import {setTheme} from './lib.js';

export function CloseButton({onClick,label='Close',className=''}){
  return <button type="button" onClick={onClick} aria-label={label}
    className={'group glass grid size-9 shrink-0 place-items-center rounded-full '+className}>
    <span className="grid place-items-center text-ink transition-transform duration-300 group-hover:rotate-90"><LuX size={16}/></span>
  </button>;
}

/* A pop-up window. On phones it rises from the bottom. */
export function Sheet({title,onClose,children,wide,showcase}){
  const ref=useRef(null);
  useEffect(()=>{const d=ref.current;if(d&&!d.open)d.showModal()},[]);
  return <dialog ref={ref} onClose={onClose} onClick={e=>e.target===ref.current&&onClose()} aria-label={title}
    className={'glass !relative m-auto mb-0 w-full max-w-full overflow-hidden rounded-t-[2rem] !bg-card/70 p-0 text-ink animate-sheet open:!fixed sm:mb-auto sm:rounded-[2rem] '+(showcase?'sm:w-[28rem] md:w-[50rem]':wide?'sm:w-[34rem]':'sm:w-[28rem]')}>
    <div className={showcase?'md:grid md:grid-cols-[20rem_1fr]':''}>{showcase}<div className="flex max-h-[88dvh] min-w-0 flex-col">
      <span aria-hidden="true" className="mx-auto mt-2 h-1.5 w-11 rounded-full bg-ink/20 sm:hidden"/>
      <div className="flex items-center justify-between gap-3 border-b border-line px-5 py-3">
        <h2 className="text-xl">{title}</h2><CloseButton onClick={onClose}/>
      </div>
      <div className="min-h-0 overflow-y-auto p-5">{children}</div>
    </div></div>
  </dialog>;
}

export const Field=({label,className='',area,...props})=>
  <label className={'field '+className}>{label}{area?<textarea className="input" {...props}/>:<input className="input" {...props}/>}</label>;

export function Password({label,...props}){
  const [show,setShow]=useState(false);
  return <div><Field label={label} type={show?'text':'password'} {...props}/>
    <button type="button" onClick={()=>setShow(!show)} aria-pressed={show} className="mt-1.5 inline-flex items-center gap-1.5 text-sm font-semibold text-soft">
      {show?<LuEyeOff/>:<LuEye/>}{show?'Hide password':'Show password'}</button></div>;
}

export const Note=({children,className=''})=><p role="status" className={'text-sm font-semibold text-price empty:hidden '+className}>{children}</p>;

export function ThemeButton({className=''}){
  const [theme,set]=useState(document.documentElement.dataset.theme);
  const next=theme==='light'?'dark':'light';
  return <button type="button" id="themeToggle" aria-label={`Switch to ${next} theme`} onClick={()=>{setTheme(next);set(next)}}
    className={'glass grid size-9 shrink-0 place-items-center rounded-full text-ink transition-transform hover:rotate-12 '+className}>
    {theme==='light'?<LuMoon size={15}/>:<LuSun size={15}/>}</button>;
}
