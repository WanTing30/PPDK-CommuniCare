// saves everything the communication board needs, so it works without internet.
const CACHE_NAME = 'media-library';

const keptPictures = new Map();

// Teacher audio that is already downloaded, ready to play immediately
export const audioPlayers = new Map();

export const getSymbolsKey = (studentId) => `communicationSymbols-${studentId}`;

//gets one student's symbols from the server and saves them on this device
export async function downloadSymbols(studentId) {
    const response = await fetch(
        `/api/communication-board/symbols?student_id=${studentId}`,
        { signal: AbortSignal.timeout(8000) }
    );

    if (!response.ok) throw new Error('Failed to fetch symbols');

    const symbols = (await response.json()).map((symbol) => ({
        id: symbol.symbol_id,
        name: symbol.symbol_name,
        image: symbol.image_path,
        emoji: symbol.emoji,
        level: symbol.level,
        category: symbol.category_name,
        audio: symbol.audio_path
    }));

    localStorage.setItem(getSymbolsKey(studentId), JSON.stringify(symbols));
    return symbols;
}

function keepPicture(path) {
    if (!path || keptPictures.has(path)) return;

    const picture = new Image();
    picture.src = path;
    keptPictures.set(path, picture);
}

export async function keepAudio(path) {
    if (!path || audioPlayers.has(path)) return;

    try{
        const response = await fetch(path);
        if (!response.ok) return;

        const blob = await response.blob();
        audioPlayers.set(path, new Audio(URL.createObjectURL(blob)));
    } catch {
        console.warn('Audio not available, using text-to-speech:', path);
    }
}

//Stores uploads so they are still there after a refresh (needs HTTPS or localhost)
async function saveUpload(path) {
    if (!window.caches || !path?.startsWith('/uploads/')) return;
    
    const cache = await caches.open(CACHE_NAME);
    if (!(await cache.match(path))) await cache.add(path);
}

// prepares the board of every student, one after another in the background
export async function prepareAllBoards(students) {
    for (const student of students) {
        try {
            const symbols = await downloadSymbols(student.student_id);

            for (const { image, audio } of symbols) {
                await Promise.allSettled([saveUpload(image), saveUpload(audio)]);
                keepPicture(image);
                await keepAudio(audio);
            }
        } catch (err) {
            console.warn(`Offline board not ready for ${student.name}:`, err.message);
            return;
        }
    }

    console.log('All boards are ready for offline use.');
}