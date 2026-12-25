import { useEffect, useState } from 'react';
import { api } from './mediaApi';
import AudioInput from './AudioInput';
import Modal from './Modal';

const MAX_SIZE = 10 * 1024 * 1024;
const IMAGE_TYPES = ['image/png', 'image/jpeg', 'image/webp'];

// symbol is null when adding a new one
export default function SymbolModal({ symbol, categories, onSaved, onClose }) {
    const [form, setForm] = useState({
        name: symbol?.name || '',
        categoryId: symbol?.categoryId || categories[0]?.id || '',
        level: symbol?.level || 'Beginner',
        description: symbol?.description || ''
    });
    const [image, setImage] = useState(null);
    const [preview, setPreview] = useState(symbol?.imagePath || '');
    const [imageError, setImageError] = useState('');
    const [audio, setAudio] = useState(null);
    const [removeAudio, setRemoveAudio] = useState(false);
    const [recording, setRecording] = useState(false);

    //show the chosen picture before it is uploaded
    useEffect(() => {
        if (!image) return undefined;
        const url = URL.createObjectURL(image);
        setPreview(url);
        return () => URL.revokeObjectURL(url);
    }, [image]);

    const update = (field) => (event) => setForm({ ...form, [field]: event.target.value });

    const chooseImage = (event) => {
        const file = event.target.files[0];
        if (!file) return;

        if (!IMAGE_TYPES.includes(file.type) || file.size > MAX_SIZE) {
            setImageError('Choose a PNG, JPG or WEBP picture up to 10 MB.');
            event.target.value = '';
            return;
        }

        setImageError('');
        setImage(file);
    };

    const save = async () => {
        if (!symbol && !image) throw new Error('Please choose a picture from your device.');

        //FormData can carry files, JSON cannot
        const data = new FormData();
        data.append('symbol_name', form.name);
        data.append('category_id', form.categoryId);
        data.append('level', form.level);
        data.append('description', form.description);
        if (image) data.append('image', image);

        data.append('remove_audio', removeAudio);
        if (audio) {
            data.append('audio_type', audio.type);
            data.append('audio', audio.file);
        }

        const result = symbol
            ? await api(`/media-library/symbols/${symbol.id}`, 'PUT', data)
            : await api('/media-library/symbols', 'POST', data);

        onSaved(result.message);
    };

    return (
        <Modal
            eyebrow="Picture symbol"
            title={symbol ? 'Edit Symbol' : 'Add New Symbol'}
            saveLabel={symbol ? 'Save Changes' : 'Add Symbol'}
            saveDisabled={recording}
            onSave={save}
            onClose={onClose}
        >
            <label>
                Symbol name
                <input autoFocus required maxLength={60} value={form.name} onChange={update('name')} placeholder="e.g. Cereal" />
            </label>

            <div className="ml-form-row">
                <label>
                    Category
                    <select required value={form.categoryId} onChange={update('categoryId')}>
                        {categories.map((category) => (
                            <option key={category.id} value={category.id}>{category.name}</option>
                        ))}
                    </select>
                </label>
                <label>
                    Communication level
                    <select value={form.level} onChange={update('level')}>
                        <option>Beginner</option>
                        <option>Intermediate</option>
                        <option>Advanced</option>
                    </select>
                </label>
            </div>

            <label>
                Description / communication phrase
                    <textarea rows="2" maxLength={180} value={form.description} onChange={update('description')} placeholder="e.g. I want to eat cereal" />
            </label>

            <label>
                Picture from your device
                <input type="file" accept=".png,.jpg,.jpeg,.webp" onChange={chooseImage} />
                <small>PNG, JPG or WEBP, up to 10 MB.</small>
            </label>
            {imageError && <p className="ml-error-message" role="alert">{imageError}</p>}
            {preview && (
                <div className="ml-symbol-art"><img src={preview} alt="Symbol preview" /></div>
            )}
            <div className="ml-form-group">
                <span className="ml-form-label">Audio (optional)</span>
                {symbol?.audioPath && !audio && !removeAudio && (
                    <div className="ml-current-audio">
                        <audio controls src={symbol.audioPath} />
                        <button type="button" className="ml-btn ml-btn-light" onClick={() => setRemoveAudio(true)}>Remove</button>
                    </div>
                )}
                {removeAudio && !audio && <small>The current audio will be removed when you save.</small>}
                <AudioInput onChange={setAudio} onRecordingChange={setRecording} />
                <small>Without audio, the board will use text-to-speech (a computer voice) to read the symbol name aloud.</small>
            </div>
        </Modal>
    );
}