const express = require('express');
const db = require('../../database');
const {verifyTeacherToken} = require('../authProfile/authMiddleware');
const router = express.Router();
const fs = require('fs');
const path = require('path');
const multer = require('multer');

const SYMBOLS_DIR = path.resolve(
    __dirname,
    '../../../client/public/symbols'
);

const AUDIO_DIR = path.resolve(
    __dirname,
    '../../../uploads/audio'
);

// configure audio files storage
const audioStorage = multer.diskStorage({

    destination: (req, file, cb) => {
        cb(null, AUDIO_DIR);
    },

    filename: (req, file, cb) => {
        const extension = path.extname(file.originalname).toLowerCase();
        const uniqueName = `audio-${Date.now()}-${Math.round(Math.random() * 1E9)}${extension}`;
        cb(null, uniqueName);
    }

});

// allowed audio formats
const allowedAudioExtensions = [
    '.mp3',
    '.wav',
    '.ogg',
    '.m4a'
];

const allowedAudioMimeTypes = [
    'audio/mpeg',
    'audio/mp3',
    'audio/wav',
    'audio/x-wav',
    'audio/wave',
    'audio/ogg',
    'application/ogg',
    'audio/mp4',
    'audio/x-m4a'
];

//initialize multer
const uploadAudio = multer({
    storage: audioStorage,

    limits: {
        fileSize: 10 * 1024 * 1024
    },

    fileFilter: (req, file, cb) => {
        const extension = path.extname(file.originalname).toLowerCase();

        if (
            !allowedAudioExtensions.includes(extension) ||
            !allowedAudioMimeTypes.includes(file.mimetype)
        ) {
            return cb(new Error('Only MP3, WAV, OGG and M4A audio files are allowed'));
        }

        cb(null, true);
    }
});

// create audio directory if it doesn't exist
fs.mkdirSync(AUDIO_DIR, { recursive: true });

//1. get all symbol categories
router.get('/categories', verifyTeacherToken, async (req, res) => {
    try {
        const categories = await db.sql`
            SELECT
                category_id,
                category_name,
                description
            FROM symbol_category ORDER BY category_name
        `;

        res.json(categories);

    } catch (err) {
            console.error('Failed to fetch categories:', err);

            res.status(500).json({
                message: 'Failed to retrieve symbol categories'
            });
    }
});

//2. create a new symbol category
router.post('/categories', verifyTeacherToken, async (req, res) => {
    const categoryName = (req.body.category_name || '').trim();
    const description = (req.body.description || '').trim();

    if (!categoryName) {
        return res.status(400).json({
            message: 'Category name is required'
        });
    }

    try {
        // check whether category already exists
        const existing = await db.sql`
            SELECT category_id
            FROM symbol_category
            WHERE LOWER(category_name) = ${categoryName.toLowerCase()}
        `;

        if (existing.length > 0) {
            return res.status(409).json({
                message: 'Category already exists'
            });
        }

        // insert new category
        const result = await db.sql`
            INSERT INTO symbol_category
                (category_name, description)
            VALUES
                (${categoryName}, ${description || null})
            RETURNING category_id, category_name, description
        `;

        res.status(201).json({
            message: 'Category created successfully', category: result[0]
        });

    } catch (err) {
        console.error('Failed to create category:', err);

        res.status(500).json({
            message: 'Failed to create category'
        });
    }
});

//3. get all picture symbols
router.get('/symbols', verifyTeacherToken, async (req, res) => {
    try {
        const symbols = await db.sql`
            SELECT
                ps.symbol_id AS id,
                ps.symbol_name AS name,
                ps.category_id AS categoryId,
                sc.category_name AS category,
                ps.image_path AS imagePath,
                ps.description,
                ps.audio_id AS audioId,
                CASE
                    WHEN aa.audio_id IS NOT NULL THEN 1
                    ELSE 0
                END AS hasAudio,
                aa.file_path AS audioPath,
                aa.audio_type AS audioType,
                aa.duration_sec AS durationSec
            FROM picture_symbol ps
            INNER JOIN symbol_category sc
                ON ps.category_id = sc.category_id
            LEFT JOIN audio_asset aa
                ON ps.audio_id = aa.audio_id
            ORDER BY ps.symbol_id
        `;

        res.json(symbols);

    } catch (err) {
        console.error('Failed to fetch picture symbols:', err);

        res.status(500).json({
            message: 'Failed to retrieve picture symbols'
        });
    }
});

//4. create a new pic symbol
router.post('/symbols', verifyTeacherToken, async (req, res) => {
    const symbolName = (req.body.symbol_name || '').trim();
    const categoryId = Number(req.body.category_id);
    const imageName = (req.body.image_name || '').trim();
    const description = (req.body.description || '').trim();

    const audioId = req.body.audio_id ? Number(req.body.audio_id) : null;

    // validate required fields
    if (!symbolName || !imageName || !Number.isInteger(categoryId) || categoryId < 1) {
        return res.status(400).json({
            message: 'Symbol name, valid category ID and image are required'
        });
    }

    // validate image filename
    if (
        path.basename(imageName) !== imageName || !/\.(png|jpg|jpeg|webp)$/i.test(imageName)
    ) {
        return res.status(400).json({
            message: 'Invalid image filename'
        });
    }

    // check whether image exists
    const imageFullPath = path.join(SYMBOLS_DIR, imageName);

    if (!fs.existsSync(imageFullPath)) {
        return res.status(404).json({
            message: 'Image file does not exist'
        });
    }

    try {
        // check whether category exists
        const category = await db.sql`
            SELECT category_id
            FROM symbol_category
            WHERE category_id = ${categoryId}
        `;

        if (category.length === 0) {
            return res.status(404).json({
                message: 'Category not found'
            });
        }

        // check audio ID if provided
        if (audioId !== null) {

            if (!Number.isInteger(audioId) || audioId < 1) {
                return res.status(400).json({
                    message: 'Invalid audio ID'
                });
            }

            const audio = await db.sql`
                SELECT audio_id
                FROM audio_asset
                WHERE audio_id = ${audioId}
            `;

            if (audio.length === 0) {
                return res.status(404).json({
                    message: 'Audio asset not found'
                });
            }
        }

        // insert new picture symbol
        const imagePath = `/symbols/${imageName}`;

        const result = await db.sql`
            INSERT INTO picture_symbol
                (category_id, audio_id, symbol_name, image_path, description)
            VALUES
                (${categoryId}, ${audioId}, ${symbolName}, ${imagePath}, ${description || null})
            RETURNING *
        `;

        res.status(201).json({
            message: 'Picture symbol created successfully',
            symbol: result[0]
        });

    } catch (err) {
        console.error('Failed to create picture symbol:', err);
        res.status(500).json({
            message: 'Failed to create picture symbol'
        });
    }
});

//5. edit/update existing picture symbols
router.put('/symbols/:id', verifyTeacherToken, async (req, res) => {
    const symbolId= Number(req.params.id);
    const symbolName = (req.body.symbol_name || '').trim();
    const categoryId = Number(req.body.category_id);
    const imageName = (req.body.image_name || '').trim();
    const description = (req.body.description || '').trim();

    const rawAudioId = req.body.audio_id;

    const audioId =
        rawAudioId === undefined || rawAudioId === null || rawAudioId === ''
            ? null
            : Number(rawAudioId);

    // validate symbol ID
    if (!Number.isInteger(symbolId) || symbolId < 1) {
        return res.status(400).json({
            message: 'Invalid symbol ID'
        });
    }

    // validate required fields
    if (!symbolName || !imageName || !Number.isInteger(categoryId) || categoryId < 1) {
        return res.status(400).json({
            message: 'Symbol name, valid category ID and image are required'
        });
    }

    // validate image filename
    if (
        path.basename(imageName) !== imageName || imageName.includes('/') || imageName.includes('\\') || !/\.(png|jpg|jpeg|webp)$/i.test(imageName)
    ) {
        return res.status(400).json({
            message: 'Invalid image filename'
        });
    }

    // check whether image exists
    const imageFullPath = path.join(SYMBOLS_DIR, imageName);

    if (!fs.existsSync(imageFullPath)) {
        return res.status(404).json({
            message: 'Image file does not exist'
        });
    }

    // validate audio ID if provided
    if (audioId !== null && (!Number.isInteger(audioId) || audioId < 1)) {
        return res.status(400).json({
            message: 'Invalid audio ID'
        });
    }

    try {

        // check whether symbol exists
        const existingSymbol = await db.sql`
            SELECT symbol_id
            FROM picture_symbol
            WHERE symbol_id = ${symbolId}
        `;

        if (existingSymbol.length === 0) {
            return res.status(404).json({
                message: 'Picture symbol not found'
            });
        }

        // check whether category exists
        const category = await db.sql`
            SELECT category_id
            FROM symbol_category
            WHERE category_id = ${categoryId}
        `;

        if (category.length === 0) {
            return res.status(404).json({
                message: 'Category not found'
            });
        }

        // check audio ID if provided
        if (audioId !== null) {
            const audio = await db.sql`
                SELECT audio_id
                FROM audio_asset
                WHERE audio_id = ${audioId}
            `;

            if (audio.length === 0) {
                return res.status(404).json({
                    message: 'Audio asset not found'
                });
            }
        }

        // update picture symbol
        const imagePath = `/symbols/${imageName}`;

        const result = await db.sql`
            UPDATE picture_symbol
            SET
                category_id = ${categoryId},
                audio_id = ${audioId},
                symbol_name = ${symbolName},
                image_path = ${imagePath},
                description = ${description || null}
            WHERE symbol_id = ${symbolId}
            RETURNING *
        `;

        res.json({
            message: 'Picture symbol updated successfully',
            symbol : result[0]
        });

    } catch (err) {
        console.error('Failed to update picture symbol:', err);

        res.status(500).json({
            message: 'Failed to update picture symbol'
        });
    }
});

//6. delete an existing picture symbol
router.delete('/symbols/:id', verifyTeacherToken, async (req, res) => {
    const symbolId = Number(req.params.id);

    // validate symbol ID
    if (!Number.isInteger(symbolId) || symbolId < 1) {
        return res.status(400).json({
            message: 'Invalid symbol ID'
        });
    }

    try {
        // check whether symbol exists
        const existingSymbol = await db.sql`
            SELECT symbol_id, symbol_name
            FROM picture_symbol
            WHERE symbol_id = ${symbolId}
        `;

        if (existingSymbol.length === 0) {
            return res.status(404).json({
                message: 'Picture symbol not found'
            });
        }

        // delete picture symbol
        const result = await db.sql`
            DELETE FROM picture_symbol
            WHERE symbol_id = ${symbolId}
            RETURNING symbol_id, symbol_name
        `;

        res.json({
            message: 'Picture symbol deleted successfully',
            symbol: result[0]
        });

    } catch (err) {
        console.error('Failed to delete picture symbol:', err);
        res.status(500).json({
            message: 'Failed to delete picture symbol'
        });
    }
});

//7. get all audio assets
router.get('/audio', verifyTeacherToken, async (req, res) => {
    try {
        const audioAssets = await db.sql`
            SELECT
                audio_id AS id,
                audio_type AS audioType,
                file_path AS filePath,
                duration_sec AS durationSec
            FROM audio_asset
            ORDER BY audio_id
        `;

        res.json(audioAssets);

    } catch (err) {
        console.error('Failed to fetch audio assets:', err);
        res.status(500).json({
            message: 'Failed to retrieve audio assets'
        });
    }
});

//8. upload a new audio asset
router.post('/audio', verifyTeacherToken, (req, res, next) => {

    uploadAudio.single('audio')(req, res, (err) => {

        if (err) {
            return res.status(400).json({
                message: err.message
            });
        }

        next();
    });
}, async (req, res) => {

    // check whether an audio file was uploaded
    if (!req.file) {
        return res.status(400).json({
            message: 'Audio file is required'
        });
    }

    const rawDuration = req.body.duration_sec;

    const durationSec =
        rawDuration === undefined || rawDuration === ''
            ? null
            : Number(rawDuration);

    // validate audio duration
    if (
        durationSec !== null && (!Number.isFinite(durationSec) || durationSec < 0)
    ) {
        fs.unlink(req.file.path, (err) => {
            if (err)
                console.error('Failed to remove uploaded file:', err);
        });

        return res.status(400).json({
            message: 'Invalid audio duration'
        });
    }

    try {

        //generate audio file path
        const filePath = `/uploads/audio/${req.file.filename}`;

        // insert audio information into database
        const result = await db.sql`
            INSERT INTO audio_asset
                (audio_type, file_path, duration_sec)
            VALUES
                ('Uploaded', ${filePath}, ${durationSec})
            RETURNING
                audio_id AS id,
                audio_type AS audioType,
                file_path AS filePath,
                duration_sec AS durationSec
        `;

        res.status(201).json({
            message: 'Audio asset uploaded successfully',
            audio: result[0]
        });

    } catch (err) {
        console.error('Failed to upload audio asset:', err);

        // remove uploaded file if database insertion fails
        fs.unlink(req.file.path, (unlinkErr) => {
            if (unlinkErr) {
                console.error('Failed to remove uploaded file:', unlinkErr);
            }
        });

        res.status(500).json({
            message: 'Failed to upload audio asset'
        });
    }
});

//9. update/edit existing audio asset
router.put('/audio/:id', verifyTeacherToken, (req, res, next) => {
    const audioId = Number(req.params.id);

    //validate audio ID
    if (!Number.isInteger(audioId) || audioId < 1) {
        return res.status(400).json({
            message: 'Invalid audio ID'
        });
    }

    uploadAudio.single('audio')(req, res, (err) => {

        if (err) {
            return res.status(400).json({
                message: err.message
            });
        }

        next();
    });
}, async (req, res) => {

    const audioId = Number(req.params.id);
    const rawDuration = req.body?.duration_sec;
    const hasDuration = rawDuration !== undefined;

    const removeNewFile = () => {
        if (req.file) {
            fs.unlink(req.file.path, (err) => {
                if (err) {
                    console.error('Failed to remove uploaded file:', err);
                }
            });
        }
    };

    // validate duration if provided
    let durationSec = null;
    if(hasDuration) {
        durationSec =
            rawDuration === '' || rawDuration === null
                ? null
                : Number(rawDuration);

        if (
            durationSec !== null && (!Number.isFinite(durationSec) || durationSec < 0)
        ) {
            removeNewFile();

            return res.status(400).json({
                message: 'Invalid audio duration'
            });
        }
    }

    try {

        // check whether audio asset exists
        const existingAudio = await db.sql`
            SELECT
                audio_id,
                audio_type,
                file_path,
                duration_sec
            FROM audio_asset
            WHERE audio_id = ${audioId}
        `;

        if (existingAudio.length === 0) {
            removeNewFile();
            return res.status(404).json({
                message: 'Audio asset not found'
            });
        }

        const currentAudio = existingAudio[0];

        // require at least one field to update
        if(!req.file && !hasDuration) {
            return res.status(400).json({
                message: 'Audio file or duration is required'
            });
        }

        // determine updated audio info
        const audioType = req.file
            ? 'Uploaded'
            : currentAudio.audio_type;

        const filePath = req.file
            ? `/uploads/audio/${req.file.filename}`
            : currentAudio.file_path;

        if (!hasDuration) {
            durationSec = req.file
                ? null
                : currentAudio.duration_sec;
        }

        // update audio asset
        const result = await db.sql`
            UPDATE audio_asset
            SET
                audio_type = ${audioType},
                file_path = ${filePath},
                duration_sec = ${durationSec}
            WHERE audio_id = ${audioId}
            RETURNING
                audio_id AS id,
                audio_type AS audioType,
                file_path AS filePath,
                duration_sec AS durationSec
        `;

        // remove old file only after successful db update
        if (
            req.file && currentAudio.file_path?.startsWith('/uploads/audio/')
        ) {
            const oldFileName = path.basename(currentAudio.file_path);
            const oldFilePath = path.resolve(AUDIO_DIR, oldFileName);

            if (
                path.dirname(oldFilePath) === path.resolve(AUDIO_DIR) && oldFilePath !== req.file.path
            ) {
                fs.unlink(oldFilePath, (err) => {
                    if (err && err.code !== "ENOENT") {
                        console.error('Failed to remove old audio file:', err);
                    }
                });
            }
        }

        res.json({
            message: 'Audio asset updated successfully',
            audio: result[0]
        });

    } catch (err) {
        console.error('Failed to update audio asset', err);

        // remove new file if database update fails
        removeNewFile();
        res.status(500).json({
            message: 'Failed to update audio asset'
        });
    }
});

//10. delete an existing audio asset
router.delete('/audio/:id', verifyTeacherToken, async (req, res) => {
    const audioId = Number(req.params.id);

    // validate audio ID
    if (!Number.isInteger(audioId) || audioId < 1) {
        return res.status(400).json({
            message: 'Invalid audio ID'
        });
    }

    try {
        // check whether audio asset exists
        const existingAudio = await db.sql`
            SELECT
                audio_id,
                audio_type,
                file_path
            FROM audio_asset
            WHERE audio_id = ${audioId}
        `;

        if (existingAudio.length === 0) {
            return res.status(404).json({
                message: 'Audio asset not found'
            });
        }

        const currentAudio = existingAudio[0];

        // delete audio asset from db
        const result = await db.sql`
            DELETE FROM audio_asset
            WHERE audio_id = ${audioId}
            RETURNING audio_id, audio_type, file_path
        `;

        // remove physical uploaded audio file
        let fileRemoved = false;

        if (
            currentAudio.file_path?.startsWith('/uploads/audio/')
        ) {
            const fileName = path.basename(currentAudio.file_path);
            const audioFilePath = path.resolve(AUDIO_DIR, fileName);

            if (path.dirname(audioFilePath) === path.resolve(AUDIO_DIR)) {
                try {
                    await fs.promises.unlink(audioFilePath);
                    fileRemoved = true;

                } catch (fileErr) {
                    if (fileErr.code !== 'ENOENT') {
                        console.error('Failed to remove audio file:', fileErr);
                    }
                }
            }
        }

        res.json({
            message: 'Audio asset deleted successfully',
            audio: result[0],
            fileRemoved
        });

    } catch (err) {
        console.error('Failed to delete audio asset:', err);
        res.status(500).json({
            message: 'Failed to delete audio asset'
        });
    }
});

module.exports = router;