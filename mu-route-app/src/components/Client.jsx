import React, { useEffect, useState } from "react";
import { MapContainer } from "react-leaflet";
import CustomTileLayer from "./CustomTileLayer";
import { fetchData } from "../services/api";
import LoadingSpinner from "./LoadingSpinner";
import ErrorMessage from "./ErrorMessage";
import NodeSearch from "./NodeSearch";
import ClientMapNodes from "./ClientMapNodes";
import "leaflet/dist/leaflet.css";

const Client = () => {
    // data
    const [nodes, setNodes] = useState({});
    const [edges, setEdges] = useState({});

    // loading and error
    const [error, setError] = useState(null);
    const [loading, setLoading] = useState(true);

    // map interaction
    const [selectedNode, setSelectedNode] = useState(null);
    const [isShowNodeInfo, setIsShowNodeInfo] = useState(false);
    
    const Status = {
        SearchMode: 1,
        NaviMode: 2
    };
    const [status, setStatus] = useState(Status.SearchMode);

    const handleNodeClick = (nodeId) => {
        if (nodeId !== selectedNode) {
            setSelectedNode(nodeId);
            setIsShowNodeInfo(true);
        }else {
            setSelectedNode(null);
            setIsShowNodeInfo(false);
        }
    };

    useEffect(() => {
        const loadData = async () => {
            try {
                setLoading(true);
                const data = await fetchData();
                setNodes(data.nodes || {});
                setEdges(data.edges || {});
            } catch (err) {
                console.error('Error loading data:', err);
                setError(err);
            } finally {
                setLoading(false);
            }
        }
        loadData();
    }, []);

    if (loading) return <LoadingSpinner />;
    if (error) return <ErrorMessage error={error} />;

    return (
        <MapContainer 
            center={[34.7432, 136.5243]} 
            zoom={16} 
            minZoom={5}
            maxZoom={24}
            style={{ height: "100vh", width: "100%" }}>
            <CustomTileLayer />
            {(() => {
                switch (status) {
                    case Status.SearchMode:
                        return (
                            <div style={{ position: "absolute", top: 10, left: 10, zIndex: 1000 }}>
                                <NodeSearch 
                                    nodeData={nodes}
                                    setSelectedNode={handleNodeClick}
                                />
                            </div>
                        );
                    case Status.NaviMode:
                        // NaviMode用のUIをここに追加
                        return null;
                    default:
                        return null;
                }
            })()};
            <ClientMapNodes 
                nodes={nodes} 
                selectedNode={selectedNode} 
                onNodeClick={handleNodeClick}
                isShowNodeInfo={isShowNodeInfo}
            />
        </MapContainer>
    );
};

export default Client;