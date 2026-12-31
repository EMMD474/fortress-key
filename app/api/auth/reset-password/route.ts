import prisma from "@/lib/prismaConnect";
import { NextResponse, NextRequest } from "next/server";
import { hashVerifier, verifyVerifier, isVerifierHex, DUMMY_VERIFIER_HASH } from "@/lib/server/verifier";
import { decodeBundle } from "@/lib/server/wire";
import { isAcceptableKdfParams } from "@/lib/crypto/kdfPolicy";
import type { WireRecoveryBody } from "@/lib/crypto/wire";

// POST /api/auth/reset-password
// Completes a recovery (docs/ENCRYPTION_DESIGN.md §4.3). The client has already
// used the Recovery Key to unwrap the Vault Key and re-wrapped it under a brand
// new master password. We persist the new public salt/params, the new verifier,
// and the newly wrapped Vault Key — all opaque.
//
// The caller must prove it holds the Recovery Key by sending the recovery
// verifier (HKDF of the Recovery Key). Without this check, anyone who knew an
// email address could overwrite that account's key material, lock the owner
// out and sign in as them.
const FAILED = { error: "Recovery failed" };

export async function POST(req: NextRequest) {
  try {
    const body = (await req.json().catch(() => null)) as Partial<WireRecoveryBody> | null;
    if (!body) {
      return NextResponse.json({ error: "Missing required fields" }, { status: 400 });
    }
    const { email, recoveryAuthHash, salt, kdfParams, authHash, wrappedVaultKey } = body;

    if (!email || !salt || !kdfParams || !authHash || !wrappedVaultKey) {
      return NextResponse.json({ error: "Missing required fields" }, { status: 400 });
    }

    if (!isAcceptableKdfParams(kdfParams)) {
      return NextResponse.json({ error: "Unsupported key-derivation settings" }, { status: 400 });
    }

    // A missing or malformed proof goes down the same path as a wrong one:
    // same bcrypt comparison, same answer, and no update.
    const proof = isVerifierHex(recoveryAuthHash) ? recoveryAuthHash : null;

    const existingUser = await prisma.user.findUnique({
      where: { email },
      select: { id: true, recoveryAuthHash: true },
    });

    // Always run one bcrypt comparison so an unknown email, an account with no
    // recovery verifier and a wrong Recovery Key take the same time and give
    // the same answer.
    const storedHash = existingUser?.recoveryAuthHash ?? DUMMY_VERIFIER_HASH;
    const proofOk = await verifyVerifier(proof ?? "0".repeat(64), storedHash);
    if (!proof || !existingUser || !existingUser.recoveryAuthHash || !proofOk) {
      return NextResponse.json(FAILED, { status: 400 });
    }

    const vault = decodeBundle(wrappedVaultKey);

    await prisma.user.update({
      where: { id: existingUser.id },
      data: {
        salt: Buffer.from(salt, "base64"),
        kdfParams,
        authHash: await hashVerifier(authHash),
        wrappedVaultKey: vault.data,
        wrappedVaultKeyIv: vault.iv,
        wrappedVaultKeyTag: vault.tag,
      },
    });

    return NextResponse.json({ message: "Password reset successfully!" }, { status: 200 });
  } catch (error) {
    console.error("Reset password error:", error);
    return NextResponse.json({ error: "Failed to reset password" }, { status: 500 });
  }
}
