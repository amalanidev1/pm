"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import {
  DndContext,
  DragOverlay,
  PointerSensor,
  useSensor,
  useSensors,
  closestCorners,
  type DragEndEvent,
  type DragStartEvent,
} from "@dnd-kit/core";
import { AIChatSidebar } from "@/components/AIChatSidebar";
import { KanbanColumn } from "@/components/KanbanColumn";
import { KanbanCardPreview } from "@/components/KanbanCardPreview";
import { getBoard, saveBoard } from "@/lib/api";
import { createId, initialData, moveCard, type BoardData } from "@/lib/kanban";

type KanbanBoardProps = {
  onLogout?: () => void;
  persistChanges?: boolean;
};

const errorText = (error: unknown) =>
  error instanceof Error ? error.message : "The board request failed.";

export const KanbanBoard = ({
  onLogout,
  persistChanges = false,
}: KanbanBoardProps) => {
  const [board, setBoard] = useState<BoardData>(() => initialData);
  const boardRef = useRef(board);
  const saveQueue = useRef<Promise<void>>(Promise.resolve());
  const [activeCardId, setActiveCardId] = useState<string | null>(null);
  const [isLoading, setIsLoading] = useState(persistChanges);
  const [pendingSaves, setPendingSaves] = useState(0);
  const [error, setError] = useState("");

  const sensors = useSensors(
    useSensor(PointerSensor, {
      activationConstraint: { distance: 6 },
    })
  );

  useEffect(() => {
    if (!persistChanges) return;
    let isMounted = true;
    getBoard()
      .then((nextBoard) => {
        if (!isMounted) return;
        boardRef.current = nextBoard;
        setBoard(nextBoard);
      })
      .catch((requestError: unknown) => {
        if (isMounted) setError(errorText(requestError));
      })
      .finally(() => {
        if (isMounted) setIsLoading(false);
      });
    return () => {
      isMounted = false;
    };
  }, [persistChanges]);

  const cardsById = useMemo(() => board.cards, [board.cards]);

  const persistBoard = (nextBoard: BoardData) => {
    boardRef.current = nextBoard;
    setBoard(nextBoard);
    setError("");
    if (!persistChanges) return;
    setPendingSaves((count) => count + 1);
    saveQueue.current = saveQueue.current
      .then(() => saveBoard(nextBoard))
      .then(() => {
        setPendingSaves((count) => count - 1);
        setError("");
      })
      .catch((requestError: unknown) => {
        setPendingSaves((count) => count - 1);
        setError(`Could not save board changes: ${errorText(requestError)}`);
      });
  };

  const replaceBoardFromServer = (nextBoard: BoardData) => {
    boardRef.current = nextBoard;
    setBoard(nextBoard);
    setError("");
  };

  const handleDragStart = (event: DragStartEvent) => {
    setActiveCardId(event.active.id as string);
  };

  const handleDragEnd = (event: DragEndEvent) => {
    const { active, over } = event;
    setActiveCardId(null);
    if (!over || active.id === over.id) return;

    const previous = boardRef.current;
    const columns = moveCard(
      previous.columns,
      active.id as string,
      over.id as string
    );
    if (columns !== previous.columns) persistBoard({ ...previous, columns });
  };

  const handleRenameColumn = (columnId: string, title: string) => {
    const previous = boardRef.current;
    persistBoard({
      ...previous,
      columns: previous.columns.map((column) =>
        column.id === columnId ? { ...column, title } : column
      ),
    });
  };

  const handleAddCard = (columnId: string, title: string, details: string) => {
    const previous = boardRef.current;
    const id = createId("card");
    persistBoard({
      ...previous,
      cards: {
        ...previous.cards,
        [id]: { id, title, details: details || "No details yet." },
      },
      columns: previous.columns.map((column) =>
        column.id === columnId
          ? { ...column, cardIds: [...column.cardIds, id] }
          : column
      ),
    });
  };

  const handleDeleteCard = (_columnId: string, cardId: string) => {
    const previous = boardRef.current;
    persistBoard({
      ...previous,
      cards: Object.fromEntries(
        Object.entries(previous.cards).filter(([id]) => id !== cardId)
      ),
      columns: previous.columns.map((column) => ({
        ...column,
        cardIds: column.cardIds.filter((id) => id !== cardId),
      })),
    });
  };

  const handleEditCard = (cardId: string, title: string, details: string) => {
    const previous = boardRef.current;
    persistBoard({
      ...previous,
      cards: {
        ...previous.cards,
        [cardId]: { id: cardId, title, details },
      },
    });
  };

  const activeCard = activeCardId ? cardsById[activeCardId] : null;

  return (
    <div className="relative overflow-hidden">
      <div className="pointer-events-none absolute left-0 top-0 h-[420px] w-[420px] -translate-x-1/3 -translate-y-1/3 rounded-full bg-[radial-gradient(circle,_rgba(32,157,215,0.25)_0%,_rgba(32,157,215,0.05)_55%,_transparent_70%)]" />
      <div className="pointer-events-none absolute bottom-0 right-0 h-[520px] w-[520px] translate-x-1/4 translate-y-1/4 rounded-full bg-[radial-gradient(circle,_rgba(117,57,145,0.18)_0%,_rgba(117,57,145,0.05)_55%,_transparent_75%)]" />

      <main className="relative mx-auto flex min-h-screen max-w-[1700px] flex-col gap-6 px-6 pb-16 pt-8">
        <header className="flex flex-wrap items-start justify-between gap-6 rounded-[32px] border border-[var(--stroke)] bg-white/80 p-8 shadow-[var(--shadow)] backdrop-blur">
          <div>
            <p className="text-xs font-semibold uppercase tracking-[0.35em] text-[var(--gray-text)]">
              Single Board Kanban
            </p>
            <h1 className="mt-3 font-display text-4xl font-semibold text-[var(--navy-dark)]">
              Kanban Studio
            </h1>
            <p className="mt-3 max-w-xl text-sm leading-6 text-[var(--gray-text)]">
              Keep momentum visible. Rename columns, drag cards between stages,
              and capture quick notes without getting buried in settings.
            </p>
          </div>
          <div className="flex items-center gap-4">
            <p className="text-sm text-[var(--gray-text)]">
              {pendingSaves > 0 ? "Saving..." : "All changes saved"}
            </p>
            {onLogout && (
              <button
                type="button"
                onClick={onLogout}
                className="rounded-full border border-[var(--stroke)] px-4 py-2 text-sm font-semibold text-[var(--navy-dark)] hover:border-[var(--primary-blue)]"
              >
                Log out
              </button>
            )}
          </div>
        </header>

        {error && (
          <p role="alert" className="rounded-xl bg-red-50 px-4 py-3 text-sm text-red-800">
            {error}
          </p>
        )}

        {isLoading ? (
          <p className="py-12 text-center text-sm text-[var(--gray-text)]">
            Loading board...
          </p>
        ) : (
          <div
            className={
              persistChanges
                ? "grid items-start gap-6 2xl:grid-cols-[minmax(0,1fr)_360px]"
                : "grid items-start gap-6"
            }
          >
            <DndContext
              sensors={sensors}
              collisionDetection={closestCorners}
              onDragStart={handleDragStart}
              onDragEnd={handleDragEnd}
            >
              <section className="grid gap-4 sm:grid-cols-2 2xl:grid-cols-5">
                {board.columns.map((column) => (
                  <KanbanColumn
                    key={column.id}
                    column={column}
                    cards={column.cardIds.map((cardId) => board.cards[cardId])}
                    onRename={handleRenameColumn}
                    onAddCard={handleAddCard}
                    onDeleteCard={handleDeleteCard}
                    onEditCard={handleEditCard}
                  />
                ))}
              </section>
              <DragOverlay>
                {activeCard ? (
                  <div className="w-[260px]">
                    <KanbanCardPreview card={activeCard} />
                  </div>
                ) : null}
              </DragOverlay>
            </DndContext>
            {persistChanges && (
              <AIChatSidebar onBoardUpdate={replaceBoardFromServer} />
            )}
          </div>
        )}
      </main>
    </div>
  );
};
