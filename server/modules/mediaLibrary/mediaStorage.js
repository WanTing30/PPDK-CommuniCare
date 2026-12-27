const fs = require('fs');
const path = require('path');
const multer = require('multer');
const db = require('../../database');

const UPLOADS_DIR = path.resolve(__dirname, '../../../uploads');
const MAX_FILE_SIZE_MB = 10;

// To support another media type
const MEDIA_RULES = {
    image: {
        folder: 'symbols',
        extensions: ['.png', '.jpg', '.jpeg', '.webp'],
        mimeTypes: ['image/png', 'image/jpeg', 'image/webp'],
        message: 'Only PNG, JPG and WEBP pictures are allowed'
    },
    audio: {
        folder: 'audio',
        extensions: ['.mp3', '.wav', '.ogg','.m4a', '.webm'],
        mimeTypes: [
            'audio/mpeg', 'audio/mp3', 'audio/wav', 'audio/x-wav', 'audio/wave', 'audio/vnd.wave', 'audio/ogg', 'application/ogg', 'audio/mp4', 'audio/x-m4a', 'audio/webm'
        ],
        message: 'Only MP3, WAV, OGG, M4A and WEBM audio files are allowed'
    }
};

// create the upload folders if they do not exist
for (const rule of Object.values(MEDIA_RULES)) {
    fs.mkdirSync(path.join(UPLOADS_DIR, rule.folder), { recursive: true });
}

//multer - receives each file, gives it a unique name so that files never overwrite e/o
const upload = multer({
    storage: multer.diskStorage({
        destination: (req, file, cb) => {
            cb(null, path.join(UPLOADS_DIR, MEDIA_RULES[file.fieldname].folder));
        },
        filename: (req, file, cb) => {
            const extension = path.extname(file.originalname).toLowerCase();
            const random = Math.round(Math.random() * 1e9);
            cb(null, `${file.fieldname}-${Date.now()}-${random}${extension}`);
        }
    }),
    limits: { fileSize: MAX_FILE_SIZE_MB * 1024 * 1024 },
    fileFilter: (req, file, cb) => {
        const rule = MEDIA_RULES[file.fieldname];
        const extension = path.extname(file.originalname).toLowerCase();

        if (!rule.extensions.includes(extension) || !rule.mimeTypes.includes(file.mimetype)) {
            return cb(new Error(rule.message));
        }

        cb(null, true);
    }
});

// copies the uploaded files into shared database, so every laptop can load them
async function saveToDatabase(req) {
    for (const file of Object.values(req.files || {}).flat()) {
        await db.execute({
            sql: 'INSERT INTO media_file (file_path, data) VALUES (?, ?)',
            args: [getPublicPath(file), await fs.promises.readFile(file.path)]
        });
    }
}

//middleware - turns upload errors into clear messages
function receiveMedia(...fieldNames) {
    const handler = upload.fields(fieldNames.map((name) => ({ name, maxCount: 1 })));

    return (req, res, next) => {
        handler(req, res, async (err) => {
            if (!err) {
                req.body = req.body || {};
                
                try {
                    await saveToDatabase(req);
                } catch (error) {
                    console.error('Failed to save the upload:', error);
                    await removeRequestFiles(req);
                    return res.status(500).json({ message: 'The file could not be saved. Please try again.' });
                }

                return next();
            }

            const message = err.code === 'LIMIT_FILE_SIZE'
                ? `File is too large. The maximum size is ${MAX_FILE_SIZE_MB} MB`
                : err.message;

            res.status(400).json({ message });
        });
    };
};

// helpers - removeFile only deletes files inside, so starter pictures are safe

function getFile(req, fieldName) {
    return req.files?.[fieldName]?.[0] || null;
}

/// path saved in the db
function getPublicPath(file) {
    return `/uploads/${MEDIA_RULES[file.fieldname].folder}/${file.filename}`;
}

async function removeFile(publicPath) {
    if (!publicPath?.startsWith('/uploads/')) return;

    const fullPath = path.resolve(UPLOADS_DIR, publicPath.slice('/uploads/'.length));
    if (!fullPath. startsWith(UPLOADS_DIR + path.sep)) return;

    try {
        await fs.promises.rm(fullPath, { force: true });
        await db.execute({
            sql: 'DELETE FROM media_file WHERE file_path = ?',
            args: [publicPath]
        });
    } catch (err) {
        console.error('Failed to remove file:', err);
    }
}

/// cleans up the files of a request that failed after they were uploaded
async function removeRequestFiles(req) {
    for (const file of Object.values(req.files || {}).flat()) {
        await removeFile(getPublicPath(file));
    }
}

// sends an uploaded file that is not on this laptop yet. it is loaded from the database once, then kept in the uploads folder for the next time.
async function sendFromDatabase(req, res, next) {
    try {
        const publicPath = `/uploads${req.path}`;
        const { rows } = await db.execute({
            sql: 'SELECT data FROM media_file WHERE file_path = ?',
            args: [publicPath]
        });
        if (rows.length === 0) return next();

        const fullPath = path.join(UPLOADS_DIR, req.path);
        await fs.promises.writeFile(fullPath, Buffer.from(rows[0].data));
        res.sendFile(fullPath);
    } catch (err) {
        next (err);
    }
}

module.exports = {
    UPLOADS_DIR,
    receiveMedia,
    getFile,
    getPublicPath,
    removeFile,
    removeRequestFiles,
    sendFromDatabase,
};


