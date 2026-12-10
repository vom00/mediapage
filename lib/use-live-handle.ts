"use client";

import {
  collection,
  getDocs,
  limit,
  query,
  where,
} from "firebase/firestore";
import { useEffect, useState } from "react";
import { db } from "@/lib/firebase/client";

// Recommendations, comments and follow edges carry a handle stamped when
// they were written, and a handle change never rewrites them. Linking to
// the stamp would send readers to /u/<old handle>, which anyone may claim
// after the change. So resolve the person's current handle from the
// public handles lookup (handles/{handle} = { uid }), which is readable
// even when their profile is followers-only. Cached per uid for the
// page's lifetime, like the avatar hydration in use-avatar.ts.
const cache = new Map<string, string | null>();
const inflight = new Map<string, Promise<string | null>>();

function loadHandle(uid: string): Promise<string | null> {
  const cached = cache.get(uid);
  if (cached !== undefined) return Promise.resolve(cached);

  let pending = inflight.get(uid);
  if (!pending) {
    pending = getDocs(
      query(collection(db, "handles"), where("uid", "==", uid), limit(1)),
    )
      .then((snap) => {
        const handle = snap.empty ? null : snap.docs[0].id;
        cache.set(uid, handle);
        return handle;
      })
      .catch(() => {
        // Lookup failed: keep showing the stamped handle.
        cache.set(uid, null);
        return null;
      })
      .finally(() => {
        inflight.delete(uid);
      });
    inflight.set(uid, pending);
  }
  return pending;
}

// The handle to show and link for a user: their current one once known,
// the stamped one until then (or if the lookup fails).
export function useLiveHandle(uid: string | undefined, stamped: string): string {
  const [live, setLive] = useState<string | null>(
    uid ? (cache.get(uid) ?? null) : null,
  );

  useEffect(() => {
    if (!uid) return;
    let active = true;
    // setState lives in the async callback, not the effect body.
    void loadHandle(uid).then((resolved) => {
      if (active) setLive(resolved);
    });
    return () => {
      active = false;
    };
  }, [uid]);

  return live ?? stamped;
}
