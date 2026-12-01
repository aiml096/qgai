import { redirect } from "next/navigation";
import Board from "@/components/Board";
import { getCurrentUser } from "@/lib/auth/current-user";
import { getBoard } from "@/lib/data";

export const dynamic = "force-dynamic";
export const metadata = { title: "To-Do" };

export default async function AppPage() {
  const user = await getCurrentUser();
  if (!user) redirect("/login");

  const lists = await getBoard(user.userId);

  return <Board initialLists={lists} email={user.email} />;
}
