"use server";

import { and, eq, min } from "drizzle-orm";
import { revalidatePath } from "next/cache";
import { z } from "zod";
import { getDb } from "@/lib/db";
import { lists, todos } from "@/lib/db/schema";
import { requireUser } from "@/lib/auth/current-user";

/** Throw unless `listId` belongs to the current user. */
async function assertListOwner(listId: string, userId: string) {
  const db = getDb();
  const [row] = await db
    .select({ id: lists.id })
    .from(lists)
    .where(and(eq(lists.id, listId), eq(lists.userId, userId)))
    .limit(1);
  if (!row) throw new Error("NOT_FOUND");
}

/** Throw unless `todoId` belongs to a list owned by the current user. */
async function assertTodoOwner(todoId: string, userId: string) {
  const db = getDb();
  const [row] = await db
    .select({ id: todos.id })
    .from(todos)
    .innerJoin(lists, eq(todos.listId, lists.id))
    .where(and(eq(todos.id, todoId), eq(lists.userId, userId)))
    .limit(1);
  if (!row) throw new Error("NOT_FOUND");
}

const newTodoSchema = z.object({
  listId: z.string().uuid(),
  text: z.string().trim().min(1).max(1000),
  priority: z.enum(["none", "high", "med", "low"]).default("none"),
  due: z
    .string()
    .regex(/^\d{4}-\d{2}-\d{2}$/)
    .nullable()
    .default(null),
  tags: z.array(z.string().trim().min(1)).max(20).default([]),
});

export async function createTodo(input: z.input<typeof newTodoSchema>) {
  const user = await requireUser();
  const data = newTodoSchema.parse(input);
  await assertListOwner(data.listId, user.userId);
  const db = getDb();

  // New todos go to the top (lowest position).
  const [{ lowest }] = await db
    .select({ lowest: min(todos.position) })
    .from(todos)
    .where(eq(todos.listId, data.listId));
  const position = (lowest ?? 0) - 1;

  await db.insert(todos).values({
    listId: data.listId,
    text: data.text,
    priority: data.priority,
    due: data.due,
    tags: data.tags,
    position,
  });
  revalidatePath("/app");
}

export async function toggleTodo(todoId: string, done: boolean) {
  const user = await requireUser();
  await assertTodoOwner(todoId, user.userId);
  await getDb().update(todos).set({ done }).where(eq(todos.id, todoId));
  revalidatePath("/app");
}

export async function updateTodoText(todoId: string, text: string) {
  const user = await requireUser();
  const clean = z.string().trim().min(1).max(1000).parse(text);
  await assertTodoOwner(todoId, user.userId);
  await getDb().update(todos).set({ text: clean }).where(eq(todos.id, todoId));
  revalidatePath("/app");
}

export async function deleteTodo(todoId: string) {
  const user = await requireUser();
  await assertTodoOwner(todoId, user.userId);
  await getDb().delete(todos).where(eq(todos.id, todoId));
  revalidatePath("/app");
}

export async function clearCompleted(listId: string) {
  const user = await requireUser();
  await assertListOwner(listId, user.userId);
  await getDb()
    .delete(todos)
    .where(and(eq(todos.listId, listId), eq(todos.done, true)));
  revalidatePath("/app");
}

/** Persist a new ordering for a list's todos (array of todo ids, top first). */
export async function reorderTodos(listId: string, orderedIds: string[]) {
  const user = await requireUser();
  await assertListOwner(listId, user.userId);
  const db = getDb();
  await Promise.all(
    orderedIds.map((id, i) =>
      db
        .update(todos)
        .set({ position: i })
        .where(and(eq(todos.id, id), eq(todos.listId, listId))),
    ),
  );
  revalidatePath("/app");
}
