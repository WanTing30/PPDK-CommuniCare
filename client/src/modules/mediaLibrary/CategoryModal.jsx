import { useState } from 'react';
import { api } from './mediaApi';
import Modal from './Modal';

//category is null when adding a new one
export default function CategoryModal({ category, onSaved, onClose }) {
    const [name, setName] = useState(category?.name || '');

    const save = async () => {
        const body = { category_name: name };
        const result = category
            ? await api(`/media-library/categories/${category.id}`, 'PUT', body)
            : await api('/media-library/categories', 'POST', body);
        
        onSaved(result.message);
    };

    return (
        <Modal
            eyebrow="Category"
            title={category ? 'Rename Category' : 'Add New Category'}
            saveLabel={category ? 'Save Changes' : 'Add Category'}
            onSave={save}
            onClose={onClose}
        >
            <label>
                Category name
                <input autoFocus required maxLength={40} value={name} onChange={(event) => setName(event.target.value)} placeholder="e.g. Places" />
            </label>
        </Modal>
    );
}