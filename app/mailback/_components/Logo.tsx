"use client";

import { useState } from "react";

export function Logo({ src }: { src: string }) {
  const [failed, setFailed] = useState(false);

  if (failed) {
    return <span>MedPro Disposal</span>;
  }

  return (
    <img
      alt="MedPro Disposal"
      height="45"
      onError={() => setFailed(true)}
      src={src}
      width="198"
    />
  );
}
