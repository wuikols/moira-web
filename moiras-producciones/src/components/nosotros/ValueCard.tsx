"use client";

import { Heart, Star, Users, Award } from "lucide-react";
import { motion, useReducedMotion } from "motion/react";
import { GlowCard } from "@/components/ui/glow-card";
import { cn } from "@/lib/utils";
import { TONE_CLASSES, type Tone } from "@/lib/tone-classes";

const ICON_MAP = { Heart, Star, Users, Award };
const TONE_ROTATION: Tone[] = ["primary", "ink", "secondary", "white"];

interface Value {
  icon: keyof typeof ICON_MAP;
  titulo: string;
  descripcion: string;
}

export default function ValueCard({ value, index }: { value: Value; index: number }) {
  const reduce = useReducedMotion();
  const tone = TONE_ROTATION[index % TONE_ROTATION.length];
  const Icon = ICON_MAP[value.icon];

  return (
    <motion.div
      initial={reduce ? false : { opacity: 0, y: 24 }}
      whileInView={{ opacity: 1, y: 0 }}
      viewport={{ once: false, amount: 0.3 }}
      whileHover={reduce ? undefined : { y: -6 }}
      transition={{ duration: 0.5, delay: index * 0.08, ease: [0.16, 1, 0.3, 1] }}
      className={cn("relative w-full h-full rounded-2xl shadow-sm overflow-hidden", TONE_CLASSES[tone])}
    >
      <GlowCard
        glowColor="primary"
        customSize
        backdrop="transparent"
        className="!rounded-2xl !border-0 !shadow-none flex h-full w-full flex-col p-6"
      >
        <Icon className="h-9 w-9 mb-4 text-neutral-500 dark:text-white" strokeWidth={1.75} aria-hidden />
        <h3 className="font-heading text-lg mb-2">{value.titulo}</h3>
        <p className="text-sm opacity-80 leading-relaxed">{value.descripcion}</p>
      </GlowCard>
    </motion.div>
  );
}
