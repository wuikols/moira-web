"use client";

import { useEffect, useState } from "react";
import { ChevronUp, ChevronDown } from "lucide-react";
import { useReducedMotion } from "motion/react";
import { cn } from "@/lib/utils";

export default function ScrollNav() {
  const [visible, setVisible] = useState(false);
  const reduceMotion = useReducedMotion();

  useEffect(() => {
    const onScroll = () => setVisible(window.scrollY > 400);
    onScroll();
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => window.removeEventListener("scroll", onScroll);
  }, []);

  const scrollTo = (position: "top" | "bottom") => {
    window.scrollTo({
      top: position === "top" ? 0 : document.documentElement.scrollHeight,
      behavior: reduceMotion ? "auto" : "smooth",
    });
  };

  return (
    <div
      className={cn(
        "fixed bottom-6 right-6 z-40 flex flex-col gap-2 transition-all duration-300",
        visible
          ? "opacity-100 translate-y-0 pointer-events-auto"
          : "opacity-0 translate-y-2 pointer-events-none"
      )}
    >
      <button
        type="button"
        onClick={() => scrollTo("top")}
        aria-label="Subir al inicio de la página"
        className="flex h-11 w-11 items-center justify-center rounded-full border border-border bg-card text-foreground shadow-md shadow-black/10 transition-colors hover:border-primary/50 hover:text-primary hover:bg-primary/10"
      >
        <ChevronUp className="h-5 w-5" />
      </button>
      <button
        type="button"
        onClick={() => scrollTo("bottom")}
        aria-label="Bajar al final de la página"
        className="flex h-11 w-11 items-center justify-center rounded-full border border-border bg-card text-foreground shadow-md shadow-black/10 transition-colors hover:border-primary/50 hover:text-primary hover:bg-primary/10"
      >
        <ChevronDown className="h-5 w-5" />
      </button>
    </div>
  );
}
