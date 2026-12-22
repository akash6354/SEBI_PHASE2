"use client";
import CodeMirror from "@uiw/react-codemirror";
import { cpp } from "@codemirror/lang-cpp";
import { java } from "@codemirror/lang-java";
import { python } from "@codemirror/lang-python";
import { useEffect, useState } from "react";

const EXT = { c: cpp, cpp, java, python } as const;

export function CodeEditor({ value, onChange, lang, height = "260px", theme }: { value: string; onChange: (v: string) => void; lang: string; height?: string; theme?: "light" | "dark" }) {
  const [dark, setDark] = useState(true);
  useEffect(() => {
    const el = document.documentElement;
    const upd = () => setDark(el.classList.contains("dark"));
    upd();
    const mo = new MutationObserver(upd);
    mo.observe(el, { attributes: true, attributeFilter: ["class"] });
    return () => mo.disconnect();
  }, []);
  const ext = EXT[lang as keyof typeof EXT] ?? python;
  return (
    <CodeMirror
      value={value}
      height={height}
      theme={theme ?? (dark ? "dark" : "light")}
      extensions={[ext()]}
      onChange={onChange}
      basicSetup={{ lineNumbers: true, foldGutter: false, autocompletion: false }}
      className="overflow-hidden rounded-lg border text-[13px]"
    />
  );
}
