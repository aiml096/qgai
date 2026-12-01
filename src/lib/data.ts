import { asc, eq } from "drizzle-orm";
import { getDb } from "@/lib/db";
import { lists, todos } from "@/lib/db/schema";
import type { ListDTO, Priority, TodoDTO } from "@/lib/types";

/**
 * Load every list (with its todos) owned by a user, ordered for display.
 * If the user somehow has no lists, create a default one.
 */
export async function getBoard(userId: string): Promise<ListDTO[]> {
  const db = getDb();

  const rows = await db.query.lists.findMany({
    where: eq(lists.userId, userId),
    orderBy: [asc(lists.position), asc(lists.createdAt)],
    with: {
      todos: {
        orderBy: [asc(todos.position), asc(todos.createdAt)],
      },
    },
  });

  if (rows.length === 0) {
    const [created] = await db
      .insert(lists)
      .values({ userId, name: "My Tasks", position: 0 })
      .returning();
    return [{ id: created.id, name: created.name, position: created.position, todos: [] }];
  }

  return rows.map((l) => ({
    id: l.id,
    name: l.name,
    position: l.position,
    todos: l.todos.map(
      (t): TodoDTO => ({
        id: t.id,
        text: t.text,
        done: t.done,
        priority: t.priority as Priority,
        due: t.due,
        tags: t.tags ?? [],
        position: t.position,
      }),
    ),
  }));
}
