// // converted_app/frontend/src/components/Chat.jsx
// import React, { useState, useRef } from 'react'
// import axios from 'axios'

// export default function Chat(){
//   const [files, setFiles] = useState([])
//   const [messages, setMessages] = useState([])
//   const [query, setQuery] = useState('')
//   const fileInput = useRef()

//   const onFilesChange = (e) => {
//     setFiles(Array.from(e.target.files))
//   }

//   const send = async () => {
//     if(!query.trim()) return
//     // show user message in UI
//     setMessages(m => [...m, {from:'user', text: query}])

//     const form = new FormData()
//     form.append('user_question', query)
//     files.forEach(f => form.append('files', f))

//     try {
//       console.log('Sending to backend...', { url: 'http://localhost:5000/api/chat', filesCount: files.length })
//       const resp = await axios.post('http://localhost:5000/api/chat', form, {
//         headers: { 'Content-Type': 'multipart/form-data' },
//         timeout: 120000
//       })

//       console.log('Response status:', resp.status, resp.data)
//       const answer = resp.data?.answer || JSON.stringify(resp.data)
//       setMessages(m => [...m, {from:'ai', text: answer}])
//     } catch(err) {
//       // show status / body for easier debugging
//       console.error('Send error:', err)
//       let msg = 'Error: could not reach server'
//       if(err.response){
//         msg = `Error ${err.response.status}: ${err.response.statusText} - ${JSON.stringify(err.response.data)}`
//       } else if(err.request){
//         msg = 'No response received from server (network or CORS issue)'
//       } else {
//         msg = err.message
//       }
//       setMessages(m => [...m, {from:'ai', text: msg}])
//     } finally {
//       setQuery('')
//     }
//   }

//   return (
//     <div className="chat-wrap">
//       <aside className="sidebar">
//         <div>
//           <p><b>Upload files</b></p>
//           <input ref={fileInput} type="file" multiple onChange={onFilesChange}/>
//           <div>
//             {files.map((f,i)=> <div key={i} style={{fontSize:13}}>{f.name}</div>)}
//           </div>
//         </div>
//       </aside>

//       <section className="main">
//         <div className="messages" style={{minHeight:300}}>
//           {messages.length===0 && <div style={{color:'#666'}}>Type a question and press Send.</div>}
//           {messages.map((m,i)=>(
//             <div key={i} style={{
//               background: m.from==='user' ? '#e2ffe9' : '#eef2ff',
//               padding:10,
//               borderRadius:8,
//               margin:'8px 0'
//             }}>
//               <pre style={{margin:0, whiteSpace:'pre-wrap'}}>{m.text}</pre>
//             </div>
//           ))}
//         </div>

//         <div className="composer" style={{display:'flex',gap:8}}>
//           <input
//             value={query}
//             onChange={e => setQuery(e.target.value)}
//             placeholder="Type your question..."
//             onKeyDown={e => {
//                 if (e.key === 'Enter' && !e.shiftKey) {
//                 e.preventDefault();
//                 send();     // call send on Enter
//                 }
//             }}
//             />

//           <button onClick={send} style={{padding:'10px 14px',background:'#009052',color:'#fff',border:'none',borderRadius:6}}>Send</button>
//         </div>
//       </section>
//     </div>
//   )
// }





// import React, { useState, useRef } from 'react'
// import axios from 'axios'

// export default function Chat(){
//   const [files, setFiles] = useState([]) // array of File objects
//   const [messages, setMessages] = useState([])
//   const [query, setQuery] = useState('')
//   const inputRef = useRef()

//   // convert file -> preview object (url + meta)
//   const makePreview = (file) => {
//     const url = URL.createObjectURL(file)
//     return {
//       id: `${file.name}-${file.size}-${file.lastModified}`,
//       file,
//       url,
//       name: file.name,
//       size: file.size,
//       type: file.type
//     }
//   }

//   const onFilesChange = (e) => {
//     const incoming = Array.from(e.target.files || [])
//     const newPreviews = incoming.map(makePreview)
//     // dedupe by id
//     setFiles(prev => {
//       const map = new Map(prev.map(p => [p.id, p]))
//       newPreviews.forEach(p => map.set(p.id, p))
//       return Array.from(map.values())
//     })
//     // reset input so same file can be re-selected if removed
//     e.target.value = null
//   }

//   const removeFile = (id) => {
//     setFiles(prev => {
//       const next = prev.filter(p => p.id !== id)
//       return next
//     })
//   }

//   const clearAllPreviews = () => {
//     // revoke object URLs
//     files.forEach(f => URL.revokeObjectURL(f.url))
//     setFiles([])
//   }

//   const send = async () => {
//     if(!query.trim()) return
//     setMessages(m => [...m, {from:'user', text: query}])

//     const form = new FormData()
//     form.append('user_question', query)
//     files.forEach(p => form.append('files', p.file))

//     try {
//       const resp = await axios.post('http://localhost:5000/api/chat', form, {
//         headers: { 'Content-Type': 'multipart/form-data' },
//         timeout: 120000
//       })
//       const answer = resp.data?.answer || JSON.stringify(resp.data)
//       setMessages(m => [...m, {from:'ai', text: answer}])
//       // keep files or clear depending on UX preference
//       clearAllPreviews()
//     } catch(err) {
//       console.error('Send error', err)
//       let msg = 'Error: could not reach server'
//       if(err.response) msg = `Error ${err.response.status}: ${err.response.statusText}`
//       else if(err.request) msg = 'No response from server (network/CORS?)'
//       setMessages(m => [...m, {from:'ai', text: msg}])
//     } finally {
//       setQuery('')
//     }
//   }

//   return (
//     <div className="chat-wrap">
//       <aside className="sidebar">
//         <div style={{display:'flex', flexDirection:'column', gap:12}}>
//           <div>
//             <label htmlFor="file-input" className="upload-btn">
//               <input
//                 id="file-input"
//                 ref={inputRef}
//                 type="file"
//                 multiple
//                 onChange={onFilesChange}
//                 style={{display:'none'}}
//               />
//               <svg style={{width:18,height:18,marginRight:8}} viewBox="0 0 24 24" fill="none" xmlns="http://www.w3.org/2000/svg">
//                 <path d="M12 3v10" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round"/>
//                 <path d="M5 12l7-7 7 7" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round"/>
//                 <path d="M21 21H3" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round"/>
//               </svg>
//               Upload files
//             </label>
//           </div>

//           <div className="preview-list">
//             {files.length === 0 && <div className="preview-empty">No files uploaded</div>}
//             {files.map(p => (
//               <div key={p.id} className="preview-item">
//                 <div className="preview-thumb">
//                   {p.type.startsWith('image/') ? (
//                     <img src={p.url} alt={p.name} />
//                   ) : (
//                     // simple icon for non-images
//                     <div className="file-icon">{getIconForFilename(p.name)}</div>
//                   )}
//                 </div>
//                 <div className="preview-meta">
//                   <div className="preview-name">{p.name}</div>
//                   <div className="preview-size">{readableFileSize(p.size)}</div>
//                 </div>
//                 <button className="preview-remove" onClick={() => removeFile(p.id)} aria-label={`Remove ${p.name}`}>×</button>
//               </div>
//             ))}
//           </div>

//           <div style={{display:'flex', gap:8}}>
//             <button className="upload-action" onClick={() => inputRef.current?.click()}>Add</button>
//             <button className="upload-action ghost" onClick={() => clearAllPreviews()}>Clear</button>
//           </div>
//         </div>
//       </aside>

//       <section className="main">
//         <div className="messages">
//           {messages.length===0 && <div className="hint">Type a question and press Send. Uploaded files will be sent to the backend for context.</div>}
//           {messages.map((m,idx)=>(
//             <div key={idx} className={`bubble ${m.from==='ai' ? 'ai' : 'user'}`}>
//               <pre style={{margin:0, whiteSpace:'pre-wrap'}}>{m.text}</pre>
//             </div>
//           ))}
//         </div>

//         <div className="composer">
//           <input
//             value={query}
//             onChange={e=>setQuery(e.target.value)}
//             placeholder="Type your question..."
//             onKeyDown={e => {
//               if (e.key === 'Enter' && !e.shiftKey) {
//                 e.preventDefault();
//                 send();
//               }
//             }}
//           />
//           <button onClick={send}>Send</button>
//         </div>
//       </section>
//     </div>
//   )
// }

// /* --- helper functions below are plain JS and local to this file --- */

// function readableFileSize(bytes) {
//   if (bytes === 0) return '0 B'
//   const k = 1024
//   const sizes = ['B', 'KB', 'MB', 'GB']
//   const i = Math.floor(Math.log(bytes) / Math.log(k))
//   return parseFloat((bytes / Math.pow(k, i)).toFixed(2)) + ' ' + sizes[i]
// }

// function getIconForFilename(name) {
//   const ext = (name.split('.').pop() || '').toLowerCase()
//   if (['csv','xls','xlsx','xlsm'].includes(ext)) return '📊'
//   if (['json','jsonl'].includes(ext)) return '🗄️'
//   if (['txt','log'].includes(ext)) return '📄'
//   if (['pdf'].includes(ext)) return '📕'
//   return '📁'
// }




import React, { useState, useRef } from 'react'
import axios from 'axios'

export default function Chat(){
  const [files, setFiles] = useState([]) // {id,file,url,name,size,type}
  const [messages, setMessages] = useState([]) // {from,text,toolTrace?}
  const [query, setQuery] = useState('')
  const fileInput = useRef()

  // --- file preview helpers ---
  const makePreview = (file) => {
    const url = URL.createObjectURL(file)
    return {
      id: `${file.name}-${file.size}-${file.lastModified}`,
      file,
      url,
      name: file.name,
      size: file.size,
      type: file.type
    }
  }

  const onFilesChange = (e) => {
    const incoming = Array.from(e.target.files || [])
    const newPreviews = incoming.map(makePreview)
    setFiles(prev => {
      const map = new Map(prev.map(p => [p.id, p]))
      newPreviews.forEach(p => map.set(p.id, p))
      return Array.from(map.values())
    })
    e.target.value = null
  }

  const removeFile = (id) => {
    setFiles(prev => {
      const target = prev.find(p => p.id === id)
      if (target) URL.revokeObjectURL(target.url)
      return prev.filter(p => p.id !== id)
    })
  }

  const clearAllPreviews = () => {
    files.forEach(f => URL.revokeObjectURL(f.url))
    setFiles([])
  }

  // --- send query to backend ---
  const send = async () => {
    if (!query.trim()) return

    const userMsg = { from: 'user', text: query }
    setMessages(m => [...m, userMsg])

    const form = new FormData()
    form.append('user_question', query)
    files.forEach(p => form.append('files', p.file))

    try {
      const resp = await axios.post('http://localhost:5000/api/chat', form, {
        headers: { 'Content-Type': 'multipart/form-data' },
        timeout: 120000
      })

      const answer = resp.data?.answer || JSON.stringify(resp.data)
      const toolTrace = resp.data?.tool_trace || []

      const aiMsg = { from: 'ai', text: answer, toolTrace }
      setMessages(m => [...m, aiMsg])

      // optional: clear files after send
      clearAllPreviews()
    } catch (err) {
      console.error('Send error:', err)
      let msg = 'Error: could not reach server'
      if (err.response) {
        msg = `Error ${err.response.status}: ${err.response.statusText}`
      } else if (err.request) {
        msg = 'No response from server (network/CORS?)'
      }
      setMessages(m => [...m, { from: 'ai', text: msg }])
    } finally {
      setQuery('')
    }
  }

  // --- helpers for tool trace display ---
  const parseJSONSafe = (str) => {
    try { return JSON.parse(str) } catch (e) { return null }
  }

  const readableFileSize = (bytes) => {
    if (bytes === 0) return '0 B'
    const k = 1024
    const sizes = ['B', 'KB', 'MB', 'GB']
    const i = Math.floor(Math.log(bytes) / Math.log(k))
    return parseFloat((bytes / Math.pow(k, i)).toFixed(2)) + ' ' + sizes[i]
  }

  const getIconForFilename = (name) => {
    const ext = (name.split('.').pop() || '').toLowerCase()
    if (['csv','xls','xlsx','xlsm'].includes(ext)) return '📊'
    if (['json','jsonl'].includes(ext)) return '🗄️'
    if (['txt','log'].includes(ext)) return '📄'
    if (['pdf'].includes(ext)) return '📕'
    return '📁'
  }

  return (
    <div className="chat-wrap">
      <aside className="sidebar">
        <div style={{display:'flex', flexDirection:'column', gap:12}}>
          <div>
            <label htmlFor="file-input" className="upload-btn">
              <input
                id="file-input"
                ref={fileInput}
                type="file"
                multiple
                onChange={onFilesChange}
                style={{display:'none'}}
              />
              <svg style={{width:18,height:18,marginRight:8}} viewBox="0 0 24 24" fill="none" xmlns="http://www.w3.org/2000/svg">
                <path d="M12 3v10" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round"/>
                <path d="M5 12l7-7 7 7" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round"/>
                <path d="M21 21H3" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round"/>
              </svg>
              Upload files
            </label>
          </div>

          <div className="preview-list">
            {files.length === 0 && <div className="preview-empty">No files uploaded</div>}
            {files.map(p => (
              <div key={p.id} className="preview-item">
                <div className="preview-thumb">
                  {p.type.startsWith('image/') ? (
                    <img src={p.url} alt={p.name} />
                  ) : (
                    <div className="file-icon">{getIconForFilename(p.name)}</div>
                  )}
                </div>
                <div className="preview-meta">
                  <div className="preview-name">{p.name}</div>
                  <div className="preview-size">{readableFileSize(p.size)}</div>
                </div>
                <button className="preview-remove" onClick={() => removeFile(p.id)} aria-label={`Remove ${p.name}`}>×</button>
              </div>
            ))}
          </div>

          <div style={{display:'flex', gap:8}}>
            <button className="upload-action" onClick={() => fileInput.current?.click()}>Add</button>
            <button className="upload-action ghost" onClick={clearAllPreviews}>Clear</button>
          </div>
        </div>
      </aside>

      <section className="main">
        <div className="messages">
          {messages.length === 0 && (
            <div className="hint">
              Type a question and press <b>Enter</b> to send.
              <br/>
              Upload files on the left to let the agent use your data.
            </div>
          )}

          {messages.map((m, idx) => {
            const isAI = m.from === 'ai'
            return (
              <div key={idx} className={`bubble ${isAI ? 'ai' : 'user'}`}>
                <pre style={{margin:0, whiteSpace:'pre-wrap'}}>{m.text}</pre>

                {/* Agent steps panel (only for AI messages with toolTrace) */}
                {isAI && m.toolTrace && m.toolTrace.length > 0 && (
                  <div className="agent-steps">
                    <div className="agent-steps-title">Agent steps (RAG tools used)</div>
                    {m.toolTrace.map((step, i) => {
                      const parsedResult = parseJSONSafe(step.result)
                      const parsedArgs = parseJSONSafe(step.rawArgs)
                      const q = parsedArgs?.query || parsedResult?.queryUsed || '(no query found)'
                      const topK = parsedArgs?.top_k || parsedResult?.topK
                      const count = parsedResult?.results?.length ?? 0

                      return (
                        <div key={i} className="agent-step-row">
                          <div className="agent-step-header">
                            <span className="agent-step-badge">Step {step.step}</span>
                            <span className="agent-step-tool">{step.tool}</span>
                          </div>
                          <div className="agent-step-body">
                            <div><b>Search query:</b> {q}</div>
                            {topK && <div><b>Requested top_k:</b> {topK}</div>}
                            <div><b>Chunks retrieved:</b> {count}</div>
                          </div>
                        </div>
                      )
                    })}
                  </div>
                )}
              </div>
            )
          })}
        </div>

        <div className="composer">
          <input
            value={query}
            onChange={e => setQuery(e.target.value)}
            placeholder="Type your question..."
            onKeyDown={e => {
              if (e.key === 'Enter' && !e.shiftKey) {
                e.preventDefault()
                send()
              }
            }}
          />
          <button onClick={send}>Send</button>
        </div>
      </section>
    </div>
  )
}
