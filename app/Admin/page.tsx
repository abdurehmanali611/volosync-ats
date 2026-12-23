"use client";

import { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { KeyRound, Loader2 } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
  InputOTP,
  InputOTPGroup,
  InputOTPSlot,
} from "@/components/ui/input-otp";
import {
  ApexBrandFooter,
  ApexBrandLockup,
} from "@/components/ats/ApexBrand";
import {
  ATS_ACCENTS,
  AtsPanelShell,
  AtsSectionCard,
  atsFieldClass,
  atsPrimaryBtnClass,
} from "@/components/ats/atsChrome";
import {
  ATS_ADMIN_META_KEY,
  ATS_ADMIN_TOKEN_KEY,
} from "@/lib/atsAdminSession";
import { atsRequest } from "@/lib/atsApi";
import { cn } from "@/lib/utils";

/** ATS codes are "ATS" + five letters/digits. */
const OTP_LENGTH = 8;

type UnlockSession = {
  token: string;
  tinNumber: string;
  role: string;
  displayName: string;
  logoUrl?: string | null;
  mustChangeOtp?: boolean;
};

export default function AtsAdminUnlockPage() {
  const router = useRouter();
  const [otp, setOtp] = useState("");
  const [tin, setTin] = useState("");
  const [busy, setBusy] = useState(false);

  const unlock = async (e: React.FormEvent) => {
    e.preventDefault();
    if (otp.length < OTP_LENGTH || busy) return;
    setBusy(true);
    try {
      const session = await atsRequest<UnlockSession>("/unlock/", {
        method: "POST",
        body: {
          otp: otp.trim(),
          ...(tin.trim() ? { tin: tin.trim() } : {}),
        },
      });
      localStorage.setItem(ATS_ADMIN_TOKEN_KEY, session.token);
      localStorage.setItem(
        ATS_ADMIN_META_KEY,
        JSON.stringify({
          tinNumber: session.tinNumber,
          role: session.role,
          displayName: session.displayName,
          logoUrl: session.logoUrl || null,
          mustChangeOtp: Boolean(session.mustChangeOtp),
        }),
      );
      toast.success(`Signed in as ${session.role}`);
      router.push(
        session.mustChangeOtp ? "/Admin/security" : "/Admin/vacancies",
      );
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Invalid code");
      setOtp("");
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="relative min-h-full bg-background">
      <div className="pointer-events-none absolute inset-0 bg-linear-to-b from-violet-500/12 via-transparent to-amber-500/8" />
      <div className="pointer-events-none absolute -left-20 top-16 h-64 w-64 rounded-full bg-violet-500/20 blur-3xl" />
      <div className="pointer-events-none absolute -right-16 bottom-10 h-56 w-56 rounded-full bg-amber-500/15 blur-3xl" />
      <div className="relative mx-auto flex min-h-[100dvh] max-w-md flex-col justify-center px-4 py-12">
        <AtsPanelShell>
          <div className="mb-5 flex justify-center">
            <ApexBrandLockup product="ATS" subtitle="Admin unlock" markSize={44} />
          </div>
          <AtsSectionCard
            title="Admin unlock"
            description="Enter the HR or Manager access code issued for your company. After first unlock, Manager can no longer see the code; you may be asked to set your own."
            icon={<KeyRound className="h-5 w-5" />}
            accent={ATS_ACCENTS.amber}
          >
            <form onSubmit={unlock} className="space-y-5">
              <div className="space-y-3">
                <Label className="flex justify-center text-muted-foreground">
                  Access code
                </Label>
                <div className="flex justify-center overflow-x-auto px-1">
                  <InputOTP
                    maxLength={OTP_LENGTH}
                    value={otp}
                    onChange={(v) =>
                      setOtp(v.toUpperCase().replace(/[^A-Z0-9]/g, ""))
                    }
                    autoFocus
                    disabled={busy}
                    inputMode="text"
                    pattern="[A-Za-z0-9]*"
                    containerClassName="gap-1.5 sm:gap-2"
                  >
                    {Array.from({ length: OTP_LENGTH }).map((_, i) => (
                      <InputOTPGroup key={i}>
                        <InputOTPSlot
                          index={i}
                          className="size-9 rounded-lg border border-violet-400/30 bg-violet-500/10 text-base uppercase sm:size-10"
                        />
                      </InputOTPGroup>
                    ))}
                  </InputOTP>
                </div>
              </div>
              <div className="space-y-1.5">
                <Label htmlFor="unlock-tin" className="text-muted-foreground">
                  Company TIN
                  <span className="font-normal text-muted-foreground">
                    {" "}
                    (optional — only when two codes match)
                  </span>
                </Label>
                <Input
                  id="unlock-tin"
                  value={tin}
                  onChange={(e) => setTin(e.target.value)}
                  className={cn(atsFieldClass, "text-center")}
                  placeholder="Your company TIN"
                  disabled={busy}
                />
              </div>
              <Button
                type="submit"
                className={cn(atsPrimaryBtnClass, "h-11 w-full cursor-pointer")}
                disabled={busy || otp.length < OTP_LENGTH}
              >
                {busy ? (
                  <Loader2 className="h-4 w-4 animate-spin" />
                ) : (
                  <KeyRound className="h-4 w-4" />
                )}
                {busy ? "Unlocking…" : "Unlock"}
              </Button>
            </form>
            <p className="mt-4 text-center text-xs text-muted-foreground">
              Looking for open roles?{" "}
              <Link
                href="/"
                className="font-medium text-violet-300 underline-offset-2 hover:underline"
              >
                Careers home
              </Link>
            </p>
          </AtsSectionCard>
        </AtsPanelShell>
        <ApexBrandFooter />
      </div>
    </div>
  );
}
