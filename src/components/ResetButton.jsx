import React from 'react'

const ResetButton = ({ onReset }) => {
  const handleReset = () => {
    if (confirm('모든 설정을 초기화하시겠습니까?')) {
      onReset()
    }
  }

  return (
    <button 
      className="btn btn-secondary"
      onClick={handleReset}
      style={{ marginTop: '10px' }}
    >
      🔄 초기화
    </button>
  )
}

export default ResetButton