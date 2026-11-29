import { useSortable } from '@dnd-kit/sortable';
import { CSS } from '@dnd-kit/utilities';

function SortableItem({ item, index, sentence, setSentence }) {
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

  return (
    <div
      ref={setNodeRef}
      style={style}
      className="sentence-item"
      {...attributes}
      {...listeners}
    >
      <span>
        {item.emoji} {item.name}
      </span>

      <button
        className="remove-btn"
        onPointerDown={(e) => e.stopPropagation()}
        onClick={(e) => {
          e.stopPropagation();
          setSentence(sentence.filter((_, i) => i !== index));
        }}
      >
        ✕
      </button>
    </div>
  );
}

export default SortableItem;
