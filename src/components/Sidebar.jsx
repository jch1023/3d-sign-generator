import React from 'react'
import FileUploader from './FileUploader'
import SizeControl from './SizeControl'
import HeightControl from './HeightControl'
import ThicknessControl from './ThicknessControl'
import HoleTypeSelector from './HoleTypeSelector'
import ResetButton from './ResetButton'

const Sidebar = ({ appState, onFileUpload, onSettingChange, onGenerate }) => {
  const handleReset = () => {
    onSettingChange('file', null)
    onSettingChange('fileName', '')
    onSettingChange('model', null)
    onSettingChange('error', null)
    onSettingChange('size', 70)
    onSettingChange('height', 30)
    onSettingChange('thickness', 1.2)
    onSettingChange('holeType', 'circle')
  }

  return (
    <div className="sidebar">
      <div className="control-section">
        <h3>📁 파일 업로드</h3>
        <FileUploader 
          onFileUpload={onFileUpload}
          fileName={appState.fileName}
          error={appState.error}
        />
      </div>

      <div className="control-section">
        <h3>📏 크기 조절</h3>
        <SizeControl
          value={appState.size}
          onChange={(value) => onSettingChange('size', value)}
        />
      </div>

      <div className="control-section">
        <h3>📐 높이 조절</h3>
        <HeightControl
          value={appState.height}
          onChange={(value) => onSettingChange('height', value)}
        />
      </div>

      <div className="control-section">
        <h3>🧱 두께 조절</h3>
        <ThicknessControl
          value={appState.thickness}
          onChange={(value) => onSettingChange('thickness', value)}
        />
      </div>

      <div className="control-section">
        <h3>🕳️ 구멍 타입</h3>
        <HoleTypeSelector
          value={appState.holeType}
          onChange={(value) => onSettingChange('holeType', value)}
        />
      </div>

      <div className="control-section">
        {appState.file && (
          <button 
            className="btn"
            onClick={onGenerate}
            disabled={appState.isGenerating}
          >
            {appState.isGenerating ? '생성 중...' : '🔨 3D 모델 생성'}
          </button>
        )}
        
        <ResetButton onReset={handleReset} />
      </div>
    </div>
  )
}

export default Sidebar