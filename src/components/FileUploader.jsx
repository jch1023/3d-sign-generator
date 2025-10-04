import React, { useRef, useState } from 'react'

const FileUploader = ({ onFileUpload, fileName, error }) => {
  const fileInputRef = useRef(null)
  const [dragOver, setDragOver] = useState(false)

  const handleFileSelect = (file) => {
    if (!file) return

    // 파일 형식 검사
    const validTypes = ['.svg', '.pdf']
    const fileExtension = '.' + file.name.split('.').pop().toLowerCase()
    
    if (!validTypes.includes(fileExtension)) {
      alert('⚠️ SVG 또는 PDF 파일만 업로드 가능합니다')
      return
    }

    // 파일 크기 검사 (10MB 제한)
    if (file.size > 10 * 1024 * 1024) {
      alert('❌ 파일 크기가 너무 큽니다 (10MB 제한)')
      return
    }

    onFileUpload(file)
  }

  const handleClick = () => {
    fileInputRef.current?.click()
  }

  const handleFileChange = (e) => {
    const file = e.target.files[0]
    handleFileSelect(file)
  }

  const handleDragOver = (e) => {
    e.preventDefault()
    setDragOver(true)
  }

  const handleDragLeave = (e) => {
    e.preventDefault()
    setDragOver(false)
  }

  const handleDrop = (e) => {
    e.preventDefault()
    setDragOver(false)
    
    const file = e.dataTransfer.files[0]
    handleFileSelect(file)
  }

  return (
    <div>
      <div 
        className={`file-upload ${dragOver ? 'dragover' : ''}`}
        onClick={handleClick}
        onDragOver={handleDragOver}
        onDragLeave={handleDragLeave}
        onDrop={handleDrop}
      >
        <input
          ref={fileInputRef}
          type="file"
          accept=".svg,.pdf"
          onChange={handleFileChange}
        />
        
        <div className="upload-icon">
          {fileName ? '📄' : '📁'}
        </div>
        
        <div className="upload-text">
          {fileName ? (
            <>
              <strong>{fileName}</strong>
              <br />
              클릭하여 다른 파일 선택
            </>
          ) : (
            <>
              SVG 또는 PDF 파일을 업로드하세요
              <br />
              클릭하거나 드래그 앤 드롭
            </>
          )}
        </div>
      </div>
      
      {error && (
        <div className="error-message" style={{ marginTop: '10px' }}>
          {error}
        </div>
      )}
    </div>
  )
}

export default FileUploader