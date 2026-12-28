import { redirect } from "next/navigation";
import { getServerSession } from "@/lib/server-session";
import { homePathForRole } from "@/lib/auth-redirect";

/** Legacy marketplace URLs. Signed-in users go home; everyone else books a session. */
export default async function AdvisorRedirectPage() {
  const session = await getServerSession();
  if (session) {
    redirect(homePathForRole((session.user as { role?: string }).role));
  }
  redirect("/book");
}
