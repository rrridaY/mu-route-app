import React, { useEffect, useState } from "react";
import { MapContainer } from "react-leaflet";
import CustomTileLayer from "./CustomTileLayer";
import { fetchData } from "../services/api";
import LoadingSpinner from "./LoadingSpinner";
import ErrorMessage from "./ErrorMessage";
import NodeSearch from "./NodeSearch";
import ClientMapNodes from "./ClientMapNodes";
import ClientNaviSelect from "./ClientNaviSelect";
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

    // navigation
    const [distNode, setDistNode] = useState(null);
    const [orgNode, setOrgNode] = useState(null);

    
    const Status = {
        SearchMode: 1,
        NaviMode: 2
    };
    const [status, setStatus] = useState(Status.SearchMode);

    const handleNodeClick = (nodeId) => {
        setSelectedNode(nodeId);
        console.log("ノードが選択されました:", nodeId);
    };

    // 目的地ノードを設定する関数
    const handleNaviButtonClick = () => {
        if (selectedNode) {
            setDistNode(selectedNode);
            // console.log("目的地ノードが設定されました:", selectedNode);
            setOrgNode(null);
            setStatus(Status.NaviMode);
        } else {
            alert("ノードを選択してください");
        }
    }

    // 目的地と開始視点を基にナビゲーションを開始する関数
    const handleStartNavigation = () => {
        if (orgNode && distNode) {
            console.log("ナビゲーション開始:");
            console.log("開始視点ノード:", orgNode);
            console.log("目的地ノード:", distNode);
            // ナビゲーション開始のロジックをここに追加
        } else {
            alert("開始視点と目的地を選択してください");
        }
    }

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
                        return (
                            <div style={{ position: "absolute", top: 10, left: 10, zIndex: 1000 }}>
                                <ClientNaviSelect 
                                    nodeData={nodes}
                                    distNodeId={distNode}
                                    orgNode={orgNode}
                                    setOrgNode={setOrgNode}
                                    handleStartNavigation={handleStartNavigation}
                                />
                            </div>
                                
                        );
                    default:
                        return null;
                }
            })()};
            <ClientMapNodes 
                nodes={nodes} 
                selectedNode={selectedNode} 
                onNodeClick={handleNodeClick}
                onNaviButtonClick={handleNaviButtonClick}
            />
        </MapContainer>
    );
};

export default Client;