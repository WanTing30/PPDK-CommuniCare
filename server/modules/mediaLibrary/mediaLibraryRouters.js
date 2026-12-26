
const express = require('express');
const db = require('../../database');
const { verifyTeacherToken } = require('../authProfile/authMiddleware');

const {
    receiveMedia,
    getFile,
    getPublicPath,
    removeFile,
    removeRequestFiles
} = require('./mediaStorage');

const router = express.Router();

const LEVELS = ['Beginner', 'Intermediate', 'Advanced'];

// Helper for executing Turso queries
const query = (sql, args = []) => {
    return db.execute({ sql, args });
};


// Every Module 4 route is for logged-in teachers only
router.use(verifyTeacherToken);


// An error that is safe to show to the teacher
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
                return res.status(err.status).json({
                    message: err.message
                });
            }

            console.error(`${req.method} ${req.originalUrl} failed:`, err);

            res.status(500).json({
                message: 'Something went wrong. Please try again.'
            });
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


// Find a category
async function findCategory(categoryId) {
    const result = await query(`
        SELECT *
        FROM symbol_category
        WHERE category_id = ?
    `, [categoryId]);

    if (result.rows.length === 0) {
        throw new RequestError(404, 'Category was not found');
    }

    return result.rows[0];
}


// Find a picture symbol
async function findSymbol(symbolId) {
    const result = await query(`
        SELECT *
        FROM picture_symbol
        WHERE symbol_id = ?
    `, [symbolId]);

    if (result.rows.length === 0) {
        throw new RequestError(404, 'Picture symbol not found');
    }

    return result.rows[0];
}


// Find an audio asset
async function findAudio(audioId) {
    const result = await query(`
        SELECT *
        FROM audio_asset
        WHERE audio_id = ?
    `, [audioId]);

    if (result.rows.length === 0) {
        throw new RequestError(404, 'Audio asset not found');
    }

    return result.rows[0];
}


// Validates the text fields used by both add symbol and edit symbol
async function readSymbolForm(body) {
    const name = readText(body.symbol_name);
    const categoryId = readId(body.category_id, 'category');
    const level = body.level || 'Beginner';

    if (!name) {
        throw new RequestError(400, 'Symbol name is required');
    }

    if (!LEVELS.includes(level)) {
        throw new RequestError(400, 'Invalid communication level');
    }

    await findCategory(categoryId);

    return {
        name,
        categoryId,
        level,
        description: readText(body.description) || null
    };
}


function readAudioType(body) {
    return body?.audio_type === 'Recorded' ? 'Recorded' : 'Uploaded';
}


// Returns the audio ID to link: a new file, no audio, or the current audio
async function saveFormAudio(req, currentAudioId) {
    const file = getFile(req, 'audio');

    if (file) {
        const result = await query(`
            INSERT INTO audio_asset (audio_type, file_path)
            VALUES (?, ?)
            RETURNING audio_id
        `, [
            readAudioType(req.body),
            getPublicPath(file)
        ]);

        return result.rows[0].audio_id;
    }

    return req.body.remove_audio === 'true' ? null : currentAudioId;
}


// Deletes an audio asset once nothing is linked to it anymore
async function deleteAudioIfUnused(audioId) {
    if (!audioId) return;

    const links = await query(`
        SELECT symbol_id
        FROM picture_symbol
        WHERE audio_id = ?

        UNION ALL

        SELECT symbol_id
        FROM personalised_symbol
        WHERE custom_audio_id = ?
    `, [audioId, audioId]);

    if (links.rows.length > 0) return;

    const deleted = await query(`
        DELETE FROM audio_asset
        WHERE audio_id = ?
        RETURNING file_path
    `, [audioId]);

    await removeFile(deleted.rows[0]?.file_path);
}


// 1. Get all categories
router.get('/categories', handle(async (req, res) => {
    const result = await query(`
        SELECT
            sc.category_id AS id,
            sc.category_name AS name,
            sc.description,
            COUNT(ps.symbol_id) AS symbolCount
        FROM symbol_category sc
        LEFT JOIN picture_symbol ps
            ON ps.category_id = sc.category_id
        GROUP BY
            sc.category_id,
            sc.category_name,
            sc.description
        ORDER BY sc.category_name
    `);

    res.json(result.rows.map(row => ({ ...row })));
}));


// ignoredId lets a category keep its own name when it is edited
async function readCategoryName(body, ignoredId) {
    const name = readText(body?.category_name);

    if (!name) {
        throw new RequestError(400, 'Category name is required');
    }

    const duplicate = await query(`
        SELECT category_id
        FROM symbol_category
        WHERE LOWER(category_name) = ?
          AND category_id <> ?
    `, [
        name.toLowerCase(),
        ignoredId
    ]);

    if (duplicate.rows.length > 0) {
        throw new RequestError(409, 'Category already exists');
    }

    return name;
}


// 2. Create a category
router.post('/categories', handle(async (req, res) => {
    const name = await readCategoryName(req.body, 0);

    await query(`
        INSERT INTO symbol_category (category_name, description)
        VALUES (?, ?)
    `, [
        name,
        readText(req.body.description) || null
    ]);

    res.status(201).json({
        message: 'Category created successfully'
    });
}));


// 3. Rename a category
router.put('/categories/:id', handle(async (req, res) => {
    const categoryId = readId(req.params.id, 'category');

    await findCategory(categoryId);

    const name = await readCategoryName(req.body, categoryId);

    await query(`
        UPDATE symbol_category
        SET category_name = ?
        WHERE category_id = ?
    `, [name, categoryId]);

    res.json({
        message: 'Category renamed successfully'
    });
}));


// 4. Delete an empty category
router.delete('/categories/:id', handle(async (req, res) => {
    const categoryId = readId(req.params.id, 'category');

    await findCategory(categoryId);

    const symbols = await query(`
        SELECT symbol_id
        FROM picture_symbol
        WHERE category_id = ?
    `, [categoryId]);

    if (symbols.rows.length > 0) {
        throw new RequestError(
            409,
            'Move or delete the symbols in this category first'
        );
    }

    await query(`
        DELETE FROM symbol_category
        WHERE category_id = ?
    `, [categoryId]);

    res.json({
        message: 'Category deleted successfully'
    });
}));


// Move existing symbols into a category
router.put('/categories/:id/symbols', handle(async (req, res) => {
    const categoryId = readId(req.params.id, 'category');

    await findCategory(categoryId);

    const ids = req.body?.symbol_ids;

    if (!Array.isArray(ids) || ids.length === 0) {
        throw new RequestError(400, 'Please choose at least one symbol');
    }

    // Check every ID before changing anything
    const symbolIds = ids.map(id => readId(id, 'symbol'));

    for (const symbolId of symbolIds) {
        await query(`
            UPDATE picture_symbol
            SET category_id = ?
            WHERE symbol_id = ?
        `, [categoryId, symbolId]);
    }

    res.json({
        message: `${symbolIds.length} symbol(s) moved successfully`
    });
}));


// 5. Get all picture symbols
router.get('/symbols', handle(async (req, res) => {
    const result = await query(`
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
        INNER JOIN symbol_category sc
            ON ps.category_id = sc.category_id
        LEFT JOIN audio_asset aa
            ON ps.audio_id = aa.audio_id
        ORDER BY ps.symbol_id
    `);

    res.json(result.rows.map(row => ({ ...row })));
}));


// 6. Create a picture symbol
router.post(
    '/symbols',
    receiveMedia('image', 'audio'),
    handle(async (req, res) => {
        const form = await readSymbolForm(req.body);
        const image = getFile(req, 'image');

        if (!image) {
            throw new RequestError(400, 'Please choose a picture');
        }

        const audioId = await saveFormAudio(req, null);

        await query(`
            INSERT INTO picture_symbol
                (category_id, audio_id, symbol_name, image_path, description, level)
            VALUES (?, ?, ?, ?, ?, ?)
        `, [
            form.categoryId,
            audioId,
            form.name,
            getPublicPath(image),
            form.description,
            form.level
        ]);

        res.status(201).json({
            message: 'Picture symbol created successfully'
        });
    })
);


// 7. Edit a picture symbol (keeps the old picture if no new one is chosen)
router.put(
    '/symbols/:id',
    receiveMedia('image', 'audio'),
    handle(async (req, res) => {
        const symbolId = readId(req.params.id, 'symbol');

        const current = await findSymbol(symbolId);
        const form = await readSymbolForm(req.body);
        const image = getFile(req, 'image');

        const imagePath = image
            ? getPublicPath(image)
            : current.image_path;

        const audioId = await saveFormAudio(req, current.audio_id);

        await query(`
            UPDATE picture_symbol
            SET
                category_id = ?,
                audio_id = ?,
                symbol_name = ?,
                image_path = ?,
                emoji = ?,
                description = ?,
                level = ?
            WHERE symbol_id = ?
        `, [
            form.categoryId,
            audioId,
            form.name,
            imagePath,
            image ? null : current.emoji,
            form.description,
            form.level,
            symbolId
        ]);

        // Old files are removed only after the database is updated
        if (image) {
            await removeFile(current.image_path);
        }

        if (audioId !== current.audio_id) {
            await deleteAudioIfUnused(current.audio_id);
        }

        res.json({
            message: 'Picture symbol updated successfully'
        });
    })
);


// 8. Delete a picture symbol
router.delete('/symbols/:id', handle(async (req, res) => {
    const symbolId = readId(req.params.id, 'symbol');

    const symbol = await findSymbol(symbolId);

    // Deleting a used symbol would erase student history needed by Module 5
    const used = await query(`
        SELECT symbol_id
        FROM symbol_selection
        WHERE symbol_id = ?

        UNION ALL

        SELECT symbol_id
        FROM activity_option
        WHERE symbol_id = ?

        LIMIT 1
    `, [symbolId, symbolId]);

    if (used.rows.length > 0) {
        throw new RequestError(
            409,
            'This symbol is part of student records or an activity, so it can only be edited'
        );
    }

    const personalised = await query(`
        DELETE FROM personalised_symbol
        WHERE symbol_id = ?
        RETURNING custom_audio_id
    `, [symbolId]);

    await query(`
        DELETE FROM favourite_symbol
        WHERE symbol_id = ?
    `, [symbolId]);

    await query(`
        DELETE FROM picture_symbol
        WHERE symbol_id = ?
    `, [symbolId]);

    await removeFile(symbol.image_path);

    await deleteAudioIfUnused(symbol.audio_id);

    for (const row of personalised.rows) {
        await deleteAudioIfUnused(row.custom_audio_id);
    }

    res.json({
        message: 'Picture symbol deleted successfully'
    });
}));


// 9. Get all audio files and where each one is used
router.get('/audio', handle(async (req, res) => {
    const result = await query(`
        SELECT
            aa.audio_id AS id,
            aa.audio_type AS audioType,
            aa.file_path AS filePath,
            ps.symbol_name AS symbolName,
            st.name AS studentName
        FROM audio_asset aa
        LEFT JOIN personalised_symbol p
            ON p.custom_audio_id = aa.audio_id
        LEFT JOIN student_profile st
            ON st.student_id = p.student_id
        LEFT JOIN picture_symbol ps
            ON ps.audio_id = aa.audio_id
            OR ps.symbol_id = p.symbol_id
        ORDER BY aa.audio_id
    `);

    res.json(result.rows.map(row => ({ ...row })));
}));


// 10. Replace an audio file
router.put(
    '/audio/:id',
    receiveMedia('audio'),
    handle(async (req, res) => {
        const audioId = readId(req.params.id, 'audio');

        const current = await findAudio(audioId);
        const file = getFile(req, 'audio');

        if (!file) {
            throw new RequestError(
                400,
                'Please choose or record an audio file'
            );
        }

        await query(`
            UPDATE audio_asset
            SET
                audio_type = ?,
                file_path = ?,
                duration_sec = NULL
            WHERE audio_id = ?
        `, [
            readAudioType(req.body),
            getPublicPath(file),
            audioId
        ]);

        await removeFile(current.file_path);

        res.json({
            message: 'Audio file replaced successfully'
        });
    })
);


// 11. Delete an audio file
router.delete('/audio/:id', handle(async (req, res) => {
    const audioId = readId(req.params.id, 'audio');

    const current = await findAudio(audioId);

    await query(`
        UPDATE picture_symbol
        SET audio_id = NULL
        WHERE audio_id = ?
    `, [audioId]);

    // Remove a personalisation without a custom label
    await query(`
        DELETE FROM personalised_symbol
        WHERE custom_audio_id = ?
          AND custom_label IS NULL
    `, [audioId]);

    await query(`
        UPDATE personalised_symbol
        SET custom_audio_id = NULL
        WHERE custom_audio_id = ?
    `, [audioId]);

    await deleteAudioIfUnused(audioId);

    // If the audio was removed from the database, remove its file as well
    await removeFile(current.file_path);

    res.json({
        message: 'Audio file deleted successfully'
    });
}));


// 12. Get the personalised symbols of all students
router.get('/personalised', handle(async (req, res) => {
    const result = await query(`
        SELECT
            p.personalisation_id AS id,
            p.student_id AS studentId,
            p.symbol_id AS symbolId,
            p.custom_label AS customLabel,
            aa.file_path AS audioPath
        FROM personalised_symbol p
        LEFT JOIN audio_asset aa
            ON p.custom_audio_id = aa.audio_id
    `);

    res.json(result.rows.map(row => ({ ...row })));
}));


async function findPersonalised(studentId, symbolId) {
    const result = await query(`
        SELECT *
        FROM personalised_symbol
        WHERE student_id = ?
          AND symbol_id = ?
    `, [studentId, symbolId]);

    return result.rows[0];
}


// 13. Create or update one student's version of a symbol
router.put(
    '/personalised/:studentId/:symbolId',
    receiveMedia('audio'),
    handle(async (req, res) => {
        const studentId = readId(req.params.studentId, 'student');
        const symbolId = readId(req.params.symbolId, 'symbol');
        const label = readText(req.body.custom_label) || null;

        await findSymbol(symbolId);

        const student = await query(`
            SELECT student_id
            FROM student_profile
            WHERE student_id = ?
        `, [studentId]);

        if (student.rows.length === 0) {
            throw new RequestError(404, 'Student not found');
        }

        const current = await findPersonalised(studentId, symbolId);

        const currentAudioId = current?.custom_audio_id ?? null;

        const keepsAudio =
            currentAudioId && req.body.remove_audio !== 'true';

        if (!label && !getFile(req, 'audio') && !keepsAudio) {
            throw new RequestError(
                400,
                'Enter a custom label or add custom audio'
            );
        }

        const audioId = await saveFormAudio(req, currentAudioId);

        if (current) {
            await query(`
                UPDATE personalised_symbol
                SET
                    custom_label = ?,
                    custom_audio_id = ?
                WHERE personalisation_id = ?
            `, [
                label,
                audioId,
                current.personalisation_id
            ]);

            if (audioId !== currentAudioId) {
                await deleteAudioIfUnused(currentAudioId);
            }

        } else {
            await query(`
                INSERT INTO personalised_symbol
                    (student_id, symbol_id, custom_label, custom_audio_id)
                VALUES (?, ?, ?, ?)
            `, [
                studentId,
                symbolId,
                label,
                audioId
            ]);
        }

        res.json({
            message: 'Symbol personalised successfully'
        });
    })
);


// 14. Go back to the original symbol for one student
router.delete(
    '/personalised/:studentId/:symbolId',
    handle(async (req, res) => {
        const studentId = readId(req.params.studentId, 'student');
        const symbolId = readId(req.params.symbolId, 'symbol');

        const current = await findPersonalised(studentId, symbolId);

        if (!current) {
            throw new RequestError(
                404,
                'This symbol is not personalised'
            );
        }

        await query(`
            DELETE FROM personalised_symbol
            WHERE personalisation_id = ?
        `, [current.personalisation_id]);

        await deleteAudioIfUnused(current.custom_audio_id);

        res.json({
            message: 'Personalisation removed successfully'
        });
    })
);


module.exports = router;
