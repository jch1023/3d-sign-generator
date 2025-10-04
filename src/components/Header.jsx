import React from 'react'

const Header = ({ onDownload, hasModel }) => {
  const handleHelp = () => {
    alert('도움말:\n\n1. SVG 또는 PDF 파일을 업로드하세요\n2. 크기, 높이, 두께를 조절하세요\n3. 구멍 타입을 선택하세요\n4. STL 파일을 다운로드하세요')
  }

  return (
    <header className="header">
      <h1>🎯 3D 간판 생성기</h1>
      
      <div className="header-buttons">
        <button 
          className="header-button"
          onClick={handleHelp}
        >
          ❓ 도움말
        </button>
        
        <button 
          className="header-button"
          onClick={onDownload}
          disabled={!hasModel}
        >
          📥 STL 다운로드
        </button>
      </div>
    </header>
  )
}

export default Header