"use client";

import { useState } from "react";
import Icon from "./Icon";

export default function CopyLink({ label, copiedLabel, value }: { label: string; copiedLabel: string; value: string }) {
  const [done, setDone] = useState(false);

  async function copy() {
    try {
      if (navigator.share && /Mobi|Android/i.test(navigator.userAgent)) {
        await navigator.share({ url: value });
        return;
      }
      await navigator.clipboard.writeText(value);
      setDone(true);
      setTimeout(() => setDone(false), 2200);
    } catch {
      setDone(false);
    }
  }

  return (
    <button type="button" className="btn btn-outline btn-sm" onClick={copy}>
      <Icon name="copy" size={15} />
      {done ? copiedLabel : label}
    </button>
  );
}
