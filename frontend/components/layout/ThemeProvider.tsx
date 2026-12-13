"use client";
import { createContext, useContext, useEffect, useState, type ReactNode } from "react";
import { applyMode, Mode } from "@cloudscape-design/global-styles";

const ThemeContext=createContext({dark:false,toggle:()=>{}});
export const useConsoleTheme=()=>useContext(ThemeContext);
export default function ThemeProvider({children}:{children:ReactNode}){
  const [dark,setDark]=useState(false);
  const [ready,setReady]=useState(false);
  useEffect(()=>{try{setDark(localStorage.getItem("route53-theme")==="dark");}catch{}setReady(true);},[]);
  useEffect(()=>{
    if(!ready)return;
    applyMode(dark?Mode.Dark:Mode.Light);
    document.documentElement.dataset.consoleTheme=dark?"dark":"light";
    try{localStorage.setItem("route53-theme",dark?"dark":"light");}catch{}
  },[dark,ready]);
  return <ThemeContext.Provider value={{dark,toggle:()=>setDark(v=>!v)}}>{children}</ThemeContext.Provider>;
}
