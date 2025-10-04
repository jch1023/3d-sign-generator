import React from 'react'

const HeightControl = ({ value, onChange }) => {
  const handleChange = (e) => {
    onChange(parseInt(e.target.value))
  }

  return (
    <div className="slider-control">
      <label>높이: {value}mm</label>
      <div className="slider-wrapper">
        <input
          type="range"
          min="20"
          max="40"
          step="2"
          value={value}
          onChange={handleChange}
          className="slider"
        />
        <span className="slider-value">{value}mm</span>
      </div>
      <small style={{ color: 'var(--text-secondary)', fontSize: '0.8rem' }}>
        간판 깊이 (20~40mm)
      </small>
    </div>
  )
}

export default HeightControl