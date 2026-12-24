import { useState } from 'react';
import { api } from './mediaApi';
import AudioInput from './AudioInput';
import Modal from './Modal';

export default function ReplaceAudioModal({ audioFile, onSaved, onClose }) {
    const [audio, setAudio] = useState(null);
    const [recording, setRecording] = useState(false);

    const save = async () => {
        const data = new FormData();
        data.append('audio_type', audio.type);
        data.append('audio', audio.file);
        onSaved((await api(`/media-library/audio/${audioFile.id}`, 'PUT', data)).message);
    };

    return (
        <Modal
            eyebrow="Audio file"
            title={`Replace audio for “${audioFile.symbolName || 'unused file'}”`}
            saveLabel="Replace"
            saveDisabled={recording || !audio}
            onSave={save}
            onClose={onClose}
        >
            <AudioInput onChange={setAudio} onRecordingChange={setRecording} />
        </Modal>
    );
}