"use client";

import { useEffect } from "react";
import { usePathname } from "next/navigation";
import { useLazyMeQuery } from "@/store/api/authApi";

export function AuthBootstrap() {
  const pathname = usePathname();
  const [fetchMe] = useLazyMeQuery();

  useEffect(() => {
    fetchMe();
  }, [pathname, fetchMe]);

  return null;
}