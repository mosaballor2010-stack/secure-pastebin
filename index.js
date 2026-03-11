const express = require('express');
const mongoose = require('mongoose');
const path = require('path');

const app = express();
const PORT = 3000;

app.use(express.json());
app.use(express.static(path.join(__dirname, 'public')));

async function startDatabase() {
    try {
        await mongoose.connect('mongodb://db_storage:27017/securepaste');
        console.log(" Connection established with the storage engine.");
    } catch (err) {
        console.error(" Database connection error:", err.message);
        process.exit(1); 
    }
}
startDatabase();

const recordSchema = new mongoose.Schema({
    uid: { type: String, required: true, unique: true },
    val: { type: String, required: true },
    isBurn: { type: Boolean, default: false },
    endsAt: { type: Date, index: { expires: 0 }, default: null }
});

const Record = mongoose.model('Record', recordSchema);

function createRandomID(length = 6) {
    const charset = 'abcdefghijklmnopqrstuvwxyz0123456789';
    let result = '';
    for (let i = 0; i < length; i++) {
        result += charset.charAt(Math.floor(Math.random() * charset.length));
    }
    return result;
}

function parseExpiration(seconds) {
    if (!seconds || isNaN(seconds) || parseInt(seconds) <= 0) return null;
    return new Date(Date.now() + parseInt(seconds) * 1000);
}


async function performSave(data) {
    const code = createRandomID();
    const expiration = parseExpiration(data.expiry);

    const entry = new Record({
        uid: code,
        val: data.content,
        isBurn: data.burn === true,
        endsAt: expiration
    });

    await entry.save();
    return code;
}

async function performFetch(id) {
    const doc = await Record.findOne({
        uid: id,
        $or: [
            { endsAt: null },
            { endsAt: { $gt: new Date() } }
        ]
    });

    if (!doc) return null;

    if (doc.isBurn) {
        await Record.deleteOne({ uid: id });
    }

    return doc.val;
}


app.post('/api/save', async (req, res) => {
    try {
        const noteId = await performSave(req.body);
        res.status(201).json({ id: noteId });
    } catch (err) {
        console.error("Save Error:", err);
        res.status(500).json({ error: "Storage failure" });
    }
});

app.get('/api/get/:id', async (req, res) => {
    try {
        const content = await performFetch(req.params.id);
        if (!content) return res.status(404).json({ error: "Link expired or invalid" });
        res.json({ content });
    } catch (err) {
        console.error("Fetch Error:", err);
        res.status(500).json({ error: "Fetch failure" });
    }
});


app.get(new RegExp('.*'), (req, res) => {
    res.sendFile(path.join(__dirname, 'public', 'index.html'));
});

app.listen(PORT, '0.0.0.0', () => {
    console.log(` Vault server is live and reachable on http://192.168.1.196:${PORT}`);
});