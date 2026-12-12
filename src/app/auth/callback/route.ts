import { NextResponse } from "next/server";
import { HAS_SUPABASE } from "@/lib/env";
import { supabaseServer } from "@/lib/supabase/server";

export async function GET(request: Request) {
  const url = new URL(request.url);
  const code = url.searchParams.get("code");
  // Only ever redirect within this site.
  const next = url.searchParams.get("next") ?? "/";
  const target = new URL(next, url.origin);
  if (code && HAS_SUPABASE) await (await supabaseServer()).auth.exchangeCodeForSession(code);
  return NextResponse.redirect(target.origin === url.origin ? target : new URL("/", url.origin));
}
