import './App.css';
import React from 'react';
import { BrowserRouter as Router, Routes, Route, Link } from 'react-router-dom';
import MapEditor from './components/MapEditor.jsx';
import Client from './components/Client.jsx';
import RequireLogin from './components/RequireLogin.jsx';
//demo
import DebounceSearch from './components/DebounceSearch.jsx';

function App() {
  return (
    <Router>
      <div>
        <nav>
          <Link to="/">Home</Link> | 
          <Link to="/map-editor">Map Editor</Link> |
          <Link to="/debounce-search">Debounce Search</Link> |
          <Link to="/client">Client</Link>
        </nav>
        <Routes>
          <Route path="/" element={<div>Home Page</div>} />
          <Route
            path="/map-editor"
            element={
              <RequireLogin>
                {(onSessionExpired) => <MapEditor onSessionExpired={onSessionExpired} />}
              </RequireLogin>
            }
          />
          <Route path="/debounce-search" element={<DebounceSearch />} />
          <Route path="/client" element={<Client />} />
        </Routes>
      </div>
    </Router>
  );
}

export default App;
