"use client";

import { AuthProvider } from "@/components/auth/auth-provider";
import { TooltipProvider } from "@/components/ui/tooltip";
import { Toaster } from "sonner";

export function Providers({ children }: { children: React.ReactNode }) {
  return (
    <AuthProvider>
      <TooltipProvider delay={350}>
        {children}
        <Toaster
          position="bottom-right"
          toastOptions={{
            style: {
              background: "#fffdf8",
              color: "#1d1b16",
              border: "1px solid #ddd5c6",
              borderRadius: "16px",
              fontFamily: "var(--font-varela)",
              boxShadow: "0 18px 50px rgba(54, 45, 29, 0.14)",
            },
          }}
        />
      </TooltipProvider>
    </AuthProvider>
  );
}
