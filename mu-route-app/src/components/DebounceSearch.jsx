import React, { useState, useEffect } from 'react';
import { useDebounce } from 'use-debounce';

function DebounceSearch() {
  const [searchTerm, setSearchTerm] = useState('');
  const [results, setResults] = useState([]);
  const [isLoading, setIsLoading] = useState(false);
  
  // 500ms のデバウンス
  const [debouncedSearchTerm] = useDebounce(searchTerm, 500);

  useEffect(() => {
    if (debouncedSearchTerm) {
      setIsLoading(true);
      // API 呼び出しの模擬
      setTimeout(() => {
        setResults([
          `結果1: ${debouncedSearchTerm}`,
          `結果2: ${debouncedSearchTerm}`,
          `結果3: ${debouncedSearchTerm}`
        ]);
        setIsLoading(false);
      }, 300); // 300ms の遅延
    } else {
      setResults([]);
    }
  }, [debouncedSearchTerm]);

  return (
    <div>
      <input
        type="text"
        value={searchTerm}
        onChange={(e) => setSearchTerm(e.target.value)}
        placeholder="検索キーワードを入力..."
      />
      
      {isLoading && <p>検索中...</p>}
      
      <ul>
        {results.map((result, index) => (
          <li key={index}>{result}</li>
        ))}
      </ul>
    </div>
  );
}

export default DebounceSearch;