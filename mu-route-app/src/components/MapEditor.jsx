import React, { useEffect, useState } from "react";
import { fetchData, saveData } from "../services/api";
import NodeForm from "./NodeForm";
import EdgeForm from "./EdgeForm";
import NodeList from "./NodeList";
import EdgeList from "./EdgeList";
import LoadingSpinner from "./LoadingSpinner";
import ErrorMessage from "./ErrorMessage";

const MapEditor = () => {
    // data
    const [nodes, setNodes] = useState({});
    const [edges, setEdges] = useState({});
    const [metadata, setMetadata] = useState({});

    // loading and error
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState(null);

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
                setError(error);
                setLoading(false);
            }
        };
        loadData();
    }, []);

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

    const handleAddNode = (newNode) => {
        if (isNaN(parseFloat(newNode.latitude)) || isNaN(parseFloat(newNode.longitude))) {
            console.error("Invalid latitude or longitude");
            return;
        }
        
        const tempNode = {
            name: newNode.name,
            latitude: parseFloat(newNode.latitude),
            longitude: parseFloat(newNode.longitude),
            entrance: newNode.entrance,
        };
        setNodes((prevNodes) => ({ ...prevNodes, [metadata.nextnodeid]: tempNode }));
        setMetadata((prevMetadata) => ({ ...prevMetadata, nextnodeid: prevMetadata.nextnodeid + 1 }));
    };

    const handleAddEdge = (newEdge) => {
        if (!newEdge.start || !newEdge.end) {
            console.error("Start and end nodes must be specified");
            return;
        }
        if (newEdge.start === newEdge.end) {
            console.error("Start and end nodes cannot be the same");
            return;
        }
        if (Object.values(edges).some(edge =>
            (edge.start === newEdge.start && edge.end === newEdge.end) ||
            (edge.start === newEdge.end && edge.end === newEdge.start)
        )) {
            console.error("Edge already exists between these nodes");
            return;
        }
        
        const tempEdge = {
            name: newEdge.name || "",
            start: newEdge.start,
            end: newEdge.end,
        };
        setEdges((prevEdges) => ({ ...prevEdges, [metadata.nextedgeid]: tempEdge }));
        setMetadata((prevMetadata) => ({ ...prevMetadata, nextedgeid: prevMetadata.nextedgeid + 1 }));
    };

    const handleDeleteNode = (nodeId) => {
        if (!nodes[nodeId]) {
            console.warn(`Node ${nodeId} does not exist.`);
            return;
        }
        console.log(`Deleting node ${nodeId} and its connected edges...`);
        
        // Delete node
        setNodes((prevNodes) => {
            const newNodes = { ...prevNodes };
            delete newNodes[nodeId];
            return newNodes;
        });
        
        // Delete connected edges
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
    };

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
    };

    if (loading) {
        return <LoadingSpinner />;
    }
    
    if (error) {
        return <ErrorMessage error={error} />;
    }

    return (
        <div>
            <h1>Map Editor</h1>
            
            <NodeForm onAddNode={handleAddNode} />
            <EdgeForm onAddEdge={handleAddEdge} />
            
            <NodeList 
                nodes={nodes} 
                onDeleteNode={handleDeleteNode} 
            />
            
            <EdgeList 
                edges={edges} 
                onDeleteEdge={handleDeleteEdge} 
            />
            
            <button onClick={handleSave}>変更を適用</button>
        </div>
    );
};

export default MapEditor;