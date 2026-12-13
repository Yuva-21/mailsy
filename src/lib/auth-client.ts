"use client";

import { signIn, signOut } from "next-auth/react";

export async function signInWithGoogle(
  callbackURL = "/compose",
  authorizationParams?: Record<string, string>,
) {
  return signIn("google", { redirectTo: callbackURL }, authorizationParams);
}

export async function signOutUser() {
  return signOut({ redirect: false });
}
