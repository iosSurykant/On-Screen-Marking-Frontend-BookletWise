import { useEffect } from "react";
import { toast } from "react-toastify";

const useKeyboardSecurity = (enabled = true) => {
  useEffect(() => {
    if (!enabled) return;

    const handleKeyDown = (event) => {
      const key = event.key.toLowerCase();

      // PrintScreen
      if (key === "printscreen") {
        event.preventDefault();

        navigator.clipboard.writeText("").catch(() => {});

        toast.warning("Screenshots are not allowed.");

        return;
      }

      const isBlocked =
        (key.startsWith("f") &&
          Number(key.substring(1)) >= 1 &&
          Number(key.substring(1)) <= 12) ||
        (event.ctrlKey &&
          event.shiftKey &&
          ["i", "j", "c", "r"].includes(key)) ||
        (event.ctrlKey &&
          ["u", "s", "p", "a", "c", "v", "x", "r"].includes(key));

      if (isBlocked) {
        event.preventDefault();
        event.stopPropagation();

        toast.warning("Keyboard shortcuts are disabled during evaluation.");
      }
    };

    const handleContextMenu = (event) => {
      event.preventDefault();
    };

    document.addEventListener("keydown", handleKeyDown, true);
    document.addEventListener("contextmenu", handleContextMenu);

    return () => {
      document.removeEventListener("keydown", handleKeyDown, true);
      document.removeEventListener("contextmenu", handleContextMenu);
    };
  }, [enabled]);
};

export default useKeyboardSecurity;
