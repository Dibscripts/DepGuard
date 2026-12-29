"use client";

import { useEffect, useState } from "react";

const phrases = [
  "Secure your\nsoftware.",
  "Understand your\nrisk.",
  "Ship with\nconfidence.",
];

export function HeroTypewriter() {
  const [text, setText] = useState(phrases[0]);

  useEffect(() => {
    const motionPreference = window.matchMedia("(prefers-reduced-motion: reduce)");
    if (motionPreference.matches) return;

    let phraseIndex = 0;
    let characterIndex = phrases[0].length;
    let deleting = false;
    let timeoutId: ReturnType<typeof setTimeout>;

    const tick = () => {
      const phrase = phrases[phraseIndex];

      if (!deleting && characterIndex < phrase.length) {
        characterIndex += 1;
        setText(phrase.slice(0, characterIndex));
        timeoutId = setTimeout(tick, 58);
        return;
      }

      if (!deleting) {
        deleting = true;
        timeoutId = setTimeout(tick, 1700);
        return;
      }

      if (characterIndex > 0) {
        characterIndex -= 1;
        setText(phrase.slice(0, characterIndex));
        timeoutId = setTimeout(tick, 34);
        return;
      }

      deleting = false;
      phraseIndex = (phraseIndex + 1) % phrases.length;
      timeoutId = setTimeout(tick, 350);
    };

    timeoutId = setTimeout(tick, 1700);
    return () => clearTimeout(timeoutId);
  }, []);

  return (
    <span className="block min-h-[2.24em] whitespace-pre-line text-primary">
      <span className="sr-only">Secure your software.</span>
      <span aria-hidden="true">
        {text}
        <span className="hero-typewriter-caret">|</span>
      </span>
    </span>
  );
}
