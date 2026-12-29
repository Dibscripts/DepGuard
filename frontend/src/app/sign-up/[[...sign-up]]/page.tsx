import { Suspense } from "react";
import { SignUp } from "@clerk/nextjs";

export default function SignUpPage() {
  return (
    <main className="flex min-h-screen items-center justify-center bg-background px-5 py-12">
      <Suspense fallback={<div className="h-[460px] w-[360px] animate-pulse rounded-xl bg-surface" />}>
        <SignUp
          routing="path"
          path="/sign-up"
          signInUrl="/sign-in"
          forceRedirectUrl="/workspace"
        />
      </Suspense>
    </main>
  );
}
