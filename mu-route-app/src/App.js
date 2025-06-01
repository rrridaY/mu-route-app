import './App.css';
import React from 'react';
import { BrowserRouter as Router, Routes, Route, Link } from 'react-router-dom';
import MapEditor from './components/MapEditor.jsx';
import DebounceSearch from './components/DebounceSearch.jsx';

function App() {
  return (
    <Router>
      <div>
        <nav>
          <Link to="/">Home</Link> | 
          <Link to="/map-editor">Map Editor</Link> |
          <Link to="/debounce-search">Debounce Search</Link>
        </nav>
        <Routes>
          <Route path="/" element={<div>Home Page</div>} />
          <Route path="/map-editor" element={<MapEditor />} />
          <Route path="/debounce-search" element={<DebounceSearch />} />

        </Routes>
      </div>
    </Router>
  );
}

export default App;
