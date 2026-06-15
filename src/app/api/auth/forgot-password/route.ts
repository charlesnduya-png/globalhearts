import { NextResponse } from "next/server";
import { z } from "zod";
import { prisma } from "@/lib/prisma";
import { normalizeEmail, signPasswordResetToken } from "@/lib/auth";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

const schema = z.object({
  email: z.string().email("Please enter a valid email"),
});

export async function POST(request: Request) {
  try {
    const body = await request.json();
    const { email } = schema.parse(body);
    const normalizedEmail = normalizeEmail(email);

    const user = await prisma.user.findFirst({
      where: { email: { equals: normalizedEmail, mode: "insensitive" } },
    });

    if (!user) {
      return NextResponse.json({
        success: true,
        message:
          "If an account exists for this email, you can reset your password using the link below.",
      });
    }

    const token = await signPasswordResetToken(normalizedEmail);
    const appUrl =
      process.env.NEXT_PUBLIC_APP_URL || "https://global-hearts-sage.vercel.app";
    const resetUrl = `${appUrl}/reset-password?token=${encodeURIComponent(token)}`;

    return NextResponse.json({
      success: true,
      message: "Use this link to reset your password. It expires in 1 hour.",
      resetUrl,
    });
  } catch (error) {
    if (error instanceof z.ZodError) {
      return NextResponse.json({ error: error.errors[0].message }, { status: 400 });
    }
    console.error("Forgot password error:", error);
    return NextResponse.json({ error: "Could not process request" }, { status: 500 });
  }
}
