import { ClerkProvider } from "@clerk/react";
import { QueryClientProvider } from "@tanstack/react-query";
import { ReactQueryDevtools } from "@tanstack/react-query-devtools";
import { StrictMode } from "react";
import { createRoot } from "react-dom/client";
import { I18nextProvider } from "react-i18next";
import { Toaster } from "sonner";
import { App } from "@/App";
import { ApiAuthBridge } from "@/components/providers/ApiAuthBridge";
import "@/index.css";
import { clientEnv } from "@/lib/env";
import { i18n } from "@/lib/i18n";
import { queryClient } from "@/lib/queryClient";

const rootElement = document.getElementById("root");

if (!rootElement) {
  throw new Error("Missing #root element.");
}

createRoot(rootElement).render(
  <StrictMode>
    <ClerkProvider
      publishableKey={clientEnv.VITE_CLERK_PUBLISHABLE_KEY}
      afterSignOutUrl="/"
      signInUrl="/sign-in"
      signUpUrl="/sign-up"
    >
      <ApiAuthBridge />
      <I18nextProvider i18n={i18n}>
        <QueryClientProvider client={queryClient}>
          <App />
          <Toaster closeButton position="top-right" richColors />
          {import.meta.env.DEV ? (
            <ReactQueryDevtools initialIsOpen={false} />
          ) : null}
        </QueryClientProvider>
      </I18nextProvider>
    </ClerkProvider>
  </StrictMode>,
);
