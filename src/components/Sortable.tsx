import {
  DndContext,
  KeyboardSensor,
  PointerSensor,
  closestCenter,
  useSensor,
  useSensors,
  type DragEndEvent,
  type DraggableAttributes,
  type DraggableSyntheticListeners,
} from '@dnd-kit/core';
import { restrictToParentElement, restrictToVerticalAxis } from '@dnd-kit/modifiers';
import {
  SortableContext,
  rectSortingStrategy,
  sortableKeyboardCoordinates,
  useSortable,
  verticalListSortingStrategy,
} from '@dnd-kit/sortable';
import { CSS } from '@dnd-kit/utilities';
import { GripVertical } from 'lucide-react';
import { createContext, useContext, type ReactNode } from 'react';

/**
 * A sortable list – vertical, or wrapping rows ("wrap") for chips. Each list gets its own DndContext so lists can be
 * nested (sections > entries > bullets) without interfering with each other.
 */
export function SortableList<T extends { id: string }>({
  items,
  onMove,
  children,
  className,
  layout = 'vertical',
}: {
  layout?: 'vertical' | 'wrap';
  items: T[];
  onMove: (from: number, to: number) => void;
  children: (item: T, index: number) => ReactNode;
  className?: string;
}) {
  const sensors = useSensors(
    useSensor(PointerSensor, { activationConstraint: { distance: 4 } }),
    useSensor(KeyboardSensor, { coordinateGetter: sortableKeyboardCoordinates }),
  );

  const onDragEnd = ({ active, over }: DragEndEvent) => {
    if (!over || active.id === over.id) return;
    const from = items.findIndex((i) => i.id === active.id);
    const to = items.findIndex((i) => i.id === over.id);
    if (from >= 0 && to >= 0) onMove(from, to);
  };

  return (
    <DndContext
      sensors={sensors}
      collisionDetection={closestCenter}
      modifiers={layout === 'vertical' ? [restrictToVerticalAxis, restrictToParentElement] : [restrictToParentElement]}
      onDragEnd={onDragEnd}
    >
      <SortableContext items={items.map((i) => i.id)} strategy={layout === 'vertical' ? verticalListSortingStrategy : rectSortingStrategy}>
        <div className={className}>{items.map((item, i) => children(item, i))}</div>
      </SortableContext>
    </DndContext>
  );
}

interface HandleCtx {
  attributes: DraggableAttributes;
  listeners: DraggableSyntheticListeners;
  setActivatorNodeRef: (el: HTMLElement | null) => void;
}
const HandleContext = createContext<HandleCtx | null>(null);

export function SortableItem({
  id,
  children,
  className,
  reveal,
}: {
  id: string;
  children: ReactNode;
  className?: string;
  /** Marks this item as a target for revealing it from the preview. */
  reveal?: string;
}) {
  const { attributes, listeners, setNodeRef, setActivatorNodeRef, transform, transition, isDragging } = useSortable({
    id,
  });
  return (
    <div
      ref={setNodeRef}
      data-reveal={reveal}
      className={`${className ?? ''}${isDragging ? ' is-dragging' : ''}`}
      style={{
        transform: CSS.Translate.toString(transform),
        transition,
        position: 'relative',
        zIndex: isDragging ? 20 : undefined,
      }}
    >
      <HandleContext.Provider value={{ attributes, listeners, setActivatorNodeRef }}>{children}</HandleContext.Provider>
    </div>
  );
}

export function DragHandle({ size = 16, label = 'Drag to reorder' }: { size?: number; label?: string }) {
  const ctx = useContext(HandleContext);
  if (!ctx) return null;
  return (
    <button
      type="button"
      className="drag-handle"
      ref={ctx.setActivatorNodeRef}
      {...ctx.attributes}
      {...ctx.listeners}
      aria-label={label}
      title={label}
    >
      <GripVertical size={size} />
    </button>
  );
}
