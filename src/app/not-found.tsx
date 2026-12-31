import Link from "next/link";
import { Film } from "lucide-react";
import { PookieMHeader } from "../components/PookieMBrand";

export default function NotFound() {
  return (
    <div className="min-h-screen flex flex-col items-center justify-center p-6 text-center space-y-6">
      <PookieMHeader />
      <div className="grab-card p-8 max-w-md w-full space-y-4">
        <Film className="w-12 h-12 text-[#ff4d7c] mx-auto" />
        <h1 className="font-display text-4xl text-[#1b0a12]">404</h1>
        <p className="text-sm text-[#1b0a12]/70">
          This page could not be found.
        </p>
        <Link href="/" className="grab-btn-hot inline-block px-6 py-2.5 text-sm font-bold">
          Back Home
        </Link>
      </div>
    </div>
  );
}
