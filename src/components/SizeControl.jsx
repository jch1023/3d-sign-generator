import React from 'react'

const SizeControl = ({ value, onChange }) => {
  const handleChange = (e) => {
    onChange(parseInt(e.target.value))
  }

  return (
    <div className="slider-control">
      <label>크기: {value}mm</label>
      <div className="slider-wrapper">
        <input
          type="range"
          min="40"
          max="100"
          step="5"
          value={value}
          onChange={handleChange}
          className="slider"
        />
        <span className="slider-value">{value}mm</span>
      </div>
      <small style={{ color: 'var(--text-secondary)', fontSize: '0.8rem' }}>
        긴 변 기준 (40~100mm)
      </small>
    </div>
  )
}

export default SizeControl