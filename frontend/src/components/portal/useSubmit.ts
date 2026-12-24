import { useState, type FormEvent } from "react";
import { errorText } from "@/lib/api";

// Form bhejna: jab tak jawab na aaye button band, ghalti ho to us ka message.
export function useSubmit(send: (values: Record<string, string>, form: HTMLFormElement) => Promise<void>) {
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function onSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const form = event.currentTarget;
    setBusy(true);
    setError(null);
    try {
      await send(Object.fromEntries(new FormData(form)) as Record<string, string>, form);
    } catch (e) {
      setError(errorText(e));
    } finally {
      setBusy(false);
    }
  }
  return { onSubmit, busy, error };
}
