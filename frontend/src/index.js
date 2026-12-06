import React from 'react';
import ReactDOM from 'react-dom/client';
import './App.css';
import Entry from './components/Entry';
import ErrorBoundary from './components/ErrorBoundary';

const root = ReactDOM.createRoot(document.getElementById('root'));
root.render(
  <React.StrictMode>
    <ErrorBoundary>
      <Entry />
    </ErrorBoundary>
  </React.StrictMode>
);
