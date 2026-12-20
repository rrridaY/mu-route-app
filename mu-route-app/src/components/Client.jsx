import React, { useEffect, useState, useCallback } from "react";
import { MapContainer } from "react-leaflet";
import CustomTileLayer from "./CustomTileLayer";
import { fetchData, fetchRoute } from "../services/api";
import LoadingSpinner from "./LoadingSpinner";
import ErrorMessage from "./ErrorMessage";
import NodeSearch from "./NodeSearch";
import ClientMapNodes from "./ClientMapNodes";
import ClientNaviSelect from "./ClientNaviSelect";
import ClientMapResultEdges from "./ClientMapResultEdges";
import "leaflet/dist/leaflet.css";

const Client = () => {
    // data
    const [nodes, setNodes] = useState({});

    // loading and error
    const [error, setError] = useState(null);
    const [loading, setLoading] = useState(true);

    // map interaction
    const [selectedNode, setSelectedNode] = useState(null);

    // navigation
    const [distNode, setDistNode] = useState(null);
    const [orgNode, setOrgNode] = useState(null);
    const [isNavigating, setIsNavigating] = useState(false);
    const [result, setResult] = useState(null);
    const [showResult, setShowResult] = useState(false);

    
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
    const handleStartNavigation = useCallback(async () => {
        // 二重実行防止
        if (isNavigating) return;

        if (!orgNode || !distNode) {
            alert("開始視点と目的地を選択してください");
            return;
        }

        setIsNavigating(true);
        try {
            const route = await fetchRoute(orgNode, distNode);
            const byId = (items) => Object.fromEntries(items.map((item) => [item.id, item]));
            // 読み込み後に地図が編集されてもずれないように、応答のノードとエッジで描画する
            setResult({
                success: true,
                totalDistance: route.totalDistance,
                edgePath: route.edges.map((edge) => edge.id),
                nodes: byId(route.nodes),
                edges: byId(route.edges),
            });
            setShowResult(true);
        } catch (error) {
            console.error("ナビゲーション失敗:", error);
            alert(error.message);
            setShowResult(false);
            setResult(null);
        } finally {
            setIsNavigating(false);
        }
    }, [orgNode, distNode, isNavigating]);

    useEffect(() => {
        const loadData = async () => {
            try {
                setLoading(true);
                const data = await fetchData();
                setNodes(data.nodes || {});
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
                            <>
                                <div style={{ position: "absolute", top: 10, left: 10, zIndex: 1000 }}>
                                    <ClientNaviSelect 
                                        nodeData={nodes}
                                        distNodeId={distNode}
                                        orgNode={orgNode}
                                        setOrgNode={setOrgNode}
                                        handleStartNavigation={handleStartNavigation}
                                    />
                                </div>
                                {result && showResult && (
                                    <ClientMapResultEdges 
                                        navigationResult={result} 
                                        nodes={result.nodes} 
                                        edges={result.edges} 
                                        mapInstance={null} // 地図インスタンスは必要に応じて渡す
                                    />
                                )}
                            </>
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