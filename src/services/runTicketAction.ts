import { toast } from "sonner";
let pending = false;
export async function runTicketAction(action: () => Promise<void>) {
  if (pending) { toast.info("Please wait for the current report update."); return; }
  pending = true;
  try { await action(); }
  catch (error) {
    toast.error("Report update failed", {
      description: error instanceof Error ? error.message : "Please try again.",
    });
  } finally { pending = false; }
}
