"use client";

import { useState } from "react";
import { UploadForm } from "@/components/UploadForm";

export function UploadPanel() {
  const [open, setOpen] = useState(false);

  function openUpload() {
    setOpen(true);
    window.requestAnimationFrame(() => {
      document.getElementById("upload-call")?.scrollIntoView({ behavior: "smooth", block: "start" });
    });
  }

  return (
    <div className="space-y-3">
      <button
        type="button"
        onClick={openUpload}
        className="flex min-h-14 w-full items-center justify-center rounded-2xl bg-forest px-4 py-4 text-lg font-semibold text-white"
      >
        Upload a call
      </button>
      {open ? (
        <div id="upload-call">
          <UploadForm />
        </div>
      ) : null}
      {open ? null : (
        <div className="fixed inset-x-0 bottom-0 z-20 border-t border-line bg-paper/95 px-4 pt-3 pb-[max(0.75rem,env(safe-area-inset-bottom))] sm:hidden">
          <button
            type="button"
            onClick={openUpload}
            className="flex min-h-14 w-full items-center justify-center rounded-2xl bg-forest px-4 py-4 text-lg font-semibold text-white"
          >
            Upload a call
          </button>
        </div>
      )}
    </div>
  );
}
