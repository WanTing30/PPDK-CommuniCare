import { useState } from 'react';
import { api } from './mediaApi';
import AudioInput from './AudioInput';
import Modal from './Modal';

//current is this student's saved personalisation, or undefined
export default function PersonaliseModal({ student, symbol, current, onSaved, onClose }){
    const [label, setLabel] = useState(current?.customLabel || '');
    const [audio, setAudio] = useState(null);
    const [removeAudio, setRemoveAudio] = useState(false);
    const [recording, setRecording] = useState(false);

    const save = async () => {
        const data = new FormData();
        data.append('custom_label', label);
        data.append('remove_audio', removeAudio);
        if (audio) {
            data.append('audio_type', audio.type);
            data.append('audio', audio.file);
        }

        const url = `/media-library/personalised/${student.student_id}/${symbol.id}`;
        onSaved((await api(url, 'PUT', data)).message);
    };

    return (
        <Modal
            eyebrow={`For ${student.name}`}
            title={`Personalise “${symbol.name}”`}
            saveLabel="Save"
            saveDisabled={recording}
            onSave={save}
            onClose={onClose}
        >
            <label>
                Custom label
                <input autoFocus maxLength={60} value={label} onChange={(event) => setLabel(event.target.value)} placeholder={symbol.name} />
                <small>Leave empty to keep “{symbol.name}”.</small>
            </label>

            <div className="ml-form-group">
                <span className="ml-form-label">Custom audio</span>
                {current?.audioPath && !audio && !removeAudio && (
                    <div className="ml-current-audio">
                        <audio controls src={current.audioPath} />
                        <button type="button" className="ml-btn ml-btn-light" onClick={() => setRemoveAudio(true)}>Remove</button>
                    </div>
                )}
                {removeAudio && !audio && <small>The current audio will be removed when you save.</small>}
                <AudioInput onChange={setAudio} onRecordingChange={setRecording} />
                <small>For example, record a parent or teacher saying the word.</small>
            </div>
        </Modal>
    );
}