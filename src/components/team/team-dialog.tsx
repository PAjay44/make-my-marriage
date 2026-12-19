"use client";
import { useEffect, useRef, type ReactNode } from "react";
import { Icon } from "@/components/homepage/icons";

export function TeamDialog({
  title,
  close,
  children,
}: {
  title: string;
  close: () => void;
  children: ReactNode;
}) {
  const ref = useRef<HTMLDialogElement>(null);
  useEffect(() => {
    ref.current?.showModal();
  }, []);
  return (
    <dialog
      ref={ref}
      onClose={close}
      aria-labelledby="team-modal-title"
      className="fixed inset-0 m-auto max-h-[90dvh] w-[calc(100%-2rem)] max-w-2xl overflow-y-auto rounded-xl border border-home-line bg-white p-5 text-home-ink shadow-xl backdrop:bg-black/40 sm:p-7"
    >
      <header className="mb-5 flex items-start justify-between gap-4">
        <h2 id="team-modal-title" className="font-home-display text-3xl">
          {title}
        </h2>
        <button
          aria-label="Close dialog"
          onClick={() => ref.current?.close()}
          className="rounded p-2 hover:bg-home-paper"
        >
          <Icon name="close" />
        </button>
      </header>
      {children}
    </dialog>
  );
}
