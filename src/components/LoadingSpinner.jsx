import React from 'react'

const LoadingSpinner = () => {
  return (
    <div className="loading-overlay">
      <div style={{ textAlign: 'center' }}>
        <div className="spinner"></div>
        <p style={{ marginTop: '10px', color: 'var(--text-secondary)' }}>
          3D 모델 생성 중...
        </p>
      </div>
    </div>
  )
}

export default LoadingSpinner