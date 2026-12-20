const express = require('express');
const fs = require('fs');
const path = require('path');
const cors = require('cors');
const { validateMapData } = require('./validation');
const operations = require('./mapOperations');
const app = express();
const port = process.env.PORT || 3001;


app.use(cors());
app.use(express.json());

//path 
const dataPath = process.env.DATA_PATH || path.join(__dirname, 'data','mapdata.json');

const readData = () => JSON.parse(fs.readFileSync(dataPath, 'utf8'));
const writeData = (data) => fs.writeFileSync(dataPath, JSON.stringify(data, null, 2), 'utf8');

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

// nodes / edges の REST API
const registerResource = (name, { create, update, remove }) => {
    const base = `/api/${name}`;

    app.get(base, (req, res) => {
        res.json(readData()[name]);
    });

    app.post(base, (req, res) => {
        const { data, id, item } = create(readData(), req.body);
        writeData(data);
        res.status(201).location(`${base}/${id}`).json({ id, ...item });
    });

    app.patch(`${base}/:id`, (req, res) => {
        const { data, id, item } = update(readData(), req.params.id, req.body);
        writeData(data);
        res.json({ id, ...item });
    });

    app.delete(`${base}/:id`, (req, res) => {
        writeData(remove(readData(), req.params.id));
        res.status(204).end();
    });
};

registerResource('nodes', {
    create: operations.createNode,
    update: operations.updateNode,
    remove: operations.deleteNode,
});
registerResource('edges', {
    create: operations.createEdge,
    update: operations.updateEdge,
    remove: operations.deleteEdge,
});

// error handler (操作のエラー、壊れた JSON、想定外の例外)
app.use((error, req, res, next) => {
    console.error('Request error:', error.message);
    if (error instanceof operations.OperationError) {
        return res.status(error.status).json({ error: error.message, details: error.details });
    }
    const status = error.status || 500;
    res.status(status).json({
        error: error.type === 'entity.parse.failed' ? 'Invalid JSON' : status < 500 ? error.message : 'Internal server error',
    });
});

// Start the server (テストから読み込むときは起動しない)
if (require.main === module) {
    app.listen(port, () => {
        console.log(`Server is running on http://localhost:${port}`);
    });
}

module.exports = app;
