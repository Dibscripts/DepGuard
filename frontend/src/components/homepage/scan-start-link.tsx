"use client";

import Link from "next/link";
import { useAuth } from "@clerk/nextjs";
import { ArrowRight } from "lucide-react";

export function ScanStartLink({ className }: { className: string }) {
  const { isLoaded, isSignedIn } = useAuth();
  const scanHref = isLoaded && isSignedIn ? "/dashboard/scans" : "/sign-up";

  return (
    <Link href={scanHref} className={className}>
      Start Scanning
      <ArrowRight size={17} />
    </Link>
  );
}
