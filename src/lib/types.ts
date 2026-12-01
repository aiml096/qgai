export type Priority = "none" | "high" | "med" | "low";

/** Client-facing todo shape (dates serialised as strings). */
export interface TodoDTO {
  id: string;
  text: string;
  done: boolean;
  priority: Priority;
  due: string | null;
  tags: string[];
  position: number;
}

export interface ListDTO {
  id: string;
  name: string;
  position: number;
  todos: TodoDTO[];
}

export const PRIORITIES: Priority[] = ["none", "high", "med", "low"];
