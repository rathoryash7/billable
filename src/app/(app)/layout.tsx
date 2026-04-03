import { redirect } from "next/navigation";

import { AppShell } from "@/components/app-shell/AppShell";
import { prisma } from "@/lib/prisma";
import { getSession } from "@/lib/session";

export default async function AppLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  const session = await getSession();
  if (!session?.sub) {
    redirect("/login");
  }

  const user = await prisma.user.findUnique({
    where: { id: session.sub },
    select: { name: true, businessName: true, email: true },
  });

  if (!user) {
    redirect("/login");
  }

  return (
    <AppShell
      businessName={user.businessName}
      userName={user.name}
      userEmail={user.email}
    >
      {children}
    </AppShell>
  );
}
