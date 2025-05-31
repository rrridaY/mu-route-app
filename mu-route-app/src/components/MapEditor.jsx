import React,{use, useEffect,useState} from "react";
import { fetchData,saveData } from "../services/api";

const MapEditor = () => {
    // data
    const [nodes, setNodes] = useState({});
    const [edges, setEdges] = useState({});
    const [metadata, setMetadata] = useState({});

    // loading and error
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState(null);

    // new node ,edge
    const [newNode, setNewNode] = useState({name: '', latitude: '', longitude: '', entrance: false});
    const [newEdge, setNewEdge] = useState({name: '', start: '', end: ''});




    useEffect(() => {
        const loadData = async () => {
            try {
                const fetcheddata = await fetchData();
                console.log('Fetched data:', fetcheddata);
                setNodes(fetcheddata.nodes || {});
                setEdges(fetcheddata.edges || {});
                setMetadata(fetcheddata.metadata || {});
                setLoading(false);
            } catch (error) {
                console.error('Error loading data:', error);
            }
        };
        loadData();
    },[]);

    const handleSave = async () => {
        try {
            const dataToSave = { nodes: nodes, edges: edges, metadata: metadata };
            console.log('Data to save:', dataToSave);
            const response = await saveData(dataToSave);
            console.log('Save response:', response);
        } catch (error) {
            console.error('Error saving data:', error);
        }
    };


    const handleAddNode = async () => {
        if (isNaN(parseFloat(newNode.latitude)) || isNaN(parseFloat(newNode.longitude))) {
            console.error("Invalid latitude or longitude");
        }
        else {
            const tempNode = {
                name: newNode.name,
                latitude: parseFloat(newNode.latitude),
                longitude: parseFloat(newNode.longitude),
                entrance: newNode.entrance,
            };
            setNodes((prevNodes) => ({ ...prevNodes, [metadata.nextnodeid]: tempNode }));
            setMetadata((prevMetadata) => ({ ...prevMetadata, nextnodeid: prevMetadata.nextnodeid + 1 }));
        }
        setNewNode({name: '', latitude: '', longitude: '', entrance: false}); // Reset new node input
    }

    const handleAddEdge = async () => {
        if (!newEdge.start || !newEdge.end){
            console.error("Start and end nodes must be specified");
        }
        else if (newEdge.start === newEdge.end){
            console.error("Start and end nodes cannot be the same");
        }
        else if (Object.values(edges).some(edge =>
            (edge.start === newEdge.start && edge.end === newEdge.end) ||
            (edge.start === newEdge.end && edge.end === newEdge.start)
        )) {
            console.error("Edge already exists between these nodes");
        }
        else {
            const tempEdge = {
                name: newEdge.name || "",
                start: newEdge.start,
                end: newEdge.end,
            };
            setEdges((prevEdges) => ({ ...prevEdges, [metadata.nextedgeid]: tempEdge }));
            setMetadata((prevMetadata) => ({ ...prevMetadata, nextedgeid: prevMetadata.nextedgeid + 1 }));
        }
        setNewEdge({name: '', start: '', end: ''}); // Reset new edge input
    }

    const handleDeleteNode = (nodeId) => {
        if (!nodes[nodeId]) {
            console.warn(`Node ${nodeId} does not exist.`);
            return;
        }
        console.log(`Deleting node ${nodeId} and its connected edges...`);
        // node
        setNodes((prevNodes) => {
            const newNodes = { ...prevNodes };
            delete newNodes[nodeId];
            return newNodes;
        });
        // edges
        setEdges((prevEdges) => {
            const newEdges = { ...prevEdges };
            Object.keys(newEdges).forEach(edgeId => {
                if (newEdges[edgeId].start === nodeId || newEdges[edgeId].end === nodeId) {
                    delete newEdges[edgeId];
                    console.log(`Edge ${edgeId} deleted (connection: ${nodeId})`);
                }
            });
            return newEdges;
        });
    }

    const handleDeleteEdge = (edgeId) => {
        if (!edges[edgeId]) {
            console.warn(`Edge ${edgeId} does not exist.`);
            return;
        }
        console.log(`Deleting edge ${edgeId}...`);
        setEdges((prevEdges) => {
            const newEdges = { ...prevEdges };
            delete newEdges[edgeId];
            return newEdges;
        });
    }

    if (loading) {
        return <div>Loading...</div>;
    }
    if (error) {
        return <div>Error: {error.message}</div>;
    }
    return (
        <div>
            <h1>Map Editor</h1>
            <div>
                <h2>Add Node</h2>
                <input type="text" placeholder="Name" value={newNode.name} onChange={(e) => setNewNode({...newNode, name: e.target.value})} />
                <input type="number" placeholder="Latitude" value={newNode.latitude} onChange={(e) => setNewNode({...newNode, latitude: e.target.value})} />
                <input type="number" placeholder="Longitude" value={newNode.longitude} onChange={(e) => setNewNode({...newNode, longitude: e.target.value})} />
                <label>
                    Entrance:
                    <input type="checkbox" checked={newNode.entrance} onChange={(e) => setNewNode({...newNode, entrance: e.target.checked})} />
                </label>
                <button onClick={handleAddNode}>Add Node</button>
            </div>

            <div>
                <h2>Add Edge</h2>
                <input type="text" placeholder="Name" value={newEdge.name} onChange={(e) => setNewEdge({...newEdge, name: e.target.value})} />
                <input type="text" placeholder="Start Node ID" value={newEdge.start} onChange={(e) => setNewEdge({...newEdge, start: e.target.value})} />
                <input type="text" placeholder="End Node ID" value={newEdge.end} onChange={(e) => setNewEdge({...newEdge, end: e.target.value})} />
                <button onClick={handleAddEdge}>Add Edge</button>
            </div>

            <div>
                <h2>Nodes</h2>
                {Object.keys(nodes).map(nodeId => (
                    <div key={nodeId}>
                        {nodeId}: {nodes[nodeId].name} ({nodes[nodeId].latitude}, {nodes[nodeId].longitude})
                        {nodes[nodeId].entrance && " (Entrance)"}
                        <button onClick={() => handleDeleteNode(nodeId)}>Delete Node</button>
                    </div>
                ))}
            </div>

            <div>
                <h2>Edges</h2>
                {Object.keys(edges).map(edgeId => (
                    <div key={edgeId}>
                        {edgeId}: {edges[edgeId].name} (Start: {edges[edgeId].start}, End: {edges[edgeId].end})
                        <button onClick={() => handleDeleteEdge(edgeId)}>Delete Edge</button>
                    </div>
                ))}
            </div>
            <button onClick={handleSave}>変更を適用</button>
        </div>
    );


};
export default MapEditor;