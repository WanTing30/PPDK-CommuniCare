const express = require('express');
const db = require('../../database');
const { verifyTeacherToken } = require('../authProfile/authMiddleware');
const {
    receiveMedia,
    getFile,
    getPublicPath,
    removeFile,
    removeRequestFiles
} = require ('./mediaStorage');

const router = express.Router();

const LEVELS = ['Beginner', 'Intermediate', 'Advanced'];

//every Module 4 route is for logged in teachers only
router.use(verifyTeacherToken);

//an error that is safe to show to the teacher
class RequestError extends Error {
    constructor(status, message) {
        super(message);
        this.status = status;
    }
}

function handle(action) {
    return async (req, res) => {
        try {
            await action(req, res);
        } catch (err) {
            await removeRequestFiles(req);

            if (err instanceof RequestError) {
                return res.status(err.status).json({ message: err.message });
            }

            console.error(`${req.method} ${req.originalUrl} failed:`, err);
            res.status(500).json({ message: 'Something went wrong. Please try again.' });
        }
    };
}

function readId(value, label) {
    const id = Number(value);

    if (!Number.isInteger(id) || id < 1) {
        throw new RequestError(400, `Invalid ${label} ID`);
    }

    return id;
}

function readText(value) {
    return typeof value === 'string' ? value.trim() : '';
}

async function findCategory(categoryId) {
    const rows = await db.sql`
        SELECT * FROM symbol_category WHERE category_id = ${categoryId}
    `;
    if (rows.length === 0) throw new RequestError(404, 'Category was not found');
    return rows[0];
}

async function findSymbol(symbolId) {
    const rows = await db.sql`
        SELECT * FROM picture_symbol WHERE symbol_id = ${symbolId}
    `;
    if (rows.length === 0) throw new RequestError(404, 'Picture symbol not found');
    return rows[0];
}

//validates the text fields used by both "add symbol" and "edit symbol"
async function readSymbolForm(body) {
    const name = readText(body.symbol_name);
    const categoryId = readId(body.category_id, 'category');
    const level = body.level || 'Beginner';

    if (!name) throw new RequestError(400, 'Symbol name is required');
    if (!LEVELS.includes(level)) throw new RequestError(400, 'Invalid communication level');

    await findCategory(categoryId);

    return { name, categoryId, level, description: readText(body.description) || null };
}

function readAudioType(body) {
    return body?.audio_type === 'Recorded' ? 'Recorded' : 'Uploaded';
}

//returns the audio ID to link: a new file, no audio, or the current audio
async function saveFormAudio(req, currentAudioId) {
    const file = getFile(req, 'audio');

    if (file) {
        const rows = await db.sql`
                INSERT INTO audio_asset (audio_type, file_path)
                VALUES (${readAudioType(req.body)}, ${getPublicPath(file)})
                RETURNING audio_id
            `;
            return rows[0].audio_id;
    }

    return req.body.remove_audio === 'true' ? null : currentAudioId;
}

//deletes an audio asset once nothing is linked to it anymore
async function deleteAudioIfUnused(audioId) {
    if (!audioId) return;

    const links = await db.sql`
        SELECT symbol_id FROM picture_symbol WHERE audio_id = ${audioId}
        UNION ALL
        SELECT symbol_id FROM personalised_symbol WHERE custom_audio_id = ${audioId}
    `;
    if (links.length > 0) return;

    const deleted = await db.sql`
        DELETE FROM audio_asset WHERE audio_id = ${audioId} RETURNING file_path
    `;
    await removeFile(deleted[0]?.file_path);
}

//1. get all categories
router.get('/categories', handle(async (req, res) => {
    const categories = await db.sql`
        SELECT
            sc.category_id AS id,
            sc.category_name AS name,
            sc.description,
            COUNT(ps.symbol_id) AS symbolCount
        FROM symbol_category sc
        LEFT JOIN picture_symbol ps ON ps.category_id = sc.category_id
        GROUP BY sc.category_id, sc.category_name, sc.description
        ORDER BY sc.category_name
    `;

    res.json(categories);
}));

// ignoredId lets a category keep its own name when it is edited
async function readCategoryName(body, ignoredId) {
    const name = readText(body?.category_name);
    if (!name) throw new RequestError(400, 'Category name is required');

    const duplicate = await db.sql`
        SELECT category_id FROM symbol_category
        WHERE LOWER(category_name) = ${name.toLowerCase()}
          AND category_id <> ${ignoredId}
    `;
    if (duplicate.length > 0) throw new RequestError(409, 'Category already exists');

    return name;
}

//2. create a category
router.post('/categories', handle(async (req, res) => {
    const name = await readCategoryName(req.body, 0);

    await db.sql`
        INSERT INTO symbol_category (category_name, description)
        VALUES (${name}, ${readText(req.body.description) || null})
    `;

    res.status(201).json({ message: 'Category created successfully' });
}));

//3. rename a category
router.put('/categories/:id', handle(async (req, res) => {
    const categoryId = readId(req.params.id, 'category');
    await findCategory(categoryId);
    const name = await readCategoryName(req.body, categoryId);

    await db.sql`
        UPDATE symbol_category SET category_name = ${name}
        WHERE category_id = ${categoryId}
    `;

    res.json({ message: 'Category renamed successfully'});
}));

//4. delete an empty category
router.delete('/categories/:id', handle(async (req, res) => {
    const categoryId = readId(req.params.id, 'category');
    await findCategory(categoryId);

    const symbols = await db.sql`
        SELECT symbol_id FROM picture_symbol WHERE category_id = ${categoryId}
    `;
    if (symbols.length > 0) {
        throw new RequestError(409, 'Move or delete the symbols in this category first');
    }

    await db.sql`DELETE FROM symbol_category WHERE category_id = ${categoryId}`;

    res.json({ message: 'Category deleted successfully' });
}));

//5. get all picture symbols
router.get('/symbols', handle(async (req, res) => {
    const symbols = await db.sql`
        SELECT
            ps.symbol_id AS id,
            ps.symbol_name AS name,
            ps.category_id AS categoryId,
            sc.category_name AS category,
            ps.image_path AS imagePath,
            ps.emoji,
            ps.level,
            ps.description,
            aa.file_path AS audioPath
        FROM picture_symbol ps
        INNER JOIN symbol_category sc ON ps.category_id = sc.category_id
        LEFT JOIN audio_asset aa ON ps.audio_id = aa.audio_id
        ORDER BY ps.symbol_id
    `;

    res.json(symbols);
}));

//6. create a picture symbol
router.post('/symbols', receiveMedia('image', 'audio'), handle(async (req, res) => {
    const form = await readSymbolForm(req.body);
    const image = getFile(req, 'image');

    if (!image) throw new RequestError(400, 'Please choose a picture');

    const audioId = await saveFormAudio(req, null);

    await db.sql`
        INSERT INTO picture_symbol
            (category_id, audio_id, symbol_name, image_path, description, level)
        VALUES
            (${form.categoryId}, ${audioId}, ${form.name}, ${getPublicPath(image)},
             ${form.description}, ${form.level})
    `;

    res.status(201).json({ message: 'Picture symbol created successfully' });
}));

//7. edit a picture symbol (keeps the old picture if no new one is chosen)
router.put('/symbols/:id', receiveMedia('image', 'audio'), handle(async (req, res) => {
    const symbolId = readId(req.params.id, 'symbol');
    const current = await findSymbol(symbolId);
    const form = await readSymbolForm(req.body);
    const image = getFile(req, 'image');

    const imagePath = image ? getPublicPath(image) : current.image_path;
    const audioId = await saveFormAudio(req, current.audio_id);

    await db.sql`
        UPDATE picture_symbol
        SET
            category_id = ${form.categoryId},
            audio_id = ${audioId},
            symbol_name = ${form.name},
            image_path = ${imagePath},
            description = ${form.description},
            level = ${form.level}
        WHERE symbol_id = ${symbolId}
    `;

    // old files are removed only after the db is updated
    if (image) await removeFile(current.image_path);
    if (audioId !== current.audio_id) await deleteAudioIfUnused(current.audio_id);

    res.json({ message: 'Picture symbol updated successfully' });
}));

// 8. delete a picture symbol
router.delete('/symbols/:id', handle(async (req, res) => {
    const symbolId = readId(req.params.id, 'symbol');
    const symbol = await findSymbol(symbolId);

    //deleting a used symbol would erase student history needed by module 5
    const used = await db.sql`
        SELECT symbol_id FROM symbol_selection WHERE symbol_id = ${symbolId}
        UNION ALL
        SELECT symbol_id FROM activity_option WHERE symbol_id = ${symbolId}
        LIMIT 1
    `;
    if (used.length > 0) {
        throw new RequestError(409, 'This symbol is part of student records or an activity, so it can only be edited');
    }

    const personalised = await db.sql`
        DELETE FROM personalised_symbol WHERE symbol_id = ${symbolId}
        RETURNING custom_audio_id
    `;
    await db.sql`DELETE FROM favourite_symbol WHERE symbol_id = ${symbolId}`;
    await db.sql`DELETE FROM picture_symbol WHERE symbol_id = ${symbolId}`;

    await removeFile(symbol.image_path);
    await deleteAudioIfUnused(symbol.audio_id);
    for (const row of personalised) await deleteAudioIfUnused(row.custom_audio_id);

    res.json({ message: 'Picture symbol deleted successfully' });
}));

module.exports = router;