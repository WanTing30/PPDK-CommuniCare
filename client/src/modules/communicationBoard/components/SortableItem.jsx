import { useSortable } from '@dnd-kit/sortable';
import { CSS } from '@dnd-kit/utilities';

function SortableItem({ item, onRemove }) {
  const {
    attributes,
    listeners,
    setNodeRef,
    transform,
    transition,
    isDragging
  } = useSortable({ id: item.sentenceId });

  const style = {
    transform: CSS.Transform.toString(transform),
    transition,
    opacity: isDragging ? 0.5 : 1,
    touchAction: 'none'
  };

  // stops a tap on the 'X' button from starting a drag
  const stopDrag = (event) => event.stopPropagation();

  return (
    <div
      ref={setNodeRef}
      style={style}
      className="sentence-item"
      {...attributes}
      {...listeners}
    >
      {item.emoji ? (
        <span className="sentence-image">{item.emoji}</span>
      ) : (
        <img
          src={item.image}
          alt={item.name}
          className="sentence-image"
          draggable={false}
        />
      )}

      <span>{item.name}</span>

      <button
        type="button"
        aria-label={`Remove ${item.name}`}
        onPointerDown={stopDrag}
        onTouchStart={stopDrag}
        onClick={() => onRemove(item.sentenceId)}
      >
        ×
      </button>
    </div>
  );
}

export default SortableItem;