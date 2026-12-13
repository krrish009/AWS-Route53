"use client";
import { useEffect } from "react";
import { usePathname, useRouter } from "next/navigation";
import { useConsoleTheme } from "./ThemeProvider";

export default function ConsoleShortcuts(){
  const router=useRouter(),path=usePathname();
  const {toggle}=useConsoleTheme();
  useEffect(()=>{
    function key(event:KeyboardEvent){
      if(!event.altKey||!event.shiftKey||event.ctrlKey||event.metaKey||event.repeat)return;
      const target=event.target;
      if(target instanceof HTMLElement&&(target.closest("input,textarea,select,[contenteditable=true]")||document.querySelector('[role="dialog"][aria-modal="true"]')))return;
      switch(event.code){
        case "KeyH":event.preventDefault();router.push("/hosted-zones");break;
        case "KeyN":
          if(path==="/hosted-zones"){event.preventDefault();router.push("/hosted-zones/create");}
          else if(/^\/hosted-zones\/[a-f0-9]{32}$/.test(path)){event.preventDefault();router.push(path+"/create-record");}
          break;
        case "KeyD":event.preventDefault();toggle();break;
        case "KeyS":{const input=document.querySelector<HTMLInputElement>("#console-header input");if(input){event.preventDefault();input.focus();}break;}
      }
    }
    window.addEventListener("keydown",key);
    return ()=>window.removeEventListener("keydown",key);
  },[path,router,toggle]);
  return null;
}
