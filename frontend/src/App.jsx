import React from 'react'
import Chat from './components/Chat'

export default function App(){
  return (
    <div className="page-container">

      <header className="top-bar">
        <img src="zerozeta.png" alt="logo" className="company-logo" />

        <div className="header-banner">
          <h1>Automotive AI Agent</h1>
        </div>
      </header>

      <main className="main-content">
        <Chat />
      </main>

    </div>
  )
}
