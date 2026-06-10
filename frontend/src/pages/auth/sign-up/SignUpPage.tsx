import { SignUp } from "@clerk/react";

export function SignUpPage() {
  return (
    <main className="grid min-h-dvh place-items-center bg-canvas-cream px-4 py-10 text-black">
      <SignUp routing="path" path="/sign-up" signInUrl="/sign-in" />
    </main>
  );
}
