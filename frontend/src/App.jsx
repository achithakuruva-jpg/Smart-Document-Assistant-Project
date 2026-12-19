import { useState, useEffect } from 'react'
import { QRCodeSVG } from 'qrcode.react'
import Auth from './Auth'
import './App.css'

const API_BASE = 'http://localhost:8081'
const QR_BASE = 'https://launched-complimentary-atlanta-click.trycloudflare.com'

function App() {
  const [command, setCommand] = useState('')
  const [listening, setListening] = useState(false)
  const [showAuth, setShowAuth] = useState(false)
  const [token, setToken] = useState(localStorage.getItem('token'))

  const [documents, setDocuments] = useState([])
  const [loading, setLoading] = useState(false)

  const [documentName, setDocumentName] = useState('')
  const [documentType, setDocumentType] = useState('')
  const [selectedFile, setSelectedFile] = useState(null)
  const [uploadMessage, setUploadMessage] = useState('')
  const [uploading, setUploading] = useState(false)

  const [matchedDocuments, setMatchedDocuments] = useState([])
  const [searchMessage, setSearchMessage] = useState('')

  const [selectedShareDocumentId, setSelectedShareDocumentId] = useState('')
  const [shareInfo, setShareInfo] = useState(null)
  const [shareMessage, setShareMessage] = useState('')
  const [creatingShare, setCreatingShare] = useState(false)

  const [previewUrl, setPreviewUrl] = useState('')
  const [previewName, setPreviewName] = useState('')
  const [previewType, setPreviewType] = useState('')

  const [pendingAction, setPendingAction] = useState('display')
  const [lastVoiceDocumentId, setLastVoiceDocumentId] = useState('')

  const categories = [
    {
      name: 'Aadhaar Card',
      keywords: ['ఆధార్', 'aadhaar', 'aadhar']
    },
    {
      name: 'PAN Card',
      keywords: ['పాన్ కార్డు', 'పాన్', 'pan card', 'pan']
    },
    {
      name: 'Agricultural Passbook',
      keywords: [
        'వ్యవసాయ పాస్ బుక్',
        'పంట పాస్ బుక్',
        'agricultural passbook',
        'crop passbook',
        'agricultural',
        'crop'
      ]
    },
    {
      name: 'Bank Account Passbook',
      keywords: [
        'bank account passbook',
        'bank passbook',
        'bank account book',
        'బ్యాంక్ పాస్ బుక్',
        'బ్యాంకు పాస్ బుక్',
        'బ్యాంక్ ఖాతా',
        'bank account',
        'passbook',
        'పాస్ బుక్',
        'పాస్‌బుక్'
      ]
    },
    {
      name: 'Property Documents',
      keywords: [
        'property documents',
        'property',
        'house',
        'home',
        'ఇల్లు',
        'ఇంటి పత్రాలు'
      ]
    },
    {
      name: 'Land Registration Documents',
      keywords: [
        'land registration',
        'land document',
        'భూమి',
        'భూమి పత్రాలు'
      ]
    },
    {
      name: 'Driving Licence',
      keywords: [
        'driving licence',
        'driving license',
        'licence',
        'license',
        'డ్రైవింగ్ లైసెన్స్',
        'లైసెన్స్'
      ]
    },
    {
      name: 'Educational Certificates',
      keywords: [
        'educational certificates',
        'education',
        'certificate',
        'marksheet',
        'degree',
        'విద్యా సర్టిఫికెట్లు',
        'సర్టిఫికేట్'
      ]
    },
    {
      name: 'Other Documents',
      keywords: [
        'other documents',
        'other document',
        'ఇతర పత్రాలు'
      ]
    }
  ]

  const isPrintingCommand = (text) => {
    const printingKeywords = [
      'print',
      'printing',
      'xerox',
      'photocopy',
      'copy',
      'ప్రింట్',
      'ప్రింటింగ్',
      'జిరాక్స్ కావాలి',
      'జిరాక్స్ తీయాలి',
      'జిరాక్స్',
      'కాపీ',
      'ప్రింట్ తీయాలి',
      'ప్రింట్ కావాలి',
      'xerox kavali',
      'xerox teeyali',
      'xerox needed'
    ]

    return printingKeywords.some(keyword =>
      text.includes(keyword)
    )
  }

  const handleViewDocument = async (documentId, name) => {
    try {
      setSearchMessage('Opening your document...')
      setLastVoiceDocumentId(String(documentId))

      const response = await fetch(
        `${API_BASE}/api/documents/download/${documentId}`,
        {
          method: 'GET',
          headers: {
            Authorization: `Bearer ${token}`
          }
        }
      )

      if (response.status === 401 || response.status === 403) {
        alert('Your session has expired. Please login again.')
        handleLogout()
        return
      }

      if (!response.ok) {
        throw new Error('Unable to open document.')
      }

      const blob = await response.blob()
      const fileURL = window.URL.createObjectURL(blob)

      if (previewUrl) {
        window.URL.revokeObjectURL(previewUrl)
      }

      setPreviewUrl(fileURL)
      setPreviewName(name || 'Your Document')

      if (blob.type.startsWith('image/')) {
        setPreviewType('image')
      } else {
        setPreviewType('pdf')
      }

      setSearchMessage('Your document is ready.')
    } catch (error) {
      console.error(error)
      setSearchMessage('Unable to open your document.')
    }
  }

  const handleCreateShare = async (documentId) => {
    if (!documentId) {
      setShareMessage('Please select a document first.')
      return
    }

    setCreatingShare(true)
    setShareMessage('Generating your QR code...')
    setShareInfo(null)

    setSelectedShareDocumentId(String(documentId))
    setLastVoiceDocumentId(String(documentId))

    try {
      const response = await fetch(
        `${API_BASE}/api/shares/create/${documentId}`,
        {
          method: 'POST',
          headers: {
            Authorization: `Bearer ${token}`
          }
        }
      )

      const data = await response.json()

      if (response.status === 401 || response.status === 403) {
        handleLogout()
        return
      }

      if (!response.ok) {
        setShareMessage(
          data.message || 'Unable to create sharing link.'
        )
        return
      }

      const shareUrl =
        `${QR_BASE}/api/shares/access/${data.token}`

      setShareInfo({
        shareId: data.shareId,
        url: shareUrl,
        expiresAt: data.expiresAt
      })

      setShareMessage('Your QR code is ready!')

      setTimeout(() => {
        document.getElementById('xerox')?.scrollIntoView({
          behavior: 'smooth'
        })
      }, 300)

    } catch (error) {
      console.error(error)
      setShareMessage('Unable to connect to the server.')
    } finally {
      setCreatingShare(false)
    }
  }

  const processVoiceCommand = async (spokenCommand) => {
    if (!token) {
      setSearchMessage('Please login first.')
      return
    }

    const searchText = spokenCommand.toLowerCase().trim()

    setMatchedDocuments([])
    setSearchMessage('')
    setShareInfo(null)

    if (!searchText) {
      setSearchMessage('Please say a document name.')
      return
    }

    const printingRequested = isPrintingCommand(searchText)

    setPendingAction(printingRequested ? 'print' : 'display')

    if (
      searchText.includes('all documents') ||
      searchText.includes('show documents') ||
      searchText.includes('నా పత్రాలు') ||
      searchText.includes('అన్ని పత్రాలు')
    ) {
      if (documents.length > 0) {
        setMatchedDocuments(documents)
        setSearchMessage('Your uploaded documents:')
      } else {
        setSearchMessage('No documents uploaded yet.')
      }

      return
    }

    const matchingKeywords = categories
      .flatMap(category =>
        category.keywords.map(keyword => ({
          category: category.name,
          keyword: keyword.toLowerCase()
        }))
      )
      .sort((a, b) => b.keyword.length - a.keyword.length)

    const matchedCategory = matchingKeywords.find(item =>
      searchText.includes(item.keyword)
    )

    let results = []

    if (matchedCategory) {
      results = documents.filter(doc =>
        doc.documentType?.toLowerCase() ===
        matchedCategory.category.toLowerCase()
      )
    }

    if (results.length === 0) {
      const cleanedSearchText = searchText
        .replace(
          /xerox kavali|xerox teeyali|xerox needed|xerox|photocopy|printing|print|జిరాక్స్ కావాలి|జిరాక్స్ తీయాలి|జిరాక్స్|ప్రింటింగ్|ప్రింట్ కావాలి|ప్రింట్ తీయాలి|ప్రింట్|కాపీ/g,
          ''
        )
        .trim()

      if (cleanedSearchText) {
        results = documents.filter(doc => {
          const name = doc.documentName?.toLowerCase() || ''
          const type = doc.documentType?.toLowerCase() || ''

          return (
            name.includes(cleanedSearchText) ||
            cleanedSearchText.includes(name) ||
            type.includes(cleanedSearchText)
          )
        })
      }
    }

    if (results.length === 0 && printingRequested && lastVoiceDocumentId) {
      const previousDocument = documents.find(
        doc => String(doc.id) === String(lastVoiceDocumentId)
      )

      if (previousDocument) {
        results = [previousDocument]
      }
    }

    if (results.length === 0) {
      if (printingRequested) {
        setSearchMessage(
          'Please say the document name first, then say Xerox kavali.'
        )
      } else {
        setSearchMessage(
          'Sorry, the requested document was not found.'
        )
      }

      return
    }

    setMatchedDocuments(results)

    if (results.length > 1) {
      setSearchMessage(
        'I found multiple documents. Please select the required document.'
      )
      return
    }

    const selectedDocument = results[0]

    setLastVoiceDocumentId(String(selectedDocument.id))

    if (printingRequested) {
      setSearchMessage(
        `Generating QR code for ${selectedDocument.documentName}...`
      )

      await handleCreateShare(selectedDocument.id)
    } else {
      await handleViewDocument(
        selectedDocument.id,
        selectedDocument.documentName
      )
    }
  }

  const handleDocumentChoice = async (doc) => {
    setLastVoiceDocumentId(String(doc.id))

    if (pendingAction === 'print') {
      await handleCreateShare(doc.id)
    } else {
      await handleViewDocument(doc.id, doc.documentName)
    }
  }

  const startVoiceAssistant = () => {
    const SpeechRecognition =
      window.SpeechRecognition ||
      window.webkitSpeechRecognition

    if (!SpeechRecognition) {
      alert(
        'Voice recognition is not supported. Please use Google Chrome.'
      )
      return
    }

    const recognition = new SpeechRecognition()

    recognition.lang = 'te-IN'
    recognition.continuous = false
    recognition.interimResults = false

    recognition.onstart = () => {
      setListening(true)
    }

    recognition.onresult = (event) => {
      const spokenText = event.results[0][0].transcript

      setCommand(spokenText)
      processVoiceCommand(spokenText)
    }

    recognition.onerror = (event) => {
      console.error(event.error)
      setSearchMessage(
        'Voice recognition failed. Please try again.'
      )
    }

    recognition.onend = () => {
      setListening(false)
    }

    recognition.start()
  }

  const handleLoginSuccess = (userToken) => {
    localStorage.setItem('token', userToken)
    setToken(userToken)
    setShowAuth(false)
  }

  const handleLogout = () => {
    localStorage.removeItem('token')
    setToken(null)
    setDocuments([])
    setMatchedDocuments([])
    setShareInfo(null)
    setShareMessage('')
    setPreviewUrl('')
    setPreviewName('')
    setPreviewType('')
    setLastVoiceDocumentId('')
    setShowAuth(true)
  }

  const fetchDocuments = async () => {
    if (!token) return

    setLoading(true)

    try {
      const response = await fetch(
        `${API_BASE}/api/documents/my-documents`,
        {
          method: 'GET',
          headers: {
            Authorization: `Bearer ${token}`
          }
        }
      )

      if (response.status === 401 || response.status === 403) {
        handleLogout()
        return
      }

      if (!response.ok) {
        throw new Error('Failed to fetch documents')
      }

      const data = await response.json()
      setDocuments(data)

    } catch (error) {
      console.error(error)
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => {
    if (token) {
      fetchDocuments()
    }
  }, [token])

  const handleUpload = async (e) => {
    e.preventDefault()

    if (!documentName || !documentType || !selectedFile) {
      setUploadMessage(
        'Please fill all fields and select a file.'
      )
      return
    }

    const formData = new FormData()

    formData.append('documentName', documentName)
    formData.append('documentType', documentType)
    formData.append('file', selectedFile)

    setUploading(true)
    setUploadMessage('Uploading document...')

    try {
      const response = await fetch(
        `${API_BASE}/api/documents/upload`,
        {
          method: 'POST',
          headers: {
            Authorization: `Bearer ${token}`
          },
          body: formData
        }
      )

      const result = await response.text()

      if (response.status === 401 || response.status === 403) {
        handleLogout()
        return
      }

      if (!response.ok) {
        setUploadMessage(result || 'Document upload failed.')
        return
      }

      setUploadMessage('Document uploaded successfully!')

      setDocumentName('')
      setDocumentType('')
      setSelectedFile(null)

      e.target.reset()

      await fetchDocuments()

    } catch (error) {
      setUploadMessage('Cannot connect to the server.')
    } finally {
      setUploading(false)
    }
  }

  const closePreview = () => {
    if (previewUrl) {
      window.URL.revokeObjectURL(previewUrl)
    }

    setPreviewUrl('')
    setPreviewName('')
    setPreviewType('')
  }

  const handleRevokeShare = async () => {
    if (!shareInfo) return

    try {
      const response = await fetch(
        `${API_BASE}/api/shares/revoke/${shareInfo.shareId}`,
        {
          method: 'DELETE',
          headers: {
            Authorization: `Bearer ${token}`
          }
        }
      )

      const result = await response.text()

      if (response.status === 401 || response.status === 403) {
        handleLogout()
        return
      }

      if (!response.ok) {
        setShareMessage(
          result || 'Unable to revoke sharing access.'
        )
        return
      }

      setShareInfo(null)
      setShareMessage(
        'Sharing access revoked successfully.'
      )

    } catch (error) {
      console.error(error)
      setShareMessage('Unable to connect to the server.')
    }
  }

  if (!token && showAuth) {
    return <Auth onLoginSuccess={handleLoginSuccess} />
  }

  return (
    <div className="app">

      <header className="header">
        <h2>Smart Document Assistant</h2>

        <nav>
          <a href="#home">Home</a>
          <a href="#documents">My Documents</a>
          <a href="#xerox">Xerox Sharing</a>
        </nav>

        {token ? (
          <button
            className="login-btn"
            onClick={handleLogout}
          >
            Logout
          </button>
        ) : (
          <button
            className="login-btn"
            onClick={() => setShowAuth(true)}
          >
            Login / Register
          </button>
        )}
      </header>

      <main>

        <section className="welcome" id="home">
          <h1>Your Documents, Just a Voice Command Away!</h1>

          <p>
            Upload, manage and access your important documents
            easily using voice commands.
          </p>
        </section>

        <section className="voice-section">
          <h2>Voice Assistant</h2>

          <p>
            Speak in Telugu to access or print your documents.
          </p>

          <input
            type="text"
            placeholder="Example: నాకు ఆధార్ కార్డు కావాలి"
            value={command}
            onChange={(e) => setCommand(e.target.value)}
          />

          <button
            className="voice-btn"
            onClick={startVoiceAssistant}
            disabled={listening}
          >
            {listening
              ? '🎤 Listening...'
              : '🎤 Start Voice Assistant'}
          </button>

          <button
            onClick={() => processVoiceCommand(command)}
          >
            Find Document
          </button>

          <p className="command">
            Your command: {command || 'No command entered'}
          </p>

          {searchMessage && (
            <p>{searchMessage}</p>
          )}

          {matchedDocuments.length > 1 && (
            <div className="document-grid">
              {matchedDocuments.map(doc => (
                <div className="document-card" key={doc.id}>
                  <h3>{doc.documentName}</h3>

                  <p>Category: {doc.documentType}</p>

                  <button
                    onClick={() => handleDocumentChoice(doc)}
                    disabled={creatingShare}
                  >
                    {pendingAction === 'print'
                      ? 'Select for Printing'
                      : 'Open Document'}
                  </button>
                </div>
              ))}
            </div>
          )}

        </section>

        {previewUrl && (
          <section className="document-preview">
            <h2>{previewName}</h2>

            <button onClick={closePreview}>
              Close Document
            </button>

            {previewType === 'image' ? (
              <img
                src={previewUrl}
                alt={previewName}
                style={{
                  maxWidth: '100%',
                  height: 'auto',
                  marginTop: '20px'
                }}
              />
            ) : (
              <iframe
                src={previewUrl}
                title={previewName}
                width="100%"
                height="650px"
                style={{
                  border: '1px solid #ccc',
                  marginTop: '20px'
                }}
              />
            )}
          </section>
        )}

        <section className="documents-section" id="documents">
          <h2>My Documents</h2>

          {loading && <p>Loading documents...</p>}

          {!loading && documents.length === 0 && (
            <p>No documents uploaded yet.</p>
          )}

          <div className="document-grid">
            {documents.map(doc => (
              <div className="document-card" key={doc.id}>
                <h3>{doc.documentName}</h3>

                <p>Category: {doc.documentType}</p>

                <p>
                  Uploaded: {
                    new Date(doc.uploadedAt).toLocaleDateString()
                  }
                </p>

                <button
                  onClick={() =>
                    handleViewDocument(doc.id, doc.documentName)
                  }
                >
                  View Document
                </button>
              </div>
            ))}
          </div>
        </section>

        <section className="upload-section">
          <h2>Upload New Document</h2>

          <form onSubmit={handleUpload}>
            <input
              type="text"
              placeholder="Enter document name"
              value={documentName}
              onChange={(e) => setDocumentName(e.target.value)}
              required
            />

            <select
              value={documentType}
              onChange={(e) => setDocumentType(e.target.value)}
              required
            >
              <option value="">Select Document Category</option>
              <option value="Aadhaar Card">Aadhaar Card</option>
              <option value="PAN Card">PAN Card</option>
              <option value="Agricultural Passbook">
                Agricultural Passbook
              </option>
              <option value="Bank Account Passbook">
                Bank Account Passbook
              </option>
              <option value="Property Documents">
                Property Documents
              </option>
              <option value="Land Registration Documents">
                Land Registration Documents
              </option>
              <option value="Driving Licence">
                Driving Licence
              </option>
              <option value="Educational Certificates">
                Educational Certificates
              </option>
              <option value="Other Documents">
                Other Documents
              </option>
            </select>

            <input
              type="file"
              accept=".pdf,.jpg,.jpeg,.png"
              onChange={(e) => setSelectedFile(e.target.files[0])}
              required
            />

            <button
              type="submit"
              disabled={uploading}
            >
              {uploading ? 'Uploading...' : 'Upload Document'}
            </button>
          </form>

          {uploadMessage && <p>{uploadMessage}</p>}
        </section>

        <section className="xerox-section" id="xerox">
          <h2>Safe Xerox Sharing</h2>

          <p>
            Generate a temporary QR code to share a selected
            document with a Xerox shop.
          </p>

          <select
            value={selectedShareDocumentId}
            onChange={(e) => {
              setSelectedShareDocumentId(e.target.value)
              setShareInfo(null)
              setShareMessage('')
            }}
          >
            <option value="">Select Document for Xerox</option>

            {documents.map(doc => (
              <option key={doc.id} value={doc.id}>
                {doc.documentName} - {doc.documentType}
              </option>
            ))}
          </select>

          <button
            onClick={() =>
              handleCreateShare(selectedShareDocumentId)
            }
            disabled={creatingShare || !token}
          >
            {creatingShare ? 'Generating...' : 'Generate QR Code'}
          </button>

          {shareMessage && <p>{shareMessage}</p>}

          {shareInfo && (
            <div className="qr-result">
              <h3>Show this QR code to the Xerox shopkeeper</h3>

              <QRCodeSVG
                value={shareInfo.url}
                size={220}
                level="H"
              />

              <p>This sharing link expires at:</p>

              <p>
                {new Date(shareInfo.expiresAt).toLocaleString()}
              </p>

              <button onClick={handleRevokeShare}>
                Revoke Sharing Access
              </button>
            </div>
          )}

          {!shareInfo && (
            <p className="qr-placeholder">
              QR code will appear here
            </p>
          )}
        </section>

      </main>

      <footer>
        <p>© 2026 Smart Document Assistant</p>
      </footer>

    </div>
  )
}

export default App
