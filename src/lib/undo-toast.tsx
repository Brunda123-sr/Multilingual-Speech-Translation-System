import { useEffect, useState } from "react";
import { CheckCircle2, Undo2 } from "lucide-react";
import { toast } from "sonner";

export const UNDO_DURATION = 8000;

interface UndoOptions {
  message: string;
  onUndo: () => void | Promise<void>;
  onCommit?: () => void | Promise<void>;
}

interface UndoNotificationProps {
  message: string;
  expiresAt: number;
  onUndo: () => void;
}

function UndoNotification({
  message,
  expiresAt,
  onUndo,
}: UndoNotificationProps) {
  const [remaining, setRemaining] = useState(
    Math.max(0, expiresAt - Date.now())
  );

  useEffect(() => {
    const interval = window.setInterval(() => {
      setRemaining(
        Math.max(0, expiresAt - Date.now())
      );
    }, 50);

    return () => window.clearInterval(interval);
  }, [expiresAt]);

  const progress =
    (remaining / UNDO_DURATION) * 100;

  const seconds = Math.ceil(remaining / 1000);

  return (
    <div
      role="status"
      className="w-full min-w-[280px] overflow-hidden rounded-2xl border border-primary/20 bg-card text-card-foreground shadow-xl"
    >
      <div className="flex items-center gap-3 p-4">
        <CheckCircle2
          className="h-5 w-5 shrink-0 text-primary"
        />

        <div className="min-w-0 flex-1">
          <p className="text-sm font-semibold">
            {message}
          </p>

          <p className="mt-1 text-xs text-muted-foreground">
            Undo within {seconds} seconds.
          </p>
        </div>

        <button
          type="button"
          disabled={remaining <= 0}
          onClick={onUndo}
          className="inline-flex shrink-0 items-center gap-1.5 rounded-lg bg-primary px-3 py-2 text-xs font-semibold text-primary-foreground transition-opacity hover:opacity-90 disabled:opacity-50"
        >
          <Undo2 className="h-3.5 w-3.5" />
          Undo
        </button>
      </div>

      <div className="h-1 w-full bg-primary/10">
        <div
          className="h-full bg-primary"
          style={{
            width: `${progress}%`,
            transition: "width 50ms linear",
          }}
        />
      </div>
    </div>
  );
}

export function showUndoToast({
  message,
  onUndo,
  onCommit,
}: UndoOptions) {
  const id = `undo-${crypto.randomUUID()}`;

  const expiresAt = Date.now() + UNDO_DURATION;

  let settled = false;

  const commit = async () => {
    if (settled) return;

    settled = true;

    window.clearTimeout(timer);

    toast.dismiss(id);

    try {
      await onCommit?.();
    } catch (error) {
      console.error("Deletion failed:", error);

      toast.error(
        "Unable to complete deletion."
      );
    }
  };

  const undo = async () => {
    if (settled) return;

    if (Date.now() >= expiresAt) {
      await commit();
      return;
    }

    settled = true;

    window.clearTimeout(timer);

    toast.dismiss(id);

    try {
      await onUndo();

      toast.success(
        "Successfully restored."
      );
    } catch (error) {
      console.error("Undo failed:", error);

      toast.error(
        "Unable to restore the item."
      );
    }
  };

  const timer = window.setTimeout(
    () => void commit(),
    UNDO_DURATION
  );

  toast.custom(
    () => (
      <UndoNotification
        message={message}
        expiresAt={expiresAt}
        onUndo={() => void undo()}
      />
    ),
    {
      id,
      duration: Infinity,
      dismissible: false,
      position: "bottom-right",
    }
  );

  return {
    id,
    undo,
    commit,
  };
}