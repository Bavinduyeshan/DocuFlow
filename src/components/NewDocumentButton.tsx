"use client";
import { useState } from "react";
import { useRouter } from "next/navigation";
import { Plus, Loader2 } from "lucide-react";

export default function NewDocumentButton({
  className = "button-primary",
}: {
  className?: string;
}) {
  const router = useRouter();
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  async function create() {
    setBusy(true);
    setError("");
    try {
      const response = await fetch("/api/documents", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: "{}",
      });
      const data = await response.json();
      if (!response.ok)
        throw new Error(
          data.error ?? "Couldn’t create a document. Please try again.",
        );
      router.push(`/documents/${data.id}`);
    } catch (error) {
      setError(
        error instanceof Error
          ? error.message
          : "Couldn’t create a document. Please try again.",
      );
      setBusy(false);
    }
  }
  return (
    <div>
      <button onClick={create} disabled={busy} className={className}>
        {busy ? (
          <Loader2 size={16} className="animate-spin" />
        ) : (
          <Plus size={16} />
        )}
        {busy ? "Creating…" : "New document"}
      </button>
      {error && (
        <p role="alert" className="mt-2 text-xs leading-relaxed text-red-600">
          {error}
        </p>
      )}
    </div>
  );
}
