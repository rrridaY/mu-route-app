import React, { useEffect, useState } from "react";
import { MapContainer } from "react-leaflet";
import CustomTileLayer from "./CustomTileLayer";
import { fetchData } from "../services/api";
import LoadingSpinner from "./LoadingSpinner";
import ErrorMessage from "./ErrorMessage";
import "leaflet/dist/leaflet.css";

const Client = () => {
    const [data, setData] = useState(null);
    const [error, setError] = useState(null);
    const [loading, setLoading] = useState(true);

    useEffect(() => {
        const fetchMapData = async () => {
            try {
                const result = await fetchData();
                setData(result);
            } catch (err) {
                setError(err);
            } finally {
                setLoading(false);
            }
        };

        fetchMapData();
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
            {/* Render nodes and edges here using data */}
        </MapContainer>
    );
};

export default Client;