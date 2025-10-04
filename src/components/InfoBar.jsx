import React from 'react'

const InfoBar = ({ dimensions, size, height }) => {
  const formatDimensions = () => {
    if (dimensions.width === 0 && dimensions.height === 0) {
      return `크기: ${size}mm | 높이: ${height}mm`
    }
    return `크기: ${dimensions.width.toFixed(1)}×${dimensions.height.toFixed(1)}mm | 높이: ${height}mm`
  }

  return (
    <div className="info-bar">
      <span>📐 {formatDimensions()}</span>
      <span>🎯 3D 간판 생성기 v1.0</span>
    </div>
  )
}

export default InfoBar