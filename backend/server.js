const express = require('express');
const fs = require('fs');
const path = require('path');
const cors = require('cors');
const { validateMapData } = require('./validation');
const { deleteNode } = require('./mapOperations');
const app = express();
const port = 3001;


app.use(cors());
app.use(express.json());

//path 
const dataPath = path.join(__dirname, 'data','mapdata.json');

// data GET request 
app.get('/api/data', (req, res) => {
    console.log('data GET request received');
    try {
        // file not exist
        if (!fs.existsSync(dataPath)) {
            console.error('Data file does not exist:', dataPath);
            return res.status(404).json({ error: 'Data file not found' });
        }

        // read data
        const data = fs.readFileSync(dataPath, 'utf8');

        // parse data
        const jsonData = JSON.parse(data);
        res.json(jsonData);
        console.log('Data sent successfully');
    } catch (error) {
        console.error('Error reading data file:', error);
        res.status(500).json({ error: 'Internal server error' });
    }
});

// data POST request
app.post('/api/data', (req, res) => {
    console.log('data POST request received');
    try {
        const data = req.body;
        // Validate data
        const { errors, warnings } = validateMapData(data);
        if (errors.length > 0) {
            console.error('Invalid map data:', errors);
            return res.status(422).json({ error: 'Validation failed', details: errors });
        }

        // Write data to file
        fs.writeFileSync(dataPath, JSON.stringify(data, null, 2), 'utf8');
        console.log('Data saved successfully');
        res.status(201).json({ message: 'Data saved successfully', warnings });
    } catch (error) {
        console.error('Error saving data:', error);
        res.status(500).json({ error: 'Internal server error' });
    }
});

// node DELETE request (つながっているエッジも削除する)
app.delete('/api/nodes/:id', (req, res) => {
    console.log('node DELETE request received');
    try {
        const data = JSON.parse(fs.readFileSync(dataPath, 'utf8'));
        const updated = deleteNode(data, req.params.id);
        if (!updated) {
            return res.status(404).json({ error: 'Node not found' });
        }

        fs.writeFileSync(dataPath, JSON.stringify(updated, null, 2), 'utf8');
        res.status(204).end();
    } catch (error) {
        console.error('Error deleting node:', error);
        res.status(500).json({ error: 'Internal server error' });
    }
});

// error handler (壊れた JSON など、ルートに届く前のエラー)
app.use((error, req, res, next) => {
    console.error('Request error:', error.message);
    const status = error.status || 500;
    res.status(status).json({
        error: status === 400 ? 'Invalid JSON' : status < 500 ? error.message : 'Internal server error',
    });
});

// Start the server
app.listen(port, () => {
    console.log(`Server is running on http://localhost:${port}`);
});