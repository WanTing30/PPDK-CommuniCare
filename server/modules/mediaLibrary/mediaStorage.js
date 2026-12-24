const fs = require('fs');
const path = require('path');
const multer = require('multer');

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

//middleware - turns upload errors into clear messages
function receiveMedia(...fieldNames) {
    const handler = upload.fields(fieldNames.map((name) => ({ name, maxCount: 1 })));

    return (req, res, next) => {
        handler(req, res, (err) => {
            if (!err) {
                req.body = req.body || {};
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
        await fs.promises.unlink(fullPath);
    } catch (err) {
        if (err.code !== 'ENOENT') console.error('Failed to remove file:', err);
    }
}

/// cleans up the files of a request that failed after they were uploaded
async function removeRequestFiles(req) {
    for (const file of Object.values(req.files || {}).flat()) {
        await removeFile(getPublicPath(file));
    }
}

module.exports = {
    UPLOADS_DIR,
    receiveMedia,
    getFile,
    getPublicPath,
    removeFile,
    removeRequestFiles
};


