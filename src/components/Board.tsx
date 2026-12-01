"use client";

import { useEffect, useRef, useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { dueInfo } from "@/lib/dates";
import type { ListDTO, Priority, TodoDTO } from "@/lib/types";
import { logoutAction } from "@/lib/actions/auth";
import {
  createList,
  deleteList as deleteListAction,
} from "@/lib/actions/lists";
import {
  clearCompleted,
  createTodo,
  deleteTodo,
  reorderTodos,
  toggleTodo,
  updateTodoText,
} from "@/lib/actions/todos";

type Filter = "all" | "active" | "done";

export default function Board({
  initialLists,
  email,
}: {
  initialLists: ListDTO[];
  email: string;
}) {
  const router = useRouter();
  const [, startTransition] = useTransition();

  const [lists, setLists] = useState<ListDTO[]>(initialLists);
  const [activeId, setActiveId] = useState<string>(
    initialLists[0]?.id ?? "",
  );
  const [filter, setFilter] = useState<Filter>("all");
  const [editingId, setEditingId] = useState<string | null>(null);

  // form fields
  const [text, setText] = useState("");
  const [priority, setPriority] = useState<Priority>("none");
  const [due, setDue] = useState("");
  const [tagsRaw, setTagsRaw] = useState("");

  // Keep local state in sync with authoritative server data after refreshes.
  useEffect(() => {
    setLists(initialLists);
    setActiveId((cur) =>
      initialLists.some((l) => l.id === cur)
        ? cur
        : initialLists[0]?.id ?? "",
    );
  }, [initialLists]);

  const active = lists.find((l) => l.id === activeId) ?? lists[0];

  /** Run a server action, then pull authoritative data. */
  function sync(run: () => Promise<unknown>) {
    startTransition(async () => {
      await run();
      router.refresh();
    });
  }

  /** Optimistically replace the active list's todos. */
  function patchActiveTodos(fn: (todos: TodoDTO[]) => TodoDTO[]) {
    setLists((prev) =>
      prev.map((l) => (l.id === active.id ? { ...l, todos: fn(l.todos) } : l)),
    );
  }

  // ---- Add task ----
  function onAdd(e: React.FormEvent) {
    e.preventDefault();
    const value = text.trim();
    if (!value || !active) return;
    const tags = tagsRaw
      .split(",")
      .map((t) => t.trim())
      .filter(Boolean);

    const optimistic: TodoDTO = {
      id: `tmp-${Date.now()}`,
      text: value,
      done: false,
      priority,
      due: due || null,
      tags,
      position: -Date.now(),
    };
    patchActiveTodos((todos) => [optimistic, ...todos]);

    const payload = { listId: active.id, text: value, priority, due: due || null, tags };
    setText("");
    setTagsRaw("");
    setDue("");
    setPriority("none");
    sync(() => createTodo(payload));
  }

  // ---- Task ops ----
  function onToggle(id: string, done: boolean) {
    patchActiveTodos((todos) =>
      todos.map((t) => (t.id === id ? { ...t, done } : t)),
    );
    sync(() => toggleTodo(id, done));
  }
  function onDelete(id: string) {
    patchActiveTodos((todos) => todos.filter((t) => t.id !== id));
    sync(() => deleteTodo(id));
  }
  function onCommitEdit(id: string, value: string) {
    const v = value.trim();
    setEditingId(null);
    if (!v) return;
    patchActiveTodos((todos) =>
      todos.map((t) => (t.id === id ? { ...t, text: v } : t)),
    );
    sync(() => updateTodoText(id, v));
  }
  function onClearCompleted() {
    if (!active) return;
    patchActiveTodos((todos) => todos.filter((t) => !t.done));
    sync(() => clearCompleted(active.id));
  }

  // ---- Lists ----
  function onAddList() {
    const name = window.prompt("Name your new list:");
    if (!name || !name.trim()) return;
    sync(() => createList(name.trim()));
  }
  function onDeleteList(id: string, e: React.MouseEvent) {
    e.stopPropagation();
    if (lists.length === 1) {
      window.alert("You need at least one list.");
      return;
    }
    const l = lists.find((x) => x.id === id);
    if (!window.confirm(`Delete list "${l?.name}" and its tasks?`)) return;
    sync(() => deleteListAction(id));
  }

  // ---- Drag & drop reorder ----
  const dragId = useRef<string | null>(null);
  function onDrop(targetId: string) {
    const from = active.todos.findIndex((t) => t.id === dragId.current);
    const to = active.todos.findIndex((t) => t.id === targetId);
    if (from < 0 || to < 0 || from === to) return;
    const next = [...active.todos];
    const [moved] = next.splice(from, 1);
    next.splice(to, 0, moved);
    patchActiveTodos(() => next);
    sync(() => reorderTodos(active.id, next.map((t) => t.id)));
  }

  if (!active) return null;

  const visible = active.todos.filter((t) =>
    filter === "all" ? true : filter === "active" ? !t.done : t.done,
  );
  const left = active.todos.filter((t) => !t.done).length;
  const hasDone = active.todos.some((t) => t.done);

  return (
    <div className="app">
      <header>
        <h1>To-Do</h1>
        <div className="topbar">
          <span className="user-email">{email}</span>
          <button className="linkbtn" onClick={() => startTransition(() => logoutAction())}>
            Sign out
          </button>
        </div>
      </header>

      <div className="lists">
        {lists.map((l) => (
          <button
            key={l.id}
            className={"list-tab" + (l.id === active.id ? " active" : "")}
            onClick={() => {
              setActiveId(l.id);
              setEditingId(null);
            }}
          >
            <span>{l.name}</span>
            <span className="x" title="Delete list" onClick={(e) => onDeleteList(l.id, e)}>
              ×
            </span>
          </button>
        ))}
        <button className="list-add" title="New list" onClick={onAddList}>
          +
        </button>
      </div>

      <div className="card">
        <form className="add-form" onSubmit={onAdd}>
          <div className="row1">
            <input
              className="text-input"
              type="text"
              placeholder="Add a task…"
              value={text}
              autoComplete="off"
              autoFocus
              onChange={(e) => setText(e.target.value)}
            />
            <button className="add" type="submit" disabled={!text.trim()}>
              Add
            </button>
          </div>
          <div className="row2">
            <select
              title="Priority"
              value={priority}
              onChange={(e) => setPriority(e.target.value as Priority)}
            >
              <option value="none">No priority</option>
              <option value="high">High</option>
              <option value="med">Medium</option>
              <option value="low">Low</option>
            </select>
            <input
              type="date"
              title="Due date"
              value={due}
              onChange={(e) => setDue(e.target.value)}
            />
            <input
              className="tags-in"
              type="text"
              placeholder="tags, comma separated"
              value={tagsRaw}
              autoComplete="off"
              onChange={(e) => setTagsRaw(e.target.value)}
            />
          </div>
        </form>

        <ul>
          {visible.length === 0 ? (
            <div className="empty">
              {active.todos.length === 0
                ? "Nothing here yet. Add your first task above."
                : "No tasks in this view."}
            </div>
          ) : (
            visible.map((t) => {
              const di = dueInfo(t.due);
              const draggable = filter === "all" && editingId !== t.id;
              return (
                <li
                  key={t.id}
                  className={t.done ? "done" : ""}
                  draggable={draggable}
                  onDragStart={() => (dragId.current = t.id)}
                  onDragEnd={(e) => {
                    e.currentTarget.classList.remove("dragging");
                    dragId.current = null;
                  }}
                  onDragOver={(e) => {
                    e.preventDefault();
                    e.currentTarget.classList.add("drag-over");
                  }}
                  onDragLeave={(e) => e.currentTarget.classList.remove("drag-over")}
                  onDrop={(e) => {
                    e.preventDefault();
                    e.currentTarget.classList.remove("drag-over");
                    onDrop(t.id);
                  }}
                >
                  <span className="handle" title="Drag to reorder">
                    ⠿
                  </span>
                  <input
                    type="checkbox"
                    className="check"
                    checked={t.done}
                    onChange={(e) => onToggle(t.id, e.target.checked)}
                  />
                  <div className="body">
                    <div className="text">
                      {t.priority !== "none" && (
                        <span
                          className={"prio-dot prio-" + t.priority}
                          title={t.priority + " priority"}
                        />
                      )}
                      {editingId === t.id ? (
                        <EditInput
                          initial={t.text}
                          onCommit={(v) => onCommitEdit(t.id, v)}
                          onCancel={() => setEditingId(null)}
                        />
                      ) : (
                        <span
                          className="text-label"
                          onClick={() => onToggle(t.id, !t.done)}
                        >
                          {t.text}
                        </span>
                      )}
                    </div>
                    {editingId !== t.id && (di || t.tags.length > 0) && (
                      <div className="meta">
                        {di && (
                          <span className={"due " + di.cls}>🗓 {di.label}</span>
                        )}
                        {t.tags.map((tag) => (
                          <span key={tag} className="tag">
                            #{tag}
                          </span>
                        ))}
                      </div>
                    )}
                  </div>
                  <div className="actions">
                    {editingId !== t.id && (
                      <button
                        className="icon-btn"
                        title="Edit"
                        onClick={() => setEditingId(t.id)}
                      >
                        ✎
                      </button>
                    )}
                    <button
                      className="icon-btn del"
                      title="Delete"
                      onClick={() => onDelete(t.id)}
                    >
                      ×
                    </button>
                  </div>
                </li>
              );
            })
          )}
        </ul>

        <div className="filters">
          <div className="filter-group">
            {(["all", "active", "done"] as Filter[]).map((f) => (
              <button
                key={f}
                className={"filter" + (filter === f ? " active" : "")}
                onClick={() => setFilter(f)}
              >
                {f[0].toUpperCase() + f.slice(1)}
              </button>
            ))}
          </div>
          {hasDone && (
            <button className="clear" onClick={onClearCompleted}>
              Clear completed
            </button>
          )}
        </div>
      </div>

      <p className="count" style={{ marginTop: 14, textAlign: "center", display: "block" }}>
        {active.todos.length === 0
          ? ""
          : `${left} left · ${active.todos.length} total`}
      </p>
    </div>
  );
}

function EditInput({
  initial,
  onCommit,
  onCancel,
}: {
  initial: string;
  onCommit: (v: string) => void;
  onCancel: () => void;
}) {
  const [value, setValue] = useState(initial);
  const ref = useRef<HTMLInputElement>(null);
  const handled = useRef(false);

  useEffect(() => {
    ref.current?.focus();
    ref.current?.select();
  }, []);

  return (
    <input
      ref={ref}
      className="edit-input"
      value={value}
      onChange={(e) => setValue(e.target.value)}
      onKeyDown={(e) => {
        if (e.key === "Enter") {
          handled.current = true;
          onCommit(value);
        } else if (e.key === "Escape") {
          handled.current = true;
          onCancel();
        }
      }}
      onBlur={() => {
        if (handled.current) return;
        onCommit(value);
      }}
    />
  );
}
