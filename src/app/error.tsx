"use client";

import Link from "next/link";

export default function GlobalError({ reset }: { error: Error; reset: () => void }) {
  return (
    <div className="container container-narrow" style={{ paddingBlock: "clamp(48px,10vw,120px)", textAlign: "center" }}>
      <h1 className="display" style={{ marginBlock: "0 12px", fontSize: "clamp(1.6rem,3.2vw,2.4rem)" }}>
        حدث خطأ · Something went wrong
      </h1>
      <p className="lede" style={{ marginInline: "auto" }}>
        تعذر تحميل هذه الصفحة. حاول مرة أخرى. · This page could not load. Please try again.
      </p>
      <div className="row" style={{ justifyContent: "center", marginBlockStart: 18 }}>
        <button type="button" className="btn btn-gold" onClick={() => reset()}>
          إعادة المحاولة · Retry
        </button>
        <Link href="/" className="btn btn-outline">
          الرئيسية · Home
        </Link>
      </div>
    </div>
  );
}
