import { useEffect, useRef, useState } from 'react';

// onChange receives { file, type }, where type is 'Uploaded' or 'Recorded'
export default function AudioInput({ onChange, onRecordingChange }) {
    const [recording, setRecording] = useState(false);
    const [previewUrl, setPreviewUrl] = useState('');
    const [error, setError] = useState('');
    const recorderRef = useRef(null);
    const closedRef = useRef(false);

    // turn the mic off if the form is closed while recording
    useEffect(() => {
        closedRef.current = false;
        return () => {
            closedRef.current = true;
            recorderRef.current?.stream.getTracks().forEach((track) => track.stop());
        };
    }, []);

    useEffect(() => () => URL.revokeObjectURL(previewUrl), [previewUrl]);

    const selectFile = (file, type) => {
        setError('');
        setPreviewUrl(URL.createObjectURL(file));
        onChange({ file, type });
    };

    const changeRecording = (value) => {
        setRecording(value);
        onRecordingChange(value);
    };

    const startRecording = async () => {
        setError('');

        try {
            const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
            if (closedRef.current) {
                stream.getTracks().forEach((track) => track.stop());
                return;
            }

            const recorder = new MediaRecorder(stream);
            const chunks = [];

            recorder.ondataavailable = (event) => chunks.push(event.data);
            recorder.onstop = () => {
                stream.getTracks().forEach((track) => track.stop());
                if (closedRef.current) return;

                // Chrome and Edge record WEBM, Safari records MP4
                const mimeType = recorder.mimeType.split(';')[0];
                const extension = { 'audio/mp4': 'm4a', 'audio/ogg': 'ogg' }[mimeType] || 'webm';
                selectFile(new File(chunks, `recording.${extension}`, { type: mimeType }), 'Recorded');
                changeRecording(false);
            };

            recorderRef.current = recorder;
            recorder.start();
            changeRecording(true);
        } catch {
            setError('Microphone is not available. Allow microphone access or choose a file.');
        }
    };

    return (
        <div className="ml-audio-input">
            <input
                type="file"
                accept=".mp3,.wav,.ogg,.m4a,.webm"
                aria-label="Choose an audio file"
                disabled={recording}
                onChange={(event) => {
                    const file = event.target.files[0];
                    if (file) selectFile(file, 'Uploaded');
                }}
            />
            <button
                type="button"
                className={`ml-btn ${recording ? 'ml-btn-danger' : 'ml-btn-light'}`}
                onClick={() => (recording ? recorderRef.current.stop() : startRecording())}
            >
                {recording ? '■ Stop recording' : '● Record voice'}
            </button>
            {previewUrl && !recording && <audio controls src={previewUrl} />}
            {error && <p className="ml-error-message" role="alert">{error}</p>}
        </div>     
    );
}