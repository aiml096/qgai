"use server";

import { and, eq, max } from "drizzle-orm";
import { revalidatePath } from "next/cache";
import { z } from "zod";
import { getDb } from "@/lib/db";
import { lists } from "@/lib/db/schema";
import { requireUser } from "@/lib/auth/current-user";

const nameSchema = z.string().trim().min(1).max(60);

export async function createList(name: string): Promise<{ id: string }> {
  const user = await requireUser();
  const clean = nameSchema.parse(name);
  const db = getDb();

  const [{ highest }] = await db
    .select({ highest: max(lists.position) })
    .from(lists)
    .where(eq(lists.userId, user.userId));

  const [created] = await db
    .insert(lists)
    .values({ userId: user.userId, name: clean, position: (highest ?? -1) + 1 })
    .returning({ id: lists.id });

  revalidatePath("/app");
  return { id: created.id };
}

export async function renameList(listId: string, name: string) {
  const user = await requireUser();
  const clean = nameSchema.parse(name);
  await getDb()
    .update(lists)
    .set({ name: clean })
    .where(and(eq(lists.id, listId), eq(lists.userId, user.userId)));
  revalidatePath("/app");
}

export async function deleteList(listId: string) {
  const user = await requireUser();
  const db = getDb();

  const owned = await db
    .select({ id: lists.id })
    .from(lists)
    .where(eq(lists.userId, user.userId));

  if (owned.length <= 1) {
    throw new Error("CANNOT_DELETE_LAST_LIST");
  }

  // Cascade removes the list's todos (see schema onDelete).
  await db
    .delete(lists)
    .where(and(eq(lists.id, listId), eq(lists.userId, user.userId)));
  revalidatePath("/app");
}
