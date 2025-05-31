import './App.css';
import React from 'react';
import MapEditor from './components/MapEditor.jsx';

function App() {
  return (
    <div className="App">
      <header className="App-header">
        <h1>Map Editor</h1>
      </header>
      <main>
        <MapEditor />
      </main>
      <footer className="App-footer">
        <p>&copy; 2023 Map Editor</p>
      </footer>


    </div>
  );
}

export default App;
