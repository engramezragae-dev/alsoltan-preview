"use client";

import { useOptimistic, useTransition } from "react";
import Icon from "./Icon";

export default function FavoriteButton({
  propertyId,
  initial,
  labelOn,
  labelOff,
  action,
}: {
  propertyId: string;
  initial: boolean;
  labelOn: string;
  labelOff: string;
  action: (propertyId: string) => Promise<boolean>;
}) {
  const [saved, setSaved] = useOptimistic(initial);
  const [, startTransition] = useTransition();

  return (
    <button
      type="button"
      className="fav-btn"
      data-on={saved ? "true" : "false"}
      aria-pressed={saved}
      aria-label={saved ? labelOn : labelOff}
      title={saved ? labelOn : labelOff}
      onClick={() => {
        startTransition(async () => {
          setSaved(!saved);
          await action(propertyId);
        });
      }}
    >
      <Icon name="heart" size={17} fill={saved ? "currentColor" : "none"} />
    </button>
  );
}
