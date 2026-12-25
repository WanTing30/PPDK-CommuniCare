import { useState } from 'react';
import { api } from './mediaApi';
import Modal from './Modal';

// Moves existing symbols from other categories into this one
export default function AddToCategoryModal({ category, symbols, onSaved, onClose }) {
    const [selectedIds, setSelectedIds] = useState([]);
    const [searchTerm, setSearchTerm] = useState('');

    const query = searchTerm.trim().toLowerCase();
    const choices = symbols.filter((symbol) =>
        symbol.categoryId !== category.id &&
        `${symbol.name} ${symbol.category}`.toLowerCase().includes(query)
    );

    const toggle = (id) => setSelectedIds((current) =>
        current.includes(id) ? current.filter((item) => item !== id) : [...current, id]
    );

    const save = async () => {
        const path = `/media-library/categories/${category.id}/symbols`;
        onSaved((await api(path, 'PUT', { symbol_ids: selectedIds })).message);
    };

    return (
        <Modal
            eyebrow="Add existing symbols"
            title={`Move symbols to “${category.name}”`}
            saveLabel={`Move ${selectedIds.length} selected`}
            saveDisabled={selectedIds.length === 0}
            onSave={save}
            onClose={onClose}
        >
            <small>A symbol can only be in one category, so it will leave its current one.</small>
            <input
                type="search"
                aria-label="Search symbols"
                placeholder="Search by symbol or category..."
                value={searchTerm}
                onChange={(event) => setSearchTerm(event.target.value)}
            />

            <div className="ml-pick-list">
                {choices.map((symbol) => (
                    <label className="ml-pick-row" key={symbol.id}>
                        <input
                            type="checkbox"
                            checked={selectedIds.includes(symbol.id)}
                            onChange={() => toggle(symbol.id)}
                        />
                        {symbol.imagePath
                            ? <img src={symbol.imagePath} alt="" />
                            : <span className="ml-pick-emoji">{symbol.emoji || '🖼️'}</span>}
                        <span>{symbol.name}</span>
                        <small>{symbol.category}</small>
                    </label>
                ))}
                {choices.length === 0 && <p className="ml-message">No symbols found.</p>}
            </div>
        </Modal>  
    );
}