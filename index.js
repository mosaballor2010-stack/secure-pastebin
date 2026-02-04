const express = require('express');
const mongoose = require('mongoose');
const app = express();

app.use(express.json());

mongoose.connect('mongodb://mongodb:27017/securepaste')
  .then(() => console.log("Connection successful"))
  .catch(err => console.error("Connection failed:", err));


  app.post('/api/save', async (req, res) => {
    try {
        const { content, burn } = req.body;
        const id = Math.random().toString(36).substring(7);

        const newPaste = new Paste({
            pasteId: id,
            content: content,
            burn: burn || false
        });

        await newPaste.save();
        
        res.status(201).json({ 
            success: true, 
            id: id, 
            message: "Text saved successfully" 
        });
    } catch (error) {
        res.status(500).json({ error: "Failed to save the text" });
    }
});


app.listen(3000, () => {
    console.log('Server is running on port 3000');
});

const PasteSchema = new mongoose.Schema({
  pasteId: { type: String, required: true, unique: true },
  content: { type: String, required: true },
  burn: { type: Boolean, default: false },
  createdAt: { type: Date, default: Date.now }
});

const Paste = mongoose.model('Paste', PasteSchema);
