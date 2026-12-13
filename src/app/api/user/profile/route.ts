import { auth } from "@/lib/auth";
import { getMongo, isMongoConfigured } from "@/lib/mongodb";

export type UserProfile = {
  name: string;
  email: string;
  company: string;
  role: string;
  useCase: string;
  preferredLanguage: "english" | "hindi";
  onboardingCompleted: boolean;
  updatedAt?: string;
};

type ProfilePayload = {
  name?: string;
  email?: string;
  company?: string;
  role?: string;
  useCase?: string;
  preferredLanguage?: string;
};

export async function GET() {
  try {
    const session = await auth();
    if (!session?.user?.email) {
      return Response.json(
        { authenticated: false, mongoConfigured: isMongoConfigured(), profile: null },
        { headers: { "Cache-Control": "no-store" } },
      );
    }

    if (!isMongoConfigured()) {
      return Response.json(
        {
          authenticated: true,
          mongoConfigured: false,
          profile: {
            name: session.user.name ?? "",
            email: session.user.email,
            company: "",
            role: "",
            useCase: "",
            preferredLanguage: "english",
            onboardingCompleted: false,
          },
        },
        { headers: { "Cache-Control": "no-store" } },
      );
    }

    const { db } = getMongo();
    const doc = await db.collection("users").findOne(
      { accountEmail: session.user.email },
      { projection: { _id: 0 } },
    );

    const profile: UserProfile = {
      name: (doc?.name as string) || session.user.name || "",
      email: (doc?.email as string) || session.user.email,
      company: (doc?.company as string) || "",
      role: (doc?.role as string) || "",
      useCase: (doc?.useCase as string) || "",
      preferredLanguage:
        doc?.preferredLanguage === "hindi" ? "hindi" : "english",
      onboardingCompleted: Boolean(doc?.onboardingCompleted),
      updatedAt: doc?.updatedAt ? String(doc.updatedAt) : undefined,
    };

    return Response.json(
      { authenticated: true, mongoConfigured: true, profile },
      { headers: { "Cache-Control": "no-store" } },
    );
  } catch (error) {
    console.error("[mailsy] Failed to read user profile", error);
    return Response.json(
      { error: "Could not load your profile." },
      { status: 500 },
    );
  }
}

export async function POST(request: Request) {
  try {
    const session = await auth();
    if (!session?.user?.email) {
      return Response.json(
        { error: "Sign in with Google first." },
        { status: 401 },
      );
    }

    if (!isMongoConfigured()) {
      return Response.json(
        { error: "MONGODB_URI is not configured in .env.local." },
        { status: 503 },
      );
    }

    const body = (await request.json()) as ProfilePayload;
    const name = body.name?.trim() ?? "";
    const email = body.email?.trim() ?? session.user.email;
    const company = body.company?.trim() ?? "";
    const role = body.role?.trim() ?? "";
    const useCase = body.useCase?.trim() ?? "";
    const preferredLanguage =
      body.preferredLanguage === "hindi" ? "hindi" : "english";

    if (!name) {
      return Response.json(
        { error: "Please enter your name." },
        { status: 400 },
      );
    }

    if (!email || !email.includes("@")) {
      return Response.json(
        { error: "Please enter a valid email address." },
        { status: 400 },
      );
    }

    const now = new Date().toISOString();
    const { db } = getMongo();

    await db.collection("users").updateOne(
      { accountEmail: session.user.email },
      {
        $set: {
          accountEmail: session.user.email,
          authUserId: session.user.id ?? "",
          name,
          email,
          company,
          role,
          useCase,
          preferredLanguage,
          onboardingCompleted: true,
          updatedAt: now,
        },
        $setOnInsert: {
          createdAt: now,
        },
      },
      { upsert: true },
    );

    const profile: UserProfile = {
      name,
      email,
      company,
      role,
      useCase,
      preferredLanguage,
      onboardingCompleted: true,
      updatedAt: now,
    };

    return Response.json({ ok: true, profile });
  } catch (error) {
    console.error("[mailsy] Failed to save user profile", error);
    return Response.json(
      { error: "Could not save your profile." },
      { status: 500 },
    );
  }
}
