const express = require('express');
const mongoose = require('mongoose');
const app = express();

app.use(express.json());

mongoose.connect('mongodb://mongodb:27017/securepaste')
  .then(() => console.log("Connection successful"))
  .catch(err => console.error("Connection failed:", err));

const PasteSchema = new mongoose.Schema({
  pasteId: { type: String, required: true, unique: true },
  content: { type: String, required: true },
  burn: { type: Boolean, default: false },
  expireAt: { 
    type: Date, 
    index: { expires: 0 }
  }
});

const Paste = mongoose.model('Paste', PasteSchema);

app.post('/api/save', async (req, res) => {
  try {
    const { content, burn, expiry } = req.body;
    const id = Math.random().toString(36).substring(7);

    let expirationDate = null;
    if (expiry) {
      expirationDate = new Date(Date.now() + expiry * 60 * 1000);
    }

    const newPaste = new Paste({
      pasteId: id,
      content: content,
      burn: burn || false,
      expireAt: expirationDate
    });

    await newPaste.save();
    res.status(201).json({ id, message: "Saved successfully" });
  } catch (error) {
    res.status(500).json({ error: "Failed to save" });
  }
});


app.get('/api/get/:id', async (req, res) => {
  try {
    const id = req.params.id;
    const paste = await Paste.findOne({ pasteId: id });

    if (!paste) {
      return res.status(404).json({ error: "Not found or expired" });
    }

    if (paste.burn) {
      await Paste.deleteOne({ pasteId: id });
    }

    res.json({ content: paste.content });
  } catch (error) {
    res.status(500).json({ error: "Error" });
  }
});

app.listen(3000, () => console.log("Server running on port 3000"));